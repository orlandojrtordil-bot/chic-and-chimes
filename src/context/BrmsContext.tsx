import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  AuditLogEntry,
  Branch,
  CartItem,
  Customer,
  Hold,
  Inquiry,
  Order,
  Product,
  PurchaseOrder,
  SecurityPolicies,
  SessionState,
  Shift,
  StaffUser,
  Supplier,
  Terminal,
} from '../types/brms';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface BagItem {
  sku: string;
  name: string;
  retailPrice: number;
  vipPrice: number;
  qty: number;
  imageUrl: string;
}

interface BrmsContextValue {
  session: SessionState | null;
  loading: boolean;
  branches: Branch[];
  terminals: Terminal[];
  staff: StaffUser[];
  customers: Customer[];
  suppliers: { id: string; name: string; categoryFocus: string; contactEmail: string; leadTimeDays: number }[];
  products: Product[];
  shifts: Shift[];
  orders: Order[];
  holds: Hold[];
  inquiries: Inquiry[];
  purchaseOrders: PurchaseOrder[];
  auditLogs: AuditLogEntry[];
  policies: SecurityPolicies;
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  selectedCustomerId: string | null;
  bag: BagItem[];
  addToBag: (sku: string, qty?: number) => void;
  updateBagQty: (sku: string, delta: number) => void;
  removeFromBag: (sku: string) => void;
  clearBag: () => void;
  scanReady: boolean;
  armScanner: () => void;
  disarmScanner: () => void;
  lastPaidOrder: { id: string; at: number } | null;
  setLastPaidOrder: (v: { id: string; at: number } | null) => void;
  activeHoldId: string | null;
  toasts: Toast[];
  globalSearch: string;
  setGlobalSearch: (v: string) => void;
  nextReceiptSeq: number;
  setSelectedCustomerId: (id: string | null) => void;
  addToCart: (sku: string) => void;
  updateCartQty: (sku: string, delta: number) => void;
  removeFromCart: (sku: string) => void;
  clearCart: () => void;
  loadHoldToCart: (hold: Hold) => void;
  loadOrderToCart: (order: Order) => void;
  addToast: (type: Toast['type'], message: string) => void;
  refreshData: () => Promise<void>;
  login: (payload: Record<string, unknown>) => Promise<SessionState>;
  registerVip: (payload: Record<string, unknown>) => Promise<SessionState>;
  logout: () => void;
  lockTerminal: () => void;
  unlockTerminal: (pin: string) => Promise<boolean>;
  verifyManagerPin: (pin: string) => Promise<boolean>;
  apiPost: <T = any>(url: string, body?: unknown) => Promise<T>;
  apiPatch: <T = any>(url: string, body?: unknown) => Promise<T>;
}

const BrmsContext = createContext<BrmsContextValue | null>(null);

const SESSION_KEY = 'brms-session';
const OFFLINE_QUEUE_KEY = 'cc_brms_offline_orders';
const BAG_KEY = 'cc_customer_bag';

const DEFAULT_POLICIES: SecurityPolicies = {
  requireManagerPinOver15: true,
  autoLock5MinIdle: true,
  require2FAForAdminManager: true,
  vatRate: 0.12,
  currency: 'PHP',
  receiptSeries: 'CC-2026',
};

