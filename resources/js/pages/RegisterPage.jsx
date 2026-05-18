import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function RegisterPage() {
    const [branches, setBranches]   = useState([]);
    const [step, setStep]           = useState('form');   // 'form' | 'check-email'
    const [registeredEmail, setRegisteredEmail] = useState('');
    const [resending, setResending] = useState(false);
    const [form, setForm] = useState({
        name: '', email: '', password: '', password_confirmation: '',
        role: 'sales_staff', branch_id: '',
    });
    const [errors, setErrors]   = useState({});
    const [loading, setLoading] = useState(false);
    const [showPass, setShowPass] = useState(false);

    useEffect(() => {
        api.get('/branches').then(r => setBranches(r.data)).catch(() => {});
    }, []);

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
        if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
    };

    const strength = (pw) => {
        if (!pw) return null;
        let s = 0;
        if (pw.length >= 8)         s++;
        if (/[A-Z]/.test(pw))       s++;
        if (/[0-9]/.test(pw))       s++;
        if (/[^A-Za-z0-9]/.test(pw)) s++;
        return [
            { label: 'Weak',   color: 'bg-red-500',    w: '25%'  },
            { label: 'Fair',   color: 'bg-orange-400', w: '50%'  },
            { label: 'Good',   color: 'bg-yellow-400', w: '75%'  },
            { label: 'Strong', color: 'bg-green-500',  w: '100%' },
        ][s - 1] || { label: 'Weak', color: 'bg-red-500', w: '25%' };
    };
    const pw = strength(form.password);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrors({});
        const errs = {};
        if (!form.name.trim())  errs.name  = 'Full name is required.';
        if (!form.email.trim()) errs.email = 'Email address is required.';
        if (!form.password)     errs.password = 'Password is required.';
        else if (form.password.length < 8) errs.password = 'Minimum 8 characters.';
        if (form.password !== form.password_confirmation)
            errs.password_confirmation = 'Passwords do not match.';
        if (Object.keys(errs).length) { setErrors(errs); return; }

        setLoading(true);
        try {
            await api.post('/auth/register', form);
            setRegisteredEmail(form.email);
            setStep('check-email');
        } catch (err) {
            const data = err.response?.data;
            if (data?.errors) setErrors(data.errors);
            else toast.error(data?.message || 'Registration failed.');
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        setResending(true);
        try {
            await api.post('/auth/resend-verification', { email: registeredEmail });
            toast.success('Verification email resent! Check your inbox.');
        } catch {
            toast.error('Could not resend. Please try again.');
        } finally {
            setResending(false);
        }
    };

    // ── Step 2: Check your inbox ──────────────────────────────────────────────
    if (step === 'check-email') {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-600 flex items-center justify-center p-4">
                <div className="w-full max-w-md">
                    <div className="bg-white rounded-2xl shadow-2xl p-8 text-center">
                        <div className="text-6xl mb-4">📬</div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-2">Check your email</h2>
                        <p className="text-gray-600 mb-2">
                            We sent a verification link to:
                        </p>
                        <p className="font-semibold text-blue-700 text-lg mb-6 bg-blue-50 rounded-xl px-4 py-2">
                            {registeredEmail}
                        </p>
                        <p className="text-sm text-gray-500 mb-6">
                            Click the link in the email to verify your account.
                            The link expires in <strong>60 minutes</strong>.
                            Check your <strong>spam/junk</strong> folder if you don't see it.
                        </p>

                        <div className="space-y-3">
                            <button onClick={handleResend} disabled={resending}
                                className="w-full border-2 border-blue-600 text-blue-600 hover:bg-blue-50 font-semibold py-2.5 rounded-xl transition-colors disabled:opacity-50">
                                {resending ? 'Sending...' : '🔄 Resend verification email'}
                            </button>
                            <Link to="/login"
                                className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl transition-colors text-center">
                                Back to Sign In
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // ── Step 1: Registration form ─────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-600 flex items-center justify-center p-4 py-10">
            <div className="w-full max-w-md">
                <div className="text-center mb-6">
                    <div className="inline-flex items-center justify-center w-14 h-14 bg-white rounded-2xl shadow-lg mb-3">
                        <span className="text-2xl">⚡</span>
                    </div>
                    <h1 className="text-2xl font-bold text-white">ElectroStock</h1>
                    <p className="text-blue-200 text-sm mt-1">Multi-Branch Inventory Management</p>
                </div>

                <div className="bg-white rounded-2xl shadow-2xl p-8">
                    <h2 className="text-xl font-bold text-gray-800 mb-1">Create your account</h2>
                    <p className="text-sm text-gray-500 mb-5">
                        A verification link will be sent to your email address
                    </p>

                    <form onSubmit={handleSubmit} className="space-y-4" noValidate>

                        {/* Name */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name</label>
                            <input type="text" name="name" value={form.name} onChange={handleChange}
                                placeholder="Muhammad Umair Naseer" autoComplete="name"
                                className={`w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 ${errors.name ? 'border-red-400 bg-red-50 focus:ring-red-300' : 'border-gray-300 focus:ring-blue-400 focus:border-blue-400'}`} />
                            {errors.name && <p className="text-red-500 text-xs mt-1">⚠ {Array.isArray(errors.name) ? errors.name[0] : errors.name}</p>}
                        </div>

                        {/* Email */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email Address</label>
                            <input type="email" name="email" value={form.email} onChange={handleChange}
                                placeholder="you@gmail.com" autoComplete="email"
                                className={`w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 ${errors.email ? 'border-red-400 bg-red-50 focus:ring-red-300' : 'border-gray-300 focus:ring-blue-400 focus:border-blue-400'}`} />
                            {errors.email && <p className="text-red-500 text-xs mt-1">⚠ {Array.isArray(errors.email) ? errors.email[0] : errors.email}</p>}
                            <p className="text-xs text-gray-400 mt-1">📧 A verification link will be sent to this address</p>
                        </div>

                        {/* Password */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
                            <div className="relative">
                                <input type={showPass ? 'text' : 'password'} name="password" value={form.password}
                                    onChange={handleChange} placeholder="Min. 8 characters" autoComplete="new-password"
                                    className={`w-full border rounded-xl px-4 py-2.5 pr-11 text-sm focus:outline-none focus:ring-2 ${errors.password ? 'border-red-400 bg-red-50 focus:ring-red-300' : 'border-gray-300 focus:ring-blue-400 focus:border-blue-400'}`} />
                                <button type="button" onClick={() => setShowPass(!showPass)} tabIndex={-1}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                                    {showPass ? '🙈' : '👁️'}
                                </button>
                            </div>
                            {form.password && pw && (
                                <div className="mt-1.5">
                                    <div className="flex justify-between text-xs text-gray-400 mb-1">
                                        <span>Strength</span>
                                        <span className={pw.label === 'Strong' ? 'text-green-600 font-medium' : ''}>{pw.label}</span>
                                    </div>
                                    <div className="h-1.5 bg-gray-200 rounded-full">
                                        <div className={`h-full rounded-full transition-all ${pw.color}`} style={{ width: pw.w }} />
                                    </div>
                                </div>
                            )}
                            {errors.password && <p className="text-red-500 text-xs mt-1">⚠ {Array.isArray(errors.password) ? errors.password[0] : errors.password}</p>}
                        </div>

                        {/* Confirm Password */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm Password</label>
                            <input type="password" name="password_confirmation" value={form.password_confirmation}
                                onChange={handleChange} placeholder="Re-enter your password" autoComplete="new-password"
                                className={`w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 ${errors.password_confirmation ? 'border-red-400 bg-red-50 focus:ring-red-300' : 'border-gray-300 focus:ring-blue-400 focus:border-blue-400'}`} />
                            {form.password_confirmation && form.password === form.password_confirmation &&
                                <p className="text-green-600 text-xs mt-1">✓ Passwords match</p>}
                            {errors.password_confirmation && <p className="text-red-500 text-xs mt-1">⚠ {Array.isArray(errors.password_confirmation) ? errors.password_confirmation[0] : errors.password_confirmation}</p>}
                        </div>

                        {/* Role */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Role</label>
                            <select name="role" value={form.role} onChange={handleChange}
                                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white">
                                <option value="sales_staff">Sales Staff</option>
                                <option value="branch_manager">Branch Manager</option>
                                <option value="owner">Owner</option>
                            </select>
                        </div>

                        {/* Branch */}
                        {form.role !== 'owner' && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Branch <span className="text-gray-400 font-normal text-xs">(optional)</span>
                                </label>
                                <select name="branch_id" value={form.branch_id} onChange={handleChange}
                                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white">
                                    <option value="">Select branch</option>
                                    {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                                </select>
                            </div>
                        )}

                        <button type="submit" disabled={loading}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2 mt-1">
                            {loading
                                ? <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>Creating account...</>
                                : '📧 Create Account & Send Verification'}
                        </button>
                    </form>

                    <p className="text-center text-sm text-gray-500 mt-5">
                        Already have an account?{' '}
                        <Link to="/login" className="text-blue-600 font-medium hover:underline">Sign in</Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
