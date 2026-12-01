import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createInitialDatabase } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'data.json');

function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function loadDb() {
  if (fs.existsSync(DB_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
      if (Array.isArray(parsed.products) && parsed.products.length > 1000) {
        parsed.products = parsed.products.slice(0, 1000);
      }
      return parsed;
    } catch {
      // fallthrough to seed
    }
  }
  const initial = createInitialDatabase();
  fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
  return initial;
}

let db = loadDb();

function saveDb() {
  const dbPath = DB_PATH;
  const tmpPath = dbPath + '.tmp';
  try {
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
    fs.renameSync(tmpPath, dbPath);
  } catch {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    throw new Error('Failed to write database atomically');
  }
}

function appendAudit({ actorName, actorRole, branchId, terminalId = 'TERM-01', action, entityType, entityId, beforeValue = null, afterValue = null }) {
  const prevHash = db.auditLogs.length > 0 ? db.auditLogs[0].entryHash : 'GENESIS_0000000000';
  const createdAt = new Date().toISOString();
  const payload = JSON.stringify({ actorName, actorRole, branchId, action, entityType, entityId, beforeValue, afterValue, prevHash, createdAt });
  const entryHash = sha256(payload);
  const entry = {
    id: db.auditLogs.length + 1,
    actorName,
    actorRole,
    branchId,
    terminalId,
    action,
    entityType,
    entityId,
    beforeValue,
    afterValue,
    prevHash,
    entryHash,
    createdAt,
  };
  db.auditLogs.unshift(entry);
  saveDb();
  return entry;
}

// Auto-expire 24h holds and restore stock
function sweepExpiredHolds() {
  const now = Date.now();
  let changed = false;
  for (const hold of db.holds) {
    if (['Confirmed Hold', 'Ready for Pickup', 'New Request'].includes(hold.status)) {
      if (new Date(hold.expiresAt).getTime() <= now) {
        hold.status = 'Expired';
        const prod = db.products.find((p) => p.sku === hold.sku);
        if (prod) {
          prod.reserved = Math.max(0, (prod.reserved || 0) - hold.qty);
        }
        appendAudit({
          actorName: 'System Scheduler',
          actorRole: 'System',
          branchId: hold.branchId,
          action: `Auto-released expired 24h hold ${hold.id} (${hold.sku} x${hold.qty})`,
          entityType: 'hold',
          entityId: hold.id,
        });
        changed = true;
      }
    }
  }
  if (changed) saveDb();
}

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  sweepExpiredHolds();
  res.json({ ok: true, time: new Date().toISOString(), branches: db.branches.length });
});