export const BrmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<SessionState | null>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [terminals, setTerminals] = useState<Terminal[]>([]);
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [holds, setHolds] = useState<Hold[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [policies, setPolicies] = useState<SecurityPolicies>(DEFAULT_POLICIES);
  const [nextReceiptSeq, setNextReceiptSeq] = useState<number>(885);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [bag, setBag] = useState<BagItem[]>(() => {
    try {
      const saved = localStorage.getItem(BAG_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [activeHoldId, setActiveHoldId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [globalSearch, setGlobalSearch] = useState('');
  const [scanReady, setScanReady] = useState(false);
  const [lastPaidOrder, setLastPaidOrder] = useState<{ id: string; at: number } | null>(null);

  const armScanner = useCallback(() => setScanReady(true), []);
  const disarmScanner = useCallback(() => setScanReady(false), []);

  const addToast = useCallback((type: Toast['type'], message: string) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => {
      if (prev.some((t) => t.type === type && t.message === message)) return prev;
      return [...prev, { id, type, message }];
    });
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('Failed to load store data');
      const data = await res.json();
      setBranches(data.branches || []);
      setTerminals(data.terminals || []);
      setStaff(data.staff || []);
      setCustomers(data.customers || []);
      setSuppliers(data.suppliers || []);
      setProducts(data.products || []);
      setShifts(data.shifts || []);
      setOrders(data.orders || []);
      setHolds(data.holds || []);
      setInquiries(data.inquiries || []);
      setPurchaseOrders(data.purchaseOrders || []);
      setAuditLogs(data.auditLogs || []);
      if (data.policies) setPolicies(data.policies);
      if (data.nextReceiptSeq) setNextReceiptSeq(data.nextReceiptSeq);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
    const timer = setInterval(refreshData, 45000);
    return () => clearInterval(timer);
  }, [refreshData]);

  // Sync offline POS buffer when back online
  useEffect(() => {
    const syncOffline = async () => {
      if (!navigator.onLine) return;
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      if (!raw) return;
      try {
        const queued: any[] = JSON.parse(raw);
        if (!queued.length) return;
        for (const payload of queued) {
          await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
        }
        localStorage.removeItem(OFFLINE_QUEUE_KEY);
        addToast('success', `Synced ${queued.length} offline POS transaction(s).`);
        refreshData();
      } catch {
        // retry later
      }
    };
    window.addEventListener('online', syncOffline);
    syncOffline();
    return () => window.removeEventListener('online', syncOffline);
  }, [addToast, refreshData]);

  // Auto-lock POS after 5 min idle
  useEffect(() => {
    if (!session || session.user.role === 'customer' || !policies.autoLock5MinIdle) return;
    let timeoutId: number;
    const resetTimer = () => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        setSession((prev) => {
          if (!prev || prev.isLocked) return prev;
          const next = { ...prev, isLocked: true };
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
          return next;
        });
      }, 5 * 60 * 1000);
    };
    const events = ['mousemove', 'keydown', 'click', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer));
    resetTimer();
    return () => {
      window.clearTimeout(timeoutId);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [session, policies.autoLock5MinIdle]);

  const apiPost = useCallback(
    async <T = any>(url: string, body?: unknown): Promise<T> => {
      if (!navigator.onLine && url === '/api/orders') {
        const existing = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
        existing.push(body);
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(existing));
        addToast('info', 'Offline mode: Sale buffered locally and will sync automatically.');
        return { offlineQueued: true } as T;
      }
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {}),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          sessionStorage.removeItem(SESSION_KEY);
          setSession(null);
          setCart([]);
          setSelectedCustomerId(null);
          setActiveHoldId(null);
          addToast('error', data.error || 'Session expired. Please log in again.');
          // Navigate to login - but we can't here, the caller should handle it
        }
        throw new Error(data.error || 'Request failed');
      }
      await refreshData();
      return data;
    },
    [addToast, refreshData]
  );

  const apiPatch = useCallback(
    async <T = any>(url: string, body?: unknown): Promise<T> => {
      const res = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      await refreshData();
      return data;
    },
    [refreshData]
  );

  const login = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Authentication failed');
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    setSession(data);
    await refreshData();
    return data as SessionState;
  };

  const registerVip = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/auth/register-vip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    setSession(data);
    await refreshData();
    return data as SessionState;
  };

  const logout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
    setCart([]);
    setSelectedCustomerId(null);
    setActiveHoldId(null);
  };

  const lockTerminal = () => {
    setSession((prev) => {
      if (!prev) return null;
      const next = { ...prev, isLocked: true };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
      return next;
    });
  };

  const unlockTerminal = async (pin: string) => {
    if (!session) return false;
    const member = staff.find((u) => u.id === session.user.id);
    if (member && member.pin === pin) {
      const next = { ...session, isLocked: false };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
      setSession(next);
      return true;
    }
    return false;
  };

  const verifyManagerPin = async (pin: string) => {
    try {
      const res = await fetch('/api/auth/verify-manager-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      return res.ok;
    } catch {
      return false;
    }
  };

  const addToCart = (sku: string) => {
    const prod = products.find((p) => p.sku === sku);
    if (!prod) return;
    const available = prod.stock - (prod.reserved || 0);
    if (available <= 0) {
      addToast('error', `${prod.name} has no unreserved stock available.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.sku === sku);
      if (existing) {
        if (existing.qty >= available) {
          addToast('error', `Maximum available stock (${available}) reached for ${prod.name}.`);
          return prev;
        }
        return prev.map((i) => (i.sku === sku ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { sku: prod.sku, name: prod.name, unitPrice: prod.retailPrice, qty: 1, maxStock: available }];
    });
  };

  const updateCartQty = (sku: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.sku !== sku) return i;
          const nextQty = i.qty + delta;
          if (nextQty > i.maxStock) {
            addToast('error', `Only ${i.maxStock} unit(s) available in stock.`);
            return i;
          }
          return { ...i, qty: nextQty };
        })
        .filter((i) => i.qty > 0)
    );
  };

  const removeFromCart = (sku: string) => {
    setCart((prev) => prev.filter((i) => i.sku !== sku));
  };

  const clearCart = () => {
    setCart([]);
    setSelectedCustomerId(null);
    setActiveHoldId(null);
  };

  // Persist customer shopping bag across reloads.
  useEffect(() => {
    try {
      localStorage.setItem(BAG_KEY, JSON.stringify(bag));
    } catch {
      /* ignore quota errors */
    }
  }, [bag]);

  const addToBag = (sku: string, qty = 1) => {
    const prod = products.find((p) => p.sku === sku);
    if (!prod) return;
    const available = Math.max(0, prod.stock - (prod.reserved || 0));
    if (available <= 0) {
      addToast('error', `${prod.name} has no unreserved stock available.`);
      return;
    }
    const vipPrice = Number((prod.retailPrice * 0.95).toFixed(2));
    setBag((prev) => {
      const existing = prev.find((i) => i.sku === sku);
      if (existing) {
        if (existing.qty + qty > available) {
          addToast('error', `Only ${available} unit(s) of ${prod.name} available.`);
          return prev;
        }
        return prev.map((i) => (i.sku === sku ? { ...i, qty: i.qty + qty } : i));
      }
      return [
        ...prev,
        {
          sku: prod.sku,
          name: prod.name,
          retailPrice: prod.retailPrice,
          vipPrice,
          qty: Math.min(qty, available),
          imageUrl: prod.imageUrl,
        },
      ];
    });
    addToast('success', `${prod.name} added to your bag.`);
  };

  const updateBagQty = (sku: string, delta: number) => {
    const prod = products.find((p) => p.sku === sku);
    const available = prod ? Math.max(0, prod.stock - (prod.reserved || 0)) : 99;
    setBag((prev) =>
      prev
        .map((i) => {
          if (i.sku !== sku) return i;
          const nextQty = i.qty + delta;
          if (nextQty > available) {
            addToast('error', `Only ${available} unit(s) available in stock.`);
            return i;
          }
          return { ...i, qty: nextQty };
        })
        .filter((i) => i.qty > 0)
    );
  };

  const removeFromBag = (sku: string) => {
    setBag((prev) => prev.filter((i) => i.sku !== sku));
  };

  const clearBag = () => {
    setBag([]);
  };

  const loadHoldToCart = (hold: Hold) => {
    const prod = products.find((p) => p.sku === hold.sku);
    const maxStock = prod ? Math.max(hold.qty, prod.stock) : hold.qty;
    setCart([
      {
        sku: hold.sku,
        name: hold.productName,
        unitPrice: hold.unitPrice,
        qty: hold.qty,
        maxStock,
      },
    ]);
    setSelectedCustomerId(hold.customerId);
    setActiveHoldId(hold.id);
    addToast('info', `Loaded ${hold.id} (${hold.customerName}) into POS Checkout.`);
  };

  const loadOrderToCart = (order: Order) => {
    setCart(
      order.items.map((i) => ({
        sku: i.sku,
        name: i.productName,
        unitPrice: i.unitPrice,
        qty: i.qty,
        maxStock: 99,
      }))
    );
    setSelectedCustomerId(order.customerId);
    setActiveHoldId(null);
    addToast('info', `Resumed parked cart ${order.id}.`);
  };

  return (
    <BrmsContext.Provider
      value={{
        session,
        loading,
        branches,
        terminals,
        staff,
        customers,
        suppliers,
        products,
        shifts,
        orders,
        holds,
        inquiries,
        purchaseOrders,
        auditLogs,
        policies,
        cart,
        setCart,
        selectedCustomerId,
        activeHoldId,
        bag,
        addToBag,
        updateBagQty,
        removeFromBag,
        clearBag,
        scanReady,
        armScanner,
        disarmScanner,
        lastPaidOrder,
        setLastPaidOrder,
        toasts,
        globalSearch,
        setGlobalSearch,
        nextReceiptSeq,
        setSelectedCustomerId,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        loadHoldToCart,
        loadOrderToCart,
        addToast,
        refreshData,
        login,
        registerVip,
        logout,
        lockTerminal,
        unlockTerminal,
        verifyManagerPin,
        apiPost,
        apiPatch,
      }}
    >
      {children}
    </BrmsContext.Provider>
  );
};

export function useBrms() {
  const ctx = useContext(BrmsContext);
  if (!ctx) throw new Error('useBrms must be used within BrmsProvider');
  return ctx;
}
