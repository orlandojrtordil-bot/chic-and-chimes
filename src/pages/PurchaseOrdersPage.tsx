import React, { useMemo, useState } from 'react';
import {
  Truck,
  Wallet,
  AlertTriangle,
  Plus,
  Download,
  Building2,
  Send,
  Minus,
  PackageCheck,
} from 'lucide-react';
import { StaffLayout } from '../components/StaffLayout';
import { ManagerPinModal } from '../components/ManagerPinModal';
import { useBrms } from '../context/BrmsContext';
import { downloadCSV, formatPHP } from '../utils/format';
import { PurchaseOrder } from '../types/brms';

export const PurchaseOrdersPage: React.FC = () => {
  const { session, purchaseOrders, products, suppliers, apiPost, verifyManagerPin, addToast } =
    useBrms();

  const [statusFilter, setStatusFilter] = useState('All POs');
  const [search, setSearch] = useState('');
  const [receivingPo, setReceivingPo] = useState<PurchaseOrder | null>(null);
  const [receiveCounts, setReceiveCounts] = useState<Record<string, number>>({});
  const [showPinModal, setShowPinModal] = useState(false);
  const [pendingPoPayload, setPendingPoPayload] = useState<any>(null);

  // Auto-reorder quick builder state
  const lowStockSkus = useMemo(
    () => products.filter((p) => p.stock < p.parLevel).slice(0, 4),
    [products]
  );
  const [reorderQtys, setReorderQtys] = useState<Record<string, number>>({});

  const getQty = (sku: string, par: number, stock: number) =>
    reorderQtys[sku] ?? Math.max(4, par - stock + 2);

  const estimatedAutoTotal = lowStockSkus.reduce(
    (s, p) => s + getQty(p.sku, p.parLevel, p.stock) * p.unitCost,
    0
  );

  const pendingDeliveries = purchaseOrders.filter((p) =>
    ['In Transit', 'Sent to Supplier', 'Pending Confirmation', 'Partially Received'].includes(
      p.status
    )
  ).length;
  const monthlySpend = purchaseOrders.reduce((s, p) => s + p.totalCost, 0);

  const filteredPOs = purchaseOrders.filter((po) => {
    const matchStatus =
      statusFilter === 'All POs' ||
      (statusFilter === 'Draft' && po.status === 'Draft') ||
      (statusFilter === 'Sent' && po.status === 'Sent to Supplier') ||
      (statusFilter === 'In Transit' && po.status === 'In Transit');
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      po.id.toLowerCase().includes(q) ||
      po.supplierName.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const submitAutoPo = async (asDraft: boolean, pin?: string) => {
    if (!lowStockSkus.length) return;
    const firstSup = lowStockSkus[0].supplierId;
    const payload = {
      supplierId: firstSup,
      items: lowStockSkus.map((p) => ({
        sku: p.sku,
        productName: p.name,
        orderedQty: getQty(p.sku, p.parLevel, p.stock),
        unitCost: p.unitCost,
      })),
      status: asDraft ? 'Draft' : 'Sent to Supplier',
      managerPin: pin,
      actorName: session?.user.fullName,
    };

    if (!asDraft && estimatedAutoTotal > 25000 && !pin) {
      setPendingPoPayload(payload);
      setShowPinModal(true);
      return;
    }

    try {
      await apiPost('/api/purchase-orders', payload);
      addToast(
        'success',
        asDraft ? 'Saved auto-reorder batch as Draft PO.' : 'Purchase Order generated & sent to supplier.'
      );
    } catch (err: any) {
      addToast('error', err?.message || 'Unable to create Purchase Order.');
    }
  };

  const handleReceiveConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivingPo) return;
    try {
      await apiPost(`/api/purchase-orders/${receivingPo.id}/receive`, {
        receivedItems: receiveCounts,
        actorName: session?.user.fullName,
      });
      addToast('success', `Delivery received for ${receivingPo.id} — inventory updated.`);
      setReceivingPo(null);
    } catch (err: any) {
      addToast('error', err?.message || 'Failed to receive PO.');
    }
  };

  return (
    <StaffLayout breadcrumb="Purchasing & Vendor Replenishment">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#B94A3B]">
            • PURCHASING &amp; VENDOR REPLENISHMENT • AUTO-SYNC WITH GREEN HILLS STOCKROOM
          </span>
          <h1 className="font-serif-display text-2xl font-bold text-[#1F1D1D]">
            Supplier Purchase Orders
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              downloadCSV(
                'chic-and-chimes-purchase-orders.csv',
                ['PO Number', 'Supplier', 'Status', 'Total Cost', 'Expected Delivery'],
                purchaseOrders.map((p) => [
                  p.id,
                  p.supplierName,
                  p.status,
                  p.totalCost,
                  p.expectedDelivery,
                ])
              );
              addToast('success', 'Purchase orders exported.');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#FAF8F6]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Orders</span>
          </button>
          <button
            type="button"
            onClick={() => addToast('info', `${suppliers.length} verified boutique suppliers active.`)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#FAF8F6]"
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Vendor Directory</span>
          </button>
          <button
            type="button"
            onClick={() => submitAutoPo(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B94A3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9B3223]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Purchase Order</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-white border border-[#E9E4E0] p-3.5">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search PO number (e.g. PO-2026-089) or supplier..."
          className="flex-1 min-w-[220px] rounded-xl bg-[#F3F1EF] px-3.5 py-2 text-xs outline-none"
        />
        <div className="flex flex-wrap gap-1.5">
          {['All POs', 'Draft', 'Sent', 'In Transit'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setStatusFilter(t)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                statusFilter === t
                  ? 'bg-[#1F1D1D] text-white'
                  : 'bg-[#F3F1EF] text-[#6B6361] hover:text-[#1F1D1D]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              PENDING DELIVERIES
            </span>
            <span className="rounded-lg bg-[#F3F1EF] p-1.5 text-[#6B6361]">
              <Truck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">{pendingDeliveries} POs</div>
          <div className="mt-1 text-xs text-[#10B981]">Active incoming shipments</div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              MONTHLY RESTOCK SPEND
            </span>
            <span className="rounded-lg bg-[#F3F1EF] p-1.5 text-[#6B6361]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono-code text-2xl font-bold text-[#1F1D1D]">
            {formatPHP(monthlySpend)}
          </div>
          <div className="mt-1 text-xs text-[#10B981]">{pendingDeliveries} shipments in flight</div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#B94A3B]">
              AUTO-REORDER SUGGESTIONS
            </span>
            <span className="rounded-lg bg-[#FBE3DF] p-1.5 text-[#B94A3B]">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">
            {lowStockSkus.length} Low-Stock SKUs
          </div>
          <div className="mt-1 text-xs text-[#B94A3B]">Par thresholds reached • Needs PO</div>
        </div>
      </div>

      {/* Main Split: Active POs + Auto-Reorder Quick Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#1F1D1D]">
              Active Purchase Orders{' '}
              <span className="text-xs font-normal text-[#6B6361]">
                Showing {filteredPOs.length} orders
              </span>
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E9E4E0] text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
                  <th className="py-2.5 pr-3">PO NUMBER &amp; DATE</th>
                  <th className="py-2.5 px-3">SUPPLIER</th>
                  <th className="py-2.5 px-3">ITEMS</th>
                  <th className="py-2.5 px-3">TOTAL COST</th>
                  <th className="py-2.5 px-3">EXPECTED DELIVERY</th>
                  <th className="py-2.5 px-3">STATUS</th>
                  <th className="py-2.5 pl-3 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F1EF]">
                {filteredPOs.map((po) => (
                  <tr key={po.id} className="hover:bg-[#FAF8F6]">
                    <td className="py-3 pr-3">
                      <div className="font-mono-code font-bold text-[#1F1D1D]">{po.id}</div>
                      <div className="text-[11px] text-[#6B6361]">{po.createdAt}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#1F1D1D]">{po.supplierName}</div>
                      <div className="text-[11px] text-[#6B6361]">{po.supplierCategory}</div>
                    </td>
                    <td className="py-3 px-3">
                      {po.items.reduce((s, i) => s + i.orderedQty, 0)} units ({po.items.length} SKU)
                    </td>
                    <td className="py-3 px-3 font-mono-code font-bold text-[#1F1D1D]">
                      {formatPHP(po.totalCost)}
                    </td>
                    <td className="py-3 px-3 text-[#6B6361]">{po.expectedDelivery}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          po.status === 'Received'
                            ? 'bg-[#ECFDF5] text-[#10B981]'
                            : po.status === 'In Transit'
                            ? 'bg-[#DBEAFE] text-[#2563EB]'
                            : po.status === 'Partially Received'
                            ? 'bg-[#EDE9FE] text-[#7C3AED]'
                            : 'bg-[#F3F1EF] text-[#6B6361]'
                        }`}
                      >
                        {po.status}
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-right">
                      {po.status !== 'Received' && po.status !== 'Cancelled' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setReceivingPo(po);
                            const init: Record<string, number> = {};
                            po.items.forEach((i) => {
                              init[i.sku] = i.orderedQty - i.receivedQty;
                            });
                            setReceiveCounts(init);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#B94A3B] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#9B3223]"
                        >
                          <PackageCheck className="h-3.5 w-3.5" />
                          <span>Receive</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="rounded-lg border border-[#E9E4E0] px-3 py-1 text-[11px] font-semibold hover:bg-[#F3F1EF]"
                        >
                          Print PO
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Auto-Reorder Quick Builder */}
        <div className="lg:col-span-4 rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1F1D1D]">Auto-Reorder Quick Builder</h2>
            <span className="rounded-full bg-[#FBE3DF] px-2.5 py-0.5 text-[10px] font-bold text-[#B94A3B]">
              {lowStockSkus.length} Low
            </span>
          </div>
          <p className="text-xs text-[#6B6361]">
            Flagged from live POS &amp; stockroom threshold triggers.
          </p>

          <div className="space-y-3">
            {lowStockSkus.map((p) => {
              const qty = getQty(p.sku, p.parLevel, p.stock);
              return (
                <div
                  key={p.sku}
                  className="rounded-xl border border-[#E9E4E0] bg-[#FAF8F6] p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="h-10 w-10 rounded-lg object-cover bg-white shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#1F1D1D] truncate">
                          {p.name}
                        </div>
                        <div className="font-mono-code text-[10px] text-[#6B6361]">
                          {p.sku} • {p.supplierName}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-bold text-[#DC2626]">
                      Stock: {p.stock} (Par: {p.parLevel})
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#6B6361]">Reorder:</span>
                      <button
                        type="button"
                        onClick={() =>
                          setReorderQtys((prev) => ({
                            ...prev,
                            [p.sku]: Math.max(1, qty - 1),
                          }))
                        }
                        className="h-6 w-6 flex items-center justify-center rounded bg-white border border-[#E9E4E0]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center font-mono-code font-bold">{qty}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setReorderQtys((prev) => ({ ...prev, [p.sku]: qty + 1 }))
                        }
                        className="h-6 w-6 flex items-center justify-center rounded bg-white border border-[#E9E4E0]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="font-mono-code font-bold text-[#1F1D1D]">
                      {formatPHP(qty * p.unitCost)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl bg-[#FAF8F6] border border-[#E9E4E0] p-3.5 text-xs space-y-1.5">
            <div className="flex justify-between text-[#6B6361]">
              <span>Destination</span>
              <span className="font-semibold text-[#1F1D1D]">Green Hills Stockroom A-04</span>
            </div>
            <div className="flex justify-between items-center pt-1">
              <span className="font-semibold text-[#6B6361]">ESTIMATED PO TOTAL</span>
              <span className="font-mono-code text-lg font-bold text-[#1F1D1D]">
                {formatPHP(estimatedAutoTotal)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => submitAutoPo(false)}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#B94A3B] py-2.5 text-xs font-semibold text-white hover:bg-[#9B3223]"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Generate &amp; Send PO</span>
          </button>
          <button
            type="button"
            onClick={() => submitAutoPo(true)}
            className="w-full text-center text-xs font-semibold text-[#6B6361] hover:text-[#1F1D1D]"
          >
            Save as Draft Batch
          </button>
        </div>
      </div>

      {/* Receive PO Modal */}
      {receivingPo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#E9E4E0]">
            <h3 className="font-serif-display text-lg font-bold">
              Receive Delivery — {receivingPo.id}
            </h3>
            <p className="mt-1 text-xs text-[#6B6361]">
              Supplier: {receivingPo.supplierName}. Enter received quantities to update stockroom
              inventory.
            </p>
            <form onSubmit={handleReceiveConfirm} className="mt-4 space-y-3 text-xs">
              {receivingPo.items.map((item) => {
                const remaining = item.orderedQty - item.receivedQty;
                return (
                  <div
                    key={item.sku}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF8F6] p-3 border border-[#E9E4E0]"
                  >
                    <div>
                      <div className="font-semibold text-[#1F1D1D]">{item.productName}</div>
                      <div className="font-mono-code text-[11px] text-[#6B6361]">
                        {item.sku} • Remaining: {remaining}
                      </div>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={remaining}
                      value={receiveCounts[item.sku] ?? remaining}
                      onChange={(e) =>
                        setReceiveCounts((prev) => ({
                          ...prev,
                          [item.sku]: Number(e.target.value),
                        }))
                      }
                      className="w-20 rounded-xl bg-white border border-[#E9E4E0] px-2.5 py-1.5 text-center font-mono-code font-bold outline-none"
                    />
                  </div>
                );
              })}
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setReceivingPo(null)}
                  className="rounded-xl border border-[#E9E4E0] px-4 py-2 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#B94A3B] px-5 py-2 font-semibold text-white hover:bg-[#9B3223]"
                >
                  Confirm &amp; Stock In
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ManagerPinModal
        open={showPinModal}
        title="Approve High-Value Purchase Order"
        description={`This PO total (${formatPHP(
          estimatedAutoTotal
        )}) exceeds ₱25,000.00. Enter Manager PIN to authorize dispatch.`}
        onClose={() => {
          setShowPinModal(false);
          setPendingPoPayload(null);
        }}
        onVerify={async (pin) => {
          const ok = await verifyManagerPin(pin);
          if (ok && pendingPoPayload) {
            await apiPost('/api/purchase-orders', { ...pendingPoPayload, managerPin: pin });
            addToast('success', 'Purchase Order authorized and sent to supplier.');
          }
          return ok;
        }}
      />
    </StaffLayout>
  );
};
