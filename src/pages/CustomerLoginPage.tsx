import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Search, ArrowRight, User, Phone } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useBrms } from '../context/BrmsContext';

export const CustomerLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, registerVip, addToast } = useBrms();

  const [tab, setTab] = useState<'signin' | 'register'>('signin');
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (tab === 'signin') {
        if (!identifier.trim() || !password) {
          setError('Please enter your email or +63 mobile number and password.');
          setSubmitting(false);
          return;
        }
        await login({
          role: 'customer',
          identifier: identifier.trim(),
          secret: password,
        });
        addToast('success', 'Welcome back to Chic & Chimes VIP Portal.');
      } else if (tab === 'register') {
        await registerVip({
          fullName: fullName.trim(),
          email: identifier.trim(),
          mobile: mobile.trim(),
          password,
        });
        addToast('success', 'VIP Silver account created! Enjoy 3% instant boutique savings.');
      }

      navigate('/catalogue');
    } catch (err: any) {
      setError(err?.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  // Prevent form clear on Escape while request is running
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        setError('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submitting]);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAF8F6]">
      {/* Left Brand Panel */}
      <aside
        className="lg:w-full lg:max-w-[45%] flex flex-col justify-between p-8 lg:p-12 text-white"
        style={{
          background: 'linear-gradient(155deg, #1C1A1A 0%, #2C1F1D 55%, #3A2522 100%)',
        }}
      >
        <div>
          <BrandLogo subtitle="BOUTIQUE ONLINE CATALOGUE & VIP RESERVATIONS" />
        </div>

        <div className="my-10 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-[#10B981]">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            <span>Real-Time Store Concierge Online &bull; PH Flagship Network</span>
          </div>

          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B94A3B]">
              EXCLUSIVELY FOR MEMBERS
            </span>
            <h1 className="mt-2 font-serif-display text-3xl lg:text-4xl font-bold leading-tight text-white">
              Reserve Online.
              <br />
              <span className="italic font-medium text-[#FBE3DF]">
                Try In-Store with 24h VIP Hold.
              </span>
            </h1>
          </div>

          <p className="text-sm text-[#C8BEB9] leading-relaxed max-w-md">
            Seamlessly reserve limited handcrafted apparel and accessories directly from flagship
            boutique floors before your visit.
          </p>

          <div className="rounded-2xl border border-white/10 bg-white/4 p-5 space-y-3 max-w-md">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#D8C7C3] font-semibold uppercase tracking-wider">
                BOUTIQUE CONCIERGE STATUS
              </span>
              <span className="text-[#10B981] font-medium">Green Hills &bull; BGC &bull; Rockwell</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-black/25 p-3">
                <div className="font-semibold text-white">24h Priority Hold</div>
                <div className="mt-1 text-[#A89F9B]">
                  Held at cashier fitting rack without upfront payment.
                </div>
              </div>
              <div className="rounded-xl bg-black/25 p-3">
                <div className="font-semibold text-white">VIP Tier Privileges</div>
                <div className="mt-1 text-[#A89F9B]">
                  Automatic savings applied on in-store POS checkouts.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-[11px] text-[#9E9592]">
          <span>Flagship Locations: Green Hills &bull; BGC High Street &bull; Rockwell</span>
          <span>Philippine DPA 2012 / RA 10173 compliant</span>
        </div>
      </aside>

      {/* Right Card */}
      <main className="flex-1 flex flex-col justify-center items-center p-6 lg:p-12">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm border border-[#E9E4E0]">
          <span className="inline-flex items-center rounded-md bg-[#FBE3DF] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#B94A3B]">
            VIP MEMBER ACCESS
          </span>
          <h2 className="mt-3 font-serif-display text-2xl font-bold text-[#1F1D1D]">
            Welcome to Chic &amp; Chimes
          </h2>
          <p className="mt-1 text-xs text-[#6B6361]">
            Sign in to browse live boutique inventory, reserve items for fitting, and track your VIP
            holds.
          </p>

          <div className="mt-5 grid grid-cols-2 rounded-xl bg-[#F3F1EF] p-1 gap-1">
            <button
              type="button"
              onClick={() => {
                setTab('signin');
                setError('');
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                tab === 'signin' ? 'bg-[#B94A3B] text-white shadow-sm' : 'text-[#6B6361]'
              }`}
            >
              Member Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError('');
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                tab === 'register' ? 'bg-[#B94A3B] text-white shadow-sm' : 'text-[#6B6361]'
              }`}
            >
              Create VIP Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {tab === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#1F1D1D] mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B6361]" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-xl bg-[#F3F1EF] pl-10 pr-4 py-2.5 text-sm text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B94A3B]/30"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1F1D1D] mb-1.5">
                    Philippine Mobile (+63)
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B6361]" />
                    <input
                      type="text"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="+63 917 000 0000"
                      className="w-full rounded-xl bg-[#F3F1EF] pl-10 pr-4 py-2.5 text-sm text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B94A3B]/30"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#1F1D1D] mb-1.5">
                {tab === 'signin'
                  ? 'Email Address or Philippine Mobile (+63)'
                  : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B6361]" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={tab === 'signin' ? 'email@domain.ph or +63 9XX...' : 'email@domain.ph'}
                  className="w-full rounded-xl bg-[#F3F1EF] pl-10 pr-4 py-2.5 text-sm text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B94A3B]/30"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-[#1F1D1D]">Password</label>
                {tab === 'signin' && (
                  <button
                    type="button"
                    onClick={() => addToast('info', 'Password reset link sent if account exists.')}
                    className="text-xs font-medium text-[#B94A3B] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B6361]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl bg-[#F3F1EF] pl-10 pr-10 py-2.5 text-sm text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B94A3B]/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6361]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-[#1F1D1D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={(e) => setKeepSignedIn(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#B94A3B]"
                />
                <span>Keep me signed in on this device</span>
              </label>
            </div>

            {error && (
              <div className="rounded-xl bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-[#DC2626]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#B94A3B] py-3 text-sm font-semibold text-white hover:bg-[#9B3223] disabled:opacity-60 transition-colors"
            >
              <span>
                {submitting
                  ? 'Please wait...'
                  : tab === 'signin'
                  ? 'Sign In to Boutique Portal'
                  : 'Create VIP Account'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-[11px] text-[#9A918E]">
            <div className="h-px flex-1 bg-[#E9E4E0]" />
            <span>OR</span>
            <div className="h-px flex-1 bg-[#E9E4E0]" />
          </div>

          <button
            type="button"
            onClick={() => navigate('/catalogue')}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#E9E4E0] bg-white py-2.5 text-xs font-semibold text-[#1F1D1D] hover:bg-[#FAF8F6]"
          >
            <Search className="h-3.5 w-3.5 text-[#6B6361]" />
            <span>Browse Boutique Catalogue as Guest</span>
          </button>

          <div className="mt-5 text-center text-xs text-[#6B6361]">
            Boutique Staff or Admin?{' '}
            <Link to="/login/cashier" className="font-semibold text-[#B94A3B] hover:underline">
              Switch to Staff Login &rarr;
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};