// --- AUTHENTICATION ---
app.post('/api/auth/login', (req, res) => {
  const { role, identifier, secret, branchId, terminalId, twoFactorCode, openingFloat } = req.body;

  if (role === 'customer') {
    const cust = db.customers.find(
      (c) =>
        c.email.toLowerCase() === String(identifier || '').trim().toLowerCase() || c.mobile.replace(/\s+/g, '') === String(identifier || '').trim().replace(/\s+/g, '') || c.vipCode.toLowerCase() === String(identifier || '').trim().toLowerCase() ||
        c.mobile.replace(/\s+/g, '') === String(identifier || '').trim().replace(/\s+/g, '') ||
        c.vipCode.toLowerCase() === String(identifier || '').trim().toLowerCase()
    );
    if (!cust) {
      return res.status(401).json({ error: 'VIP member account not found. Please check your email or mobile (+63).' });
    }
    if (!secret || String(secret).length < 6) {
      return res.status(401).json({ error: 'Invalid password. Must be at least 6 characters.' });
    }
    return res.json({
      token: crypto.randomUUID(),
      user: {
        id: cust.id,
        fullName: cust.fullName,
        email: cust.email,
        role: 'customer',
        roleLabel: cust.tier,
        branchId: branchId || 'BR-01',
        branchName: 'Green Hills Flagship',
        terminalId: 'ONLINE',
        customerId: cust.id,
        vipTier: cust.tier,
        discountRate: cust.discountRate,
      },
      isLocked: false,
    });
  }

  const staffUser = db.staff.find(
    (u) =>
      u.email.toLowerCase() === String(identifier || '').trim().toLowerCase() ||
      u.employeeId.toLowerCase() === String(identifier || '').trim().toLowerCase()
  );

  if (!staffUser) {
    return res.status(401).json({ error: 'Account not found. Verify your work email or Employee ID.' });
  }
  if (staffUser.status === 'Suspended' || staffUser.status === 'Deactivated') {
    return res.status(403).json({ error: `Account is ${staffUser.status}. Contact Store Manager or HQ Admin.` });
  }
  if (staffUser.failedAttempts >= 5) {
    staffUser.status = 'Suspended';
    saveDb();
    return res.status(403).json({ error: 'Account locked after 5 failed login attempts. Contact HQ Admin.' });
  }
  if (staffUser.role !== role) {
    return res.status(403).json({ error: `This account is registered as ${staffUser.roleLabel}, not ${role}.` });
  }

  const validSecret =
    role === 'cashier'
      ? secret === staffUser.pin || secret === staffUser.password
      : secret === staffUser.password;

  if (!validSecret) {
    staffUser.failedAttempts = (staffUser.failedAttempts || 0) + 1;
    saveDb();
    const remaining = Math.max(0, 5 - staffUser.failedAttempts);
    return res.status(401).json({
      error:
        remaining > 0
          ? `Invalid credentials. ${remaining} attempt(s) remaining before account lock.`
          : 'Account locked after 5 failed attempts.',
    });
  }

  if ((role === 'admin' || (role === 'manager' && db.policies.require2FAForAdminManager)) && role === 'admin') {
    if (!twoFactorCode || String(twoFactorCode).replace(/\D/g, '').length !== 6) {
      return res.status(401).json({ error: 'Valid 6-digit Authenticator / YubiKey 2FA code is required.' });
    }
  }

  staffUser.failedAttempts = 0;

  let activeShiftId = 'SHF-412';
  if (role === 'cashier') {
    const existingOpen = db.shifts.find((s) => s.terminalId === (terminalId || 'TERM-01') && s.status === 'Open');
    if (existingOpen) {
      activeShiftId = existingOpen.id;
    } else {
      const newShift = {
        id: `SHF-${413 + db.shifts.length}`,
        branchId: branchId || staffUser.branchId,
        terminalId: terminalId || 'TERM-01',
        cashierId: staffUser.id,
        cashierName: staffUser.fullName,
        openingFloat: Number(openingFloat || 5000),
        floatVerifiedBy: 'Kerwin Noja (Store Manager)',
        status: 'Open',
        openedAt: new Date().toISOString(),
      };
      db.shifts.unshift(newShift);
      activeShiftId = newShift.id;
    }
  }

  const branchObj = db.branches.find((b) => b.id === (branchId || staffUser.branchId)) || db.branches[0];
  appendAudit({
    actorName: staffUser.fullName,
    actorRole: staffUser.roleLabel,
    branchId: staffUser.branchId,
    terminalId: terminalId || 'TERM-01',
    action: `Signed in to ${role.toUpperCase()} portal`,
    entityType: 'auth',
    entityId: staffUser.id,
  });

  saveDb();
  res.json({
    token: crypto.randomUUID(),
    user: {
      id: staffUser.id,
      fullName: staffUser.fullName,
      email: staffUser.email,
      role: staffUser.role,
      roleLabel: staffUser.roleLabel,
      branchId: staffUser.branchId === 'ALL' ? 'BR-01' : staffUser.branchId,
      branchName: staffUser.branchId === 'ALL' ? 'HQ Master Console' : branchObj.name,
      terminalId: terminalId || 'TERM-01',
    },
    shiftId: activeShiftId,
    isLocked: false,
  });
});

