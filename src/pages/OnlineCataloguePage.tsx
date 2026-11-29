import React, { useMemo, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  Send,
  MapPin,
  CheckCircle2,
  Bookmark,
  LogOut,
  LogIn,
  X,
} from 'lucide-react';
import { useBrms } from '../context/BrmsContext';
import type { Product } from '../types/brms';
import { computeVatBreakdown, formatPHP } from '../utils/format';

const CATEGORIES = [
  'All Pieces',
  'Dresses & Apparel',
  'Handbags',
  'Footwear',
  'Fragrances',
  'Home & Decor',
];

const GENDER_FILTERS: Array<'All' | 'For Men' | 'For Women'> = ['All', 'For Men', 'For Women'];
const PAGE_SIZE = 30;
const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=600&q=80';

export const OnlineCataloguePage: React.FC = () => {
  const navigate = useNavigate();
  const { session, products, holds, branches, apiPost, logout, addToast, addToCart } = useBrms();

  const [category, setCategory] = useState('All Pieces');
  const [genderFilter, setGenderFilter] = useState<'All' | 'For Men' | 'For Women'>('All');
  const [search, setSearch] = useState('');
  const [branchId, setBranchId] = useState(session?.user.branchId || 'BR-01');
  const [stylistMessage, setStylistMessage] = useState('');
  const [selectedInquirySku, setSelectedInquirySku] = useState(products[0]?.sku || 'CC-CLO-041');
  const [page, setPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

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
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        !p.isArchived &&
        (category === 'All Pieces' || p.category === category) &&
        (genderFilter === 'All' || p.gender === genderFilter) &&
        (!q ||
          p.sku.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q))
    );
  }, [products, category, genderFilter, search]);

  useEffect(() => {
    setPage(1);
  }, [category, genderFilter, search]);

  const pageSize = PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedProducts = filteredProducts.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleOpenProduct = (p: Product) => {
    setSelectedProduct(p);
  };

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
    <div className='min-h-screen bg-[#FAF8F6] text-[#1F1D1D]'>
      {/* Top Navbar */}
      <header className='bg-white border-b border-[#E9E4E0] px-6 py-3.5 flex flex-wrap items-center justify-between gap-4'>
        <div className='flex items-center gap-3'>
          <div className='flex h-9 w-9 items-center justify-center rounded-xl bg-[#B94A3B] text-white font-serif-display font-bold'>
            C&amp;C
          </div>
          <div>
            <div className='font-serif-display text-base font-bold text-[#1F1D1D]'>
              Chic &amp; Chimes
            </div>
            <div className='text-[10px] font-semibold uppercase tracking-widest text-[#6B6361]'>
              ONLINE BOUTIQUE CATALOGUE
            </div>
          </div>
        </div>
        <div className='flex items-center gap-3 text-xs'>
          {isSignedInCustomer ? (
            <>
              <span className='rounded-full bg-[#FBE3DF] px-3 py-1 font-semibold text-[#B94A3B]'>
                {session.user.fullName} • {session.user.vipTier} (-
                {Math.round(discountRate * 100)}%)
              </span>
              <button
                type='button'
                onClick={() => {
                  logout();
                  navigate('/login/customer');
                }}
                className='inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] px-3 py-1.5 font-semibold hover:bg-[#FAF8F6]'
              >
                <LogOut className='h-3.5 w-3.5' />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <Link
              to='/login/customer'
              className='inline-flex items-center gap-1.5 rounded-xl bg-[#B94A3B] px-4 py-2 font-semibold text-white hover:bg-[#9B3223]'
            >
              <LogIn className='h-3.5 w-3.5' />
              <span>VIP Member Sign In</span>
            </Link>
          )}
        </div>
      </header>

      <div className='max-w-7xl mx-auto p-6 lg:p-12 space-y-6'>
        {/* Hero Banner */}
        <div className='rounded-2xl bg-white border border-[#E9E4E0] p-6 shadow-xs flex flex-wrap items-center justify-between gap-4'>
          <div>
            <div className='flex items-center gap-2'>
              <span className='h-2 w-2 rounded-full bg-[#B94A3B]' />
              <h1 className='font-serif-display text-2xl font-bold text-[#1F1D1D]'>
                Curated Pieces, Held for Your Fitting
              </h1>
            </div>
            <p className='mt-1 text-xs text-[#6B6361] max-w-2xl'>
              Reserve any available boutique piece online for 24 hours and enjoy your automatic{' '}
              {Math.round(discountRate * 100)}% VIP privilege at in-store checkout.
            </p>
          </div>
          <div className='inline-flex items-center gap-3 rounded-xl bg-[#FAF8F6] border border-[#E9E4E0] px-4 py-2 text-xs'>
            <span className='flex items-center gap-1.5 font-semibold text-[#1F1D1D]'>
              <span className='h-2 w-2 rounded-full bg-[#10B981]' />
              Flagship Concierge Live
            </span>
            <span className='text-[#D8D2CD]'>|</span>
            <span className='text-[#6B6361]'>15m Response</span>
          </div>
        </div>

        {/* Category + Gender Pills */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap gap-2'>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type='button'
                onClick={() => setCategory(cat)}
                className={category === cat ? 'rounded-full px-4 py-1.5 text-xs font-semibold transition-colors bg-[#B94A3B] text-white' : 'rounded-full px-4 py-1.5 text-xs font-semibold transition-colors bg-white border border-[#E9E4E0] text-[#6B6361] hover:text-[#1F1D1D]'}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className='flex flex-wrap gap-2'>
            {GENDER_FILTERS.map((g) => (
              <button
                key={g}
                type='button'
                onClick={() => setGenderFilter(g)}
                className={genderFilter === g ? 'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors bg-[#B94A3B] text-white' : 'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors bg-white border border-[#E9E4E0] text-[#6B6361] hover:text-[#1F1D1D]'}
              >
                {g}
              </button>
            ))
          </div>
        </div>

        <span className='text-xs text-[#6B6361]'>
          Displaying: <strong>{filteredProducts.length} Exclusive In-Store Items</strong>
        </span>

        <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'>
          <div className='lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4'>
            {pagedProducts.map((p) => {
              const available = Math.max(0, p.stock - (p.reserved || 0));
              const vipPrice = p.retailPrice * (1 - discountRate);
              const isHeldByMe = myHolds.some((h) => h.sku === p.sku);
              const genderTag = p.gender === 'For Men' ? (
                <span className='inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-[#B94A3B] text-white rounded-md'>
                  For Men
                </span>
              ) : p.gender === 'For Women' ? (
                <span className='inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-[#10B981] text-white rounded-md'>
                  For Women
                </span>
              ) : null;

              return (
                <div
                  key={p.sku}
                  className='rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs hover:border-[#B94A3B]/40 transition-colors cursor-pointer min-w-0'
                  onClick={() => handleOpenProduct(p)}
                >
                  <div>
                    <div
                      className='relative h-48 w-full overflow-hidden rounded-2xl bg-[#F3F1EF]'
                      onError={e => e.target.src = FALLBACK_IMAGE}
                    >
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className='h-full w-full object-cover rounded-t-2xl'
                        loading='lazy'
                      />
                      <span className='absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-white/95'>
                        • {available} in stock
                      </span>
                    </div>
                    <div className='mt-3 flex items-center justify-between text-[11px]'>
                      <span className='font-mono-code text-[#6B6361]'>SKU: {p.sku}</span>
                      <span className='text-[#6B6361]'>{p.category}</span>
                      {genderTag}
                    </div>
                    <h3 className='mt-1 text-sm font-semibold text-[#1F1D1D] line-clamp-2'>
                      {p.name}
                    </h3>
                    <div className='mt-1.5 flex items-baseline gap-2'>
                      <span className='font-mono-code text-xs line-through text-[#9A918E]'>
                        {formatPHP(p.retailPrice)}
                      </span>
                      <span className='font-mono-code text-sm font-bold text-[#B94A3B]'>
                        VAT-excl. {formatPHP(vipPrice)}
                      </span>
                    </div>
                    {p.description && (
                      <p className='mt-2 text-[11px] text-[#6B6361] line-clamp-1'>
                        {p.description}
                      </p>
                    )}
                  </div>

                  <div className='mt-3 flex items-center justify-between text-xs'>
                    <span className='text-[#6B6361]'>
                      Stock: {available > 0 ? available + ' units' : 'Out of stock'}
                    </span>
                    <span className='font-mono-code font-bold'>
                      {formatPHP(p.unitCost)} cost
                    </span>
                  </div>
                </div>
              );
            })}
          </div>