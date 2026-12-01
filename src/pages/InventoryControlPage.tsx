import {
  BellRing,
  Boxes,
  Download,
  LayoutGrid,
  LayoutList,
  Plus,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Wallet,
  X,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import { StaffLayout } from "../components/StaffLayout";
import { useBrms } from "../context/BrmsContext";
import { downloadCSV, formatPHP, getStockStatus } from "../utils/format";

export const InventoryControlPage: React.FC = () => {
  const { session, products, suppliers, apiPost, addToast, globalSearch } =
    useBrms();

  const [query, setQuery] = useState("");
  const [statusTab, setStatusTab] = useState<"All" | "Healthy" | "Low" | "Out">(
    "All",
  );
  const [category, setCategory] = useState("All SKUs");
  const [vendorId, setVendorId] = useState("ALL");
  const [sortBy, setSortBy] = useState<"stock_asc" | "price_desc" | "name_asc">(
    "stock_asc",
  );
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [selectedSkus, setSelectedSkus] = useState<string[]>([]);
  const [showAddSku, setShowAddSku] = useState(false);
  const [auditSku, setAuditSku] = useState<string | null>(null);
  const [auditQty, setAuditQty] = useState<number>(0);
  const [auditReason, setAuditReason] = useState("Physical cycle count");

  // New SKU form
  const [newSku, setNewSku] = useState({
    sku: "",
    name: "",
    category: "Dresses & Apparel",
    supplierId: suppliers[0]?.id || "SUP-01",
    unitCost: "",
    retailPrice: "",
    stock: "10",
    parLevel: "6",
    rackLocation: "Rack A-01",
    variantsSummary: "S, M, L",
  });

  const totalValuation = products.reduce(
    (s, p) => s + p.stock * p.retailPrice,
    0,
  );
  const totalCost = products.reduce((s, p) => s + p.stock * p.unitCost, 0);
  const avgMargin =
    totalValuation > 0
      ? (((totalValuation - totalCost) / totalValuation) * 100).toFixed(1)
      : "0.0";
  const lowStockCount = products.filter(
    (p) => p.stock > 0 && p.stock < p.parLevel,
  ).length;
  const outOfStockCount = products.filter((p) => p.stock <= 0).length;

  const filtered = useMemo(() => {
    const q = (query || globalSearch).trim().toLowerCase();
    return products
      .filter((p) => {
        const st = getStockStatus(p.stock, p.parLevel);
        const matchStatus =
          statusTab === "All" ||
          (statusTab === "Healthy" && st.label === "Healthy") ||
          (statusTab === "Low" &&
            (st.label === "Low Stock" || st.label === "Critical")) ||
          (statusTab === "Out" && st.label === "Out of Stock");
        const matchCat = category === "All SKUs" || p.category === category;
        const matchVendor = vendorId === "ALL" || p.supplierId === vendorId;
        const matchQ =
          !q ||
          p.sku.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.supplierName.toLowerCase().includes(q);
        return matchStatus && matchCat && matchVendor && matchQ;
      })
      .sort((a, b) => {
        if (sortBy === "stock_asc") return a.stock - b.stock;
        if (sortBy === "price_desc") return b.retailPrice - a.retailPrice;
        return a.name.localeCompare(b.name);
      });
  }, [products, query, globalSearch, statusTab, category, vendorId, sortBy]);

  const handleExportCsv = () => {
    const rows = (
      selectedSkus.length
        ? products.filter((p) => selectedSkus.includes(p.sku))
        : filtered
    ).map((p) => [
      p.sku,
      p.name,
      p.category,
      p.supplierName,
      p.stock,
      p.parLevel,
      p.unitCost,
      p.retailPrice,
      getStockStatus(p.stock, p.parLevel).label,
    ]);
    downloadCSV(
      "chic-and-chimes-inventory.csv",
      [
        "SKU",
        "Name",
        "Category",
        "Supplier",
        "Stock",
        "Par",
        "Unit Cost",
        "Retail Price",
        "Status",
      ],
      rows,
    );
    addToast("success", `Exported ${rows.length} SKU(s) to CSV.`);
  };

  const handleAddSku = async (e: React.FormEvent) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === newSku.supplierId);
    try {
      await apiPost("/api/products", {
        ...newSku,
        supplierName: sup?.name || "Manila Apparel Co.",
        unitCost: Number(newSku.unitCost),
        retailPrice: Number(newSku.retailPrice),
        stock: Number(newSku.stock),
        parLevel: Number(newSku.parLevel),
        actorName: session?.user.fullName,
        actorRole: session?.user.roleLabel,
      });
      addToast("success", `SKU ${newSku.sku} added to inventory.`);
      setShowAddSku(false);
    } catch (err: any) {
      addToast("error", err?.message || "Unable to add SKU.");
    }
  };

  const handleAuditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auditSku) return;
    try {
      await apiPost(`/api/products/${auditSku}/audit`, {
        countedQty: auditQty,
        reason: auditReason,
        actorName: session?.user.fullName,
        actorRole: session?.user.roleLabel,
      });
      addToast("success", `Stock audit recorded for ${auditSku}.`);
      setAuditSku(null);
    } catch (err: any) {
      addToast("error", err?.message || "Audit adjustment failed.");
    }
  };

  const categories = [
    "All SKUs",
    ...Array.from(new Set(products.map((p) => p.category))),
  ];

  return (
    <StaffLayout breadcrumb="Inventory & SKU Control">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#10B981]">
            • Live Hub Sync • Green Hills Stockroom A-04
          </div>
          <h1 className="font-serif-display text-2xl font-bold text-[#1F1D1D]">
            Inventory &amp; SKU Control
          </h1>
          <p className="mt-1 text-xs text-[#6B6361]">
            Real-time stock depletion, multi-variant tracking &amp;
            replenishment across boutique stockrooms.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#FAF8F6]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const first = products[0];
              if (first) {
                setAuditSku(first.sku);
                setAuditQty(first.stock);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9E4E0] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#FAF8F6]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Stock Audit / Count</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddSku(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B94A3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9B3223]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add New SKU</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              TOTAL ACTIVE SKUS
            </span>
            <span className="rounded-lg bg-[#F3F1EF] p-1.5 text-[#6B6361]">
              <Boxes className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">
            {products.length}
          </div>
          <div className="mt-2 text-xs text-[#10B981] font-medium">
            98.4% Cataloged
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              TOTAL STOCK VALUATION
            </span>
            <span className="rounded-lg bg-[#F3F1EF] p-1.5 text-[#6B6361]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono-code text-2xl font-bold text-[#1F1D1D]">
            {formatPHP(totalValuation)}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-[#6B6361]">
            <span>Cost: {formatPHP(totalCost)}</span>
            <span className="rounded bg-[#F3F1EF] px-2 py-0.5 font-semibold text-[#1F1D1D]">
              {avgMargin}% Avg Margin
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#B94A3B]">
              LOW-STOCK ALERTS
            </span>
            <span className="rounded-lg bg-[#FBE3DF] p-1.5 text-[#B94A3B]">
              <BellRing className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">
            {lowStockCount} SKUs
          </div>
          <div className="mt-2 text-xs text-[#B94A3B] font-medium">
            Needs Replenishment
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
              OUT-OF-STOCK ITEMS
            </span>
            <span className="rounded-lg bg-[#F3F1EF] p-1.5 text-[#6B6361]">
              <ShoppingCart className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1F1D1D]">
            {outOfStockCount} SKUs
          </div>
          <div className="mt-2 text-xs text-[#6B6361]">0 On Hand</div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs mb-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B6361]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by SKU code, item name, or supplier..."
              className="w-full rounded-xl bg-[#F3F1EF] pl-9 pr-4 py-2 text-xs outline-none"
            />
          </div>
          <div className="flex items-center gap-1.5 rounded-xl bg-[#F3F1EF] p-1 text-xs">
            {(
              [
                { id: "All", label: "All Status" },
                { id: "Healthy", label: "In Stock" },
                { id: "Low", label: `Low Stock (${lowStockCount})` },
                { id: "Out", label: `Out of Stock (${outOfStockCount})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStatusTab(t.id)}
                className={`rounded-lg px-3 py-1 font-semibold ${
                  statusTab === t.id
                    ? "bg-white text-[#1F1D1D] shadow-xs"
                    : "text-[#6B6361]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  category === cat
                    ? "bg-[#1F1D1D] text-white"
                    : "bg-[#F3F1EF] text-[#6B6361] hover:text-[#1F1D1D]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <select
              value={vendorId}
              onChange={(e) => setVendorId(e.target.value)}
              className="rounded-xl bg-[#F3F1EF] px-3 py-1.5 outline-none"
            >
              <option value="ALL">Filter by Vendor: All</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="rounded-xl bg-[#F3F1EF] px-3 py-1.5 outline-none"
            >
              <option value="stock_asc">Sort: Stock Level (Asc)</option>
              <option value="price_desc">Sort: Retail Price (Desc)</option>
              <option value="name_asc">Sort: Name (A-Z)</option>
            </select>
            <div className="flex rounded-xl bg-[#F3F1EF] p-1">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`rounded-lg p-1 ${viewMode === "list" ? "bg-white shadow-xs" : ""}`}
              >
                <LayoutList className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`rounded-lg p-1 ${viewMode === "grid" ? "bg-white shadow-xs" : ""}`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Table or Grid */}
      {viewMode === "list" ? (
        <div className="rounded-2xl bg-white border border-[#E9E4E0] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F6] border-b border-[#E9E4E0] text-[10px] font-semibold uppercase tracking-wider text-[#6B6361]">
                <tr>
                  <th className="py-3 px-4 w-8">
                    <input
                      type="checkbox"
                      checked={
                        selectedSkus.length === filtered.length &&
                        filtered.length > 0
                      }
                      onChange={(e) =>
                        setSelectedSkus(
                          e.target.checked ? filtered.map((p) => p.sku) : [],
                        )
                      }
                      className="rounded accent-[#B94A3B]"
                    />
                  </th>
                  <th className="py-3 px-3">PRODUCT &amp; VISUAL</th>
                  <th className="py-3 px-3">SKU CODE</th>
                  <th className="py-3 px-3">CATEGORY</th>
                  <th className="py-3 px-3">SIZE / COLOR VARIANTS</th>
                  <th className="py-3 px-3">STOCK LEVEL VS PAR</th>
                  <th className="py-3 px-3">UNIT COST</th>
                  <th className="py-3 px-3">RETAIL PRICE</th>
                  <th className="py-3 px-4 text-right">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F1EF]">
                {filtered.map((p) => {
                  const st = getStockStatus(p.stock, p.parLevel);
                  const marginPct =
                    p.unitCost > 0
                      ? (
                          ((p.retailPrice - p.unitCost) / p.unitCost) *
                          100
                        ).toFixed(1)
                      : "0";
                  const ratio = Math.min(
                    100,
                    Math.round((p.stock / Math.max(1, p.parLevel)) * 100),
                  );
                  return (
                    <tr key={p.sku} className="hover:bg-[#FAF8F6]">
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedSkus.includes(p.sku)}
                          onChange={(e) =>
                            setSelectedSkus((prev) =>
                              e.target.checked
                                ? [...prev, p.sku]
                                : prev.filter((s) => s !== p.sku),
                            )
                          }
                          className="rounded accent-[#B94A3B]"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="h-10 w-10 rounded-lg object-cover bg-[#F3F1EF]"
                          />
                          <div>
                            <div className="font-semibold text-[#1F1D1D]">
                              {p.name}
                            </div>
                            <div className="text-[11px] text-[#6B6361]">
                              {p.subtitle}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono-code font-medium text-[#1F1D1D]">
                        {p.sku}
                      </td>
                      <td className="py-3 px-3 text-[#6B6361]">{p.category}</td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-[#1F1D1D]">
                          {p.variantsSummary}
                        </div>
                        <div className="text-[11px] text-[#6B6361]">
                          {p.colorSizeNote}
                        </div>
                      </td>
                      <td className="py-3 px-3 min-w-35">
                        <div className="flex justify-between text-[11px] mb-1">
                          <span
                            className={`font-semibold ${
                              st.tone === "green"
                                ? "text-[#10B981]"
                                : st.tone === "amber"
                                  ? "text-[#D97706]"
                                  : "text-[#DC2626]"
                            }`}
                          >
                            {p.stock} units
                          </span>
                          <span className="text-[#6B6361]">
                            Par: {p.parLevel}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#F3F1EF] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              st.tone === "green"
                                ? "bg-[#10B981]"
                                : st.tone === "amber"
                                  ? "bg-[#B94A3B]"
                                  : "bg-[#DC2626]"
                            }`}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono-code text-[#6B6361]">
                        {formatPHP(p.unitCost)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono-code font-bold text-[#1F1D1D]">
                          {formatPHP(p.retailPrice)}
                        </div>
                        <div className="text-[11px] text-[#10B981]">
                          +{marginPct}%
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setAuditSku(p.sku);
                            setAuditQty(p.stock);
                          }}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            st.tone === "green"
                              ? "bg-[#ECFDF5] text-[#10B981]"
                              : st.tone === "amber"
                                ? "bg-[#FEF3C7] text-[#D97706]"
                                : "bg-[#FEE2E2] text-[#DC2626]"
                          }`}
                        >
                          {st.label}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-[#E9E4E0] flex items-center justify-between text-xs text-[#6B6361]">
            <span>{selectedSkus.length} item(s) selected</span>
            <span>
              Showing {filtered.length} of {products.length} SKUs
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filtered.map((p) => {
            const st = getStockStatus(p.stock, p.parLevel);
            return (
              <div
                key={p.sku}
                className="rounded-2xl bg-white border border-[#E9E4E0] p-4 shadow-xs"
              >
                <img
                  src={p.imageUrl}
                  alt={p.name}
                  className="h-36 w-full rounded-xl object-cover bg-[#F3F1EF]"
                />
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-mono-code text-[11px] text-[#6B6361]">
                    {p.sku}
                  </span>
                  <span className="text-[11px] font-semibold text-[#B94A3B]">
                    {st.label}
                  </span>
                </div>
                <div className="mt-1 text-sm font-semibold text-[#1F1D1D]">
                  {p.name}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="font-mono-code font-bold">
                    {formatPHP(p.retailPrice)}
                  </span>
                  <span className="text-[#6B6361]">
                    {p.stock} / Par {p.parLevel}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add SKU Modal */}
      {showAddSku && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-[#E9E4E0]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif-display text-lg font-bold">
                Add New Boutique SKU
              </h3>
              <button type="button" onClick={() => setShowAddSku(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddSku} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">SKU Code *</label>
                  <input
                    required
                    value={newSku.sku}
                    onChange={(e) =>
                      setNewSku({
                        ...newSku,
                        sku: e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="CC-CLO-099"
                    className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 font-mono-code outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Category *</label>
                  <select
                    value={newSku.category}
                    onChange={(e) =>
                      setNewSku({ ...newSku, category: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                  >
                    <option>Dresses & Apparel</option>
                    <option>Handbags</option>
                    <option>Footwear</option>
                    <option>Fragrances</option>
                    <option>Accessories</option>
                    <option>Home & Decor</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Product Name *</label>
                <input
                  required
                  value={newSku.name}
                  onChange={(e) =>
                    setNewSku({ ...newSku, name: e.target.value })
                  }
                  placeholder="Handwoven Linen Midi Skirt"
                  className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">
                    Unit Cost (₱)
                  </label>
                  <input
                    type="number"
                    required
                    value={newSku.unitCost}
                    onChange={(e) =>
                      setNewSku({ ...newSku, unitCost: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 font-mono-code outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">
                    Retail Price (₱)
                  </label>
                  <input
                    type="number"
                    required
                    value={newSku.retailPrice}
                    onChange={(e) =>
                      setNewSku({ ...newSku, retailPrice: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 font-mono-code outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium mb-1">
                    Opening Stock
                  </label>
                  <input
                    type="number"
                    value={newSku.stock}
                    onChange={(e) =>
                      setNewSku({ ...newSku, stock: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Par Level</label>
                  <input
                    type="number"
                    value={newSku.parLevel}
                    onChange={(e) =>
                      setNewSku({ ...newSku, parLevel: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Supplier</label>
                  <select
                    value={newSku.supplierId}
                    onChange={(e) =>
                      setNewSku({ ...newSku, supplierId: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddSku(false)}
                  className="rounded-xl border border-[#E9E4E0] px-4 py-2 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#B94A3B] px-5 py-2 font-semibold text-white hover:bg-[#9B3223]"
                >
                  Save SKU
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Audit Modal */}
      {auditSku && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#E9E4E0]">
            <h3 className="font-serif-display text-lg font-bold">
              Stock Audit / Count — {auditSku}
            </h3>
            <form
              onSubmit={handleAuditSubmit}
              className="mt-4 space-y-3 text-xs"
            >
              <div>
                <label className="block font-medium mb-1">Select SKU</label>
                <select
                  value={auditSku}
                  onChange={(e) => {
                    setAuditSku(e.target.value);
                    const found = products.find(
                      (p) => p.sku === e.target.value,
                    );
                    if (found) setAuditQty(found.stock);
                  }}
                  className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                >
                  {products.map((p) => (
                    <option key={p.sku} value={p.sku}>
                      {p.sku} — {p.name} (System: {p.stock})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">
                  Counted Quantity
                </label>
                <input
                  type="number"
                  min={0}
                  value={auditQty}
                  onChange={(e) => setAuditQty(Number(e.target.value))}
                  className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 font-mono-code outline-none"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Audit Reason *</label>
                <input
                  required
                  value={auditReason}
                  onChange={(e) => setAuditReason(e.target.value)}
                  className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAuditSku(null)}
                  className="rounded-xl border border-[#E9E4E0] px-4 py-2 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#B94A3B] px-5 py-2 font-semibold text-white hover:bg-[#9B3223]"
                >
                  Record Audit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StaffLayout>
  );
};