app.post('/api/auth/register-vip', (req, res) => {
  const { fullName, email, mobile, password } = req.body;
  if (!fullName || !email || !mobile || !password || password.length < 6) {
    return res.status(400).json({ error: 'All fields are required and password must be at least 6 characters.' });
  }
  if (db.customers.some((c) => c.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const newCustomer = {
    id: `CUST-${String(db.customers.length + 1).padStart(2, '0')}`,
    vipCode: `CC-VIP-${890 + db.customers.length}`,
    fullName,
    email,
    mobile,
    tier: 'VIP Silver',
    discountRate: 0.03,
    lifetimeSpend: 0,
    visitsCount: 0,
    returnsCount: 0,
    clientSince: 'Nov 2026',
  };
  db.customers.push(newCustomer);
  saveDb();
  res.status(201).json({
    token: crypto.randomUUID(),
    user: {
      id: newCustomer.id,
      fullName: newCustomer.fullName,
      email: newCustomer.email,
      role: 'customer',
      roleLabel: newCustomer.tier,
      branchId: 'BR-01',
      branchName: 'Green Hills Flagship',
      terminalId: 'ONLINE',
      customerId: newCustomer.id,
      vipTier: newCustomer.tier,
      discountRate: newCustomer.discountRate,
    },
    isLocked: false,
  });
});

app.post('/api/auth/request-pin-reset', (req, res) => {
  const { identifier } = req.body;
  appendAudit({
    actorName: identifier || 'Unknown Cashier',
    actorRole: 'Cashier',
    branchId: 'BR-01',
    action: `Requested POS PIN reset for ${identifier || 'terminal'}`,
    entityType: 'auth',
    entityId: identifier,
  });
  res.json({ ok: true, message: 'PIN reset request dispatched to Store Manager.' });
});

app.post('/api/auth/verify-manager-pin', (req, res) => {
  const { pin } = req.body;
  const mgr = db.staff.find((u) => (u.role === 'manager' || u.role === 'admin') && u.pin === String(pin) && u.status === 'Active');
  if (!mgr) {
    return res.status(401).json({ error: 'Invalid Manager / Owner PIN.' });
  }
  res.json({ ok: true, managerName: mgr.fullName, managerRole: mgr.roleLabel });
});

// --- BOOTSTRAP STATE ---
app.get('/api/bootstrap', (req, res) => {
  sweepExpiredHolds();
  res.json({
    branches: db.branches,
    terminals: db.terminals,
    staff: db.staff.map(({ password, ...rest }) => rest),
    customers: db.customers,
    suppliers: db.suppliers,
    products: db.products,
    shifts: db.shifts,
    orders: db.orders,
    holds: db.holds,
    inquiries: db.inquiries,
    purchaseOrders: db.purchaseOrders,
    auditLogs: db.auditLogs,
    policies: db.policies,
  });
});

// --- POS CHECKOUT ---
app.post('/api/orders', (req, res) => {
  const {
    branchId = 'BR-01',
    terminalId = 'TERM-01',
    shiftId = 'SHF-412',
    cashierId,
    cashierName,
    customerId,
    items,
    manualDiscountPercent = 0,
    paymentMethod = 'Cash',
    splitDetails,
    tenderedAmount,
    status = 'Paid',
    holdId,
  } = req.body;

  if (!items || !items.length) {
    return res.status(400).json({ error: 'Cart is empty.' });
  }

  // Validate stock
  if (status === 'Paid') {
    for (const item of items) {
      const prod = db.products.find((p) => p.sku === item.sku);
      if (!prod) return res.status(404).json({ error: `SKU ${item.sku} not found.` });
      const available = prod.stock - (holdId ? 0 : prod.reserved || 0);
      if (item.qty > prod.stock) {
        return res.status(400).json({ error: `Insufficient stock for ${prod.name} (${prod.stock} left).` });
      }
      if (!holdId && item.qty > available) {
        return res.status(400).json({ error: `${prod.name} has ${prod.reserved} reserved unit(s); only ${available} available for walk-in.` });
      }
    }
  }

  const customer = customerId ? db.customers.find((c) => c.id === customerId) : null;
  const vipRate = customer ? customer.discountRate : 0;
  const effectiveDiscountRate = Math.max(vipRate, Number(manualDiscountPercent || 0) / 100);

  const orderItems = items.map((i) => ({
    sku: i.sku,
    productName: i.name,
    qty: i.qty,
    unitPrice: i.unitPrice,
    lineTotal: Number((i.qty * i.unitPrice).toFixed(2)),
  }));

  const grossSubtotal = orderItems.reduce((s, i) => s + i.lineTotal, 0);
  const discountAmount = Number((grossSubtotal * effectiveDiscountRate).toFixed(2));
  const totalDue = Number((grossSubtotal - discountAmount).toFixed(2));
  const netSalesExVat = Number((totalDue / 1.12).toFixed(2));
  const outputVat = Number((totalDue - netSalesExVat).toFixed(2));
  const paid = status === 'Paid' ? Number(tenderedAmount || totalDue) : 0;
  const changeDue = status === 'Paid' ? Number(Math.max(0, paid - totalDue).toFixed(2)) : 0;

  const seq = db.nextReceiptSeq++;
  const order = {
    id: `ORD-2026-${seq}`,
    receiptNumber: `CC-INV-2026-0${seq}`,
    branchId,
    terminalId,
    shiftId,
    cashierId: cashierId || 'USR-02',
    cashierName: cashierName || 'Dianne Salazar',
    customerId: customer ? customer.id : null,
    customerName: customer ? customer.fullName : 'Walk-in Guest',
    customerTier: customer ? customer.tier : 'Walk-in',
    status,
    items: orderItems,
    grossSubtotal,
    discountAmount,
    discountLabel:
      effectiveDiscountRate > 0
        ? `${customer && vipRate >= effectiveDiscountRate ? customer.tier : 'Manual'} (-${Math.round(effectiveDiscountRate * 100)}%)`
        : '',
    netSalesExVat,
    outputVat,
    totalDue,
    paymentMethod,
    splitDetails,
    tenderedAmount: paid,
    changeDue,
    reprintCount: 0,
    createdAt: new Date().toISOString(),
  };

  if (status === 'Paid') {
    for (const item of orderItems) {
      const prod = db.products.find((p) => p.sku === item.sku);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.qty);
        if (holdId) {
          prod.reserved = Math.max(0, (prod.reserved || 0) - item.qty);
        }
      }
    }
    if (customer) {
      customer.lifetimeSpend = Number((customer.lifetimeSpend + totalDue).toFixed(2));
      customer.visitsCount += 1;
    }
    if (holdId) {
      const hold = db.holds.find((h) => h.id === holdId);
      if (hold) hold.status = 'Converted to POS Sale';
      const inq = db.inquiries.find((q) => q.holdId === holdId);
      if (inq) inq.status = 'Converted to POS Sale';
    }
  }

  db.orders.unshift(order);
  appendAudit({
    actorName: order.cashierName,
    actorRole: 'Cashier',
    branchId,
    terminalId,
    action: `${status === 'Parked' ? 'Parked cart' : 'Completed sale'} ${order.id} (₱${totalDue.toFixed(2)}) via ${paymentMethod}`,
    entityType: 'order',
    entityId: order.id,
    afterValue: { totalDue, itemsCount: orderItems.length },
  });

  saveDb();
  res.status(201).json({ order, products: db.products, holds: db.holds, inquiries: db.inquiries });
});

