import React from 'react';
import { Link } from 'react-router-dom';

export default function VerifyFailedPage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-900 to-blue-600 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md text-center">
                <div className="text-6xl mb-4">❌</div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Verification Failed</h2>
                <p className="text-gray-500 mb-6">
                    The verification link is invalid or has expired (links expire after 60 minutes).
                    Please request a new one.
                </p>
                <Link to="/register"
                    className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors mb-3">
                    Register Again
                </Link>
                <Link to="/login" className="text-blue-600 hover:underline text-sm">
                    Back to Sign In
                </Link>
            </div>
        </div>
    );
}
