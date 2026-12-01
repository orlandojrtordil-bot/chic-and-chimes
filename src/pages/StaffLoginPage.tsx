import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useBrms } from '../context/BrmsContext';

export type StaffRoleVariant = 'cashier' | 'manager' | 'admin';

interface StaffLoginPageProps {
  initialRole?: StaffRoleVariant;
}

export const StaffLoginPage: React.FC<StaffLoginPageProps> = ({ initialRole = 'cashier' }) => {
  const navigate = useNavigate();
  const { login, addToast } = useBrms();

  const [role, setRole] = useState<StaffRoleVariant>(initialRole);
  const [terminalId, setTerminalId] = useState('TERM-01');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepUnlocked, setKeepUnlocked] = useState(true);
  const [rememberRegister, setRememberRegister] = useState(true);
  const [trustDevice, setTrustDevice] = useState(false);
  const [floatConfirmed, setFloatConfirmed] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setRole(initialRole);
    setError('');
  }, [initialRole]);

  const switchRole = (nextRole: StaffRoleVariant) => {
    setRole(nextRole);
    setError('');
    setPassword('');
    setTwoFactorCode('');
    navigate(`/login/${nextRole}`);
  };

  const clearForm = () => {
    setIdentifier('');
    setPassword('');
    setTwoFactorCode('');
    setError('');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        clearForm();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submitting, clearForm]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim()) {
      setError('Please enter your work email or employee ID.');
      return;
    }
    if (role === 'cashier' && password.length < 4) {
      setError('Enter your 4-digit POS PIN or staff password.');
      return;
    }
    if (role === 'manager' && password.length < 8) {
      setError('Store Manager password must be at least 8 characters.');
      return;
    }
    if (role === 'admin' && password.length < 12) {
      setError('Master password must be at least 12 characters.');
      return;
    }
    if (role === 'admin' && twoFactorCode.replace(/\D/g, '').length !== 6) {
      setError('Enter the 6-digit 2FA verification code.');
      return;
    }
    if (role === 'cashier' && !floatConfirmed) {
      setError('Please confirm the ₱5,000.00 Opening Cash Float verification.');
      return;
    }

    setSubmitting(true);
    try {
      const session: any = await login({
        role,
        identifier: identifier.trim(),
        secret: password,
        branchId: role === 'admin' ? 'ALL' : 'BR-01',
        terminalId,
        twoFactorCode: twoFactorCode.replace(/\D/g, ''),
        openingFloat: 5000,
      });

      addToast('success', `Signed in as ${session.user.fullName}`);
      if (role === 'cashier') navigate('/pos');
      else if (role === 'manager') navigate('/dashboard');
      else navigate('/admin');
    } catch (err: any) {
      setError(err?.message || 'Sign-in failed. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestPinReset = async () => {
    try {
      await fetch('/api/auth/request-pin-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      addToast('info', 'PIN reset request dispatched to your Store Manager.');
    } catch {
      addToast('error', 'Unable to send PIN reset request.');
    }
  };

  const leftHeadline =
    role === 'cashier'
      ? 'Point of sale, synchronized with your cash drawer.'
      : role === 'manager'
      ? 'Artisan luxury retail, synchronized from sales floor to stockroom.'
      : 'Executive oversight, centralized across all boutique locations.';

  const leftDesc =
    role === 'cashier'
      ? 'Fast barcode checkout, automatic VIP tier pricing, and BIR-compliant 12% VAT receipts.'
      : role === 'manager'
      ? 'High-concurrency POS checkout, Philippine BIR compliance, real-time inventory, and VIP holds.'
      : 'Multi-branch governance, role-based access control, and immutable SHA-256 audit trails.';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAF9F7]">
      {/* Left Brand Panel (~45%) */}
      <aside
        className="lg:w-[45%] flex flex-col justify-between p-8 lg:p-12 text-white"
        style={{
          background: 'linear-gradient(155deg, #1C1A1A 0%, #2C1F1D 55%, #3A2522 100%)',
        }}
      >
        <div>
          <BrandLogo
            subtitle={
              role === 'cashier'
                ? 'BOUTIQUE RETAIL MANAGEMENT SYSTEM • POS REGISTER'
                : role === 'admin'
                ? 'BOUTIQUE RETAIL MANAGEMENT SYSTEM • HQ ADMIN CONSOLE'
                : 'BOUTIQUE RETAIL MANAGEMENT SYSTEM'
            }
          />
        </div>

        <div className="my-10 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-[#FBE3DF]">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            <span>
              {role === 'admin'
                ? 'Multi-Branch Hub Online'
                : role === 'manager'
                ? 'Live Flagship Hub Active'
                : 'Register Telemetry Online'}
            </span>
          </div>

          <h1 className="font-heading text-3xl lg:text-4xl font-bold leading-tight tracking-tight text-white">
            {leftHeadline}
          </h1>
          <p className="text-sm text-[#C8BEB9] leading-relaxed max-w-md">{leftDesc}</p>

          {/* Restrained System Status Card (no fake stats) */}
          <div className="rounded-2xl border border-white/10 bg-white/4 p-5 space-y-3 max-w-md">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D8C7C3]">
                {role === 'admin' ? 'BRANCH NETWORK STATUS' : 'TERMINAL STATUS'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/15 px-2.5 py-0.5 text-xs font-medium text-[#10B981]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                System Online
              </span>
            </div>

            {role === 'cashier' && (
              <>
                <div className="space-y-2 pt-1 text-xs text-[#E5DCD8]">
                  <div className="flex items-center justify-between rounded-xl bg-black/25 px-3 py-2.5">
                    <span className="text-[#A89F9B]">Barcode Scanner</span>
                    <span className="flex items-center gap-1 font-medium text-white">
                      Ready <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-black/25 px-3 py-2.5">
                    <span className="text-[#A89F9B]">Receipt Printer</span>
                    <span className="flex items-center gap-1 font-medium text-white">
                      Online <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                    </span>
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/30 p-3 mt-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#D8C7C3]">Active Shift</span>
                      <div className="text-xs font-semibold text-white">Shift #412 • Green Hills Flagship</div>
                    </div>
                    <div className="flex items-center gap-2 rounded bg-[#B84A39]/20 px-2 py-1 text-[10px] font-semibold text-[#FBE3DF]">
                      <span className="h-2 w-2 rounded-full bg-[#10B981]" /> Online
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/30 p-3 mt-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#D8C7C3]">Opening Float</span>
                      <div className="font-mono-code text-xl font-bold text-white">₱5,000.00</div>
                    </div>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#B84A39]/30 border border-[#B84A39]/50 text-[#FBE3DF]">
                      💵
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-[11px] text-[#9E9592]">
          <span>Green Hills Flagship • Terminal 01</span>
          <span>Philippine DPA 2012 / RA 10173 compliant</span>
        </div>
      </aside>

      {/* Right Sign-In Card */}
      <main className="flex-1 flex flex-col justify-center items-center p-6 lg:p-12">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm border border-[#E9E4E0]">
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center rounded-md bg-[#FBE3DF] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9A2F22]">
              {role === 'cashier'
                ? 'POS REGISTER ACCESS'
                : role === 'manager'
                ? 'SECURE TERMINAL ACCESS'
                : 'EXECUTIVE HQ PORTAL'}
            </span>
            {role === 'admin' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F1EF] px-2.5 py-0.5 text-[10px] font-medium text-[#1F1D1D] font-mono-code">
                ENTERPRISE V2.4 • PORT: 9443
              </span>
            ) : role === 'manager' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F1EF] px-2.5 py-0.5 text-[10px] font-medium text-[#1F1D1D] font-mono-code">
                SECURE TERMINAL • PORT: 8443
              </span>
            ) : null}
          </div>

          <h2 className="font-heading text-2xl font-bold text-[#1F1D1D]">
            {role === 'cashier'
              ? 'POS Register Sign In'
              : role === 'manager'
              ? 'Welcome Back'
              : 'Sign In to Admin Console'}
          </h2>
          <p className="mt-1 text-xs text-[#6B6361]">
            {role === 'cashier'
              ? 'Sign in with your cashier credentials to open your shift and process boutique checkouts.'
              : role === 'manager'
              ? 'Sign in to access boutique operations, live POS register, and inventory controls.'
              : 'Sign in to manage branches, staff permissions, pricing rules, and financial reports.'}
          </p>

          <div className="mt-6">
            <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6361] mb-1.5">
              SELECT PERSONNEL ROLE
            </label>
            <div className="grid grid-cols-3 rounded-xl bg-[#F3F1EF] p-1 gap-1">
              {[
                { id: 'cashier', label: 'Cashier' },
                { id: 'manager', label: 'Store Manager' },
                { id: 'admin', label: 'Owner / Admin' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchRole(item.id as StaffRoleVariant)}
                  className={[
                    'rounded-lg py-2 text-xs font-semibold transition-all',
                    role === item.id
                      ? 'bg-[#B84A39] text-white shadow-sm'
                      : 'text-[#6B6361] hover:text-[#1F1D1D]',
                  ].join(' ')}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {role === 'admin' ? (
              <div>
                <label className="block text-xs font-medium text-[#1F1D1D] mb-1.5">
                  Administrative Scope
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B6361]">🏢</span>
                  <select
                    value="ALL"
                    disabled
                    className="w-full rounded-xl bg-[#F3F1EF] pl-10 pr-4 py-2.5 text-sm text-[#1F1D1D] outline-none"
                  >
                    <option value="ALL">3 Locations Active</option>
                  </select>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-[#1F1D1D] mb-1.5">
                  {role === 'cashier' ? 'Register / Terminal' : 'Store Branch & Register'}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B6361]">🖥️</span>
                  <select
                    value={terminalId}
                    onChange={(e) => setTerminalId(e.target.value)}
                    className="w-full rounded-xl bg-[#F3F1EF] pl-10 pr-4 py-2.5 text-sm text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B84A39]/30"
                  >
                    <option value="TERM-01">Green Hills Flagship (BR-01) — Terminal 01 (Drawer #01)</option>
                    <option value="TERM-02">Green Hills Flagship (BR-01) — Terminal 02 (Drawer #02)</option>
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#1F1D1D] mb-1.5">
                {role === 'cashier'
                  ? 'Cashier Email or Employee ID'
                  : role === 'manager'
                  ? 'Work Email or Employee ID'
                  : 'Executive Email or HQ ID'}
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B6361]">✉</span>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    role === 'cashier'
                      ? 'name@chicandchimes.ph or CC-EMP-...'
                      : role === 'manager'
                      ? 'manager@chicandchimes.ph or EMP-...'
                      : 'executive@chicandchimes.ph'
                  }
                  className="w-full rounded-xl bg-[#F3F1EF] pl-10 pr-4 py-2.5 text-sm text-[#1F1D1D] placeholder:text-[#9A918E] outline-none focus:ring-2 focus:ring-[#B84A39]/30"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-[#1F1D1D]">
                  {role === 'cashier'
                    ? 'Password or 4-Digit POS PIN'
                    : role === 'manager'
                    ? 'Security Password / Shift PIN'
                    : 'Master Password'}
                </label>
                <span className="text-[11px] text-[#6B6361]">
                  {role === 'manager'
                    ? 'Min. 8 characters'
                    : role === 'admin'
                    ? 'Min. 12 characters'
                    : '4-digit PIN or password'}
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B6361]">🔒</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter credentials"
                  className="w-full rounded-xl bg-[#F3F1EF] pl-10 pr-10 py-2.5 text-sm text-[#1F1D1D] placeholder:text-[#9A918E] outline-none focus:ring-2 focus:ring-[#B84A39]/30"
                />
                {role === 'admin' && (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <span
                        key={i}
                        className={[
                          'w-5 h-5 rounded border border-[#E9E4E0] bg-[#F3F1EF] flex items-center justify-center text-[11px] font-mono-code font-bold text-[#1F1D1D]',
                          i <= password.length ? 'border-[#B84A39] text-[#B84A39]' : '',
                        ].join(' ')}
                      >
                        •
                      </span>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6361] hover:text-[#1F1D1D]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {role === 'cashier' && (
              <div>
                <label className="block text-xs font-medium text-[#1F1D1D] mb-1.5">
                  Opening Cash Float Confirmation
                </label>
                <button
                  type="button"
                  onClick={() => setFloatConfirmed((v) => !v)}
                  className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm border transition-colors ${
                    floatConfirmed
                      ? 'bg-[#F3F1EF] border-[#B84A39]/30 text-[#1F1D1D]'
                      : 'bg-[#F3F1EF] border-transparent text-[#6B6361]'
                  }`}
                >
                  <span className="font-mono-code font-medium">
                    ₱5,000.00 (Verified by Store Manager)
                  </span>
                  <span className={`h-4 w-4 ${floatConfirmed ? 'text-[#B84A39]' : 'text-[#9A918E]'}`}>
                    ✓
                  </span>
                </button>
              </div>
            )}

            {role === 'admin' && (
              <div>
                <label className="block text-xs font-medium text-[#1F1D1D] mb-1.5">
                  Security PIN / 2FA Code
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B6361]">🔑</span>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <input
                        key={i}
                        type="text"
                        maxLength={1}
                        value={twoFactorCode[i - 1] || ''}
                        onChange={(e) => {
                          const v = e.target.value.replace(/\D/g, '');
                          setTwoFactorCode((prev) => prev.slice(0, i - 1) + v + prev.slice(i));
                          if (v && i < 6) {
                            ((e.target as HTMLInputElement).nextElementSibling as HTMLElement | null)?.focus();
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Backspace' && !(e.target as HTMLInputElement).value && i > 1) {
                            ((e.target as HTMLInputElement).previousElementSibling as HTMLElement | null)?.focus();
                          }
                        }}
                        className="w-8 h-10 rounded-xl bg-[#F3F1EF] flex items-center justify-center text-center text-[12px] font-mono-code font-bold text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B84A39]/30 text-center"
                      />
                    ))}
                  </div>
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-[#6B6361]">
                    6-digit code
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 text-[#1F1D1D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={
                    role === 'cashier'
                      ? keepUnlocked
                      : role === 'manager'
                      ? rememberRegister
                      : trustDevice
                  }
                  onChange={(e) => {
                    if (role === 'cashier') setKeepUnlocked(e.target.checked);
                    else if (role === 'manager') setRememberRegister(e.target.checked);
                    else setTrustDevice(e.target.checked);
                  }}
                  className="h-4 w-4 rounded accent-[#B84A39]"
                />
                <span>
                  {role === 'cashier'
                    ? 'Keep terminal unlocked during active shift'
                    : role === 'manager'
                    ? 'Remember this register terminal'
                    : 'Trust this HQ device for 12h'}
                </span>
              </label>

              {role === 'cashier' ? (
                <button
                  type="button"
                  onClick={handleRequestPinReset}
                  className="font-medium text-[#B84A39] hover:underline"
                >
                  Request PIN Reset
                </button>
              ) : role === 'manager' ? (
                <button
                  type="button"
                  onClick={() =>
                    addToast('info', 'Contact HQ Security Operations to reset your password.')
                  }
                  className="font-medium text-[#B84A39] hover:underline"
                >
                  Forgot password?
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    addToast('info', 'Contact HQ Security Operations to reset admin credentials.')
                  }
                  className="font-medium text-[#B84A39] hover:underline"
                >
                  Reset Admin Credentials?
                </button>
              )}
            </div>

            {error && (
              <div className="rounded-xl bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-[#DC2626]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#B84A39] py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#9A2F22] disabled:opacity-60 transition-colors"
            >
              <span>
                {submitting
                  ? 'Authenticating...'
                  : role === 'cashier'
                  ? 'Open Shift & Sign In to POS'
                  : role === 'manager'
                  ? 'Sign In as Store Manager'
                  : 'Sign In to Admin Console'}
              </span>
              <span style={{ display: 'inline-block', width: 0, height: 0, borderLeft: '4px solid currentColor', borderTop: '4px solid transparent', borderBottom: '4px solid transparent', marginLeft: '2px' }} aria-hidden="true" />
            </button>
          </form>

          <div className="mt-6 border-t border-[#E9E4E0] pt-4 text-center text-[11px] text-[#6B6361] flex items-center justify-center gap-1.5">
            <span className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true">
              ✓
            </span>
            <span>
              All POS transactions, cash drawer openings, and discounts are recorded under your Cashier ID.
            </span>
          </div>

          <div className="mt-4 text-center text-xs text-[#6B6361]">
            Shopping as a VIP member?{' '}
            <Link to="/login/customer" className="font-semibold text-[#B84A39] hover:underline">
              Customer Sign In &rarr;
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};