app.post('/api/orders/:id/reprint', (req, res) => {
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  order.reprintCount = (order.reprintCount || 0) + 1;
  appendAudit({
    actorName: req.body.actorName || 'Dianne Salazar',
    actorRole: req.body.actorRole || 'Cashier',
    branchId: order.branchId,
    action: `Reprinted receipt ${order.id} (Reprint #${order.reprintCount})`,
    entityType: 'order',
    entityId: order.id,
  });
  saveDb();
  res.json({ order });
});

app.post('/api/orders/:id/void', (req, res) => {
  const { managerPin, reason, actorName } = req.body;
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const mgr = db.staff.find((u) => (u.role === 'manager' || u.role === 'admin') && u.pin === String(managerPin) && u.status === 'Active');
  if (!mgr) return res.status(401).json({ error: 'Valid Manager PIN required to approve void/refund.' });

  if (order.status === 'Paid') {
    for (const item of order.items) {
      const prod = db.products.find((p) => p.sku === item.sku);
      if (prod) prod.stock += item.qty;
    }
  }
  order.status = 'Voided';
  order.voidReason = reason || 'Void approved by Manager';

  appendAudit({
    actorName: mgr.fullName,
    actorRole: mgr.roleLabel,
    branchId: order.branchId,
    action: `Approved VOID for ${order.id} (₱${order.totalDue.toFixed(2)}) — requested by ${actorName || order.cashierName}`,
    entityType: 'order',
    entityId: order.id,
    afterValue: { status: 'Voided', reason: order.voidReason },
  });
  saveDb();
  res.json({ order, products: db.products });
});

