<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Auth\Events\Verified;
use Illuminate\Foundation\Auth\EmailVerificationRequest;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\URL;

class AuthController extends Controller
{
    // ─────────────────────────────────────────────────────────────────────────
    // REGISTER
    // ─────────────────────────────────────────────────────────────────────────
    public function register(Request $request): JsonResponse
    {
        $request->validate([
            'name'                  => 'required|string|min:2|max:100',
            'email'                 => 'required|email:rfc,dns|unique:users,email',
            'password'              => 'required|string|min:8|confirmed',
            'password_confirmation' => 'required|string',
            'role'                  => 'sometimes|in:owner,branch_manager,sales_staff',
            'branch_id'             => 'nullable|exists:branches,id',
        ], [
            'email.email'    => 'Please enter a valid email address (e.g. you@gmail.com).',
            'email.unique'   => 'This email is already registered. Please sign in instead.',
            'password.min'   => 'Password must be at least 8 characters.',
            'password.confirmed' => 'Passwords do not match.',
        ]);

        $user = User::create([
            'name'      => trim($request->name),
            'email'     => strtolower(trim($request->email)),
            'password'  => Hash::make($request->password),
            'role'      => $request->role ?? 'sales_staff',
            'branch_id' => $request->branch_id,
            'is_active' => true,
        ]);

        // Fire Registered event — this sends the verification email automatically
        event(new Registered($user));

        return response()->json([
            'message' => 'Account created! Please check your email inbox and click the verification link before signing in.',
            'email'   => $user->email,
        ], 201);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // LOGIN
    // ─────────────────────────────────────────────────────────────────────────
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email'    => 'required|email',
            'password' => 'required|string|min:6',
        ]);

        $user = User::where('email', strtolower(trim($request->email)))->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            return response()->json([
                'message' => 'Invalid email or password.',
                'errors'  => ['email' => ['These credentials do not match our records.']],
            ], 401);
        }

        if (! $user->is_active) {
            return response()->json([
                'message' => 'Your account has been deactivated. Please contact the system owner.',
            ], 403);
        }

        // Block login if email not yet verified
        if (! $user->hasVerifiedEmail()) {
            return response()->json([
                'message'           => 'Please verify your email address first. Check your inbox for the verification link.',
                'email_verified'    => false,
                'email'             => $user->email,
            ], 403);
        }

        // Single-session: revoke previous tokens
        $user->tokens()->delete();

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message'        => 'Login successful',
            'user'           => $user->load('branch'),
            'token'          => $token,
            'token_type'     => 'Bearer',
            'email_verified' => true,
        ]);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // VERIFY EMAIL  (GET /email/verify/{id}/{hash})
    // The user clicks this link in their inbox.
    // ─────────────────────────────────────────────────────────────────────────
    public function verifyEmail(Request $request, int $id, string $hash): \Illuminate\Http\RedirectResponse
    {
        $user = User::findOrFail($id);

        // Check the signed URL is valid
        if (! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            return redirect(env('FRONTEND_URL', 'http://localhost:5173') . '/verify-failed');
        }

        if ($user->hasVerifiedEmail()) {
            return redirect(env('FRONTEND_URL', 'http://localhost:5173') . '/login?verified=already');
        }

        if ($user->markEmailAsVerified()) {
            event(new Verified($user));
        }

        // Redirect to frontend login page with a success flag
        return redirect(env('FRONTEND_URL', 'http://localhost:5173') . '/login?verified=1');
    }

    // ─────────────────────────────────────────────────────────────────────────
    // RESEND VERIFICATION EMAIL
    // ─────────────────────────────────────────────────────────────────────────
    public function resendVerification(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email|exists:users,email',
        ], [
            'email.exists' => 'No account found with that email address.',
        ]);

        $user = User::where('email', strtolower(trim($request->email)))->firstOrFail();

        if ($user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email is already verified. You can sign in.'], 200);
        }

        $user->sendEmailVerificationNotification();

        return response()->json([
            'message' => 'Verification email resent! Please check your inbox (and spam folder).',
        ]);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // LOGOUT
    // ─────────────────────────────────────────────────────────────────────────
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Logged out successfully.']);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // ME
    // ─────────────────────────────────────────────────────────────────────────
    public function me(Request $request): JsonResponse
    {
        return response()->json($request->user()->load('branch'));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // UPDATE PROFILE
    // ─────────────────────────────────────────────────────────────────────────
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $request->validate([
            'name'  => 'sometimes|string|min:2|max:100',
            'email' => 'sometimes|email:rfc,dns|unique:users,email,' . $user->id,
        ]);

        // If email changed, reset verification and resend
        if ($request->filled('email') && strtolower($request->email) !== $user->email) {
            $user->update([
                'email'             => strtolower(trim($request->email)),
                'email_verified_at' => null,
            ]);
            $user->sendEmailVerificationNotification();
            return response()->json([
                'message' => 'Profile updated. A new verification email has been sent to your new address.',
                'user'    => $user->fresh()->load('branch'),
            ]);
        }

        if ($request->filled('name')) {
            $user->update(['name' => trim($request->name)]);
        }

        return response()->json([
            'message' => 'Profile updated successfully.',
            'user'    => $user->fresh()->load('branch'),
        ]);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHANGE PASSWORD
    // ─────────────────────────────────────────────────────────────────────────
    public function changePassword(Request $request): JsonResponse
    {
        $request->validate([
            'current_password' => 'required|string',
            'password'         => 'required|string|min:8|confirmed',
        ]);

        $user = $request->user();

        if (! Hash::check($request->current_password, $user->password)) {
            return response()->json([
                'message' => 'Current password is incorrect.',
                'errors'  => ['current_password' => ['Wrong current password.']],
            ], 422);
        }

        $user->update(['password' => Hash::make($request->password)]);
        $user->tokens()->where('id', '!=', $request->user()->currentAccessToken()->id)->delete();

        return response()->json(['message' => 'Password changed successfully.']);
    }
}
