<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(User::with('branch')->orderBy('name')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'      => 'required|string|min:2|max:100',
            'email'     => 'required|email|unique:users,email',
            'password'  => 'required|string|min:8',
            'role'      => 'required|in:owner,branch_manager,sales_staff',
            'branch_id' => 'nullable|exists:branches,id',
        ], [
            'name.required'     => 'Full name is required.',
            'email.required'    => 'Email address is required.',
            'email.email'       => 'Please enter a valid email address.',
            'email.unique'      => 'This email is already registered.',
            'password.required' => 'Password is required.',
            'password.min'      => 'Password must be at least 8 characters.',
            'role.required'     => 'Please select a role.',
            'role.in'           => 'Invalid role selected.',
            'branch_id.exists'  => 'Selected branch does not exist.',
        ]);

        $user = User::create([
            'name'              => trim($validated['name']),
            'email'             => strtolower(trim($validated['email'])),
            'password'          => Hash::make($validated['password']),
            'role'              => $validated['role'],
            'branch_id'         => $validated['branch_id'] ?? null,
            'is_active'         => true,
            'email_verified_at' => now(), // Admin-created users are pre-verified
        ]);

        return response()->json([
            'message' => 'User "' . $user->name . '" created successfully.',
            'user'    => $user->load('branch'),
        ], 201);
    }

    public function show(User $user): JsonResponse
    {
        return response()->json($user->load('branch'));
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'name'      => 'sometimes|string|min:2|max:100',
            'email'     => 'sometimes|email|unique:users,email,' . $user->id,
            'role'      => 'sometimes|in:owner,branch_manager,sales_staff',
            'branch_id' => 'nullable|exists:branches,id',
            'is_active' => 'sometimes|boolean',
            'password'  => 'nullable|string|min:8',
        ], [
            'email.unique' => 'This email is already used by another account.',
            'password.min' => 'New password must be at least 8 characters.',
        ]);

        if (!empty($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        $user->update($validated);

        return response()->json([
            'message' => 'User updated successfully.',
            'user'    => $user->fresh()->load('branch'),
        ]);
    }

    // FIX #5: Proper delete (hard delete or deactivate)
    public function destroy(Request $request, User $user): JsonResponse
    {
        // Prevent owner from deleting themselves
        if ($user->id === $request->user()->id) {
            return response()->json([
                'message' => 'You cannot delete your own account.',
            ], 422);
        }

        // Soft-delete: deactivate instead of hard delete to preserve sales records
        $user->update(['is_active' => false]);

        return response()->json([
            'message' => 'User "' . $user->name . '" has been deactivated successfully.',
        ]);
    }
}
