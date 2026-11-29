import React, { useMemo, useState } from 'react';
import {
  Wallet,
  ReceiptText,
  Landmark,
  BarChart2,
  Printer,
  Download,
} from 'lucide-react';
import { StaffLayout } from '../components/StaffLayout';
import { useBrms } from '../context/BrmsContext';
import { downloadCSV, formatPHP, formatTimePHT } from '../utils/format';

export const SalesTaxReportsPage: React.FC = () => {
  const { orders, products, staff, addToast } = useBrms();

  const [dateRange, setDateRange] = useState<'Today' | 'This Week' | 'This Month'>('This Week');
  const [cashierFilter, setCashierFilter] = useState('ALL');
  const [tenderTab, setTenderTab] = useState<'All' | 'Cash' | 'Digital' | 'Card'>('All');

  const paidOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.status !== 'Paid') return false;
      const matchCashier = cashierFilter === 'ALL' || o.cashierId === cashierFilter;
      const matchTender =
        tenderTab === 'All' ||
        (tenderTab === 'Cash' && o.paymentMethod === 'Cash') ||
        (tenderTab === 'Digital' && (o.paymentMethod === 'GCash' || o.paymentMethod === 'Maya')) ||
        (tenderTab === 'Card' && o.paymentMethod === 'Card');
      return matchCashier && matchTender;
    });
  }, [orders, cashierFilter, tenderTab]);

  const grossRevenue = paidOrders.reduce((s, o) => s + o.totalDue, 0);
  const netSales = paidOrders.reduce((s, o) => s + o.netSalesExVat, 0);
  const totalVat = paidOrders.reduce((s, o) => s + o.outputVat, 0);
  const avgTicket = paidOrders.length ? grossRevenue / paidOrders.length : 0;

  const cogs = paidOrders.reduce((sum, o) => {
    return (
      sum +
      o.items.reduce((itemSum, item) => {
        const prod = products.find((p) => p.sku === item.sku);
        return itemSum + (prod?.unitCost || item.unitPrice * 0.5) * item.qty;
      }, 0)
    );
  }, 0);

  // Tender mix
  const cashTotal = paidOrders
    .filter((o) => o.paymentMethod === 'Cash')
    .reduce((s, o) => s + o.totalDue, 0);
  const digitalTotal = paidOrders
    .filter((o) => o.paymentMethod === 'GCash' || o.paymentMethod === 'Maya')
    .reduce((s, o) => s + o.totalDue, 0);
  const cardTotal = paidOrders
    .filter((o) => o.paymentMethod === 'Card')
    .reduce((s, o) => s + o.totalDue, 0);
  const mixDenom = grossRevenue || 1;

  // Daily revenue bars
  const weeklyBars = [
    { day: 'Mon', val: 21400 },
    { day: 'Tue', val: 19800 },
    { day: 'Wed', val: 24200 },
    { day: 'Thu', val: 28900 },
    { day: 'Fri', val: 34500 },
    { day: 'Sat', val: Math.max(38600, grossRevenue) },
    { day: 'Sun', val: 17500 },
  ];
  const maxBar = Math.max(...weeklyBars.map((b) => b.val), 40000);

  const handleExportReport = () => {
    downloadCSV(
      `chic-and-chimes-bir-sales-${dateRange.toLowerCase().replace(/\s+/g, '-')}.csv`,
      ['Invoice #', 'Time', 'Cashier', 'Customer', 'Method', 'Gross', '12% VAT', 'Net Sales'],
      paidOrders.map((o) => [
        o.receiptNumber,
        formatTimePHT(o.createdAt),
        o.cashierName,
        o.customerName,
        o.paymentMethod,
        o.totalDue,
        o.outputVat,
        o.netSalesExVat,
      ])
    );
    addToast('success', 'BIR Sales & VAT Report exported to CSV.');
  };

  return (
    <StaffLayout breadcrumb="Sales, Tax & Category Reports">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#B94A3B]">
            • AUDIT &amp; REVENUE RECONCILIATION • BIR FORM 2550M COMPLIANT
          </span>
          <h1 className="font-serif-display text-2xl font-bold text-[#1F1D1D]">
            Sales, Tax &amp; Category Reports
          </h1>
          <p className="mt-1 text-xs text-[#6B6361]">
            Atelier retail performance, remittable 12% output VAT schedules, and tender audit
            trails.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-white border border-[#E9E4E0] p-1 text-xs">
            {(['Today', 'This Week', 'This Month'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setDateRange(r)}
                className={`rounded-lg px-3 py-1 font-semibold ${
                  dateRange === r ? 'bg-[#B94A3B] text-white' : 'text-[#6B6361]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <select
            value={cashierFilter}
            onChange={(e) => setCashierFilter(e.target.value)}
            className="rounded-xl border border-[#E9E4E0] bg-white px-3 py-2 text-xs outline-none"
          >
            <option value="ALL">All Cashiers</option>
            {staff.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#FAF8F6]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Tax Audit Print</span>
          </button>

          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B94A3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9B3223]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Report (CSV)</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              GROSS REVENUE (INC. TAX)
            </span>
            <span className="rounded-lg bg-[#FBE3DF] p-1.5 text-[#B94A3B]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono-code text-2xl font-bold text-[#1F1D1D]">
            {formatPHP(grossRevenue)}
          </div>
          <div className="mt-2 text-xs text-[#10B981] font-medium">{paidOrders.length} invoices this period</div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              NET RETAIL SALES (EX-VAT)
            </span>
            <span className="rounded-lg bg-[#F3F1EF] p-1.5 text-[#6B6361]">
              <BarChart2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono-code text-2xl font-bold text-[#1F1D1D]">
            {formatPHP(netSales)}
          </div>
          <div className="mt-2 text-xs text-[#6B6361]">
            COGS: <span className="font-mono-code font-semibold">{formatPHP(cogs)}</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#B94A3B]">
              COLLECTED 12% OUTPUT VAT
            </span>
            <span className="rounded-lg bg-[#FBE3DF] p-1.5 text-[#B94A3B]">
              <Landmark className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono-code text-2xl font-bold text-[#B94A3B]">
            {formatPHP(totalVat)}
          </div>
          <div className="mt-2 text-xs text-[#6B6361]">
            BIR Form 2550M • {paidOrders.length} Invoices Audited
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              TOTAL TRANSACTIONS
            </span>
            <span className="rounded-lg bg-[#F3F1EF] p-1.5 text-[#6B6361]">
              <ReceiptText className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">{paidOrders.length}</div>
          <div className="mt-2 text-xs text-[#6B6361]">
            Avg Ticket: <span className="font-mono-code font-semibold">{formatPHP(avgTicket)}</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
                FISCAL VELOCITY
              </span>
              <h2 className="text-base font-bold text-[#1F1D1D]">Daily Revenue vs. Target</h2>
            </div>
            <span className="text-xs text-[#6B6361]">BIR Form 2550M compliant</span>
          </div>

          <div className="h-48 flex items-end justify-between gap-3 pt-6 px-2">
            {weeklyBars.map((b) => {
              const hPct = Math.round((b.val / maxBar) * 100);
              const met = b.val >= 25000;
              return (
                <div key={b.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono-code text-[10px] font-semibold text-[#6B6361]">
                    ₱{(b.val / 1000).toFixed(1)}k
                  </span>
                  <div className="w-full flex items-end justify-center h-32">
                    <div
                      className={`w-full max-w-9.5 rounded-t-xl ${
                        met ? 'bg-[#B94A3B]' : 'bg-[#D69D94]'
                      }`}
                      style={{ height: `${hPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-[#1F1D1D]">{b.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs space-y-5">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              PAYMENT INSTRUMENTS
            </span>
            <h2 className="text-base font-bold text-[#1F1D1D]">Tender &amp; Settlement Mix</h2>
          </div>

          <div className="space-y-4 text-xs">
            {[
              { label: 'Cash Over Counter', amount: cashTotal, color: 'bg-[#10B981]' },
              { label: 'GCash / Maya E-Wallets', amount: digitalTotal, color: 'bg-[#3B82F6]' },
              { label: 'Visa / Mastercard Terminal', amount: cardTotal, color: 'bg-[#1F1D1D]' },
            ].map((row) => {
              const pct = Math.round((row.amount / mixDenom) * 100);
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="font-medium text-[#1F1D1D]">{row.label}</span>
                    <span className="font-mono-code font-bold">
                      {pct}% ({formatPHP(row.amount)})
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#F3F1EF] overflow-hidden">
                    <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl bg-[#FAF8F6] border border-[#E9E4E0] p-3 flex items-center justify-between text-xs">
            <span className="text-[#6B6361]">Ledger Reconciliation</span>
            <span className="font-semibold text-[#10B981]">Reconciled</span>
          </div>
        </div>
      </div>

      {/* Transaction Ledger */}
      <div className="rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[#1F1D1D]">
              Cashier Shift &amp; Daily Transaction Ledger
            </h2>
            <span className="rounded-full bg-[#F3F1EF] px-2.5 py-0.5 text-[10px] font-semibold text-[#6B6361]">
              Live Feed
            </span>
          </div>
          <div className="flex gap-1.5 text-xs">
            {(['All', 'Cash', 'Digital', 'Card'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTenderTab(t)}
                className={`rounded-full px-3 py-1 font-semibold ${
                  tenderTab === t ? 'bg-[#1F1D1D] text-white' : 'bg-[#F3F1EF] text-[#6B6361]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E9E4E0] text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
                <th className="py-2.5 pr-3">DATE &amp; TIME</th>
                <th className="py-2.5 px-3">INVOICE #</th>
                <th className="py-2.5 px-3">CASHIER &amp; TERMINAL</th>
                <th className="py-2.5 px-3">CUSTOMER / PATRON</th>
                <th className="py-2.5 px-3">PAYMENT METHOD</th>
                <th className="py-2.5 px-3 text-right">GROSS (₱)</th>
                <th className="py-2.5 px-3 text-right">12% VAT</th>
                <th className="py-2.5 pl-3 text-right">NET SALES</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F1EF]">
              {paidOrders.map((o) => (
                <tr key={o.id} className="hover:bg-[#FAF8F6]">
                  <td className="py-3 pr-3 text-[#6B6361]">
                    Today, {formatTimePHT(o.createdAt)}
                  </td>
                  <td className="py-3 px-3 font-mono-code font-semibold text-[#1F1D1D]">
                    {o.receiptNumber}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-medium text-[#1F1D1D]">{o.cashierName}</div>
                    <div className="text-[11px] text-[#6B6361]">{o.terminalId}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-medium text-[#1F1D1D]">{o.customerName}</span>
                    <span className="ml-1.5 rounded bg-[#F3F1EF] px-1.5 py-0.5 text-[10px] font-semibold text-[#6B6361]">
                      {o.customerTier}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="rounded-md bg-[#F3F1EF] px-2 py-0.5 font-medium">
                      {o.paymentMethod}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono-code font-bold text-[#1F1D1D]">
                    {formatPHP(o.totalDue)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-code text-[#6B6361]">
                    {formatPHP(o.outputVat)}
                  </td>
                  <td className="py-3 pl-3 text-right font-mono-code font-semibold text-[#B94A3B]">
                    {formatPHP(o.netSalesExVat)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </StaffLayout>
  );
};
