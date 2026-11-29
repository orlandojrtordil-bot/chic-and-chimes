-- Chic & Chimes BRMS — PostgreSQL / Supabase Schema with Row Level Security (RLS)
-- Philippine DPA 2012 (RA 10173) & BIR 12% VAT Compliant

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Branches & Terminals
CREATE TABLE IF NOT EXISTS branches (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  tin TEXT NOT NULL,
  receipt_series TEXT NOT NULL,
  terminal_licenses INTEGER NOT NULL DEFAULT 4,
  active_registers INTEGER NOT NULL DEFAULT 1,
  daily_target NUMERIC(12,2) NOT NULL DEFAULT 60000.00,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS terminals (
  id TEXT PRIMARY KEY,
  branch_id TEXT NOT NULL REFERENCES branches(id),
  name TEXT NOT NULL,
  drawer_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'online',
  opening_float NUMERIC(12,2) NOT NULL DEFAULT 5000.00
);

-- 2. Roles & Users
CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  tier INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  employee_id TEXT UNIQUE NOT NULL,
  mobile TEXT,
  role_id TEXT NOT NULL REFERENCES roles(id),
  branch_id TEXT REFERENCES branches(id),
  terminal_access TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Invited','Active','Suspended','Deactivated')),
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Customers (VIP Tiers)
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  vip_code TEXT UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT,
  mobile TEXT,
  tier TEXT NOT NULL DEFAULT 'Regular' CHECK (tier IN ('Regular','VIP Silver','VIP Gold','VIP Platinum')),
  discount_rate NUMERIC(5,4) NOT NULL DEFAULT 0.0000,
  lifetime_spend NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  visits_count INTEGER NOT NULL DEFAULT 0,
  returns_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Categories, Suppliers, Products, Variants & Inventory
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS suppliers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category_focus TEXT NOT NULL,
  contact_email TEXT,
  lead_time_days INTEGER NOT NULL DEFAULT 2
);

CREATE TABLE IF NOT EXISTS products (
  sku TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  subtitle TEXT,
  category_id TEXT NOT NULL REFERENCES categories(id),
  supplier_id TEXT NOT NULL REFERENCES suppliers(id),
  unit_cost NUMERIC(12,2) NOT NULL,
  retail_price NUMERIC(12,2) NOT NULL,
  par_level INTEGER NOT NULL DEFAULT 6,
  rack_location TEXT NOT NULL,
  image_url TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_variants (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL REFERENCES products(sku) ON DELETE CASCADE,
  label TEXT NOT NULL,
  color TEXT,
  size TEXT,
  stock_qty INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS inventory_levels (
  branch_id TEXT NOT NULL REFERENCES branches(id),
  sku TEXT NOT NULL REFERENCES products(sku),
  on_hand INTEGER NOT NULL DEFAULT 0,
  reserved INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (branch_id, sku)
);

-- 5. Shifts & Cash Drawers
CREATE TABLE IF NOT EXISTS shifts (
  id TEXT PRIMARY KEY,
  branch_id TEXT NOT NULL REFERENCES branches(id),
  terminal_id TEXT NOT NULL REFERENCES terminals(id),
  cashier_id TEXT NOT NULL REFERENCES users(id),
  opening_float NUMERIC(12,2) NOT NULL,
  float_verified_by TEXT,
  expected_cash NUMERIC(12,2) NOT NULL DEFAULT 0,
  counted_cash NUMERIC(12,2),
  variance NUMERIC(12,2),
  variance_note TEXT,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Not Open','Open','Counting','Closed')),
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);

-- 6. Orders, Items, Payments
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  receipt_number TEXT UNIQUE NOT NULL,
  branch_id TEXT NOT NULL REFERENCES branches(id),
  terminal_id TEXT NOT NULL REFERENCES terminals(id),
  shift_id TEXT REFERENCES shifts(id),
  cashier_id TEXT NOT NULL REFERENCES users(id),
  customer_id TEXT REFERENCES customers(id),
  status TEXT NOT NULL DEFAULT 'Paid' CHECK (status IN ('Draft Cart','Parked','Paid','Void Requested','Voided','Refunded')),
  gross_subtotal NUMERIC(12,2) NOT NULL,
  discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_label TEXT,
  net_sales_ex_vat NUMERIC(12,2) NOT NULL,
  output_vat NUMERIC(12,2) NOT NULL,
  total_due NUMERIC(12,2) NOT NULL,
  tendered_amount NUMERIC(12,2) NOT NULL,
  change_due NUMERIC(12,2) NOT NULL DEFAULT 0,
  reprint_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  sku TEXT NOT NULL REFERENCES products(sku),
  product_name TEXT NOT NULL,
  qty INTEGER NOT NULL,
  unit_price NUMERIC(12,2) NOT NULL,
  line_total NUMERIC(12,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('Cash','GCash','Maya','Card')),
  amount NUMERIC(12,2) NOT NULL,
  reference_no TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Purchase Orders
CREATE TABLE IF NOT EXISTS purchase_orders (
  id TEXT PRIMARY KEY,
  branch_id TEXT NOT NULL REFERENCES branches(id),
  supplier_id TEXT NOT NULL REFERENCES suppliers(id),
  status TEXT NOT NULL CHECK (status IN ('Draft','Sent to Supplier','Pending Confirmation','In Transit','Partially Received','Received','Cancelled')),
  total_cost NUMERIC(12,2) NOT NULL,
  expected_delivery DATE,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS po_items (
  id TEXT PRIMARY KEY,
  po_id TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  sku TEXT NOT NULL REFERENCES products(sku),
  ordered_qty INTEGER NOT NULL,
  received_qty INTEGER NOT NULL DEFAULT 0,
  unit_cost NUMERIC(12,2) NOT NULL
);

-- 8. Holds & Customer Inquiries
CREATE TABLE IF NOT EXISTS holds (
  id TEXT PRIMARY KEY,
  branch_id TEXT NOT NULL REFERENCES branches(id),
  customer_id TEXT NOT NULL REFERENCES customers(id),
  sku TEXT NOT NULL REFERENCES products(sku),
  variant_note TEXT,
  qty INTEGER NOT NULL DEFAULT 1,
  rack_location TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('New Request','Confirmed Hold','Ready for Pickup','Converted to POS Sale','Expired','Cancelled','Declined')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  hold_id TEXT REFERENCES holds(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  customer_id TEXT NOT NULL REFERENCES customers(id),
  sku TEXT NOT NULL REFERENCES products(sku),
  matching_sku TEXT REFERENCES products(sku),
  channel TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL,
  internal_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Immutable Audit Logs (SHA-256 hash chain)
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  branch_id TEXT NOT NULL,
  terminal_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  before_value JSONB,
  after_value JSONB,
  prev_hash TEXT NOT NULL,
  entry_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Row Level Security (RLS)
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE holds ENABLE ROW LEVEL SECURITY;
ALTER TABLE inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Example RLS policies (enforced via JWT claims in Supabase)
CREATE POLICY staff_branch_orders ON orders
  FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin'
    OR branch_id = auth.jwt() ->> 'branch_id'
  );

CREATE POLICY customer_own_holds ON holds
  FOR SELECT USING (
    auth.jwt() ->> 'role' IN ('cashier','manager','admin')
    OR customer_id = auth.jwt() ->> 'customer_id'
  );

CREATE POLICY append_only_audit_select ON audit_logs
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('manager','admin'));

CREATE POLICY append_only_audit_insert ON audit_logs
  FOR INSERT WITH CHECK (TRUE);
