import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BrmsProvider, useBrms } from './context/BrmsContext';
import { ToastContainer } from './components/ToastContainer';
import { StaffLoginPage } from './pages/StaffLoginPage';
import { CustomerLoginPage } from './pages/CustomerLoginPage';
import { PosCheckoutPage } from './pages/PosCheckoutPage';
import { ReceiptsShiftPage } from './pages/ReceiptsShiftPage';
import { StockLookupPage } from './pages/StockLookupPage';
import { DashboardOverviewPage } from './pages/DashboardOverviewPage';
import { InventoryControlPage } from './pages/InventoryControlPage';
import { PurchaseOrdersPage } from './pages/PurchaseOrdersPage';
import { CustomerInquiriesPage } from './pages/CustomerInquiriesPage';
import { SalesTaxReportsPage } from './pages/SalesTaxReportsPage';
import { AdminConsolePage } from './pages/AdminConsolePage';
import { OnlineCataloguePage } from './pages/OnlineCataloguePage';
import { UserRole } from './types/brms';

const AccessRestrictedPage: React.FC = () => {
  const { session, logout } = useBrms();
  const home =
    session?.user.role === 'cashier'
      ? '/pos'
      : session?.user.role === 'manager'
      ? '/dashboard'
      : session?.user.role === 'admin'
      ? '/admin'
      : '/catalogue';

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF8F6] p-6">
      <div className="max-w-md w-full rounded-2xl bg-white border border-[#E9E4E0] p-8 text-center shadow-sm">
        <span className="inline-block rounded-full bg-[#FEE2E2] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#DC2626]">
          403 • ACCESS RESTRICTED
        </span>
        <h1 className="mt-3 font-serif-display text-2xl font-bold text-[#1F1D1D]">
          Access Restricted
        </h1>
        <p className="mt-2 text-xs text-[#6B6361]">
          Your current role ({session?.user.roleLabel || 'Guest'}) does not have permission to view
          this module.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <a
            href={home}
            className="rounded-xl bg-[#B94A3B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#9B3223]"
          >
            Return to Home
          </a>
          <button
            type="button"
            onClick={logout}
            className="rounded-xl border border-[#E9E4E0] px-4 py-2.5 text-xs font-semibold"
          >
            Switch Account
          </button>
        </div>
      </div>
    </div>
  );
};

const RoleGuard: React.FC<{ allowed: UserRole[]; children: React.ReactNode }> = ({
  allowed,
  children,
}) => {
  const { session } = useBrms();
  if (!session) return <Navigate to="/login/cashier" replace />;
  if (!allowed.includes(session.user.role)) return <AccessRestrictedPage />;
  return <>{children}</>;
};

export function App() {
  return (
    <BrmsProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login/cashier" replace />} />
          <Route path="/login/cashier" element={<StaffLoginPage initialRole="cashier" />} />
          <Route path="/login/manager" element={<StaffLoginPage initialRole="manager" />} />
          <Route path="/login/admin" element={<StaffLoginPage initialRole="admin" />} />
          <Route path="/login/customer" element={<CustomerLoginPage />} />

          {/* Cashier + Manager + Admin */}
          <Route
            path="/pos"
            element={
              <RoleGuard allowed={['cashier', 'manager', 'admin']}>
                <PosCheckoutPage />
              </RoleGuard>
            }
          />
          <Route
            path="/receipts"
            element={
              <RoleGuard allowed={['cashier', 'manager', 'admin']}>
                <ReceiptsShiftPage />
              </RoleGuard>
            }
          />
          <Route
            path="/stock-lookup"
            element={
              <RoleGuard allowed={['cashier', 'manager', 'admin']}>
                <StockLookupPage />
              </RoleGuard>
            }
          />

          {/* Manager + Admin */}
          <Route
            path="/dashboard"
            element={
              <RoleGuard allowed={['manager', 'admin']}>
                <DashboardOverviewPage />
              </RoleGuard>
            }
          />
          <Route
            path="/inventory"
            element={
              <RoleGuard allowed={['manager', 'admin']}>
                <InventoryControlPage />
              </RoleGuard>
            }
          />
          <Route
            path="/purchase-orders"
            element={
              <RoleGuard allowed={['manager', 'admin']}>
                <PurchaseOrdersPage />
              </RoleGuard>
            }
          />
          <Route
            path="/inquiries"
            element={
              <RoleGuard allowed={['manager', 'admin']}>
                <CustomerInquiriesPage />
              </RoleGuard>
            }
          />
          <Route
            path="/reports"
            element={
              <RoleGuard allowed={['manager', 'admin']}>
                <SalesTaxReportsPage />
              </RoleGuard>
            }
          />

          {/* Owner / Admin */}
          <Route
            path="/admin"
            element={
              <RoleGuard allowed={['admin']}>
                <AdminConsolePage />
              </RoleGuard>
            }
          />

          {/* Customer / Guest */}
          <Route path="/catalogue" element={<OnlineCataloguePage />} />
          <Route path="*" element={<Navigate to="/login/cashier" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </BrmsProvider>
  );
}

export default App;
