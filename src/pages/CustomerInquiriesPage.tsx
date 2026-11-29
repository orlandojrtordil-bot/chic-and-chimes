import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageSquare,
  BookmarkCheck,
  TrendingUp,
  Search,
  ExternalLink,
  Send,
  Lock,
  XCircle,
  Zap,
} from 'lucide-react';
import { StaffLayout } from '../components/StaffLayout';
import { useBrms } from '../context/BrmsContext';
import { formatPHP } from '../utils/format';

export const CustomerInquiriesPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    session,
    inquiries,
    holds,
    products,
    apiPost,
    loadHoldToCart,
    addToCart,
    setSelectedCustomerId,
    addToast,
  } = useBrms();

  const [statusTab, setStatusTab] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(inquiries[0]?.id || '');
  const [newNote, setNewNote] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((i) => {
      const matchTab = statusTab === 'All' || i.status === statusTab;
      const matchQ =
        !q ||
        i.customerName.toLowerCase().includes(q) ||
        i.id.toLowerCase().includes(q) ||
        i.customerMobile.includes(q);
      return matchTab && matchQ;
    });
  }, [inquiries, statusTab, search]);

  const active = inquiries.find((i) => i.id === selectedId) || filtered[0] || inquiries[0] || null;
  const reqProd = active ? products.find((p) => p.sku === active.sku) : null;
  const matchingProd = active?.matchingSku
    ? products.find((p) => p.sku === active.matchingSku)
    : null;

  const newReqCount = inquiries.filter((i) => i.status === 'New Request').length;
  const convertedInqCount = inquiries.filter((i) => i.status === 'Converted to POS Sale').length;
  const inqConversion = inquiries.length ? Math.round((convertedInqCount / inquiries.length) * 100) : 0;
  const activeHoldCount = holds.filter((h) =>
    ['Confirmed Hold', 'Ready for Pickup', 'New Request'].includes(h.status)
  ).length;

  const handleAction = async (action: 'reserve' | 'decline' | 'note') => {
    if (!active) return;
    try {
      await apiPost(`/api/inquiries/${active.id}/action`, {
        action,
        note: newNote,
        actorName: session?.user.fullName,
      });
      if (action === 'reserve') addToast('success', `24h Hold confirmed for ${active.customerName}.`);
      if (action === 'decline') addToast('info', `Inquiry ${active.id} declined & stock released.`);
      if (action === 'note') {
        setNewNote('');
        addToast('success', 'Internal desk note added.');
      }
    } catch (err: any) {
      addToast('error', err?.message || 'Action failed.');
    }
  };

  const handleSendToPos = () => {
    if (!active) return;
    const linkedHold = active.holdId ? holds.find((h) => h.id === active.holdId) : null;
    if (linkedHold) {
      loadHoldToCart(linkedHold);
    } else {
      addToCart(active.sku);
      setSelectedCustomerId(active.customerId);
    }
    navigate('/pos');
  };

  return (
    <StaffLayout breadcrumb="Customer CRM • Online Catalogue Inquiries & Reservations">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#B94A3B]">
            CUSTOMER CRM • ONLINE CATALOGUE INQUIRIES &amp; OMNICHANNEL RESERVATIONS
          </span>
          <h1 className="font-serif-display text-2xl font-bold text-[#1F1D1D]">
            Customer Inquiries &amp; Reservations
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#10B981]">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            Mobile Catalogue Hub • Live
          </span>
          <button
            type="button"
            onClick={() => navigate('/catalogue')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#FAF8F6]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Preview Online Catalogue</span>
          </button>
        </div>
      </div>

      {/* Filter & Tabs */}
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-white border border-[#E9E4E0] p-3.5">
        <div className="relative flex-1 min-w-55">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B6361]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, mobile (+63), or inquiry ID..."
            className="w-full rounded-xl bg-[#F3F1EF] pl-9 pr-4 py-2 text-xs outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            'All',
            'New Request',
            'Reserved / 24h Hold',
            'Ready for Pickup',
            'Converted to POS Sale',
          ].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                statusTab === tab
                  ? 'bg-[#B94A3B] text-white'
                  : 'bg-[#F3F1EF] text-[#6B6361] hover:text-[#1F1D1D]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              NEW ONLINE INQUIRIES
            </span>
            <span className="rounded-lg bg-[#FBE3DF] p-1.5 text-[#B94A3B]">
              <MessageSquare className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">{newReqCount} Inquiries</div>
          <div className="mt-1 text-xs text-[#B94A3B]">Awaiting boutique confirmation</div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              ACTIVE 24H ITEM HOLDS
            </span>
            <span className="rounded-lg bg-[#F3F1EF] p-1.5 text-[#6B6361]">
              <BookmarkCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">{activeHoldCount} VIP Holds</div>
          <div className="mt-1 text-xs text-[#6B6361]">Stock reserved on fitting rack</div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              CONVERSION TO STORE SALE
            </span>
            <span className="rounded-lg bg-[#ECFDF5] p-1.5 text-[#10B981]">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">
            {inqConversion}%
          </div>
          <div className="mt-1 text-xs text-[#6B6361]">
            {convertedInqCount} of {inquiries.length} inquiries converted to sale
          </div>
        </div>
      </div>

      {/* Split: Incoming Stream + Inquiry Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1F1D1D]">
              Incoming Stream{' '}
              <span className="ml-1 rounded-full bg-[#F3F1EF] px-2 py-0.5 text-[11px]">
                {filtered.length} active
              </span>
            </h2>
          </div>

          {filtered.map((inq) => (
            <button
              key={inq.id}
              type="button"
              onClick={() => setSelectedId(inq.id)}
              className={`w-full text-left rounded-2xl border p-4 transition-all ${
                active?.id === inq.id
                  ? 'border-[#B94A3B] bg-white shadow-sm'
                  : 'border-[#E9E4E0] bg-white hover:border-[#B94A3B]/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-[#1F1D1D]">{inq.customerName}</span>
                  <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#92400E]">
                    {inq.customerTier}
                  </span>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                    inq.status === 'New Request'
                      ? 'bg-[#FBE3DF] text-[#B94A3B]'
                      : inq.status === 'Ready for Pickup' || inq.status === 'Converted to POS Sale'
                      ? 'bg-[#ECFDF5] text-[#10B981]'
                      : 'bg-[#FEF3C7] text-[#D97706]'
                  }`}
                >
                  {inq.status}
                </span>
              </div>
              <div className="mt-1 font-mono-code text-[11px] text-[#6B6361]">{inq.id}</div>
              <div className="mt-2.5 flex items-center justify-between rounded-xl bg-[#FAF8F6] px-3 py-2 text-xs">
                <span className="font-medium text-[#1F1D1D] truncate">{inq.productName}</span>
                <span className="font-mono-code font-bold text-[#1F1D1D] ml-2">
                  {formatPHP(inq.unitPrice)}
                </span>
              </div>
              <p className="mt-2 text-xs text-[#6B6361] italic line-clamp-2">"{inq.message}"</p>
            </button>
          ))}
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E9E4E0] p-6 shadow-xs space-y-5">
          {active ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E9E4E0] pb-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#B94A3B] text-white font-bold text-base">
                    {active.customerName
                      .split(' ')
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join('')}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-serif-display text-xl font-bold text-[#1F1D1D]">
                        {active.customerName}
                      </h2>
                      <span className="rounded bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#92400E]">
                        {active.customerTier}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#6B6361]">
                      ID: <span className="font-mono-code">{active.id}</span> •{' '}
                      {active.customerMobile} • {active.customerEmail}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-[#FAF8F6] border border-[#E9E4E0] px-4 py-2.5 text-right">
                  <div className="text-[10px] font-semibold uppercase text-[#6B6361]">
                    LIFETIME BOUTIQUE SPEND
                  </div>
                  <div className="font-mono-code text-lg font-bold text-[#1F1D1D]">
                    {formatPHP(active.lifetimeSpend)}
                  </div>
                  <div className="text-[11px] text-[#10B981]">
                    {active.visitsCount} store visits • {active.returnsCount} returns
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#FAF8F6] border border-[#E9E4E0] p-4">
                <div className="flex items-center justify-between text-[11px] text-[#6B6361] mb-2">
                  <span className="font-semibold uppercase tracking-wider text-[#B94A3B]">
                    INQUIRY TRANSCRIPT
                  </span>
                  <span>Origin: {active.channel}</span>
                </div>
                <p className="text-sm italic text-[#1F1D1D]">"{active.message}"</p>
              </div>

              {reqProd && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#6B6361]">
                    <span>REQUESTED ITEM &amp; STOCK AVAILABILITY</span>
                    <span>Store: Green Hills Flagship</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 rounded-xl border border-[#E9E4E0] p-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={reqProd.imageUrl}
                        alt={reqProd.name}
                        className="h-14 w-14 rounded-xl object-cover bg-[#F3F1EF]"
                      />
                      <div>
                        <div className="font-semibold text-sm text-[#1F1D1D]">{reqProd.name}</div>
                        <div className="font-mono-code text-xs text-[#6B6361]">
                          SKU: {reqProd.sku} • {active.variantNote}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-xs">
                          <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 font-semibold text-[#10B981]">
                            {reqProd.stock - (reqProd.reserved || 0)} units available
                          </span>
                          <span className="text-[#6B6361]">{reqProd.rackLocation}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-code text-lg font-bold text-[#B94A3B]">
                        {formatPHP(reqProd.retailPrice * (active.customerTier === 'VIP Gold' ? 0.95 : 1))}
                      </div>
                      <div className="text-[11px] text-[#6B6361]">VIP Tier Applied</div>
                    </div>
                  </div>
                </div>
              )}

              {matchingProd && (
                <div className="flex items-center justify-between rounded-xl bg-[#FAF8F6] border border-[#E9E4E0] p-3 text-xs">
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-[#6B6361]">
                      MATCHING INQUIRED ITEM
                    </div>
                    <div className="font-semibold text-[#1F1D1D]">{matchingProd.name}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 font-semibold text-[#10B981]">
                      {matchingProd.stock} units in stock
                    </span>
                    <span className="font-mono-code font-bold">
                      {formatPHP(matchingProd.retailPrice)}
                    </span>
                  </div>
                </div>
              )}

              {/* Internal Desk Log */}
              <div className="rounded-xl border border-[#E9E4E0] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-[#6B6361]">
                    HOLD POLICY &amp; INTERNAL DESK LOG
                  </span>
                  <span className="text-[#B94A3B] font-medium">
                    24h stock lock policy active
                  </span>
                </div>
                <div className="space-y-2 max-h-28 overflow-y-auto">
                  {active.internalNotes.map((n, idx) => (
                    <div key={idx} className="rounded-lg bg-[#FAF8F6] p-2.5 text-xs">
                      <div className="flex justify-between font-semibold text-[#1F1D1D]">
                        <span>{n.author}</span>
                        <span className="text-[#6B6361]">{n.timestamp}</span>
                      </div>
                      <div className="mt-0.5 text-[#6B6361]">{n.text}</div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Add internal desk note..."
                    className="flex-1 rounded-xl bg-[#F3F1EF] px-3 py-1.5 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAction('note')}
                    className="rounded-xl border border-[#E9E4E0] px-3 py-1.5 text-xs font-semibold hover:bg-[#FAF8F6]"
                  >
                    Add Note
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAction('decline')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] px-3.5 py-2 text-xs font-semibold text-[#6B6361] hover:text-[#DC2626]"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Decline / Release</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      addToast(
                        'success',
                        `WhatsApp / SMS confirmation sent to ${active.customerMobile}.`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] px-3.5 py-2 text-xs font-semibold text-[#1F1D1D] hover:bg-[#FAF8F6]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send WhatsApp / SMS</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAction('reserve')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#1F1D1D] px-3.5 py-2 text-xs font-semibold text-[#1F1D1D] hover:bg-[#F3F1EF]"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Reserve Item (24h Hold)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSendToPos}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#B94A3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9B3223]"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>Send to POS Checkout</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-xs text-[#6B6361]">
              Select an inquiry from the incoming stream.
            </div>
          )}
        </div>
      </div>
    </StaffLayout>
  );
};