// --- SHIFT CLOSE ---
app.post('/api/shifts/:id/close', (req, res) => {
  const { countedCash, varianceNote, managerPin } = req.body;
  const shift = db.shifts.find((s) => s.id === req.params.id);
  if (!shift) return res.status(404).json({ error: 'Shift not found.' });

  const shiftCashSales = db.orders
    .filter((o) => o.shiftId === shift.id && o.status === 'Paid' && o.paymentMethod === 'Cash')
    .reduce((s, o) => s + o.totalDue, 0);
  const expectedCash = Number((shift.openingFloat + shiftCashSales).toFixed(2));
  const variance = Number((Number(countedCash) - expectedCash).toFixed(2));

  if (Math.abs(variance) > 0.01) {
    const mgr = db.staff.find((u) => (u.role === 'manager' || u.role === 'admin') && u.pin === String(managerPin));
    if (!mgr) {
      return res.status(401).json({ error: 'Cash variance detected. Manager PIN is required to close shift.' });
    }
  }

  shift.status = 'Closed';
  shift.closedAt = new Date().toISOString();
  shift.expectedCash = expectedCash;
  shift.countedCash = Number(countedCash);
  shift.variance = variance;
  shift.varianceNote = varianceNote || '';

  appendAudit({
    actorName: shift.cashierName,
    actorRole: 'Cashier',
    branchId: shift.branchId,
    terminalId: shift.terminalId,
    action: `Closed Shift ${shift.id} (Expected ₱${expectedCash.toFixed(2)}, Counted ₱${Number(countedCash).toFixed(2)}, Variance ₱${variance.toFixed(2)})`,
    entityType: 'shift',
    entityId: shift.id,
  });
  saveDb();
  res.json({ shift });
});

// --- INVENTORY & SKUs ---
app.post('/api/products', (req, res) => {
  const prod = req.body;
  if (!prod.sku || !prod.name) return res.status(400).json({ error: 'SKU and Product Name are required.' });
  if (db.products.some((p) => p.sku === prod.sku)) return res.status(409).json({ error: 'SKU already exists.' });
  const newProd = {
    sku: prod.sku,
    name: prod.name,
    subtitle: prod.subtitle || prod.supplierName || 'Boutique Collection',
    category: prod.category || 'Dresses & Apparel',
    supplierId: prod.supplierId || 'SUP-01',
    supplierName: prod.supplierName || 'Manila Apparel Co.',
    unitCost: Number(prod.unitCost || 0),
    retailPrice: Number(prod.retailPrice || 0),
    stock: Number(prod.stock || 0),
    reserved: 0,
    parLevel: Number(prod.parLevel || 6),
    rackLocation: prod.rackLocation || 'Stockroom A-01',
    variantsSummary: prod.variantsSummary || 'Standard',
    colorSizeNote: prod.colorSizeNote || 'Standard',
    imageUrl: prod.imageUrl || 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=600&q=80',
  };
  db.products.unshift(newProd);
  appendAudit({
    actorName: req.body.actorName || 'Kerwin Noja',
    actorRole: req.body.actorRole || 'Store Manager',
    branchId: 'BR-01',
    action: `Added new SKU ${newProd.sku} (${newProd.name}) at ₱${newProd.retailPrice.toFixed(2)}`,
    entityType: 'product',
    entityId: newProd.sku,
  });
  saveDb();
  res.status(201).json({ product: newProd, products: db.products });
});

app.post('/api/products/:sku/audit', (req, res) => {
  const { countedQty, reason, actorName, actorRole } = req.body;
  const prod = db.products.find((p) => p.sku === req.params.sku);
  if (!prod) return res.status(404).json({ error: 'SKU not found.' });
  if (!reason) return res.status(400).json({ error: 'Adjustment reason is required.' });
  const prevStock = prod.stock;
  prod.stock = Math.max(0, Number(countedQty));
  const diff = prod.stock - prevStock;
  appendAudit({
    actorName: actorName || 'Kerwin Noja',
    actorRole: actorRole || 'Store Manager',
    branchId: 'BR-01',
    action: `Performed Stock Audit on ${prod.sku} (${diff >= 0 ? '+' : ''}${diff} units: ${prevStock} -> ${prod.stock}) — ${reason}`,
    entityType: 'inventory',
    entityId: prod.sku,
    beforeValue: { stock: prevStock },
    afterValue: { stock: prod.stock, reason },
  });
  saveDb();
  res.json({ product: prod, products: db.products });
});

