import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button, Input } from '../components/ui';
import { Link } from 'react-router-dom';

interface LoginProps {
  onSwitchToRegister: () => void;
}

export default function Login({ onSwitchToRegister }: LoginProps) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await login({ email: email.trim(), password });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = () => {
    setEmail('demo@dukaan.ai');
    setPassword('password123');
    setError(null);
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F4F8F6]">
      {/* Brand Panel (Desktop) */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#032B21] text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[11px] bg-gradient-to-br from-[#059669] to-[#046C4E] flex items-center justify-center shadow-[0_2px_12px_rgba(37,99,235,0.45)]">
            <svg width="20" height="20" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="6" height="6" rx="1.5" fill="white" />
              <rect x="10" y="2" width="6" height="6" rx="1.5" fill="#6EE7B7" />
              <rect x="2" y="10" width="6" height="6" rx="1.5" fill="#6EE7B7" opacity="0.8" />
              <rect x="10" y="10" width="6" height="6" rx="1.5" fill="white" />
            </svg>
          </div>
          <div>
            <p className="font-bold text-base tracking-tight">DukaanSaathi</p>
            <p className="text-xs text-[#5A7168]">Your shop, just talk</p>
          </div>
        </div>

        <div className="space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-xs font-medium text-[#6EE7B7]">
            Built for Indian Kirana &amp; Retail Stores
          </div>
          <h2 className="text-3xl font-bold tracking-tight leading-snug">
            Run your billing, Khata, and inventory from one calm workspace.
          </h2>
          <div className="space-y-4 pt-2">
            {[
              { title: 'Multilingual Voice Billing', desc: 'Speak naturally in 11 Indian languages with instant confirmation cards.' },
              { title: 'Authoritative Khata Ledger', desc: 'Track customer credit, partial payments, and settlements cleanly.' },
              { title: 'OCR Stock Inward', desc: 'Scan handwritten wholesale slips and sync stock levels in seconds.' },
            ].map(item => (
              <div key={item.title} className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-[#057A55]/30 border border-[#10B981]/40 text-[#34D399] flex items-center justify-center text-xs mt-0.5 flex-shrink-0">
                  ✓
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <p className="text-xs text-[#7D948B] mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-[#3E5C51]">
          &copy; {new Date().getFullYear()} DukaanSaathi Retail Platform
        </p>
      </div>

      {/* Form Panel */}
      <div className="lg:col-span-7 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-[420px] saas-card rounded-[16px] p-7 sm:p-9 flex flex-col gap-6 animate-slide-up">
          {/* Header */}
          <div className="flex flex-col items-start">
            <div className="lg:hidden w-10 h-10 rounded-[10px] bg-[#032B21] flex items-center justify-center text-white font-bold text-sm mb-4">
              DS
            </div>
            <h1 className="text-2xl font-bold text-[#0F241D] tracking-tight">Sign in to DukaanSaathi</h1>
            <p className="text-sm text-[#5A7168] mt-1">Access your store ledger, POS billing, and AI voice assistant.</p>
          </div>

          {error && (
            <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[10px] text-xs font-medium text-[#B91C1C]" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              label="Email Address"
              type="email"
              placeholder="merchant@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />

            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />

            <div className="flex flex-col gap-2.5 pt-1">
              <Button type="submit" size="lg" variant="primary" loading={loading} className="w-full">
                Sign In
              </Button>
              <button
                type="button"
                onClick={handleFillDemo}
                className="w-full py-2.5 px-4 text-xs font-semibold text-[#057A55] bg-[#ECFDF5] border border-[#A7F3D0] rounded-[9px] hover:bg-[#D1FAE5] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <polyline points="16 11 18 13 22 9" />
                </svg>
                Fill Demo Details (Testing)
              </button>
            </div>
          </form>

          <div className="text-center text-xs text-[#5A7168] border-t border-[#EDF4F0] pt-4">
            New retailer?{' '}
            <button
              type="button"
              onClick={onSwitchToRegister}
              className="text-[#057A55] font-semibold hover:text-[#046C4E] hover:underline cursor-pointer"
            >
              Register your shop
            </button>
          </div>

          <div className="flex items-center justify-center gap-3 text-[11px] text-[#7D948B]">
            <Link to="/terms-of-service" className="hover:text-[#0F241D] underline">Terms of Service</Link>
            <span>&bull;</span>
            <Link to="/privacy-policy" className="hover:text-[#0F241D] underline">Privacy Policy</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
