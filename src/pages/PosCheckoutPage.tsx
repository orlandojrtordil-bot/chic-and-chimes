import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  PauseCircle,
  Barcode,
  Plus,
  Minus,
  Trash2,
  Banknote,
  Smartphone,
  CreditCard,
  Printer,
  XCircle,
  UserCheck,
  Percent,
  Split,
} from 'lucide-react';
import { StaffLayout } from '../components/StaffLayout';
import { ProductImage } from '../components/ui';
import { ManagerPinModal } from '../components/ManagerPinModal';
import { useBrms } from '../context/BrmsContext';
import type { CartItem } from '../types/brms';
import { computeVatBreakdown, formatPHP, getStockStatus } from '../utils/format';

const CATEGORIES = [
  'All Items',
  'Dresses & Apparel',
  'Handbags',
  'Footwear',
  'Fragrances',
  'Accessories',
  'Home & Decor',
];

export const PosCheckoutPage: React.FC = () => {
  const {
    session,
    products,
    customers,
    orders,
    policies,
    setCart,
    cart,
    selectedCustomerId,
    activeHoldId,
    setSelectedCustomerId,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    loadOrderToCart,
    apiPost,
    verifyManagerPin,
    addToast,
    globalSearch,
    nextReceiptSeq,
    scanReady,
    armScanner,
    disarmScanner,
    lastPaidOrder,
    setLastPaidOrder,
  } = useBrms();

  const navigate = useNavigate();

  const [category, setCategory] = useState('All Items');
  const [localSearch, setLocalSearch] = useState('');
  const [tenderMethod, setTenderMethod] = useState<'Cash' | 'GCash/Maya' | 'Card' | 'Split'>('Cash');
  const [cashTendered, setCashTendered] = useState<string>('');
  const [splitCash, setSplitCash] = useState<string>('');
  const [manualDiscountPct, setManualDiscountPct] = useState<number>(0);
  const [pendingDiscountPct, setPendingDiscountPct] = useState<number | null>(null);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastRemoved, setLastRemoved] = useState<CartItem | null>(null);
  const [undoTimer, setUndoTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [recentVisible, setRecentVisible] = useState(false);

  // Arm scanner: focus the search input and auto-disarm after a short window.
  useEffect(() => {
    if (!scanReady) return undefined;
    searchInputRef.current?.focus();
    const t = setTimeout(() => disarmScanner(), 8000);
    return () => clearTimeout(t);
  }, [scanReady, disarmScanner]);

  // Reveal the animated "Just Paid" marker for a few seconds after a sale.
  useEffect(() => {
    if (!lastPaidOrder) return undefined;
    setRecentVisible(true);
    const t = setTimeout(() => setRecentVisible(false), 6000);
    return () => clearTimeout(t);
  }, [lastPaidOrder]);

  const activeQuery = (localSearch || globalSearch).trim().toLowerCase();

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.isArchived) return false;
      const matchCat = category === 'All Items' || p.category === category;
      const matchSearch =
        !activeQuery ||
        p.sku.toLowerCase().includes(activeQuery) ||
        p.name.toLowerCase().includes(activeQuery) ||
        p.category.toLowerCase().includes(activeQuery);
      return matchCat && matchSearch;
    });
  }, [products, category, activeQuery]);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || null;
  const vipRate = selectedCustomer ? selectedCustomer.discountRate : 0;
  const effectiveDiscountRate = Math.max(vipRate, manualDiscountPct / 100);

  const grossSubtotal = cart.reduce((s, i) => s + i.qty * i.unitPrice, 0);
  const discountAmount = Number((grossSubtotal * effectiveDiscountRate).toFixed(2));
  const totalDue = Number(Math.max(0, grossSubtotal - discountAmount).toFixed(2));
  const { net: netSalesExVat, vat: outputVat } = computeVatBreakdown(totalDue);

  const numericCash = Number(cashTendered) || totalDue;
  const changeDue = tenderMethod === 'Cash' ? Math.max(0, numericCash - totalDue) : 0;

  const todayPaidOrders = orders.filter((o) => o.status === 'Paid');
  const todaySalesTotal = todayPaidOrders.reduce((s, o) => s + o.totalDue, 0);
  const parkedOrders = orders.filter((o) => o.status === 'Parked');

  const quickCashOptions = useMemo(() => {
    if (totalDue <= 0) return [1000, 2000, 5000];
    const next1000 = Math.ceil(totalDue / 1000) * 1000;
    const next5000 = Math.ceil(totalDue / 5000) * 5000;
    return Array.from(new Set([totalDue, next1000, Math.max(next5000, next1000 + 3000)]));
  }, [totalDue]);

  const handleApplyDiscount = (pct: number) => {
    if (pct > 15 && policies.requireManagerPinOver15) {
      setPendingDiscountPct(pct);
      setShowPinModal(true);
    } else {
      setManualDiscountPct(pct);
    }
  };

  const handleCompleteSale = async (asParked = false) => {
    if (!cart.length) {
      addToast('error', 'Add at least one item to the cart first.');
      return;
    }
    if (!asParked && tenderMethod === 'Cash' && cashTendered && Number(cashTendered) < totalDue) {
      addToast('error', 'Cash tendered is less than Total Due.');
      return;
    }
    setSubmitting(true);
    try {
      const methodLabel =
        tenderMethod === 'GCash/Maya' ? 'GCash' : tenderMethod === 'Split' ? 'Split' : tenderMethod;
      const res = await apiPost('/api/orders', {
        branchId: session?.user.branchId || 'BR-01',
        terminalId: session?.user.terminalId || 'TERM-01',
        shiftId: session?.shiftId || 'SHF-412',
        cashierId: session?.user.id,
        cashierName: session?.user.fullName,
        customerId: selectedCustomerId,
        items: cart,
        manualDiscountPercent: manualDiscountPct,
        paymentMethod: methodLabel,
        splitDetails:
          tenderMethod === 'Split'
            ? [
                { method: 'Cash', amount: Number(splitCash || 0) },
                { method: 'Card', amount: Math.max(0, totalDue - Number(splitCash || 0)) },
              ]
            : undefined,
        tenderedAmount: tenderMethod === 'Cash' ? numericCash : totalDue,
        status: asParked ? 'Parked' : 'Paid',
        holdId: activeHoldId,
      });

      clearCart();
      setCashTendered('');
      setManualDiscountPct(0);
      if (!asParked && res.order?.id) {
        setLastPaidOrder({ id: res.order.id, at: Date.now() });
      }
      addToast(
        'success',
        asParked
          ? 'Cart parked. Resume anytime from Parked Tickets.'
          : `Sale ${res.order?.id || ''} completed — Receipt ready.`
      );
    } catch (err: any) {
      addToast('error', err?.message || 'Unable to complete transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === 'F4') {
        e.preventDefault();
        handleCompleteSale(true);
      } else if (e.key === 'Escape') {
        clearCart();
        setManualDiscountPct(0);
        setCashTendered('');
      } else if (
        e.key === 'Enter' &&
        tag !== 'INPUT' &&
        tag !== 'TEXTAREA' &&
        tag !== 'SELECT' &&
        !showCustomerModal &&
        !showPinModal &&
        !submitting
      ) {
        if (cart.length > 0) {
          e.preventDefault();
          handleCompleteSale(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <StaffLayout breadcrumb="PHP (₱) Store Ledger • POS & Checkout">
      {/* Sub-header telemetry bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/95 p-3.5 border border-border-warm shadow-xs">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F1EF] px-3 py-1 text-xs font-medium text-[#1F1D1D]">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            {session?.user.terminalId || 'Terminal 01'} • Online
          </span>
          <div className="relative w-64 sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6B6361]" />
            <input
              ref={searchInputRef}
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                const code = localSearch.trim().toLowerCase();
                if (!code) return;
                const exact = products.find((p) => p.sku.toLowerCase() === code);
                if (exact) {
                  e.preventDefault();
                  addToCart(exact.sku);
                  setLocalSearch('');
                  disarmScanner();
                  addToast('success', `${exact.name} added to cart.`);
                }
              }}
              placeholder="Scan barcode or search SKU..."
              className={`w-full rounded-xl bg-[#F3F1EF] pl-9 py-1.5 text-xs text-[#1F1D1D] outline-none transition-shadow ${
                scanReady
                  ? 'pr-20 ring-2 ring-[#B94A3B] ring-offset-1'
                  : 'pr-3 focus:ring-2 focus:ring-[#B94A3B]/30'
              }`}
            />
            {scanReady && (
              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-[#B94A3B] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white animate-pulse motion-reduce:animate-none">
                Scan Ready
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/receipts')}
            className="rounded-xl border border-[#E9E4E0] bg-[#FAF8F6] px-3 py-1.5 text-xs hover:bg-[#F3F1EF] text-left"
            aria-label="Open Today's Receipts"
          >
            <span className="text-[#6B6361] font-medium">TODAY'S SALES: </span>
            <span className="font-mono-code font-bold text-[#1F1D1D]">
              {formatPHP(todaySalesTotal)}
            </span>
            <span className="text-[#6B6361]"> • {todayPaidOrders.length} Orders</span>
          </button>
          <button
            type="button"
            onClick={() => handleCompleteSale(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] bg-white px-3 py-1.5 text-xs font-medium hover:bg-[#FAF8F6]"
          >
            <PauseCircle className="h-3.5 w-3.5 text-[#6B6361]" />
            <span>Hold Order [F4]</span>
          </button>
          <button
            type="button"
            onClick={() => searchInputRef.current?.focus()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] bg-white px-3 py-1.5 text-xs font-medium hover:bg-[#FAF8F6]"
          >
            <Barcode className="h-3.5 w-3.5 text-[#6B6361]" />
            <span>Scan Barcode</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Category Pills + Product Grid */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                  category === cat
                    ? 'bg-[#B94A3B] text-white shadow-xs'
                    : 'bg-white border border-[#E9E4E0] text-[#6B6361] hover:text-[#1F1D1D]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {parkedOrders.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-brand-tint/60 border border-brand-primary/20 px-3.5 py-2 text-xs">
              <span className="font-semibold text-[#B94A3B]">Parked Carts:</span>
              {parkedOrders.map((po) => (
                <button
                  key={po.id}
                  type="button"
                  onClick={() => loadOrderToCart(po)}
                  className="rounded-lg bg-white px-2.5 py-1 font-mono-code font-medium text-[#1F1D1D] border border-[#E9E4E0] hover:border-[#B94A3B]"
                >
                  {po.id} ({formatPHP(po.totalDue)})
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredProducts.map((p) => {
              const available = Math.max(0, p.stock - (p.reserved || 0));
              const status = getStockStatus(available, p.parLevel);
              return (
                <div
                  key={p.sku}
                  className="rounded-2xl bg-white border border-[#E9E4E0] p-3 shadow-xs flex flex-col justify-between hover:border-[#B94A3B]/40 transition-colors"
                >
                  <div>
                    <div className="relative h-40 w-full overflow-hidden rounded-xl bg-[#F3F1EF]">
                      <ProductImage
                        product={p}
                        className="h-full w-full object-cover"
                      />
                      <span
                        className={`absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-xs ${
                          status.tone === 'green'
                            ? 'bg-white/95 text-[#10B981]'
                            : status.tone === 'amber'
                            ? 'bg-white/95 text-[#D97706]'
                            : 'bg-[#FEE2E2] text-[#DC2626]'
                        }`}
                      >
                        {available > 0 ? `${available} in stock` : 'Out of stock'}
                      </span>
                    </div>
                    <div className="mt-3">
                      <div className="font-mono-code text-[11px] text-[#6B6361]">{p.sku}</div>
                      <h3 className="mt-0.5 text-sm font-semibold text-[#1F1D1D] line-clamp-1">
                        {p.name}
                      </h3>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-[#F3F1EF]">
                    <span className="font-mono-code text-base font-bold text-[#1F1D1D]">
                      {formatPHP(p.retailPrice)}
                    </span>
                    <button
                      type="button"
                      disabled={available <= 0}
                      onClick={() => addToCart(p.sku)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E9E4E0] bg-[#FAF8F6] px-3 py-1.5 text-xs font-semibold text-[#1F1D1D] hover:bg-[#B94A3B] hover:text-white hover:border-[#B94A3B] disabled:opacity-40 transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Active Ticket & Checkout */}
        <div className="lg:col-span-5 xl:col-span-4 rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs space-y-4 sticky top-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6361]">
                ACTIVE TICKET
              </span>
              <div className="font-mono-code text-sm font-bold text-[#1F1D1D]">
                #ORD-2026-{String(nextReceiptSeq).padStart(4, '0')}
              </div>
            </div>
            <span className="rounded-full bg-[#FBE3DF] px-3 py-1 text-xs font-semibold text-[#B94A3B]">
              Active Cart ({cart.reduce((s, i) => s + i.qty, 0)} items)
            </span>
          </div>

          {recentVisible && lastPaidOrder && (
            <div className="flex items-center gap-2 rounded-xl border border-[#10B981]/40 bg-[#ECFDF5] px-3 py-2 text-xs">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#10B981]" />
              </span>
              <span className="font-semibold text-[#059669]">Just Paid</span>
              <span className="font-mono-code text-[#1F1D1D]">{lastPaidOrder.id}</span>
              <span className="ml-auto font-mono-code font-semibold text-[#B94A3B]">
                {formatPHP(
                  orders.find((o) => o.id === lastPaidOrder.id)?.totalDue || 0,
                )}
              </span>
            </div>
          )}

          {/* Customer VIP Card */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF8F6] border border-[#E9E4E0] p-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FBE3DF] text-[#B94A3B]">
                <UserCheck className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-semibold text-[#1F1D1D] truncate">
                    {selectedCustomer ? selectedCustomer.fullName : 'Walk-in Guest'}
                  </span>
                  {selectedCustomer && selectedCustomer.discountRate > 0 && (
                    <span className="rounded bg-[#B94A3B] px-1.5 py-0.5 text-[10px] font-bold text-white uppercase">
                      {selectedCustomer.tier} -{Math.round(selectedCustomer.discountRate * 100)}%
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#6B6361] truncate">
                  {selectedCustomer ? selectedCustomer.mobile : 'No VIP member attached'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {selectedCustomer ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCustomerId(null);
                    setManualDiscountPct(0);
                    addToast('info', 'Customer removed from cart.');
                  }}
                  className="text-[10px] font-semibold text-[#DC2626] hover:underline shrink-0"
                  aria-label="Remove customer"
                >
                  Remove
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setShowCustomerModal(true)}
                className="text-xs font-semibold text-[#B94A3B] hover:underline shrink-0"
              >
                Change
              </button>
            </div>
          </div>

          {/* Cart Items */}
          <div className="max-h-60 overflow-y-auto divide-y divide-[#F3F1EF]">
            {cart.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#6B6361]">
                Cart is empty. Click <span className="font-semibold">+ Add</span> on any item or
                scan a barcode.
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.sku} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#1F1D1D] truncate">{item.name}</div>
                    <div className="font-mono-code text-[11px] text-[#6B6361]">
                      {item.sku} • {formatPHP(item.unitPrice)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.sku, -1)}
                      className="h-6 w-6 flex items-center justify-center rounded-lg bg-[#F3F1EF] text-[#1F1D1D] hover:bg-[#E9E4E0]"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center font-mono-code text-xs font-semibold">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.sku, 1)}
                      className="h-6 w-6 flex items-center justify-center rounded-lg bg-[#F3F1EF] text-[#1F1D1D] hover:bg-[#E9E4E0]"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="w-20 text-right font-mono-code text-xs font-bold text-[#1F1D1D]">
                    {formatPHP(item.qty * item.unitPrice)}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const removed = cart.find((i) => i.sku === item.sku);
                      if (removed) {
                        if (undoTimer) clearTimeout(undoTimer);
                        setLastRemoved(removed);
                        removeFromCart(item.sku);
                        addToast('info', `${item.name} removed. Undo?`);
                        setUndoTimer(setTimeout(() => setLastRemoved(null), 5000));
                      }
                    }}
                    className="p-1 text-[#9A918E] hover:text-[#DC2626]"
                    aria-label={`Remove ${item.name} from cart`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  {lastRemoved && lastRemoved.sku === item.sku && (
                    <button
                      type="button"
                      onClick={() => {
                        if (undoTimer) clearTimeout(undoTimer);
                        setCart((prev: CartItem[]) => [...prev, lastRemoved]);
                        setLastRemoved(null);
                        addToast('success', `${lastRemoved.name} restored to cart.`);
                      }}
                      className="text-[10px] text-[#10B981] font-medium underline hover:text-[#059669]"
                    >
                      Undo
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Manual Discount */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[11px] font-medium text-[#6B6361] flex items-center gap-1">
              <Percent className="h-3 w-3" /> Manual Discount (%)
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {[0, 5, 10, 20].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => handleApplyDiscount(pct)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                    manualDiscountPct === pct
                      ? 'bg-[#B94A3B] text-white'
                      : 'bg-[#F3F1EF] text-[#6B6361] hover:text-[#1F1D1D]'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          {/* Tender Method */}
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6361] mb-2">
              TENDER METHOD
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'Cash', label: 'Cash', icon: Banknote },
                  { id: 'GCash/Maya', label: 'GCash', icon: Smartphone },
                  { id: 'Card', label: 'Card', icon: CreditCard },
                  { id: 'Split', label: 'Split', icon: Split },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTenderMethod(m.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-semibold transition-colors ${
                      tenderMethod === m.id
                        ? 'border-[#B94A3B] bg-[#FBE3DF] text-[#B94A3B]'
                        : 'border-[#E9E4E0] bg-white text-[#6B6361] hover:text-[#1F1D1D]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {tenderMethod === 'Cash' && (
              <div className="mt-2.5 space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  {quickCashOptions.map((amt, idx) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCashTendered(String(amt))}
                      className="rounded-lg bg-[#F3F1EF] py-1.5 font-mono-code text-[11px] font-semibold text-[#1F1D1D] hover:bg-[#E9E4E0]"
                    >
                      {idx === 0 ? `Exact ${formatPHP(amt)}` : formatPHP(amt)}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={cashTendered}
                    onChange={(e) => setCashTendered(e.target.value)}
                    placeholder={`Tendered (default ${formatPHP(totalDue)})`}
                    className="min-w-0 w-full rounded-xl bg-[#F3F1EF] px-3 py-1.5 font-mono-code text-xs outline-none"
                  />
                  <span className="shrink-0 font-mono-code text-xs font-semibold text-[#10B981]">
                    Change: {formatPHP(changeDue)}
                  </span>
                </div>
              </div>
            )}

            {tenderMethod === 'Split' && (
              <div className="mt-2.5 flex items-center gap-2 text-xs">
                <input
                  type="number"
                  value={splitCash}
                  onChange={(e) => setSplitCash(e.target.value)}
                  placeholder="Cash portion (₱)"
                  className="w-1/2 rounded-xl bg-[#F3F1EF] px-3 py-1.5 font-mono-code text-xs outline-none"
                />
                <span className="text-[#6B6361] font-mono-code">
                  Card: {formatPHP(Math.max(0, totalDue - Number(splitCash || 0)))}
                </span>
              </div>
            )}
          </div>

          {/* VAT Breakdown & Total Due */}
          <div className="rounded-xl bg-[#FAF8F6] border border-[#E9E4E0] p-3.5 space-y-1.5 text-xs">
            <div className="flex justify-between text-[#6B6361]">
              <span>Gross Subtotal</span>
              <span className="font-mono-code text-[#1F1D1D]">{formatPHP(grossSubtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#B94A3B] font-medium">
                <span>
                  Discount ({Math.round(effectiveDiscountRate * 100)}%)
                </span>
                <span className="font-mono-code">-{formatPHP(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#6B6361]">
              <span>Net Sales (VAT Exclusive)</span>
              <span className="font-mono-code">{formatPHP(netSalesExVat)}</span>
            </div>
            <div className="flex justify-between text-[#6B6361]">
              <span>12% Output VAT (BIR Compliant)</span>
              <span className="font-mono-code">{formatPHP(outputVat)}</span>
            </div>
            <div className="flex items-center justify-between border-t border-[#E9E4E0] pt-2 mt-1">
              <span className="text-sm font-bold text-[#1F1D1D]">Total Due</span>
              <span className="font-mono-code text-xl font-bold text-[#B94A3B]">
                {formatPHP(totalDue)}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting || cart.length === 0}
            onClick={() => handleCompleteSale(false)}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#B94A3B] py-3 text-sm font-semibold text-white hover:bg-[#9B3223] disabled:opacity-50 transition-colors"
          >
            <Printer className="h-4 w-4" />
            <span>{submitting ? 'Processing...' : 'Complete Sale & Print Receipt [Enter]'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleCompleteSale(true)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E9E4E0] py-2 text-xs font-medium text-[#1F1D1D] hover:bg-[#FAF8F6]"
            >
              <PauseCircle className="h-3.5 w-3.5" />
              <span>Park / Hold Cart [F4]</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (cart.length === 0) return;
                if (
                  !window.confirm(
                    `Clear cart (${cart.reduce((s, i) => s + i.qty, 0)} items)? This cannot be undone.`
                  )
                )
                  return;
                clearCart();
                setManualDiscountPct(0);
                setLastRemoved(null);
                addToast('info', 'Cart cleared.');
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E9E4E0] py-2 text-xs font-medium text-[#1F1D1D] hover:bg-[#FAF8F6]"
            >
              <XCircle className="h-3.5 w-3.5" />
              <span>Clear Cart [Esc]</span>
            </button>
          </div>
        </div>
      </div>

      {/* Customer Selector Modal */}
      {showCustomerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#E9E4E0]">
            <h3 className="font-serif-display text-lg font-bold text-[#1F1D1D]">
              Select VIP Member or Walk-in
            </h3>
            <div className="mt-4 space-y-2 max-h-72 overflow-y-auto">
              <button
                type="button"
                onClick={() => {
                  setSelectedCustomerId(null);
                  setShowCustomerModal(false);
                }}
                className="w-full text-left rounded-xl border border-[#E9E4E0] p-3 text-xs hover:bg-[#FAF8F6]"
              >
                <div className="font-semibold text-[#1F1D1D]">Walk-in Guest</div>
                <div className="text-[#6B6361]">Standard retail pricing</div>
              </button>
              {customers.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCustomerId(c.id);
                    setShowCustomerModal(false);
                  }}
                  className="w-full flex items-center justify-between rounded-xl border border-[#E9E4E0] p-3 text-xs hover:border-[#B94A3B]"
                >
                  <div className="text-left">
                    <div className="font-semibold text-[#1F1D1D]">{c.fullName}</div>
                    <div className="text-[#6B6361]">
                      {c.vipCode} • {c.mobile}
                    </div>
                  </div>
                  <span className="rounded-full bg-[#FBE3DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#B94A3B]">
                    {c.tier} ({Math.round(c.discountRate * 100)}%)
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setShowCustomerModal(false)}
                className="rounded-xl border border-[#E9E4E0] px-4 py-2 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ManagerPinModal
        open={showPinModal}
        title="Manager Override Required"
        description={`Applying a ${pendingDiscountPct ?? 0}% discount exceeds the 15% cashier limit. Enter Manager PIN to authorize.`}
        onClose={() => {
          setShowPinModal(false);
          setPendingDiscountPct(null);
        }}
        onVerify={async (pin) => {
          const ok = await verifyManagerPin(pin);
          if (ok && pendingDiscountPct !== null) {
            setManualDiscountPct(pendingDiscountPct);
            addToast('success', `Manager approved ${pendingDiscountPct}% manual discount.`);
          }
          return ok;
        }}
      />
    </StaffLayout>
  );
};
