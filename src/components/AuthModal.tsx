/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Mail, Lock, Loader, Shield, User as UserIcon, X } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (token: string, user: any) => void;
}

export default function AuthModal({ isOpen, onClose, onAuthSuccess }: AuthModalProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong. Please try again.');
      }

      localStorage.setItem('docx_token', data.token);
      localStorage.setItem('docx_user', JSON.stringify(data.user));
      onAuthSuccess(data.token, data.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div 
        id="auth-modal-card" 
        className="relative w-full max-w-md p-8 bg-white border border-[#e8e4dc] rounded-3xl shadow-xl animate-fade-in text-[#2d2d2a]"
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#8c887d] hover:text-[#2d2d2a] hover:bg-[#ede9e1] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center justify-center w-12 h-12 mb-3 rounded-xl bg-[#ede9e1] border border-[#e8e4dc] text-[#5a5a40]">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-serif font-bold tracking-tight">
            {isLogin ? 'Sign in to docX' : 'Create an account'}
          </h2>
          <p className="mt-1 text-sm text-[#6b6658] text-center font-medium">
            {isLogin ? 'Welcome back! Log in to resume PDF power operations' : 'Start your free daily quota of high-speed conversions'}
          </p>
        </div>

        {error && (
          <div className="p-3 mb-4 text-xs font-semibold text-red-600 border border-red-200 bg-red-50 rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-bold text-[#8c887d] uppercase tracking-wider mb-1">Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-[#8c887d]">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-[#fdfbf7] border border-[#e8e4dc] rounded-xl focus:outline-none focus:border-[#5a5a40] text-[#2d2d2a] placeholder-[#8c887d] transition-colors text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[10px] font-bold text-[#8c887d] uppercase tracking-wider">Password</label>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-[#8c887d]">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-[#fdfbf7] border border-[#e8e4dc] rounded-xl focus:outline-none focus:border-[#5a5a40] text-[#2d2d2a] placeholder-[#8c887d] transition-colors text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center py-2.5 px-4 bg-[#5a5a40] hover:bg-[#5a5a40]/90 disabled:bg-[#5a5a40]/50 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all focus:outline-none shadow-md shadow-[#5a5a40]/15"
          >
            {loading ? (
              <Loader className="w-4 h-4 animate-spin mr-2" />
            ) : isLogin ? (
              'Sign In'
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-[#e8e4dc] text-center text-xs text-[#6b6658] font-medium">
          {isLogin ? "Don't have an account yet?" : 'Already have an account?'}
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            className="ml-1 text-[#5a5a40] hover:underline font-bold focus:outline-none"
          >
            {isLogin ? 'Sign up free' : 'Log in instead'}
          </button>
        </div>

        {/* Demo credentials box */}
        <div className="mt-4 p-4 bg-[#ede9e1]/40 border border-[#e8e4dc] rounded-2xl text-[11px] space-y-1.5 text-[#6b6658] font-medium">
          <p className="font-bold text-[#5a5a40] flex items-center">
            <UserIcon className="w-3.5 h-3.5 mr-1" /> Demonstration Credentials:
          </p>
          <div className="flex flex-col sm:flex-row justify-between gap-1">
            <span>Free Tier: <strong className="text-[#2d2d2a]">user@docx.com</strong> / <strong className="text-[#2d2d2a]">user123</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
}
