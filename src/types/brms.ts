export type UserRole = 'cashier' | 'manager' | 'admin' | 'customer';

export interface Branch {
  id: string;
  name: string;
  shortName: string;
  address: string;
  tin: string;
  receiptSeries: string;
  terminalLicenses: number;
  activeRegisters: number;
  dailyTarget: number;
}

export interface Terminal {
  id: string;
  branchId: string;
  name: string;
  drawerNumber: string;
  status: 'online' | 'offline';
  openingFloat: number;
}

export interface StaffUser {
  id: string;
  fullName: string;
  email: string;
  employeeId: string;
  mobile: string;
  role: 'cashier' | 'manager' | 'admin';
  roleLabel: string;
  branchId: string;
  branchName: string;
  terminalAccess: string;
  permissions: string[];
  pin: string;
  status: 'Invited' | 'Active' | 'Suspended' | 'Deactivated';
  failedAttempts: number;
}

export interface Customer {
  id: string;
  vipCode: string;
  fullName: string;
  email: string;
  mobile: string;
  tier: 'Regular' | 'VIP Silver' | 'VIP Gold' | 'VIP Platinum';
  discountRate: number;
  lifetimeSpend: number;
  visitsCount: number;
  returnsCount: number;
  clientSince: string;
}

export interface Product {
  sku: string;
  name: string;
  subtitle: string;
  category: string;
  gender: 'For Men' | 'For Women' | 'Unisex';
  supplierId: string;
  supplierName: string;
  unitCost: number;
  retailPrice: number;
  stock: number;
  reserved: number;
  parLevel: number;
  rackLocation: string;
  variantsSummary: string;
  colorSizeNote: string;
  imageUrl: string;
  description?: string;
  isArchived?: boolean;
}

export interface CartItem {
  sku: string;
  name: string;
  unitPrice: number;
  qty: number;
  maxStock: number;
}

export interface OrderItem {
  sku: string;
  productName: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  receiptNumber: string;
  branchId: string;
  terminalId: string;
  shiftId: string;
  cashierId: string;
  cashierName: string;
  customerId: string | null;
  customerName: string;
  customerTier: string;
  status: 'Draft Cart' | 'Parked' | 'Paid' | 'Void Requested' | 'Voided' | 'Refunded';
  items: OrderItem[];
  grossSubtotal: number;
  discountAmount: number;
  discountLabel: string;
  netSalesExVat: number;
  outputVat: number;
  totalDue: number;
  paymentMethod: 'Cash' | 'GCash' | 'Maya' | 'Card' | 'Split';
  splitDetails?: { method: string; amount: number }[];
  tenderedAmount: number;
  changeDue: number;
  reprintCount: number;
  createdAt: string;
  voidReason?: string;
}

export interface Shift {
  id: string;
  branchId: string;
  terminalId: string;
  cashierId: string;
  cashierName: string;
  openingFloat: number;
  floatVerifiedBy: string;
  status: 'Not Open' | 'Open' | 'Counting' | 'Closed';
  openedAt: string;
  closedAt?: string;
  countedCash?: number;
  expectedCash?: number;
  variance?: number;
  varianceNote?: string;
}

export interface Hold {
  id: string;
  branchId: string;
  customerId: string;
  customerName: string;
  customerTier: string;
  sku: string;
  productName: string;
  variantNote: string;
  qty: number;
  unitPrice: number;
  rackLocation: string;
  status: 'New Request' | 'Confirmed Hold' | 'Ready for Pickup' | 'Converted to POS Sale' | 'Expired' | 'Cancelled' | 'Declined';
  expiresAt: string;
  createdAt: string;
}

export interface Inquiry {
  id: string;
  holdId?: string;
  branchId: string;
  customerId: string;
  customerName: string;
  customerTier: string;
  customerEmail: string;
  customerMobile: string;
  lifetimeSpend: number;
  visitsCount: number;
  returnsCount: number;
  clientSince: string;
  sku: string;
  productName: string;
  variantNote: string;
  unitPrice: number;
  matchingSku?: string;
  channel: string;
  message: string;
  status: 'New Request' | 'Reserved / 24h Hold' | 'Ready for Pickup' | 'Converted to POS Sale' | 'Declined';
  internalNotes: { author: string; text: string; timestamp: string }[];
  createdAt: string;
}

export interface PurchaseOrder {
  id: string;
  branchId: string;
  supplierId: string;
  supplierName: string;
  supplierCategory: string;
  status: 'Draft' | 'Sent to Supplier' | 'Pending Confirmation' | 'In Transit' | 'Partially Received' | 'Received' | 'Cancelled';
  items: {
    sku: string;
    productName: string;
    orderedQty: number;
    receivedQty: number;
    unitCost: number;
  }[];
  totalCost: number;
  expectedDelivery: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: number;
  actorName: string;
  actorRole: string;
  branchId: string;
  terminalId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  beforeValue?: unknown;
  afterValue?: unknown;
  prevHash: string;
  entryHash: string;
  createdAt: string;
}

export interface SecurityPolicies {
  requireManagerPinOver15: boolean;
  autoLock5MinIdle: boolean;
  require2FAForAdminManager: boolean;
  vatRate: number;
  currency: string;
  receiptSeries: string;
}

export interface Supplier {
  id: string;
  name: string;
  categoryFocus: string;
  contactEmail: string;
  leadTimeDays: number;
}

export interface SessionState {
  token: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
    roleLabel: string;
    branchId: string;
    branchName: string;
    terminalId: string;
    customerId?: string;
    vipTier?: string;
    discountRate?: number;
  };
  shiftId?: string;
  isLocked: boolean;
  trustedDevice?: boolean;
}
