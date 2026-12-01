import React, { useEffect, useMemo, useState } from 'react';
import {
  Receipt,
  Wallet,
  CreditCard,
  TrendingUp,
  Printer,
  Mail,
  RotateCcw,
  Lock,
} from 'lucide-react';
import { StaffLayout } from '../components/StaffLayout';
import { ManagerPinModal } from '../components/ManagerPinModal';
import { useBrms } from '../context/BrmsContext';
import { formatPHP, formatTimePHT } from '../utils/format';

export const ReceiptsShiftPage: React.FC = () => {
  const { session, orders, shifts, apiPost, addToast, globalSearch, lastPaidOrder } = useBrms();

  const [recentId, setRecentId] = useState<string | null>(null);
  useEffect(() => {
    if (!lastPaidOrder) return undefined;
    setRecentId(lastPaidOrder.id);
    const t = setTimeout(() => setRecentId(null), 6000);
    return () => clearTimeout(t);
  }, [lastPaidOrder]);

  const [tenderFilter, setTenderFilter] = useState<'All' | 'Cash' | 'Digital' | 'Card'>('All');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id || '');
  const [page, setPage] = useState(1);
  const [showVoidPin, setShowVoidPin] = useState(false);
  const [showCloseShift, setShowCloseShift] = useState(false);
  const [countedCash, setCountedCash] = useState('');
  const [varianceNote, setVarianceNote] = useState('');
  const [managerPin, setManagerPin] = useState('');

  const activeShift = shifts.find((s) => s.status === 'Open') || shifts[0];
  const openingFloat = activeShift?.openingFloat ?? 5000;

  const paidOrders = orders.filter((o) => o.status === 'Paid');
  const cashSales = paidOrders.reduce((s, o) => {
    if (o.paymentMethod === 'Cash') return s + o.totalDue;
    if (o.paymentMethod === 'Split' && o.splitDetails) {
      const cashPart = o.splitDetails.find((d) => d.method === 'Cash')?.amount || 0;
      return s + cashPart;
    }
    return s;
  }, 0);
  const digitalCardSales = paidOrders.reduce((s, o) => {
    if (o.paymentMethod !== 'Cash' && o.paymentMethod !== 'Split') return s + o.totalDue;
    if (o.paymentMethod === 'Split' && o.splitDetails) {
      const nonCash = o.splitDetails
        .filter((d) => d.method !== 'Cash')
        .reduce((acc, d) => acc + d.amount, 0);
      return s + nonCash;
    }
    return s;
  }, 0);
  const grossShiftSales = paidOrders.reduce((s, o) => s + o.totalDue, 0);
  const expectedDrawerCash = openingFloat + cashSales;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key.toLowerCase() === 'p' && tag !== 'INPUT' && tag !== 'TEXTAREA' && !showCloseShift && !showVoidPin) {
        e.preventDefault();
        window.print();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCloseShift, showVoidPin]);

  const filteredOrders = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchTender =
        tenderFilter === 'All' ||
        (tenderFilter === 'Cash' && o.paymentMethod === 'Cash') ||
        (tenderFilter === 'Digital' && (o.paymentMethod === 'GCash' || o.paymentMethod === 'Maya')) ||
        (tenderFilter === 'Card' && o.paymentMethod === 'Card');
      const matchQuery =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.items.some((i) => i.sku.toLowerCase().includes(q));
      return matchTender && matchQuery;
    });
  }, [orders, tenderFilter, globalSearch]);

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const pagedOrders = filteredOrders.slice((page - 1) * pageSize, page * pageSize);

  const selectedOrder =
    orders.find((o) => o.id === selectedOrderId) || pagedOrders[0] || orders[0] || null;

  const handleReprint = async () => {
    if (!selectedOrder) return;
    await apiPost(`/api/orders/${selectedOrder.id}/reprint`, {
      actorName: session?.user.fullName,
      actorRole: session?.user.roleLabel,
    });
    addToast('success', `Reprint logged for ${selectedOrder.id}.`);
    window.print();
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShift) return;
    try {
      await apiPost(`/api/shifts/${activeShift.id}/close`, {
        countedCash: Number(countedCash),
        varianceNote,
        managerPin,
      });
      addToast('success', `Shift ${activeShift.id} closed & reconciled.`);
      setShowCloseShift(false);
    } catch (err: any) {
      addToast('error', err?.message || 'Unable to close shift.');
    }
  };

  return (
    <StaffLayout breadcrumb="Cashier Ledger • Today's Receipts & Shift">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-serif-display text-2xl font-bold text-[#1F1D1D]">
              Today's Receipts &amp; Shift
            </h1>
            <span className="rounded-full bg-[#FBE3DF] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#B94A3B]">
              LIVE LEDGER
            </span>
          </div>
          <p className="mt-1 text-xs text-[#6B6361]">
            Review completed receipts, payment breakdowns, and cash drawer reconciliation for{' '}
            {activeShift?.id || 'Shift #412'}.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E9E4E0] bg-white px-4 py-2 text-xs font-semibold text-[#1F1D1D] hover:bg-[#FAF8F6]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Shift Summary [P]</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCountedCash(String(expectedDrawerCash));
              setShowCloseShift(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B94A3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9B3223]"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Close &amp; Reconcile Shift</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6361]">
              COMPLETED ORDERS
            </span>
            <span className="rounded-lg bg-[#F3F1EF] p-1.5 text-[#6B6361]">
              <Receipt className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">
            {orders.length} Receipts
          </div>
          <div className="mt-1 text-xs text-[#6B6361]">
            {paidOrders.length} Paid • {orders.length - paidOrders.length} Void/Parked
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6361]">
              CASH IN DRAWER
            </span>
            <span className="rounded-lg bg-[#F3F1EF] p-1.5 text-[#6B6361]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono-code text-2xl font-bold text-[#1F1D1D]">
            {formatPHP(expectedDrawerCash)}
          </div>
          <div className="mt-1 text-xs text-[#6B6361]">
            {formatPHP(openingFloat)} Float + {formatPHP(cashSales)} Cash
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6361]">
              GCASH / MAYA &amp; CARD
            </span>
            <span className="rounded-lg bg-[#F3F1EF] p-1.5 text-[#6B6361]">
              <CreditCard className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono-code text-2xl font-bold text-[#1F1D1D]">
            {formatPHP(digitalCardSales)}
          </div>
          <div className="mt-1 text-xs text-[#10B981]">Settled Digitally</div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6361]">
              GROSS SHIFT SALES
            </span>
            <span className="rounded-lg bg-[#FBE3DF] p-1.5 text-[#B94A3B]">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono-code text-2xl font-bold text-[#1F1D1D]">
            {formatPHP(grossShiftSales)}
          </div>
          <div className="mt-1 text-xs text-[#6B6361]">Includes 12% Output VAT • PHP (₱)</div>
        </div>
      </div>

      {/* Main Split: Receipts Table + Live Receipt Inspection */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {(
              [
                { id: 'All', label: `All Receipts (${orders.length})` },
                {
                  id: 'Cash',
                  label: `Cash (${orders.filter((o) => o.paymentMethod === 'Cash').length})`,
                },
                {
                  id: 'Digital',
                  label: `Digital / Maya (${
                    orders.filter((o) => o.paymentMethod === 'GCash' || o.paymentMethod === 'Maya')
                      .length
                  })`,
                },
                {
                  id: 'Card',
                  label: `Card (${orders.filter((o) => o.paymentMethod === 'Card').length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setTenderFilter(tab.id);
                  setPage(1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tenderFilter === tab.id
                    ? 'bg-[#1F1D1D] text-white'
                    : 'bg-[#F3F1EF] text-[#6B6361] hover:text-[#1F1D1D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E9E4E0] text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
                  <th className="py-2.5 pr-3">RECEIPT ID</th>
                  <th className="py-2.5 px-3">TIME</th>
                  <th className="py-2.5 px-3">CUSTOMER</th>
                  <th className="py-2.5 px-3">METHOD</th>
                  <th className="py-2.5 pl-3 text-right">TOTAL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F1EF]">
                {pagedOrders.map((o) => {
                  const isSelected = selectedOrder?.id === o.id;
                  return (
                    <tr
                      key={o.id}
                      onClick={() => setSelectedOrderId(o.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#FBE3DF]/50' : 'hover:bg-[#FAF8F6]'
                      }`}
                    >
                      <td className="py-3 pr-3 font-mono-code font-semibold text-[#1F1D1D]">
                        #{o.id}
                        {o.status === 'Voided' && (
                          <span className="ml-1.5 rounded bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] text-[#DC2626]">
                            VOID
                          </span>
                        )}
                        {recentId === o.id && (
                          <span className="ml-1.5 inline-flex items-center gap-1 rounded-full bg-[#10B981]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#059669]">
                            <span className="relative flex h-1.5 w-1.5">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75 motion-reduce:animate-none" />
                              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                            </span>
                            Recent
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-[#6B6361]">{formatTimePHT(o.createdAt)}</td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-[#1F1D1D]">{o.customerName}</div>
                        <div className="text-[11px] text-[#B94A3B]">{o.customerTier}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="rounded-md bg-[#F3F1EF] px-2 py-0.5 font-medium text-[#1F1D1D]">
                          {o.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right font-mono-code font-bold text-[#1F1D1D]">
                        {formatPHP(o.totalDue)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-[#6B6361]">
            <span>
              Showing {pagedOrders.length} of {filteredOrders.length} receipts
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-[#E9E4E0] px-2.5 py-1 disabled:opacity-40"
              >
                Previous
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-[#E9E4E0] px-2.5 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* Right: Live Receipt Inspection */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs space-y-4">
          {selectedOrder ? (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
                    LIVE RECEIPT INSPECTION
                  </span>
                  <div className="font-mono-code text-lg font-bold text-[#1F1D1D]">
                    #{selectedOrder.id}
                  </div>
                </div>
                <span className="rounded-full bg-[#FBE3DF] px-3 py-1 text-xs font-semibold text-[#B94A3B]">
                  {selectedOrder.status === 'Voided'
                    ? 'Voided'
                    : `Verified ${selectedOrder.paymentMethod}`}
                </span>
              </div>

              {/* BIR Thermal Receipt Preview */}
              <div className="print-receipt rounded-xl bg-[#FAF8F6] border border-[#E9E4E0] p-5 font-mono-code text-xs space-y-3">
                <div className="text-center border-b border-dashed border-[#D8D2CD] pb-3">
                  <div className="text-sm font-bold tracking-wide text-[#1F1D1D]">
                    CHIC &amp; CHIMES BOUTIQUE
                  </div>
                  <div className="text-[11px] text-[#6B6361]">
                    Green Hills Shopping Centre, San Juan City
                  </div>
                  <div className="text-[10px] text-[#6B6361]">
                    VAT Reg TIN: 402-991-884-000 • BIR CAS #0921
                  </div>
                  <div className="mt-2 inline-block rounded bg-[#FBE3DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#B94A3B]">
                    Customer: {selectedOrder.customerName} [{selectedOrder.customerTier}]
                  </div>
                </div>

                <div className="space-y-2 border-b border-dashed border-[#D8D2CD] pb-3">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[#1F1D1D]">{item.productName}</div>
                        <div className="text-[10px] text-[#6B6361]">
                          SKU: {item.sku} (Qty: {item.qty})
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{formatPHP(item.lineTotal)}</div>
                        <div className="text-[10px] text-[#6B6361]">
                          @ {formatPHP(item.unitPrice)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-1 text-[11px] border-b border-dashed border-[#D8D2CD] pb-3">
                  <div className="flex justify-between">
                    <span>Gross Subtotal</span>
                    <span>{formatPHP(selectedOrder.grossSubtotal)}</span>
                  </div>
                  {selectedOrder.discountAmount > 0 && (
                    <div className="flex justify-between text-[#B94A3B]">
                      <span>{selectedOrder.discountLabel || 'Discount'}</span>
                      <span>-{formatPHP(selectedOrder.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#6B6361]">
                    <span>Net Sales (VAT Exclusive)</span>
                    <span>{formatPHP(selectedOrder.netSalesExVat)}</span>
                  </div>
                  <div className="flex justify-between text-[#6B6361]">
                    <span>12% Output VAT</span>
                    <span>{formatPHP(selectedOrder.outputVat)}</span>
                  </div>
                </div>

                <div className="flex justify-between items-center text-sm font-bold text-[#1F1D1D]">
                  <span>TOTAL DUE</span>
                  <span className="text-[#B94A3B]">{formatPHP(selectedOrder.totalDue)}</span>
                </div>

                <div className="space-y-1 text-[11px] text-[#6B6361]">
                  <div className="flex justify-between">
                    <span>Tendered ({selectedOrder.paymentMethod})</span>
                    <span>{formatPHP(selectedOrder.tenderedAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Change Due</span>
                    <span className="text-[#B94A3B]">{formatPHP(selectedOrder.changeDue)}</span>
                  </div>
                </div>

                <div className="pt-2 text-center text-[10px] text-[#6B6361]">
                  Official Receipt valid for claims and warranty.
                  <br />
                  Thank you for shopping at Chic &amp; Chimes!
                </div>
              </div>

              <div className="no-print grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleReprint}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#B94A3B] py-2.5 text-xs font-semibold text-white hover:bg-[#9B3223]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Reprint Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    addToast(
                      'success',
                      `E-Receipt ${selectedOrder.receiptNumber} queued for ${selectedOrder.customerName}.`
                    )
                  }
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#E9E4E0] py-2.5 text-xs font-semibold text-[#1F1D1D] hover:bg-[#FAF8F6]"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Email E-Receipt</span>
                </button>
              </div>

              {selectedOrder.status === 'Paid' && (
                <button
                  type="button"
                  onClick={() => setShowVoidPin(true)}
                  className="no-print w-full flex items-center justify-center gap-2 rounded-xl border border-[#FEE2E2] bg-[#FAF8F6] py-2 text-xs font-semibold text-[#B94A3B] hover:bg-[#FEE2E2]/50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Request Void / Refund Approval (Requires Manager PIN)</span>
                </button>
              )}
            </>
          ) : (
            <div className="py-12 text-center text-xs text-[#6B6361]">
              Select a receipt from the ledger to inspect.
            </div>
          )}
        </div>
      </div>

      {/* Void PIN Modal */}
      <ManagerPinModal
        open={showVoidPin}
        title="Approve Void / Refund"
        description={`Voiding ${selectedOrder?.id || ''} (${formatPHP(
          selectedOrder?.totalDue || 0
        )}) will return all items to stock and reverse the drawer ledger.`}
        onClose={() => setShowVoidPin(false)}
        onVerify={async (pin) => {
          if (!selectedOrder) return false;
          try {
            await apiPost(`/api/orders/${selectedOrder.id}/void`, {
              managerPin: pin,
              reason: 'Customer return / cashier void request',
              actorName: session?.user.fullName,
            });
            addToast('success', `Order ${selectedOrder.id} voided and stock restored.`);
            return true;
          } catch {
            return false;
          }
        }}
      />

      {/* Close Shift Modal */}
      {showCloseShift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#E9E4E0]">
            <h3 className="font-serif-display text-lg font-bold text-[#1F1D1D]">
              Close &amp; Reconcile Shift ({activeShift?.id})
            </h3>
            <p className="mt-1 text-xs text-[#6B6361]">
              Count physical cash in Drawer #01 and compare against expected cash.
            </p>
            <form onSubmit={handleCloseShift} className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between rounded-xl bg-[#FAF8F6] p-3 border border-[#E9E4E0]">
                <span className="text-[#6B6361]">Expected Drawer Cash:</span>
                <span className="font-mono-code font-bold text-[#1F1D1D]">
                  {formatPHP(expectedDrawerCash)}
                </span>
              </div>
              <div>
                <label className="block font-medium mb-1">Counted Cash (₱)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={countedCash}
                  onChange={(e) => setCountedCash(e.target.value)}
                  className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 font-mono-code text-sm outline-none"
                />
              </div>
              {Math.abs(Number(countedCash) - expectedDrawerCash) > 0.01 && (
                <>
                  <div className="rounded-xl bg-[#FEF3C7] px-3 py-2 text-[#92400E] font-medium">
                    Variance: {formatPHP(Number(countedCash) - expectedDrawerCash)} — Manager PIN
                    required.
                  </div>
                  <input
                    type="text"
                    placeholder="Variance explanation note..."
                    value={varianceNote}
                    onChange={(e) => setVarianceNote(e.target.value)}
                    className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                  />
                  <input
                    type="password"
                    maxLength={4}
                    placeholder="4-Digit Manager PIN"
                    value={managerPin}
                    onChange={(e) => setManagerPin(e.target.value)}
                    className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 font-mono-code outline-none"
                  />
                </>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCloseShift(false)}
                  className="rounded-xl border border-[#E9E4E0] px-4 py-2 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#B94A3B] px-5 py-2 font-semibold text-white hover:bg-[#9B3223]"
                >
                  Confirm Close Shift
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StaffLayout>
  );
};
