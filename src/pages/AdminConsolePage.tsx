import React, { useMemo, useState } from 'react';
import {
  Users,
  Store,
  Landmark,
  ShieldCheck,
  Download,
  UserPlus,
  Search,
  X,
} from 'lucide-react';
import { StaffLayout } from '../components/StaffLayout';
import { useBrms } from '../context/BrmsContext';
import { downloadCSV, formatPHP, formatTimePHT } from '../utils/format';

export const AdminConsolePage: React.FC = () => {
  const { session, staff, branches, auditLogs, policies, orders, products, apiPost, apiPatch, addToast } = useBrms();

  const [staffQuery, setStaffQuery] = useState('');
  const [page, setPage] = useState(1);
  const [showAddStaff, setShowAddStaff] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '+63 ',
    employeeId: '',
    role: 'manager' as 'cashier' | 'manager' | 'admin',
    branchId: 'BR-01',
    permissions: ['pos_checkout', 'inventory_restock', 'issue_po'],
    pin: '',
    sendInvite: true,
  });

  const filteredStaff = useMemo(() => {
    const q = staffQuery.trim().toLowerCase();
    return staff.filter(
      (s) =>
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.roleLabel.toLowerCase().includes(q) ||
        s.branchName.toLowerCase().includes(q)
    );
  }, [staff, staffQuery]);

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filteredStaff.length / pageSize));
  const pagedStaff = filteredStaff.slice((page - 1) * pageSize, page * pageSize);

  const togglePermission = (perm: string) => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(perm)
        ? prev.permissions.filter((p) => p !== perm)
        : [...prev.permissions, perm],
    }));
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiPost('/api/staff', {
        ...form,
        actorName: session?.user.fullName,
      });
      addToast('success', `Staff account created for ${form.fullName}.`);
      setShowAddStaff(false);
      setForm({
        fullName: '',
        email: '',
        mobile: '+63 ',
        employeeId: '',
        role: 'manager',
        branchId: 'BR-01',
        permissions: ['pos_checkout', 'inventory_restock', 'issue_po'],
        pin: '',
        sendInvite: true,
      });
    } catch (err: any) {
      addToast('error', err?.message || 'Unable to create staff account.');
    }
  };

  const handleTogglePolicy = async (key: keyof typeof policies, val: boolean) => {
    await apiPatch('/api/policies', {
      [key]: val,
      actorName: session?.user.fullName,
    });
    addToast('success', 'Security policy updated & audit logged.');
  };

  const handleDownloadAudit = () => {
    downloadCSV(
      'chic-and-chimes-audit-log.csv',
      ['ID', 'Time', 'Actor', 'Role', 'Branch', 'Action', 'Prev Hash', 'Entry Hash'],
      auditLogs.map((a) => [
        a.id,
        a.createdAt,
        a.actorName,
        a.actorRole,
        a.branchId,
        a.action,
        a.prevHash,
        a.entryHash,
      ])
    );
    addToast('success', 'Immutable SHA-256 audit log exported.');
  };

  return (
    <StaffLayout breadcrumb="HQ Master Console • User Roles, Branches & Tax Governance">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-serif-display text-2xl font-bold text-[#1F1D1D]">
              Admin Console &amp; User Governance
            </h1>
            <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-semibold text-[#10B981]">
              • DPA 2012 Certified
            </span>
          </div>
          <p className="mt-1 text-xs text-[#6B6361]">
            Manage boutique staff access, branch configurations, VAT/pricing rules, and RA 10173
            security audit logs.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadAudit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#FAF8F6]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Audit Log (CSV)</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddStaff(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B94A3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9B3223]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Invite Staff User</span>
          </button>
        </div>
      </div>

      {/* Executive HQ Network Overview (distinct from Store Manager dashboard) */}
      <div className="mb-6 rounded-2xl border border-[#E9E4E0] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#231F20] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                <Store className="h-3 w-3" /> Executive HQ
              </span>
              <h2 className="text-base font-bold text-[#1F1D1D]">Network Overview</h2>
            </div>
            <p className="mt-1 text-xs text-[#6B6361]">
              Centralized oversight across Green Hills Flagship (BR-01), BGC High Street (BR-02),
              and Rockwell Power Plant (BR-03).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddStaff(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] px-3 py-1.5 text-xs font-semibold hover:bg-[#FAF8F6]"
            >
              <UserPlus className="h-3.5 w-3.5" /> Manage Staff
            </button>
            <button
              type="button"
              onClick={handleDownloadAudit}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] px-3 py-1.5 text-xs font-semibold hover:bg-[#FAF8F6]"
            >
              <Download className="h-3.5 w-3.5" /> Export Audit CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-4">
          {[
            {
              label: 'NETWORK REVENUE',
              value: formatPHP(
                orders
                  .filter((o) => o.status === 'Paid')
                  .reduce((s, o) => s + o.totalDue, 0),
              ),
              sub: `${orders.filter((o) => o.status === 'Paid').length} settled orders`,
            },
            {
              label: 'ACTIVE STAFF',
              value: `${staff.filter((s) => s.status === 'Active').length} / ${staff.length}`,
              sub: 'Across all role tiers',
            },
            {
              label: 'ACTIVE BRANCHES',
              value: `${branches.length} Locations`,
              sub: 'All terminals reporting online',
            },
            {
              label: 'TAX & COMPLIANCE',
              value: '12% VAT • DPA 2012',
              sub: `BIR Series ${policies.receiptSeries}`,
            },
          ].map((k) => (
            <div key={k.label} className="rounded-xl bg-[#FAF8F6] border border-[#E9E4E0] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
                {k.label}
              </div>
              <div className="mt-1 font-mono-code text-lg font-bold text-[#1F1D1D]">{k.value}</div>
              <div className="text-[11px] text-[#6B6361]">{k.sub}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-xl border border-[#E9E4E0] p-3.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6361] mb-2">
              BRANCH COMPARISON
            </div>
            <div className="space-y-2">
              {branches.map((b) => {
                const rev = orders
                  .filter((o) => o.branchId === b.id && o.status === 'Paid')
                  .reduce((s, o) => s + o.totalDue, 0);
                const orderCount = orders.filter((o) => o.branchId === b.id).length;
                const skuCount = products.filter((p) => ((p as any).branchStock?.[b.id] || 0) > 0).length;
                return (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-[#FAF8F6] px-3 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[#1F1D1D]">
                          {b.name}
                        </div>
                        <div className="font-mono-code text-[10px] text-[#6B6361]">
                          {b.id} • {orderCount} orders • {skuCount} SKUs
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono-code text-sm font-bold text-[#B84A39]">
                      {formatPHP(rev)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[#E9E4E0] p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6361]">
                GOVERNANCE &amp; AUDIT
              </span>
              <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
            </div>
            <div className="space-y-1.5 text-[11px] mb-3">
              <div className="flex items-center justify-between">
                <span className="text-[#6B6361]">Admins / Managers / Cashiers</span>
                <span className="font-mono-code font-semibold text-[#1F1D1D]">
                  {staff.filter((s) => s.role === 'admin').length} /{' '}
                  {staff.filter((s) => s.role === 'manager').length} /{' '}
                  {staff.filter((s) => s.role === 'cashier').length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B6361]">POS security toggles</span>
                <span className="font-mono-code font-semibold text-[#10B981]">
                  {Object.values(policies).filter((v) => v === true).length} active
                </span>
              </div>
            </div>
            <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {auditLogs.slice(0, 3).map((log) => (
                <div key={log.id} className="border-l-2 border-[#B84A39] pl-2 text-[10px]">
                  <div className="text-[#1F1D1D] truncate">
                    <span className="font-semibold">{log.actorName}</span> {log.action}
                  </div>
                  <div className="font-mono-code text-[#9A918E]">
                    {log.branchId} • {log.entryHash.slice(0, 10)}...
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              ACTIVE STAFF ACCOUNTS
            </span>
            <span className="rounded-lg bg-[#FBE3DF] p-1.5 text-[#B94A3B]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">{staff.length} Users</div>
          <div className="mt-1 text-xs text-[#6B6361]">
            {staff.filter((s) => s.role === 'manager').length} Managers •{' '}
            {staff.filter((s) => s.role === 'cashier').length} Cashiers •{' '}
            {staff.filter((s) => s.role === 'admin').length} Admins
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              ACTIVE BOUTIQUE BRANCHES
            </span>
            <span className="rounded-lg bg-[#F3F1EF] p-1.5 text-[#6B6361]">
              <Store className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">
            {branches.length} Locations
          </div>
          <div className="mt-1 text-xs text-[#6B6361]">Green Hills, BGC High Street, Rockwell</div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              TAX &amp; CURRENCY CONFIG
            </span>
            <span className="rounded-lg bg-[#FBE3DF] p-1.5 text-[#B94A3B]">
              <Landmark className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">12% VAT • PHP (₱)</div>
          <div className="mt-1 text-xs text-[#6B6361]">
            BIR Receipt Series Active: {policies.receiptSeries}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              SECURITY &amp; AUDIT HEALTH
            </span>
            <span className="rounded-lg bg-[#ECFDF5] p-1.5 text-[#10B981]">
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">100% Compliant</div>
          <div className="mt-1 text-xs text-[#6B6361]">DPA 2012 • Hash Chain Verified</div>
        </div>
      </div>

      {/* Main Split: Staff Table + Branches (Left) | Security Toggles + Audit Trail (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-[#1F1D1D]">
                  Staff Roles &amp; Access Permissions
                </h2>
                <p className="text-xs text-[#6B6361]">
                  Assigned store scopes, terminal profiles, and authorization tiers.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6B6361]" />
                  <input
                    type="text"
                    value={staffQuery}
                    onChange={(e) => setStaffQuery(e.target.value)}
                    placeholder="Filter staff or role..."
                    className="rounded-xl bg-[#F3F1EF] pl-8 pr-3 py-1.5 text-xs outline-none w-full sm:w-64 md:w-72"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddStaff(true)}
                  className="rounded-xl bg-[#B94A3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#9B3223]"
                >
                  + Add Staff
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E9E4E0] text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
                    <th className="py-2.5 pr-3">STAFF MEMBER</th>
                    <th className="py-2.5 px-3">ROLE TIER</th>
                    <th className="py-2.5 px-3">ASSIGNED BRANCH</th>
                    <th className="py-2.5 px-3">TERMINAL ACCESS</th>
                    <th className="py-2.5 pl-3 text-right">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F1EF]">
                  {pagedStaff.map((u) => (
                    <tr key={u.id} className="hover:bg-[#FAF8F6]">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F3F1EF] text-[11px] font-bold text-[#1F1D1D]">
                            {u.fullName
                              .split(' ')
                              .map((n) => n[0])
                              .slice(0, 2)
                              .join('')}
                          </div>
                          <div>
                            <div className="font-semibold text-[#1F1D1D]">{u.fullName}</div>
                            <div className="text-[11px] text-[#6B6361]">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            u.role === 'admin'
                              ? 'bg-[#1F1D1D] text-white'
                              : u.role === 'manager'
                              ? 'bg-[#FBE3DF] text-[#B94A3B]'
                              : 'bg-[#F3F1EF] text-[#1F1D1D]'
                          }`}
                        >
                          {u.roleLabel}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#6B6361]">{u.branchName}</td>
                      <td className="py-3 px-3 font-mono-code text-[11px] text-[#1F1D1D]">
                        {u.terminalAccess}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            const next = u.status === 'Active' ? 'Suspended' : 'Active';
                            await apiPatch(`/api/staff/${u.id}/status`, {
                              status: next,
                              actorName: session?.user.fullName,
                            });
                            addToast('info', `${u.fullName} is now ${next}.`);
                          }}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            u.status === 'Active'
                              ? 'bg-[#ECFDF5] text-[#10B981]'
                              : 'bg-[#FEE2E2] text-[#DC2626]'
                          }`}
                        >
                          {u.status}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-[#6B6361]">
              <span>
                Showing {pagedStaff.length} of {filteredStaff.length} staff members
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border border-[#E9E4E0] px-2.5 py-1 disabled:opacity-40"
                >
                  Previous
                </button>
                <span>
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-[#E9E4E0] px-2.5 py-1 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>

          {/* Branch Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {branches.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-[#1F1D1D]">{b.name}</span>
                  <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                </div>
                <div className="text-[#6B6361]">
                  {b.terminalLicenses} Terminal Licenses • {b.activeRegisters} Registers Active
                </div>
                <div className="flex justify-between pt-2 border-t border-[#F3F1EF] font-mono-code text-[11px]">
                  <span className="text-[#6B6361]">TIN: {b.tin}</span>
                  <span className="text-[#B94A3B] font-semibold">{b.receiptSeries}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Security Controls & Immutable Audit Trail */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1F1D1D]">Security &amp; POS Controls</h2>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
                3 ACTIVE
              </span>
            </div>

            {[
              {
                key: 'requireManagerPinOver15' as const,
                title: 'Require Manager PIN for Discounts > 15%',
                desc: 'Overrides trigger cashier prompt & manager OTP approval on terminal.',
                checked: policies.requireManagerPinOver15,
              },
              {
                key: 'autoLock5MinIdle' as const,
                title: 'Auto-Lock POS Terminal after 5m Idle',
                desc: 'Prevents unauthorized cashier access during boutique rushes.',
                checked: policies.autoLock5MinIdle,
              },
              {
                key: 'require2FAForAdminManager' as const,
                title: '2FA for Admin & Manager Login',
                desc: 'Enforces Authenticator app or YubiKey verification on cloud sync.',
                checked: policies.require2FAForAdminManager,
              },
            ].map((item) => (
              <div key={item.key} className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#1F1D1D]">{item.title}</div>
                  <div className="text-[11px] text-[#6B6361] mt-0.5">{item.desc}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.checked}
                  onClick={() => handleTogglePolicy(item.key, !item.checked)}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                    item.checked ? 'bg-[#B94A3B]' : 'bg-[#D8D2CD]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                      item.checked ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            ))}

            <div className="rounded-xl bg-[#ECFDF5] px-3 py-2 text-[11px] font-semibold text-[#10B981] flex items-center justify-between">
              <span>DPA 2012 Encryption Mode</span>
              <span className="font-mono-code">AES-256 GCM</span>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#E9E4E0] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#1F1D1D]">Live Immutable Audit Trail</h2>
                <p className="text-[11px] text-[#6B6361]">
                  Real-time system events with cryptographically verified SHA-256 hashes.
                </p>
              </div>
              <span className="font-mono-code text-[10px] text-[#6B6361]">SEC-LOG-PH</span>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {auditLogs.slice(0, 8).map((log) => (
                <div
                  key={log.id}
                  className="border-l-2 border-[#B94A3B] pl-3 py-1 text-xs space-y-0.5"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#6B6361]">
                    <span className="font-mono-code">{formatTimePHT(log.createdAt)}</span>
                    <span className="rounded bg-[#F3F1EF] px-1.5 py-0.5 font-mono-code text-[10px] text-[#1F1D1D]">
                      {log.branchId}
                    </span>
                  </div>
                  <div className="text-[#1F1D1D]">
                    <span className="font-semibold">{log.actorName}</span> {log.action}
                  </div>
                  <div className="font-mono-code text-[10px] text-[#9A918E] truncate">
                    hash: {log.entryHash.slice(0, 14)}...
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Add New Staff Member Modal (matches screenshot #11) */}
      {showAddStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl border border-[#E9E4E0] max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <span className="inline-block rounded-md bg-[#FBE3DF] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#B94A3B]">
                  PERSONNEL ONBOARDING • DPA 2012 COMPLIANT
                </span>
                <h3 className="mt-2 font-serif-display text-xl font-bold text-[#1F1D1D]">
                  Add New Staff Member
                </h3>
                <p className="text-xs text-[#6B6361]">
                  Provision store branch credentials, assign operational role tier, and configure
                  terminal permissions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddStaff(false)}
                className="rounded-lg p-1 hover:bg-[#F3F1EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="mt-5 space-y-5 text-xs">
              {/* Section 1 */}
              <div className="space-y-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#B94A3B]">
                  1. PERSONAL &amp; CONTACT DETAILS
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium mb-1">Full Name *</label>
                    <input
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="Maria Clara Santos"
                      className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Work Email Address *</label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="m.santos@chicandchimes.ph"
                      className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Mobile Number</label>
                    <input
                      value={form.mobile}
                      onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                      placeholder="+63 (917) 842-1920"
                      className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Employee ID / Badge No.</label>
                    <input
                      value={form.employeeId}
                      onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                      placeholder="CC-EMP-0419"
                      className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 font-mono-code outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2 */}
              <div className="space-y-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#B94A3B]">
                  2. ROLE TIER &amp; BRANCH ASSIGNMENT
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium mb-1">Role Tier *</label>
                    <select
                      value={form.role}
                      onChange={(e) => setForm({ ...form, role: e.target.value as any })}
                      className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                    >
                      <option value="cashier">Cashier (Tier 1)</option>
                      <option value="manager">Store Manager (Tier 2)</option>
                      <option value="admin">Owner / Admin (Tier 3)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Assigned Branch Location *</label>
                    <select
                      value={form.branchId}
                      onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                      className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.id})
                        </option>
                      ))}
                      <option value="ALL">All Branches (HQ Master)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 3 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#B94A3B]">
                    3. TERMINAL &amp; OPERATIONAL PERMISSIONS
                  </span>
                  <span className="text-[11px] font-semibold text-[#6B6361]">
                    {form.permissions.length} of 4 Enabled
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      id: 'pos_checkout',
                      title: 'POS Register Checkout',
                      sub: 'Open drawers & process client sales',
                    },
                    {
                      id: 'inventory_restock',
                      title: 'Inventory Restock & SKUs',
                      sub: 'Stock adjustment & count entries',
                    },
                    {
                      id: 'issue_po',
                      title: 'Issue Purchase Orders',
                      sub: 'Orders > ₱25k require Manager PIN',
                    },
                    {
                      id: 'manual_discount',
                      title: 'Apply Manual Discounts',
                      sub: 'Discounts > 15% require Owner OTP',
                    },
                  ].map((perm) => (
                    <label
                      key={perm.id}
                      className="flex items-start gap-2.5 rounded-xl border border-[#E9E4E0] p-2.5 cursor-pointer hover:bg-[#FAF8F6]"
                    >
                      <input
                        type="checkbox"
                        checked={form.permissions.includes(perm.id)}
                        onChange={() => togglePermission(perm.id)}
                        className="mt-0.5 h-4 w-4 rounded accent-[#B94A3B]"
                      />
                      <div>
                        <div className="font-semibold text-[#1F1D1D]">{perm.title}</div>
                        <div className="text-[10px] text-[#6B6361]">{perm.sub}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Section 4 */}
              <div className="space-y-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#B94A3B]">
                  4. POS PIN &amp; SECURITY PROVISIONING
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FAF8F6] border border-[#E9E4E0] p-3">
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={form.pin}
                      onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, '') })}
                      placeholder="4-digit PIN"
                      className="w-28 rounded-xl bg-white border border-[#E9E4E0] px-3 py-2 text-center font-mono-code font-bold outline-none"
                    />
                    <span className="text-[11px] text-[#6B6361]">Masked on cash registers</span>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.sendInvite}
                      onChange={(e) => setForm({ ...form, sendInvite: e.target.checked })}
                      className="h-4 w-4 rounded accent-[#B94A3B]"
                    />
                    <span>Send activation invite &amp; temp password via email</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#E9E4E0] pt-4">
                <span className="text-[11px] text-[#10B981] font-medium">
                  Encrypted via RA 10173 Audit Protocol
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddStaff(false)}
                    className="rounded-xl border border-[#E9E4E0] px-4 py-2 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#B94A3B] px-5 py-2 font-semibold text-white hover:bg-[#9B3223]"
                  >
                    Create Staff Account
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </StaffLayout>
  );
};