// --- PURCHASE ORDERS ---
app.post('/api/purchase-orders', (req, res) => {
  const { supplierId, items, status = 'Sent to Supplier', managerPin, actorName } = req.body;
  const supplier = db.suppliers.find((s) => s.id === supplierId) || db.suppliers[0];
  const totalCost = items.reduce((s, i) => s + i.orderedQty * i.unitCost, 0);

  if (totalCost > 25000 && status !== 'Draft') {
    const mgr = db.staff.find((u) => (u.role === 'manager' || u.role === 'admin') && u.pin === String(managerPin));
    if (!mgr) {
      return res.status(401).json({ error: 'Purchase orders above ₱25,000.00 require Manager PIN approval.' });
    }
  }

  const po = {
    id: `PO-2026-0${90 + db.purchaseOrders.length}`,
    branchId: 'BR-01',
    supplierId: supplier.id,
    supplierName: supplier.name,
    supplierCategory: supplier.categoryFocus,
    status,
    items: items.map((i) => ({ ...i, receivedQty: 0 })),
    totalCost,
    expectedDelivery: 'In 2 Business Days',
    createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
  };
  db.purchaseOrders.unshift(po);
  appendAudit({
    actorName: actorName || 'Kerwin Noja',
    actorRole: 'Store Manager',
    branchId: 'BR-01',
    action: `Created ${po.id} for ${po.supplierName} (₱${totalCost.toFixed(2)}) [${status}]`,
    entityType: 'purchase_order',
    entityId: po.id,
  });
  saveDb();
  res.status(201).json({ po, purchaseOrders: db.purchaseOrders });
});

app.post('/api/purchase-orders/:id/receive', (req, res) => {
  const { receivedItems, actorName } = req.body;
  const po = db.purchaseOrders.find((p) => p.id === req.params.id);
  if (!po) return res.status(404).json({ error: 'Purchase order not found.' });

  let allReceived = true;
  for (const item of po.items) {
    const qtyAdd = Number((receivedItems && receivedItems[item.sku]) ?? (item.orderedQty - item.receivedQty));
    if (qtyAdd > 0) {
      const actualAdd = Math.min(qtyAdd, item.orderedQty - item.receivedQty);
      item.receivedQty += actualAdd;
      const prod = db.products.find((p) => p.sku === item.sku);
      if (prod) prod.stock += actualAdd;
    }
    if (item.receivedQty < item.orderedQty) allReceived = false;
  }

  po.status = allReceived ? 'Received' : 'Partially Received';
  appendAudit({
    actorName: actorName || 'Kerwin Noja',
    actorRole: 'Store Manager',
    branchId: po.branchId,
    action: `Received delivery for ${po.id} — status: ${po.status}`,
    entityType: 'purchase_order',
    entityId: po.id,
  });
  saveDb();
  res.json({ po, purchaseOrders: db.purchaseOrders, products: db.products });
});

// --- HOLDS & INQUIRIES ---
app.post('/api/holds', (req, res) => {
  const { customerId, sku, qty = 1, variantNote = 'Standard', rackLocation = 'Fitting Rack VIP-01', actorName } = req.body;
  const prod = db.products.find((p) => p.sku === sku);
  const cust = db.customers.find((c) => c.id === customerId) || db.customers[0];
  if (!prod) return res.status(404).json({ error: 'SKU not found.' });
  if (prod.stock - (prod.reserved || 0) < qty) {
    return res.status(400).json({ error: 'Insufficient unreserved stock to place hold.' });
  }

  prod.reserved = (prod.reserved || 0) + Number(qty);
  const hold = {
    id: `HOLD-2026-0${43 + db.holds.length}`,
    branchId: 'BR-01',
    customerId: cust.id,
    customerName: cust.fullName,
    customerTier: cust.tier,
    sku: prod.sku,
    productName: prod.name,
    variantNote,
    qty: Number(qty),
    unitPrice: prod.retailPrice,
    rackLocation,
    status: 'Confirmed Hold',
    expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    createdAt: new Date().toISOString(),
  };
  db.holds.unshift(hold);
  appendAudit({
    actorName: actorName || cust.fullName,
    actorRole: actorName ? 'Staff' : 'VIP Customer',
    branchId: 'BR-01',
    action: `Created 24h hold ${hold.id} for ${prod.sku} x${qty} (${cust.fullName})`,
    entityType: 'hold',
    entityId: hold.id,
  });
  saveDb();
  res.status(201).json({ hold, holds: db.holds, products: db.products });
});

