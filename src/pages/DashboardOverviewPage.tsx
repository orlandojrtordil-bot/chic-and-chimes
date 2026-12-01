import {
  ArrowRight,
  Clock,
  Download,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Terminal,
  Wallet,
} from "lucide-react";
import React from "react";
import { useNavigate } from "react-router-dom";
import { StaffLayout } from "../components/StaffLayout";
import { useBrms } from "../context/BrmsContext";
import {
  downloadCSV,
  formatPHP,
  formatTimePHT,
  getStockStatus,
} from "../utils/format";

export const DashboardOverviewPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    session,
    orders,
    products,
    inquiries,
    holds,
    branches,
    apiPost,
    addToast,
  } = useBrms();

  const paidOrders = orders.filter((o) => o.status === "Paid");
  const todayRevenue = paidOrders.reduce((s, o) => s + o.totalDue, 0);
  const branchTarget =
    branches.find((b) => b.id === session?.user.branchId)?.dailyTarget || 60000;
  const targetPct = Math.min(
    100,
    Number(((todayRevenue / branchTarget) * 100).toFixed(1)),
  );

  const lowStockItems = products.filter(
    (p) => getStockStatus(p.stock, p.parLevel).tone !== "green",
  );
  const criticalCount = products.filter(
    (p) => p.stock > 0 && p.stock < 3,
  ).length;
  const activeHoldsCount = holds.filter((h) =>
    ["Confirmed Hold", "Ready for Pickup", "New Request"].includes(h.status),
  ).length;
  const pendingInqCount = inquiries.filter(
    (i) => i.status === "New Request",
  ).length;

  const avgBasket = paidOrders.length ? todayRevenue / paidOrders.length : 0;

  const inStockCount = products.filter((p) => p.stock > 0).length;
  const stockAccuracy = products.length
    ? Math.round((inStockCount / products.length) * 100)
    : 0;
  const marginValues = products.filter((p) => p.unitCost > 0);
  const avgMargin =
    marginValues.length > 0
      ? Number(
          (
            (marginValues.reduce(
              (s, p) => s + (p.retailPrice - p.unitCost) / p.unitCost,
              0,
            ) /
              marginValues.length) *
            100
          ).toFixed(1),
        )
      : 0;

  // Category breakdown from real orders
  const catTotals = new Map<string, number>();
  for (const o of paidOrders) {
    for (const item of o.items) {
      const prod = products.find((p) => p.sku === item.sku);
      const cat = prod?.category || "Boutique";
      catTotals.set(cat, (catTotals.get(cat) || 0) + item.lineTotal);
    }
  }
  const catList = Array.from(catTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const totalCatSales = catList.reduce((s, [, v]) => s + v, 0) || 1;

  // Hourly velocity bars computed from real paid orders (10A - 7P)
  const hourlySlots = Array.from({ length: 10 }, (_, i) => {
    const hour = 10 + i;
    const label =
      hour === 12 ? "12P" : hour > 12 ? `${hour - 12}P` : `${hour}A`;
    const val = paidOrders.reduce((s, o) => {
      const h = new Date(o.createdAt).getHours();
      return h === hour ? s + o.totalDue : s;
    }, 0);
    return { label, val, est: hour === 19 };
  });
  const maxHourly = Math.max(...hourlySlots.map((s) => s.val), 1000);
  const peakSlot = hourlySlots.reduce(
    (a, b) => (b.val > a.val ? b : a),
    hourlySlots[0],
  );

  const handleQuickPo = async (sku: string) => {
    const prod = products.find((p) => p.sku === sku);
    if (!prod) return;
    const qty = Math.max(4, prod.parLevel - prod.stock + 2);
    try {
      await apiPost("/api/purchase-orders", {
        supplierId: prod.supplierId,
        items: [
          {
            sku: prod.sku,
            productName: prod.name,
            orderedQty: qty,
            unitCost: prod.unitCost,
          },
        ],
        status: "Draft",
        actorName: session?.user.fullName,
      });
      addToast("success", `Draft Quick PO created for ${prod.name} (x${qty}).`);
      navigate("/purchase-orders");
    } catch (err: any) {
      addToast("error", err?.message || "Unable to create Quick PO.");
    }
  };

  const handleDownloadShiftReport = () => {
    downloadCSV(
      "chic-and-chimes-shift-report.csv",
      [
        "Order ID",
        "Time",
        "Customer",
        "Method",
        "Net Sales",
        "12% VAT",
        "Total Due",
      ],
      paidOrders.map((o) => [
        o.id,
        formatTimePHT(o.createdAt),
        o.customerName,
        o.paymentMethod,
        o.netSalesExVat,
        o.outputVat,
        o.totalDue,
      ]),
    );
    addToast("success", "Shift report CSV downloaded.");
  };

  return (
    <StaffLayout breadcrumb="Dashboard Overview">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl font-bold text-[#1F1D1D]">
            Good morning, {session?.user.fullName}
          </h1>
          <div className="mt-1 flex items-center gap-2 text-xs text-[#6B6361]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 font-medium text-[#10B981]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              {session?.user.branchName || "Green Hills Flagship"} • Online
            </span>
            <span>
              Operational pulse across boutique floor &amp; stockroom.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadShiftReport}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E9E4E0] bg-white px-4 py-2 text-xs font-semibold text-[#1F1D1D] hover:bg-[#FAF8F6]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Shift Report</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/pos")}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B94A3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9B3223]"
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>Open POS Terminal [F1]</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <button
          type="button"
          onClick={() => navigate("/reports")}
          className="text-left rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs hover:border-[#B94A3B]/40 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              TODAY'S GROSS REVENUE
            </span>
            <span className="rounded-lg bg-[#FBE3DF] p-1.5 text-[#B94A3B]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono-code text-2xl font-bold text-[#1F1D1D]">
            {formatPHP(todayRevenue)}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-[#6B6361]">
            <span className="text-[#10B981] font-medium">
              {paidOrders.length} paid today
            </span>
            <span>{paidOrders.length} orders</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#F3F1EF] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#B94A3B]"
              style={{ width: `${targetPct}%` }}
            />
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-[#6B6361]">
            <span>{targetPct}% of target</span>
            <span>Target {formatPHP(branchTarget)}</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate("/inventory")}
          className="text-left rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs hover:border-[#B94A3B]/40 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              STOCK ACCURACY RATE
            </span>
            <span className="rounded-lg bg-[#F3F1EF] p-1.5 text-[#6B6361]">
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">
            {stockAccuracy}%
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 font-semibold text-[#10B981]">
              Healthy Tier
            </span>
            <span className="text-[#6B6361]">
              {products.length} SKUs audited
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate("/inventory")}
          className="text-left rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs hover:border-[#B94A3B]/40 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              LOW-STOCK ALERTS
            </span>
            <span className="rounded-lg bg-[#FBE3DF] p-1.5 text-[#B94A3B]">
              <ShoppingCart className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">
            {lowStockItems.length} SKUs
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="rounded-full bg-[#FBE3DF] px-2.5 py-0.5 font-semibold text-[#B94A3B]">
              Reorder Required
            </span>
            <span className="text-[#6B6361]">
              {criticalCount} Critical (&lt; 3)
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate("/inquiries")}
          className="text-left rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs hover:border-[#B94A3B]/40 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              PENDING INQUIRIES &amp; HOLDS
            </span>
            <span className="rounded-lg bg-[#F3F1EF] p-1.5 text-[#6B6361]">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">
            {pendingInqCount + activeHoldsCount} Active
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="rounded-full bg-[#F3F1EF] px-2.5 py-0.5 font-semibold text-[#1F1D1D]">
              Action Needed
            </span>
            <span className="text-[#6B6361]">{activeHoldsCount} VIP Holds</span>
          </div>
        </button>
      </div>

      {/* Middle Row: Hourly Trend + Top Categories */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#1F1D1D]">
                Intraday Sales Velocity &amp; Hourly Trend
              </h2>
              <p className="text-xs text-[#6B6361]">
                Hourly register turnover compared with baseline daily target
                run-rate
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#6B6361]">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#B94A3B]" /> Actual
                (₱)
              </span>
              <span className="flex items-center gap-1">
                <span className="h-0.5 w-3 bg-[#1F1D1D]" /> Target Run-rate
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-xl bg-[#FAF8F6] p-3 border border-[#E9E4E0] mb-5 text-xs">
            <div>
              <div className="text-[10px] font-semibold uppercase text-[#6B6361]">
                PEAK WINDOW
              </div>
              <div className="mt-0.5 font-bold text-[#1F1D1D]">
                2:00 PM - 4:00 PM
              </div>
              <div className="text-[11px] text-[#B94A3B]">
                {formatPHP(peakSlot.val)} peak
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase text-[#6B6361]">
                AVG BASKET VALUE
              </div>
              <div className="mt-0.5 font-mono-code font-bold text-[#1F1D1D]">
                {formatPHP(avgBasket)}
              </div>
              <div className="text-[11px] text-[#10B981]">
                {paidOrders.length} orders today
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase text-[#6B6361]">
                FORECASTED DAILY CLOSE
              </div>
              <div className="mt-0.5 font-mono-code font-bold text-[#1F1D1D]">
                {formatPHP(todayRevenue)}
              </div>
              <div className="text-[11px] text-[#6B6361]">
                {targetPct}% target capture
              </div>
            </div>
          </div>

          <div className="h-44 flex items-end justify-between gap-2 pt-4 px-2">
            {hourlySlots.map((slot) => {
              const hPct = Math.round((slot.val / maxHourly) * 100);
              return (
                <div
                  key={slot.label}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                >
                  <div className="w-full flex items-end justify-center h-32">
                    <div
                      className={`w-full max-w-8 rounded-t-lg transition-all ${
                        slot.est
                          ? "border-2 border-dashed border-[#D8D2CD] bg-[#FAF8F6]"
                          : "bg-linear-to-t from-[#B94A3B] to-[#D97F72]"
                      }`}
                      style={{ height: `${hPct}%` }}
                      title={`${slot.label}: ${formatPHP(slot.val)}`}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-[#6B6361] whitespace-nowrap">
                    {slot.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-[#1F1D1D]">
              Top Categories
            </h2>
            <p className="text-xs text-[#6B6361] mb-4">
              Department breakdown by revenue &amp; contribution
            </p>
            <div className="space-y-4">
              {catList.map(([cat, amt]) => {
                const pct = Math.round((amt / totalCatSales) * 100);
                return (
                  <div key={cat} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#1F1D1D]">{cat}</span>
                      <span className="font-mono-code font-bold text-[#1F1D1D]">
                        {formatPHP(amt)}{" "}
                        <span className="text-[#6B6361] font-normal">
                          {pct}%
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#F3F1EF] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#B94A3B]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#E9E4E0] pt-3 text-xs">
            <span className="text-[#10B981] font-semibold">
              Avg Profit Margin: {avgMargin}%
            </span>
            <button
              type="button"
              onClick={() => navigate("/reports")}
              className="font-semibold text-[#B94A3B] hover:underline flex items-center gap-1"
            >
              <span>Full Merchandising Report</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent POS Transactions + Restock Watchlist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#1F1D1D]">
                Recent POS Transactions
              </h2>
              <p className="text-xs text-[#6B6361]">
                Verified receipts synchronized across terminals
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/receipts")}
              className="text-xs font-semibold text-[#B94A3B] hover:underline"
            >
              View Ledger &rarr;
            </button>
          </div>

          <div className="divide-y divide-[#F3F1EF]">
            {paidOrders.slice(0, 5).map((o) => (
              <div
                key={o.id}
                className="py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-code font-bold text-[#1F1D1D]">
                      {o.id}
                    </span>
                    <span className="text-[#6B6361]">
                      {formatTimePHT(o.createdAt)}
                    </span>
                    <span className="rounded bg-[#F3F1EF] px-1.5 py-0.5 text-[10px] font-semibold text-[#6B6361]">
                      {o.customerTier}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[#6B6361]">
                    {o.customerName} • {o.items[0]?.productName}
                    {o.items.length > 1 ? ` +${o.items.length - 1}` : ""}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono-code font-bold text-[#1F1D1D]">
                    {formatPHP(o.totalDue)}
                  </div>
                  <div className="text-[11px] text-[#10B981] font-medium">
                    • {o.paymentMethod}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#1F1D1D]">
                  Restock Alerts &amp; Watchlist
                </h2>
                <span className="rounded-full bg-[#FBE3DF] px-2 py-0.5 text-[10px] font-bold text-[#B94A3B]">
                  {lowStockItems.length} Alerts
                </span>
              </div>
              <p className="text-xs text-[#6B6361]">
                SKUs falling below safety par levels requiring immediate action
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/inventory")}
              className="text-xs font-semibold text-[#B94A3B] hover:underline"
            >
              Manage SKUs &rarr;
            </button>
          </div>

          <div className="space-y-3">
            {lowStockItems.slice(0, 4).map((p) => {
              const st = getStockStatus(p.stock, p.parLevel);
              return (
                <div
                  key={p.sku}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E9E4E0] bg-[#FAF8F6] p-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="h-10 w-10 rounded-lg object-cover bg-white shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1F1D1D] truncate">
                        {p.name}
                      </div>
                      <div className="font-mono-code text-[11px] text-[#B94A3B]">
                        {p.sku} • {p.stock} left (Par: {p.parLevel})
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        st.tone === "red"
                          ? "bg-[#FEE2E2] text-[#DC2626]"
                          : "bg-[#FEF3C7] text-[#D97706]"
                      }`}
                    >
                      {st.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQuickPo(p.sku)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#B94A3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#9B3223]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Quick PO</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </StaffLayout>
  );
};
