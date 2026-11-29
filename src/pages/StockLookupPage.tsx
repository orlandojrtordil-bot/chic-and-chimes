import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowLeft,
  Zap,
  PlusCircle,
  Info,
  MapPin,
  Clock,
  X,
} from 'lucide-react';
import { StaffLayout } from '../components/StaffLayout';
import { useBrms } from '../context/BrmsContext';
import { formatPHP, getStockStatus } from '../utils/format';

export const StockLookupPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    session,
    products,
    holds,
    customers,
    loadHoldToCart,
    addToCart,
    apiPost,
    addToast,
    globalSearch,
  } = useBrms();

  const [category, setCategory] = useState('All Items');
  const [query, setQuery] = useState('');
  const [showCreateHold, setShowCreateHold] = useState(false);
  const [holdCustomerId, setHoldCustomerId] = useState(customers[0]?.id || 'CUST-01');
  const [holdSku, setHoldSku] = useState(products[0]?.sku || 'CC-CLO-041');
  const [holdQty, setHoldQty] = useState(1);
  const [holdRack, setHoldRack] = useState('Fitting Rack VIP-01');

  const activeQuery = (query || globalSearch).trim().toLowerCase();

  const activeHolds = holds.filter((h) =>
    ['Confirmed Hold', 'Ready for Pickup', 'New Request'].includes(h.status)
  );

  const categories = useMemo(() => {
    const counts: Record<string, number> = { 'All Items': products.length };
    for (const p of products) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return Object.entries(counts);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = category === 'All Items' || p.category === category;
      const matchQ =
        !activeQuery ||
        p.sku.toLowerCase().includes(activeQuery) ||
        p.name.toLowerCase().includes(activeQuery) ||
        p.rackLocation.toLowerCase().includes(activeQuery);
      return matchCat && matchQ;
    });
  }, [products, category, activeQuery]);

  const handleCreateHold = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiPost('/api/holds', {
        customerId: holdCustomerId,
        sku: holdSku,
        qty: holdQty,
        rackLocation: holdRack,
        actorName: session?.user.fullName,
      });
      addToast('success', '24-hour customer hold created and stock locked.');
      setShowCreateHold(false);
    } catch (err: any) {
      addToast('error', err?.message || 'Unable to create hold.');
    }
  };

  return (
    <StaffLayout breadcrumb="Green Hills Flagship • Stock & Customer Holds">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-serif-display text-2xl font-bold text-[#1F1D1D]">
              Stock &amp; Inquiry Lookup
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FBE3DF] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#B94A3B]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B94A3B]" />
              REAL-TIME SYNC
            </span>
          </div>
          <p className="mt-1 text-xs text-[#6B6361]">
            Check real-time boutique stock availability, rack locations, and load active customer
            holds directly into POS checkout.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white border border-[#E9E4E0] px-3.5 py-2 text-xs">
            <span className="block text-[10px] font-semibold uppercase text-[#6B6361]">
              TOTAL SKUS
            </span>
            <span className="font-bold text-[#1F1D1D]">{products.length} Items</span>
          </div>
          <div className="rounded-xl bg-white border border-[#E9E4E0] px-3.5 py-2 text-xs">
            <span className="block text-[10px] font-semibold uppercase text-[#6B6361]">
              HOLDS ACTIVE
            </span>
            <span className="font-bold text-[#B94A3B]">{activeHolds.length} Reserved</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/pos')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#FAF8F6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to POS [F1]</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Search + Stock Table */}
        <div className="lg:col-span-8 space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B6361]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search SKU (e.g. CC-BAG-023), item title, or rack location..."
              className="w-full rounded-xl bg-white border border-[#E9E4E0] pl-10 pr-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-[#B94A3B]/30"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map(([cat, count]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  category === cat
                    ? 'bg-[#B94A3B] text-white'
                    : 'bg-white border border-[#E9E4E0] text-[#6B6361] hover:text-[#1F1D1D]'
                }`}
              >
                {cat} <span className="opacity-75 ml-1">{count}</span>
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-white border border-[#E9E4E0] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F6] border-b border-[#E9E4E0] text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
                  <tr>
                    <th className="py-3 px-4">ITEM &amp; SKU</th>
                    <th className="py-3 px-3">CATEGORY</th>
                    <th className="py-3 px-3">BOUTIQUE RACK / LOCATION</th>
                    <th className="py-3 px-3">STOCK LEVEL</th>
                    <th className="py-3 px-4 text-right">PRICE &amp; ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F1EF]">
                  {filteredProducts.map((p) => {
                    const available = Math.max(0, p.stock - (p.reserved || 0));
                    const st = getStockStatus(available, p.parLevel);
                    return (
                      <tr key={p.sku} className="hover:bg-[#FAF8F6]">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              className="h-10 w-10 rounded-lg object-cover bg-[#F3F1EF]"
                            />
                            <div>
                              <div className="font-semibold text-[#1F1D1D]">{p.name}</div>
                              <div className="font-mono-code text-[11px] text-[#6B6361]">
                                {p.sku}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="rounded-md bg-[#F3F1EF] px-2 py-0.5 font-medium text-[#6B6361]">
                            {p.category}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-[#1F1D1D]">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[#6B6361] shrink-0" />
                            <span>{p.rackLocation}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              st.tone === 'green'
                                ? 'bg-[#ECFDF5] text-[#10B981]'
                                : st.tone === 'amber'
                                ? 'bg-[#FEF3C7] text-[#D97706]'
                                : 'bg-[#FEE2E2] text-[#DC2626]'
                            }`}
                          >
                            {available} available
                            {p.reserved > 0 ? ` (${p.reserved} held)` : ''}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <span className="font-mono-code font-bold text-[#1F1D1D]">
                              {formatPHP(p.retailPrice)}
                            </span>
                            <button
                              type="button"
                              disabled={available <= 0}
                              onClick={() => {
                                addToCart(p.sku);
                                navigate('/pos');
                              }}
                              className="rounded-lg bg-[#F3F1EF] px-2.5 py-1 font-semibold text-[#1F1D1D] hover:bg-[#B94A3B] hover:text-white disabled:opacity-40"
                            >
                              + POS
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Active Customer Holds */}
        <div className="lg:col-span-4 rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-lg font-bold text-[#1F1D1D]">
              Active Customer Holds
            </h2>
            <span className="rounded-full bg-[#FBE3DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#B94A3B]">
              {activeHolds.length} Active Holds
            </span>
          </div>
          <p className="text-xs text-[#6B6361]">
            Items reserved via phone, Instagram DM, or VIP concierge request.
          </p>

          <div className="space-y-3">
            {activeHolds.map((h) => {
              const msLeft = Math.max(0, new Date(h.expiresAt).getTime() - Date.now());
              const hrsLeft = Math.floor(msLeft / 3600000);
              const minsLeft = Math.floor((msLeft % 3600000) / 60000);
              return (
                <div
                  key={h.id}
                  className="rounded-xl border border-[#E9E4E0] bg-[#FAF8F6] p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-semibold text-[#1F1D1D]">
                          {h.customerName}
                        </span>
                        <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#92400E] uppercase">
                          {h.customerTier}
                        </span>
                      </div>
                      <div className="font-mono-code text-[11px] text-[#6B6361]">{h.id}</div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FBE3DF] px-2 py-0.5 text-[10px] font-semibold text-[#B94A3B]">
                      <Clock className="h-3 w-3" />
                      {hrsLeft}h {minsLeft}m
                    </span>
                  </div>

                  <div className="rounded-lg bg-white p-2.5 border border-[#E9E4E0] flex items-center justify-between text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#1F1D1D] truncate">{h.productName}</div>
                      <div className="font-mono-code text-[11px] text-[#6B6361]">
                        {h.sku} • Qty: {h.qty}
                      </div>
                    </div>
                    <span className="font-mono-code font-bold text-[#1F1D1D]">
                      {formatPHP(h.unitPrice * h.qty)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#6B6361]">
                    <span>{h.rackLocation}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiPost(`/api/holds/${h.id}/cancel`);
                        addToast('info', `Hold ${h.id} released back to public stock.`);
                      }}
                      className="text-[#DC2626] hover:underline font-medium"
                    >
                      Release
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      loadHoldToCart(h);
                      navigate('/pos');
                    }}
                    className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#B94A3B] py-2 text-xs font-semibold text-white hover:bg-[#9B3223]"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>Send to POS Cart</span>
                  </button>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowCreateHold(true)}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#E9E4E0] bg-white py-2.5 text-xs font-semibold text-[#1F1D1D] hover:bg-[#FAF8F6]"
          >
            <PlusCircle className="h-4 w-4 text-[#B94A3B]" />
            <span>Create New Hold / Customer Reservation</span>
          </button>

          <div className="flex items-start gap-2 rounded-xl bg-[#F3F1EF] p-3 text-[11px] text-[#6B6361]">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#6B6361]" />
            <span>
              Reserved items are automatically released to stock after 24 hours per Boutique RMS
              Policy. Floor staff are alerted 30 minutes before release.
            </span>
          </div>
        </div>
      </div>

      {/* Create Hold Modal */}
      {showCreateHold && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#E9E4E0]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif-display text-lg font-bold text-[#1F1D1D]">
                Create 24-Hour Customer Hold
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateHold(false)}
                className="rounded-lg p-1 hover:bg-[#F3F1EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateHold} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Customer</label>
                <select
                  value={holdCustomerId}
                  onChange={(e) => setHoldCustomerId(e.target.value)}
                  className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.tier})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Boutique Item (SKU)</label>
                <select
                  value={holdSku}
                  onChange={(e) => setHoldSku(e.target.value)}
                  className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                >
                  {products
                    .filter((p) => p.stock - (p.reserved || 0) > 0)
                    .map((p) => (
                      <option key={p.sku} value={p.sku}>
                        {p.sku} — {p.name} ({p.stock - (p.reserved || 0)} avail)
                      </option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Quantity</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={holdQty}
                    onChange={(e) => setHoldQty(Number(e.target.value))}
                    className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Holding Rack / Shelf</label>
                  <input
                    type="text"
                    value={holdRack}
                    onChange={(e) => setHoldRack(e.target.value)}
                    className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateHold(false)}
                  className="rounded-xl border border-[#E9E4E0] px-4 py-2 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#B94A3B] px-5 py-2 font-semibold text-white hover:bg-[#9B3223]"
                >
                  Lock Stock &amp; Create Hold
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StaffLayout>
  );
};
