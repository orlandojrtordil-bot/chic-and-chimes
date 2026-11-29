import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  Send,
  MapPin,
  CheckCircle2,
  Bookmark,
  LogOut,
  LogIn,
} from 'lucide-react';
import { useBrms } from '../context/BrmsContext';
import { formatPHP } from '../utils/format';

const CATEGORIES = [
  'All Pieces',
  'Dresses & Apparel',
  'Handbags',
  'Footwear',
  'Fragrances',
  'Home & Decor',
];

export const OnlineCataloguePage: React.FC = () => {
  const navigate = useNavigate();
  const { session, products, holds, branches, apiPost, logout, addToast } = useBrms();

  const [category, setCategory] = useState('All Pieces');
  const [branchId, setBranchId] = useState(session?.user.branchId || 'BR-01');
  const [stylistMessage, setStylistMessage] = useState('');
  const [selectedInquirySku, setSelectedInquirySku] = useState(products[0]?.sku || 'CC-CLO-041');

  const isSignedInCustomer = session?.user.role === 'customer';
  const discountRate = session?.user.discountRate ?? 0.05;
  const activeBranch = branches.find((b) => b.id === branchId) || branches[0];

  const myHolds = useMemo(() => {
    if (!isSignedInCustomer) return [];
    return holds.filter(
      (h) =>
        h.customerId === session?.user.customerId &&
        ['Confirmed Hold', 'Ready for Pickup', 'New Request'].includes(h.status)
    );
  }, [holds, isSignedInCustomer, session]);

  const filteredProducts = useMemo(() => {
    return products.filter(
      (p) => !p.isArchived && (category === 'All Pieces' || p.category === category)
    );
  }, [products, category]);

  const handleReserve = async (sku: string) => {
    if (!isSignedInCustomer) {
      addToast('info', 'Please sign in as a VIP Member to reserve items for fitting.');
      navigate('/login/customer');
      return;
    }
    try {
      await apiPost('/api/holds', {
        customerId: session?.user.customerId,
        sku,
        qty: 1,
        rackLocation: 'Fitting Rack VIP-01',
      });
      addToast('success', 'Item reserved for 24h fitting at Green Hills Flagship!');
    } catch (err: any) {
      addToast('error', err?.message || 'Unable to reserve item.');
    }
  };

  const handleSendStylistInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stylistMessage.trim()) return;
    if (!isSignedInCustomer) {
      addToast('info', 'Sign in to message the boutique stylist.');
      navigate('/login/customer');
      return;
    }
    try {
      await apiPost('/api/inquiries', {
        customerId: session?.user.customerId,
        sku: selectedInquirySku,
        message: stylistMessage.trim(),
        channel: 'VIP Portal Concierge',
      });
      setStylistMessage('');
      addToast('success', 'Inquiry sent to Green Hills boutique concierge.');
    } catch (err: any) {
      addToast('error', err?.message || 'Failed to send inquiry.');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F6] text-[#1F1D1D]">
      {/* Top Navbar */}
      <header className="bg-white border-b border-[#E9E4E0] px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B94A3B] text-white font-serif-display font-bold">
            C&amp;C
          </div>
          <div>
            <div className="font-serif-display text-base font-bold text-[#1F1D1D]">
              Chic &amp; Chimes
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-[#6B6361]">
              ONLINE BOUTIQUE CATALOGUE
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          {isSignedInCustomer ? (
            <>
              <span className="rounded-full bg-[#FBE3DF] px-3 py-1 font-semibold text-[#B94A3B]">
                {session.user.fullName} • {session.user.vipTier} (-
                {Math.round(discountRate * 100)}%)
              </span>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/login/customer');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] px-3 py-1.5 font-semibold hover:bg-[#FAF8F6]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <Link
              to="/login/customer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#B94A3B] px-4 py-2 font-semibold text-white hover:bg-[#9B3223]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>VIP Member Sign In</span>
            </Link>
          )}
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-6 lg:p-12 space-y-6">
        {/* Hero Banner */}
        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#B94A3B]" />
              <h1 className="font-serif-display text-2xl font-bold text-[#1F1D1D]">
                Curated Pieces, Held for Your Fitting
              </h1>
            </div>
            <p className="mt-1 text-xs text-[#6B6361] max-w-2xl">
              Reserve any available boutique piece online for 24 hours and enjoy your automatic{' '}
              {Math.round(discountRate * 100)}% VIP privilege at in-store checkout.
            </p>
          </div>
          <div className="inline-flex items-center gap-3 rounded-xl bg-[#FAF8F6] border border-[#E9E4E0] px-4 py-2 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-[#1F1D1D]">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              Flagship Concierge Live
            </span>
            <span className="text-[#D8D2CD]">|</span>
            <span className="text-[#6B6361]">15m Response</span>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  category === cat
                    ? 'bg-[#B94A3B] text-white'
                    : 'bg-white border border-[#E9E4E0] text-[#6B6361] hover:text-[#1F1D1D]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#6B6361]">
            Displaying: <strong>{filteredProducts.length} Exclusive In-Store Items</strong>
          </span>
        </div>

        {/* Main Grid + Right Concierge Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredProducts.map((p) => {
              const available = Math.max(0, p.stock - (p.reserved || 0));
              const vipPrice = p.retailPrice * (1 - discountRate);
              const isHeldByMe = myHolds.some((h) => h.sku === p.sku);

              return (
                <div
                  key={p.sku}
                  className="rounded-2xl bg-white border border-[#E9E4E0] p-3.5 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-48 w-full overflow-hidden rounded-xl bg-[#F3F1EF]">
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                      <span
                        className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-white/95 ${
                          available > 3
                            ? 'text-[#10B981]'
                            : available > 0
                            ? 'text-[#D97706]'
                            : 'text-[#DC2626]'
                        }`}
                      >
                        • {available} in stock • {activeBranch?.shortName || 'Green Hills'}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[11px]">
                      <span className="font-mono-code text-[#6B6361]">SKU: {p.sku}</span>
                      <span className="text-[#6B6361]">{p.category}</span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[#1F1D1D]">{p.name}</h3>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="font-mono-code text-xs line-through text-[#9A918E]">
                        {formatPHP(p.retailPrice)}
                      </span>
                      <span className="font-mono-code text-sm font-bold text-[#B94A3B]">
                        VIP: {formatPHP(vipPrice)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={available <= 0 || isHeldByMe}
                    onClick={() => handleReserve(p.sku)}
                    className={`mt-3 w-full flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors ${
                      isHeldByMe
                        ? 'bg-[#FBE3DF] text-[#B94A3B]'
                        : 'bg-[#B94A3B] text-white hover:bg-[#9B3223] disabled:opacity-40'
                    }`}
                  >
                    {isHeldByMe ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Reserved (24h Hold)</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" />
                        <span>{available > 0 ? 'Reserve for Fitting' : 'Out of Stock'}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Right Panel: My Holds + Stylist Concierge + Branch Card */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#B94A3B]">
                    CUSTOMER VIP CONCIERGE
                  </span>
                  <h2 className="text-base font-bold text-[#1F1D1D]">
                    My Active 24h Boutique Holds
                  </h2>
                </div>
                <span className="rounded-full bg-[#FBE3DF] px-2.5 py-0.5 text-xs font-bold text-[#B94A3B]">
                  {myHolds.length}
                </span>
              </div>

              {myHolds.length === 0 ? (
                <div className="rounded-xl bg-[#FAF8F6] p-4 text-xs text-[#6B6361] text-center">
                  {isSignedInCustomer
                    ? 'You have no active 24h holds. Click "Reserve for Fitting" on any piece.'
                    : 'Sign in as a VIP member to view or create 24h fitting holds.'}
                </div>
              ) : (
                myHolds.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl border border-[#E9E4E0] bg-[#FAF8F6] p-3.5 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code font-semibold text-[#6B6361]">
                        ID: {h.id}
                      </span>
                      <span className="text-[#10B981] font-semibold">• {h.status}</span>
                    </div>
                    <div className="font-semibold text-sm text-[#1F1D1D]">{h.productName}</div>
                    <div className="text-[#6B6361]">
                      {activeBranch?.name} • {h.rackLocation}
                    </div>
                    <div className="flex justify-between pt-1">
                      <span>Held Amount Due:</span>
                      <span className="font-mono-code font-bold text-[#1F1D1D]">
                        {formatPHP(h.unitPrice * (1 - discountRate))}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#E9E4E0]">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiPost(`/api/holds/${h.id}/cancel`);
                          addToast('info', `Hold ${h.id} cancelled.`);
                        }}
                        className="text-[#6B6361] hover:text-[#DC2626] underline"
                      >
                        Cancel 24h Hold
                      </button>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#1F1D1D]">
                        <Clock className="h-3 w-3 text-[#B94A3B]" /> Digital Pass Active
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Stylist Chat */}
            <form
              onSubmit={handleSendStylistInquiry}
              className="rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs space-y-3"
            >
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
                  STYLIST &amp; BRANCH CONCIERGE
                </div>
                <div className="text-xs text-[#1F1D1D] font-medium">
                  Direct chat with {activeBranch?.shortName} associate Dianne S.
                </div>
              </div>
              <select
                value={selectedInquirySku}
                onChange={(e) => setSelectedInquirySku(e.target.value)}
                className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 text-xs outline-none"
              >
                {products.map((p) => (
                  <option key={p.sku} value={p.sku}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                value={stylistMessage}
                onChange={(e) => setStylistMessage(e.target.value)}
                placeholder="Ask the boutique stylist about sizing, pairing, or branch stock..."
                className="w-full rounded-xl bg-[#F3F1EF] p-3 text-xs outline-none resize-none"
              />
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#B94A3B] py-2.5 text-xs font-semibold text-white hover:bg-[#9B3223]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send Inquiry to Boutique</span>
              </button>
              <p className="text-[11px] text-[#6B6361]">
                Fitting rooms hold reserved garments up to 24 hours without upfront payment.
                Unclaimed holds return to public inventory automatically.
              </p>
            </form>

            {/* Branch Info Card */}
            <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FBE3DF] text-[#B94A3B]">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-semibold text-[#1F1D1D]">
                    {activeBranch?.name || 'Green Hills Flagship Room'}
                  </div>
                  <div className="text-[11px] text-[#6B6361]">Open 'til 9 PM</div>
                </div>
              </div>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="rounded-lg bg-[#F3F1EF] px-2 py-1 text-xs font-semibold text-[#B94A3B] outline-none"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.shortName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
