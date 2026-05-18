import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../hooks/useAuthStore';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function LoginPage() {
    const { login }          = useAuthStore();
    const navigate           = useNavigate();
    const [searchParams]     = useSearchParams();
    const [form, setForm]    = useState({ email: '', password: '' });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [showPass, setShowPass] = useState(false);
    // unverified state: show resend link
    const [unverifiedEmail, setUnverifiedEmail] = useState('');
    const [resending, setResending] = useState(false);

    // Show success banner if redirected from email link
    const verified = searchParams.get('verified');

    useEffect(() => {
        if (verified === '1') {
            toast.success('✅ Email verified! You can now sign in.');
        } else if (verified === 'already') {
            toast('Email was already verified.', { icon: 'ℹ️' });
        }
    }, [verified]);

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
        setErrors({ ...errors, [e.target.name]: '' });
        setUnverifiedEmail('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrors({});
        setUnverifiedEmail('');

        const errs = {};
        if (!form.email)    errs.email    = 'Email is required.';
        if (!form.password) errs.password = 'Password is required.';
        if (Object.keys(errs).length) { setErrors(errs); return; }

        setLoading(true);
        try {
            await login(form.email, form.password);
            toast.success('Welcome back! 👋');
            navigate('/dashboard');
        } catch (err) {
            const data = err.response?.data;
            const status = err.response?.status;

            // 403 = unverified email
            if (status === 403 && data?.email_verified === false) {
                setUnverifiedEmail(data.email || form.email);
            } else if (data?.errors) {
                setErrors(data.errors);
            } else {
                setErrors({ email: data?.message || 'Login failed.' });
            }
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        setResending(true);
        try {
            await api.post('/auth/resend-verification', { email: unverifiedEmail });
            toast.success('Verification email resent! Check your inbox.');
        } catch {
            toast.error('Could not resend. Please try again.');
        } finally {
            setResending(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-600 flex items-center justify-center p-4">
            <div className="w-full max-w-md">

                {/* Logo */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4">
                        <span className="text-3xl">⚡</span>
                    </div>
                    <h1 className="text-3xl font-bold text-white">ElectroStock</h1>
                    <p className="text-blue-200 text-sm mt-1">Multi-Branch Inventory Management</p>
                </div>

                {/* Email verified success banner */}
                {verified === '1' && (
                    <div className="bg-green-50 border border-green-300 rounded-xl px-4 py-3 mb-4 flex items-center gap-2 text-green-800 text-sm">
                        <span className="text-xl">✅</span>
                        <span><strong>Email verified!</strong> You can now sign in below.</span>
                    </div>
                )}

                {/* Unverified email warning */}
                {unverifiedEmail && (
                    <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 mb-4 text-sm text-amber-800">
                        <p className="font-semibold mb-1">📧 Please verify your email first</p>
                        <p className="mb-2">
                            We sent a verification link to <strong>{unverifiedEmail}</strong>.
                            Check your inbox and spam folder.
                        </p>
                        <button onClick={handleResend} disabled={resending}
                            className="text-blue-600 font-medium hover:underline disabled:opacity-50">
                            {resending ? 'Sending...' : '🔄 Resend verification email'}
                        </button>
                    </div>
                )}

                <div className="bg-white rounded-2xl shadow-2xl p-8">
                    <h2 className="text-xl font-bold text-gray-800 mb-1">Sign in to your account</h2>
                    <p className="text-sm text-gray-500 mb-6">Enter your email and password to continue</p>

                    <form onSubmit={handleSubmit} className="space-y-5" noValidate>

                        {/* Email */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
                            <input type="email" name="email" value={form.email} onChange={handleChange}
                                placeholder="you@gmail.com" autoComplete="email" autoFocus
                                className={`w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 transition-colors ${errors.email ? 'border-red-400 bg-red-50 focus:ring-red-300' : 'border-gray-300 focus:ring-blue-400 focus:border-blue-400'}`} />
                            {errors.email && (
                                <p className="text-red-500 text-xs mt-1.5">
                                    ⚠ {Array.isArray(errors.email) ? errors.email[0] : errors.email}
                                </p>
                            )}
                        </div>

                        {/* Password */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
                            <div className="relative">
                                <input type={showPass ? 'text' : 'password'} name="password" value={form.password}
                                    onChange={handleChange} placeholder="Enter your password" autoComplete="current-password"
                                    className={`w-full border rounded-xl px-4 py-2.5 pr-11 text-sm focus:outline-none focus:ring-2 transition-colors ${errors.password ? 'border-red-400 bg-red-50 focus:ring-red-300' : 'border-gray-300 focus:ring-blue-400 focus:border-blue-400'}`} />
                                <button type="button" onClick={() => setShowPass(!showPass)} tabIndex={-1}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg">
                                    {showPass ? '🙈' : '👁️'}
                                </button>
                            </div>
                            {errors.password && (
                                <p className="text-red-500 text-xs mt-1.5">
                                    ⚠ {Array.isArray(errors.password) ? errors.password[0] : errors.password}
                                </p>
                            )}
                        </div>

                        <button type="submit" disabled={loading}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                            {loading
                                ? <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>Signing in...</>
                                : 'Sign In →'}
                        </button>
                    </form>

                    <p className="text-center text-sm text-gray-500 mt-6">
                        Don't have an account?{' '}
                        <Link to="/register" className="text-blue-600 font-medium hover:underline">Create one</Link>
                    </p>
                </div>

                <p className="text-center text-blue-300 text-xs mt-6">
                    COMSATS University Islamabad, Wah Campus · Session 2022–2026
                </p>
            </div>
        </div>
    );
}