app.post('/api/holds/:id/cancel', (req, res) => {
  const hold = db.holds.find((h) => h.id === req.params.id);
  if (!hold) return res.status(404).json({ error: 'Hold not found.' });
  if (['Confirmed Hold', 'Ready for Pickup', 'New Request'].includes(hold.status)) {
    const prod = db.products.find((p) => p.sku === hold.sku);
    if (prod) prod.reserved = Math.max(0, (prod.reserved || 0) - hold.qty);
  }
  hold.status = 'Cancelled';
  saveDb();
  res.json({ hold, holds: db.holds, products: db.products });
});

app.post('/api/inquiries', (req, res) => {
  const { customerId, sku, message, channel = 'VIP Portal Concierge' } = req.body;
  const cust = db.customers.find((c) => c.id === customerId) || db.customers[0];
  const prod = db.products.find((p) => p.sku === sku) || db.products[0];
  const inq = {
    id: `INQ-2026-${105 + db.inquiries.length}`,
    branchId: 'BR-01',
    customerId: cust.id,
    customerName: cust.fullName,
    customerTier: cust.tier,
    customerEmail: cust.email,
    customerMobile: cust.mobile,
    lifetimeSpend: cust.lifetimeSpend,
    visitsCount: cust.visitsCount,
    returnsCount: cust.returnsCount,
    clientSince: cust.clientSince,
    sku: prod.sku,
    productName: prod.name,
    variantNote: prod.colorSizeNote,
    unitPrice: prod.retailPrice,
    channel,
    message,
    status: 'New Request',
    internalNotes: [],
    createdAt: new Date().toISOString(),
  };
  db.inquiries.unshift(inq);
  saveDb();
  res.status(201).json({ inquiry: inq, inquiries: db.inquiries });
});

app.post('/api/inquiries/:id/action', (req, res) => {
  const { action, note, actorName } = req.body;
  const inq = db.inquiries.find((i) => i.id === req.params.id);
  if (!inq) return res.status(404).json({ error: 'Inquiry not found.' });

  if (action === 'reserve') {
    const prod = db.products.find((p) => p.sku === inq.sku);
    if (prod && prod.stock - (prod.reserved || 0) >= 1) {
      prod.reserved = (prod.reserved || 0) + 1;
      const hold = {
        id: `HOLD-2026-0${43 + db.holds.length}`,
        branchId: inq.branchId,
        customerId: inq.customerId,
        customerName: inq.customerName,
        customerTier: inq.customerTier,
        sku: inq.sku,
        productName: inq.productName,
        variantNote: inq.variantNote,
        qty: 1,
        unitPrice: inq.unitPrice,
        rackLocation: 'Fitting Rack VIP-01',
        status: 'Confirmed Hold',
        expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
      };
      db.holds.unshift(hold);
      inq.holdId = hold.id;
      inq.status = 'Reserved / 24h Hold';
      inq.internalNotes.push({
        author: actorName || 'Kerwin Noja (Store Manager)',
        text: `Reserved 1 unit (${hold.id}) on Fitting Rack VIP-01 for 24h.`,
        timestamp: new Date().toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }),
      });
    } else {
      return res.status(400).json({ error: 'Insufficient unreserved stock to reserve.' });
    }
  } else if (action === 'decline') {
    inq.status = 'Declined';
    if (inq.holdId) {
      const hold = db.holds.find((h) => h.id === inq.holdId);
      if (hold && ['Confirmed Hold', 'Ready for Pickup'].includes(hold.status)) {
        hold.status = 'Declined';
        const prod = db.products.find((p) => p.sku === hold.sku);
        if (prod) prod.reserved = Math.max(0, (prod.reserved || 0) - hold.qty);
      }
    }
  } else if (action === 'note' && note) {
    inq.internalNotes.push({
      author: actorName || 'Kerwin Noja (Store Manager)',
      text: note,
      timestamp: new Date().toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }),
    });
  }

  saveDb();
  res.json({ inquiry: inq, inquiries: db.inquiries, holds: db.holds, products: db.products });
});

