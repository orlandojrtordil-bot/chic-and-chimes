import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  ClipboardList,
  Users,
  BarChart3,
  Settings as SettingsIcon,
  HelpCircle,
  LogOut,
  Lock,
  Search,
  Bell,
  ChevronRight,
  CheckCircle2,
  Menu,
  X,
  Plus,
  Barcode,
  PauseCircle,
  User,
  ArrowRightLeft,
  Store,
} from 'lucide-react';
import { useBrms } from '../context/BrmsContext';
import { formatPHP } from '../utils/format';

type NavItem = {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
};

type Props = {
  breadcrumb: string;
  children: React.ReactNode;
  simple?: boolean;
};

export const StaffLayout: React.FC<Props> = ({ breadcrumb, children, simple = false }) => {
  const {
    session,
    logout,
    cart,
    clearCart,
    apiPost,
    addToast,
    globalSearch,
    setGlobalSearch,
    products,
    inquiries,
    holds,
    armScanner,
  } = useBrms();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [notifRead, setNotifRead] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const user = session?.user;
  const role = user?.role || 'cashier';
  const branchName = user?.branchName || 'Green Hills Flagship';
  const roleLabel = user?.roleLabel || 'Cashier';

  const initials = (user?.fullName || 'CC')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const closePopovers = useCallback(() => {
    setNewMenuOpen(false);
    setNotifOpen(false);
    setAvatarOpen(false);
    setSearchFocused(false);
  }, []);

  const holdCart = useCallback(async () => {
    if (!cart.length) {
      navigate('/pos');
      addToast('info', 'Cart is empty — opened POS to start a new sale.');
      return;
    }
    try {
      await apiPost('/api/orders', {
        branchId: user?.branchId || 'BR-01',
        terminalId: user?.terminalId || 'TERM-01',
        shiftId: session?.shiftId || 'SHF-412',
        cashierId: user?.id,
        cashierName: user?.fullName,
        items: cart,
        paymentMethod: 'Cash',
        tenderedAmount: 0,
        status: 'Parked',
      });
      clearCart();
      addToast('success', 'Current cart parked. Resume anytime from Parked Tickets.');
    } catch (err: any) {
      addToast('error', err?.message || 'Unable to park cart.');
    }
  }, [cart, navigate, addToast, apiPost, clearCart, user, session]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchFocused(true);
        searchRef.current?.focus();
        return;
      }
      if (e.key === 'F2') {
        if (e.repeat) return;
        e.preventDefault();
        armScanner();
        if (!window.location.pathname.startsWith('/pos')) navigate('/pos');
        addToast('info', 'Scanner ready — scan a barcode or type a SKU on POS.');
        return;
      }
      if (e.key === 'F4') {
        // POS page handles its own F4 park; avoid double-parking there.
        if (window.location.pathname.startsWith('/pos')) return;
        e.preventDefault();
        holdCart();
        return;
      }
      if (e.key === 'F8') {
        e.preventDefault();
        closePopovers();
        setNewMenuOpen(true);
        return;
      }
      if (e.key === 'Escape') {
        closePopovers();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, addToast, holdCart, closePopovers]);

  const lowStock = useMemo(
    () =>
      products
        .map((p) => ({ p, available: Math.max(0, p.stock - (p.reserved || 0)) }))
        .filter((x) => x.available <= x.p.parLevel)
        .slice(0, 5),
    [products],
  );
  const pendingInquiries = useMemo(
    () => inquiries.filter((i) => i.status === 'New Request' || i.status === 'Reserved / 24h Hold'),
    [inquiries],
  );

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.sku.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [products, globalSearch]);

  let navItems: NavItem[] = [];
  if (role === 'cashier') {
    navItems = [
      { label: 'POS & Checkout', to: '/pos', icon: ShoppingCart },
      { label: "Today's Receipts & Shift", to: '/receipts', icon: ClipboardList },
      { label: 'Stock & Inquiry Lookup', to: '/stock-lookup', icon: Package },
    ];
  } else if (role === 'manager') {
    navItems = [
      { label: 'Dashboard Overview', to: '/dashboard', icon: LayoutDashboard },
      { label: 'POS & Checkout', to: '/pos', icon: ShoppingCart },
      { label: 'Inventory & SKUs', to: '/inventory', icon: Package },
      { label: 'Purchase Orders', to: '/purchase-orders', icon: ClipboardList },
      { label: 'Customer Inquiries', to: '/inquiries', icon: Users, badge: pendingInquiries.length },
      { label: 'Sales & Tax Reports', to: '/reports', icon: BarChart3 },
    ];
  } else {
    navItems = [
      { label: 'Dashboard Overview', to: '/dashboard', icon: LayoutDashboard },
      { label: 'POS & Checkout', to: '/pos', icon: ShoppingCart },
      { label: 'Inventory & SKUs', to: '/inventory', icon: Package },
      { label: 'Purchase Orders', to: '/purchase-orders', icon: ClipboardList },
      { label: 'Customer Inquiries', to: '/inquiries', icon: Users, badge: pendingInquiries.length },
      { label: 'Sales & Tax Reports', to: '/reports', icon: BarChart3 },
      { label: 'Admin & User Control', to: '/admin', icon: SettingsIcon },
    ];
  }

  const go = (to: string) => {
    navigate(to);
    setMobileOpen(false);
    closePopovers();
  };

  const markAllRead = () => {
    setNotifRead(true);
    addToast('info', 'Notifications marked as read.');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F6] flex">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#231F20] text-white flex flex-col transform transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 pt-5 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B84A39] font-heading text-sm font-bold">
              C&amp;C
            </div>
            <div>
              <div className="font-heading text-sm font-bold leading-tight">Chic &amp; Chimes</div>
              <div className="text-[9px] uppercase tracking-[0.18em] text-[#A89F9B]">
                Boutique Retail
              </div>
            </div>
          </div>
          <button
            type="button"
            className="lg:hidden text-[#A89F9B] hover:text-white"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mx-4 mb-4 rounded-xl bg-white/[0.06] border border-white/10 p-3">
          <div className="flex items-center gap-2 text-[11px] text-[#D8C7C3]">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            <span className="font-semibold text-white">{branchName}</span>
          </div>
          <div className="mt-1 text-xs text-[#A89F9B]">{user?.fullName}</div>
          <div className="mt-2 inline-flex items-center rounded-full bg-[#B84A39] px-2 py-0.5 text-[10px] font-semibold">
            {roleLabel}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 space-y-1">
          {navItems.map((item) => {
            const active = window.location.pathname === item.to;
            const Icon = item.icon;
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => go(item.to)}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  active
                    ? 'bg-[#B84A39] text-white font-semibold'
                    : 'text-[#D8C7C3] hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1 text-left truncate">{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="rounded-full bg-[#B84A39] px-1.5 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 space-y-2">
          <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A89F9B]">
                Drawer #01 Open
              </span>
              <button
                type="button"
                aria-label="Drawer options"
                title="Drawer options"
                onClick={() => setSettingsOpen(true)}
                className="text-[#A89F9B] hover:text-white text-lg leading-none px-1"
              >
                ⋮
              </button>
            </div>
            <div className="mt-1 text-xs font-semibold text-white">Shift #412</div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-[#D8C7C3]">
              <span>Opening Float</span>
              <span className="font-mono-code font-semibold text-white">₱5,000.00</span>
            </div>
          </div>

          {role === 'cashier' ? (
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(true);
                  setMobileOpen(false);
                }}
                aria-label="Drawer and POS Settings"
                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#D8C7C3] hover:bg-white/5 hover:text-white"
              >
                <SettingsIcon className="h-4 w-4" />
                <span>Settings</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/locked')}
                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#D8C7C3] hover:bg-white/5 hover:text-white"
              >
                <Lock className="h-4 w-4" />
                <span>Lock Terminal</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#D8C7C3] hover:bg-white/5 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(true);
                  setMobileOpen(false);
                }}
                aria-label="Drawer and POS Settings"
                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#D8C7C3] hover:bg-white/5 hover:text-white"
              >
                <SettingsIcon className="h-4 w-4" />
                <span>Settings</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  addToast(
                    'info',
                    'Help Center: For POS, inventory, and tax support, contact IT Helpdesk [F12] or your Store Manager.',
                  );
                }}
                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#D8C7C3] hover:bg-white/5 hover:text-white"
              >
                <HelpCircle className="h-4 w-4" />
                <span>Help Center</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#D8C7C3] hover:bg-white/5 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-[#E9E4E0]">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                className="lg:hidden text-[#231F20]"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              {simple ? (
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F1EF] px-2.5 py-1 font-medium text-[#1F1D1D]">
                    <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                    Terminal 01 • Online
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#F3F1EF] px-2.5 py-1 font-medium text-[#1F1D1D]">
                    <Barcode className="h-3.5 w-3.5 text-[#6B6361]" />
                    Scanner Ready
                  </span>
                </div>
              ) : (
                <div className="hidden md:flex items-center gap-1.5 text-xs text-[#6B6361] min-w-0">
                  <span className="font-mono-code px-1.5 py-0.5 rounded bg-[#F3F1EF] text-[#1F1D1D]">
                    Terminal 01
                  </span>
                  <ChevronRight className="h-3.5 w-3.5" />
                  <span className="truncate max-w-[220px]">{breadcrumb}</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!simple && (
                <>
                  <div className="relative hidden sm:block">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9A918E]" />
                    <input
                      ref={searchRef}
                      type="text"
                      value={globalSearch}
                      onChange={(e) => {
                        setGlobalSearch(e.target.value);
                        setSearchFocused(true);
                      }}
                      onFocus={() => setSearchFocused(true)}
                      placeholder="Global search"
                      aria-label="Global search"
                      className="w-40 lg:w-56 rounded-xl bg-[#F3F1EF] pl-8 pr-10 py-1.5 text-xs text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B84A39]/30"
                    />
                    <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded bg-white px-1 text-[10px] text-[#9A918E] border border-[#E9E4E0]">
                      ⌘K
                    </span>
                    {searchFocused && globalSearch.trim() && (
                      <div className="absolute right-0 mt-1 w-72 rounded-xl border border-[#E9E4E0] bg-white p-2 shadow-lg z-40">
                        {searchResults.length === 0 ? (
                          <div className="px-2 py-3 text-center text-[11px] text-[#6B6361]">
                            No matches for “{globalSearch}”
                          </div>
                        ) : (
                          searchResults.map((p) => (
                            <button
                              key={p.sku}
                              type="button"
                              onClick={() => {
                                setGlobalSearch('');
                                go('/pos');
                              }}
                              className="w-full flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-[#FAF8F6]"
                            >
                              <div className="min-w-0">
                                <div className="truncate text-xs font-medium text-[#1F1D1D]">
                                  {p.name}
                                </div>
                                <div className="font-mono-code text-[10px] text-[#6B6361]">
                                  {p.sku}
                                </div>
                              </div>
                              <span className="shrink-0 font-mono-code text-[11px] text-[#B84A39]">
                                {formatPHP(p.retailPrice)}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>

                  <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full bg-[#FBE3DF] px-2.5 py-1 text-[11px] font-semibold text-[#B84A39]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B84A39]" />
                    Target 82% • ₱48,920 / ₱60,000
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      armScanner();
                      if (!window.location.pathname.startsWith('/pos')) navigate('/pos');
                      addToast('info', 'Scanner ready — scan a barcode or type a SKU on POS.');
                    }}
                    className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] bg-white px-2.5 py-1.5 text-xs font-medium hover:bg-[#FAF8F6]"
                  >
                    <Barcode className="h-3.5 w-3.5 text-[#6B6361]" />
                    <span>Scan [F2]</span>
                  </button>
                  <button
                    type="button"
                    onClick={holdCart}
                    className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] bg-white px-2.5 py-1.5 text-xs font-medium hover:bg-[#FAF8F6]"
                  >
                    <PauseCircle className="h-3.5 w-3.5 text-[#6B6361]" />
                    <span>Hold [F4]</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closePopovers();
                      setNewMenuOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#B84A39] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#9A2F22]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">New [F8]</span>
                  </button>
                </>
              )}

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    const next = !notifOpen;
                    closePopovers();
                    setNotifOpen(next);
                  }}
                  aria-label="Notifications"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6B6361] hover:bg-[#F3F1EF]"
                >
                  <Bell className="h-4 w-4" />
                  {!notifRead && (lowStock.length > 0 || pendingInquiries.length > 0) && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#B84A39]" />
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-1 w-80 rounded-xl border border-[#E9E4E0] bg-white p-3 shadow-lg z-40">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold text-[#1F1D1D]">Notifications</span>
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-[11px] font-semibold text-[#B84A39] hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {pendingInquiries.length > 0 && (
                        <div className="rounded-lg bg-[#FBE3DF]/60 p-2 text-[11px]">
                          <span className="font-semibold text-[#1F1D1D]">
                            {pendingInquiries.length} pending customer inquiries
                          </span>
                          <div className="text-[#6B6361]">Review & reserve items in Inquiries.</div>
                        </div>
                      )}
                      {lowStock.map(({ p, available }) => (
                        <div key={p.sku} className="rounded-lg bg-[#F3F1EF] p-2 text-[11px]">
                          <div className="font-semibold text-[#1F1D1D] truncate">{p.name}</div>
                          <div className="text-[#6B6361]">
                            Low stock: {available} left • {p.sku}
                          </div>
                        </div>
                      ))}
                      {lowStock.length === 0 && pendingInquiries.length === 0 && (
                        <div className="py-6 text-center text-[11px] text-[#6B6361]">
                          You're all caught up.
                        </div>
                      )}
                    </div>
                    {holds.length > 0 && (
                      <div className="mt-2 border-t border-[#F3F1EF] pt-2 text-[11px] text-[#6B6361]">
                        {holds.length} active 24h VIP holds
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    const next = !avatarOpen;
                    closePopovers();
                    setAvatarOpen(next);
                  }}
                  aria-label="User menu"
                  className="flex items-center gap-2 rounded-full hover:bg-[#F3F1EF] p-0.5"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#231F20] text-[11px] font-bold text-white">
                    {initials}
                  </span>
                </button>
                {avatarOpen && (
                  <div className="absolute right-0 mt-1 w-60 rounded-xl border border-[#E9E4E0] bg-white p-3 shadow-lg z-40">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#231F20] text-[11px] font-bold text-white">
                        {initials}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-[#1F1D1D]">
                          {user?.fullName}
                        </div>
                        <div className="text-[11px] text-[#6B6361]">
                          {roleLabel} • {branchName}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 space-y-1 border-t border-[#F3F1EF] pt-2">
                      <button
                        type="button"
                        onClick={() => go('/pos')}
                        className="w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[#1F1D1D] hover:bg-[#FAF8F6]"
                      >
                        <ShoppingCart className="h-3.5 w-3.5 text-[#6B6361]" /> Open POS Terminal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAvatarOpen(false);
                          setSettingsOpen(true);
                        }}
                        className="w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[#1F1D1D] hover:bg-[#FAF8F6]"
                      >
                        <SettingsIcon className="h-3.5 w-3.5 text-[#6B6361]" /> Drawer &amp; POS Settings
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAvatarOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[#1F1D1D] hover:bg-[#FAF8F6]"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5 text-[#6B6361]" /> Switch Role / Login
                      </button>
                      <button
                        type="button"
                        onClick={logout}
                        className="w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[#DC2626] hover:bg-[#FEE2E2]"
                      >
                        <LogOut className="h-3.5 w-3.5" /> Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {(newMenuOpen || notifOpen || avatarOpen || searchFocused) && (
          <div className="fixed inset-0 z-20" onClick={closePopovers} aria-hidden="true" />
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">{children}</main>
      </div>

      {newMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setNewMenuOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#E9E4E0] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-heading text-base font-bold text-[#1F1D1D]">Quick Create</h3>
              <button
                type="button"
                onClick={() => setNewMenuOpen(false)}
                aria-label="Close"
                className="rounded-lg p-1 text-[#6B6361] hover:bg-[#F3F1EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              {[
                { label: 'New Sale', to: '/pos', icon: ShoppingCart },
                { label: 'New SKU / Inventory Item', to: '/inventory', icon: Package },
                { label: 'New Purchase Order', to: '/purchase-orders', icon: ClipboardList },
                { label: 'New Customer Hold', to: '/stock-lookup', icon: PauseCircle },
                ...(role !== 'cashier'
                  ? [{ label: 'New Staff Account', to: '/admin', icon: User }]
                  : []),
              ].map((a) => {
                const Icon = a.icon;
                return (
                  <button
                    key={a.to + a.label}
                    type="button"
                    onClick={() => {
                      setNewMenuOpen(false);
                      go(a.to);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl border border-[#E9E4E0] px-3 py-2.5 text-sm text-[#1F1D1D] hover:border-[#B84A39] hover:bg-[#FAF8F6]"
                  >
                    <Icon className="h-4 w-4 text-[#B84A39]" />
                    <span>{a.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[#E9E4E0] bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <span className="inline-block rounded-md bg-[#FBE3DF] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#B84A39]">
                  TERMINAL CONFIGURATION
                </span>
                <h3 className="mt-2 font-heading text-lg font-bold text-[#1F1D1D]">
                  Drawer &amp; POS Settings
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="rounded-lg p-1 text-[#6B6361] hover:bg-[#F3F1EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div className="rounded-xl border border-[#E9E4E0] p-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6361] mb-2">
                  DRAWER &amp; SHIFT
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg bg-[#F3F1EF] px-2.5 py-1.5">
                    <span className="text-[#6B6361]">Drawer</span>
                    <span className="font-mono-code font-semibold text-[#1F1D1D]">#01 Open</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-[#F3F1EF] px-2.5 py-1.5">
                    <span className="text-[#6B6361]">Shift</span>
                    <span className="font-mono-code font-semibold text-[#1F1D1D]">#412</span>
                  </div>
                  <div className="col-span-2 flex items-center justify-between rounded-lg bg-[#F3F1EF] px-2.5 py-1.5">
                    <span className="text-[#6B6361]">Opening Float</span>
                    <span className="font-mono-code font-semibold text-[#1F1D1D]">₱5,000.00</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E9E4E0] p-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6361] mb-2">
                  TERMINAL &amp; RECEIPT
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#6B6361]">Terminal</span>
                    <span className="font-mono-code font-semibold text-[#1F1D1D]">
                      {user?.terminalId || 'TERM-01'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#6B6361]">Branch</span>
                    <span className="font-semibold text-[#1F1D1D]">{branchName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#6B6361]">VAT / Receipt</span>
                    <span className="font-mono-code font-semibold text-[#1F1D1D]">
                      12% • BIR Series
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E9E4E0] p-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6361] mb-2">
                  KEYBOARD SHORTCUTS
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[#1F1D1D]">
                  {[
                    ['⌘ / Ctrl + K', 'Global search'],
                    ['F2', 'Scan barcode'],
                    ['F4', 'Hold / park cart'],
                    ['F8', 'Quick create'],
                    ['Enter', 'Complete sale'],
                    ['Esc', 'Clear / close'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between rounded-lg bg-[#F3F1EF] px-2 py-1">
                      <span className="font-mono-code font-semibold">{k}</span>
                      <span className="text-[#6B6361]">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5 rounded-xl bg-[#ECFDF5] px-3 py-2 text-[11px] font-semibold text-[#10B981]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Drawer audit logged • DPA 2012 compliant
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              {role !== 'cashier' && (
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    go('/admin');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] px-4 py-2 text-sm font-semibold text-[#1F1D1D] hover:bg-[#FAF8F6]"
                >
                  <Store className="h-4 w-4" /> Governance
                </button>
              )}
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-xl bg-[#B84A39] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9A2F22]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};