// --- ADMIN GOVERNANCE ---
app.post('/api/staff', (req, res) => {
  const { fullName, email, mobile, employeeId, role, branchId, permissions, pin, actorName } = req.body;
  if (!fullName || !email || !pin || pin.length !== 4) {
    return res.status(400).json({ error: 'Full name, email, and 4-digit PIN are required.' });
  }
  const branch = db.branches.find((b) => b.id === branchId) || db.branches[0];
  const roleLabel = role === 'admin' ? 'Owner / Admin' : role === 'manager' ? 'Store Manager' : 'Cashier';
  const newStaff = {
    id: `USR-${String(db.staff.length + 1).padStart(2, '0')}`,
    fullName,
    email,
    employeeId: employeeId || `CC-EMP-0${430 + db.staff.length}`,
    mobile: mobile || '+63 917 000 0000',
    role,
    roleLabel,
    branchId: branchId || 'BR-01',
    branchName: branchId === 'ALL' ? 'HQ Master Console' : branch.name,
    terminalAccess: role === 'admin' ? 'Master Root Access' : role === 'manager' ? 'POS + Inv + PO' : 'POS Terminal 01',
    permissions: permissions || ['pos_checkout'],
    pin,
    password: role === 'admin' ? 'AdminMaster2026!' : role === 'manager' ? 'Manager@2026' : 'Cashier@2026',
    status: 'Active',
    failedAttempts: 0,
  };
  db.staff.unshift(newStaff);
  appendAudit({
    actorName: actorName || 'Aira Balane Tabudlong',
    actorRole: 'Owner / Admin',
    branchId: 'ALL',
    action: `Provisioned staff account ${newStaff.fullName} (${roleLabel}) at ${newStaff.branchName}`,
    entityType: 'staff',
    entityId: newStaff.id,
  });
  saveDb();
  res.status(201).json({ staff: db.staff.map(({ password, ...rest }) => rest) });
});

app.patch('/api/staff/:id/status', (req, res) => {
  const { status, actorName } = req.body;
  const member = db.staff.find((u) => u.id === req.params.id);
  if (!member) return res.status(404).json({ error: 'Staff member not found.' });
  const prev = member.status;
  member.status = status;
  if (status === 'Active') member.failedAttempts = 0;
  appendAudit({
    actorName: actorName || 'Aira Balane Tabudlong',
    actorRole: 'Owner / Admin',
    branchId: member.branchId,
    action: `Changed status of ${member.fullName} from ${prev} to ${status}`,
    entityType: 'staff',
    entityId: member.id,
  });
  saveDb();
  res.json({ staff: db.staff.map(({ password, ...rest }) => rest) });
});

app.patch('/api/policies', (req, res) => {
  const prev = { ...db.policies };
  db.policies = { ...db.policies, ...req.body };
  appendAudit({
    actorName: req.body.actorName || 'Aira Balane Tabudlong',
    actorRole: 'Owner / Admin',
    branchId: 'ALL',
    action: `Updated security & POS governance policies`,
    entityType: 'policy',
    entityId: 'GLOBAL',
    beforeValue: prev,
    afterValue: db.policies,
  });
  saveDb();
  res.json({ policies: db.policies });
});

const PORT = 3001;

// Root route redirect to API docs
app.get('/', (req, res) => {
  res.json({
    message: 'Chic & Chimes BRMS API',
    version: '2.4.12',
    status: 'running',
    documentation: 'All endpoints are prefixed with /api/',
    availableEndpoints: {
      health: '/api/health',
      auth: '/api/auth/*',
      bootstrap: '/api/bootstrap',
      orders: '/api/orders',
      products: '/api/products',
      holds: '/api/holds',
      inquiries: '/api/inquiries',
      purchaseOrders: '/api/purchase-orders',
      staff: '/api/staff',
      policies: '/api/policies'
    }
  });
});

process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! Shutting down...', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('UNHANDLED REJECTION! Shutting down...', reason);
  process.exit(1);
});

process.on('exit', (code) => {
  if (code === 4294967295) {
    console.error('API exited silently with code 4294967295 - likely port 3001 was already in use.');
  }
});

app.listen(PORT, () => {
  console.log(`Chic & Chimes BRMS API running on http://localhost:${PORT}`);
});
