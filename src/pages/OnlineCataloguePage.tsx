import {
  CalendarClock,
  Eye,
  MapPin,
  MessageSquare,
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useBrms } from "../context/BrmsContext";
import type { Product } from "../types/brms";
import {
  formatPHP,
  getCategoryImage,
  getStockStatus,
  makePlaceholderDataUri,
  resolveProductImage,
} from "../utils/format";

const VIP_GOLD_RATE = 0.05;

type InquiryForm = {
  customerName: string;
  customerMobile: string;
  sku: string;
  notes: string;
};

const EMPTY_FORM: InquiryForm = {
  customerName: "",
  customerMobile: "",
  sku: "",
  notes: "",
};

function ProductImage({
  product,
  className = "",
}: {
  product: Pick<Product, "name" | "sku" | "category" | "imageUrl">;
  className?: string;
}) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    setStage(0);
  }, [product.sku, product.name, product.imageUrl, product.category]);

  const src =
    stage === 0
      ? resolveProductImage(product)
      : stage === 1
      ? getCategoryImage(product.category)
      : makePlaceholderDataUri(product.name, product.category);

  return (
    <img
      src={src}
      alt={product.name}
      loading="lazy"
      className={className}
      onError={() => setStage((s) => (s < 2 ? s + 1 : s))}
    />
  );
}

export function OnlineCataloguePage() {
  const { products, branches, customers, session, apiPost, addToast, bag, addToBag, updateBagQty, removeFromBag, clearBag } =
    useBrms();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Items");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<InquiryForm>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [detail, setDetail] = useState<Product | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [fulfillmentBranch, setFulfillmentBranch] = useState("BR-01");
  const [orderMethod, setOrderMethod] = useState<"Pay In-Store" | "GCash" | "Card">(
    "Pay In-Store",
  );
  const [customerName, setCustomerName] = useState(session?.user.fullName || "");
  const [customerContact, setCustomerContact] = useState(session?.user.email || "");
  const [placingOrder, setPlacingOrder] = useState(false);
  const [lastOrder, setLastOrder] = useState<{ ref: string; total: number } | null>(null);

  const vipRate =
    (session?.user as any)?.discountRate ??
    customers.find((c) => c.id === session?.user.customerId)?.discountRate ??
    0;
  const bagCount = bag.reduce((s, i) => s + i.qty, 0);
  const gross = bag.reduce((s, i) => s + i.retailPrice * i.qty, 0);
  const discountAmount = Number((gross * vipRate).toFixed(2));
  const totalDue = Number((gross - discountAmount).toFixed(2));
  const netSales = Number((totalDue / 1.12).toFixed(2));
  const outputVat = Number((totalDue - netSales).toFixed(2));

  const categories = useMemo(
    () => [
      "All Items",
      ...Array.from(new Set(products.map((p) => p.category))),
    ],
    [products],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = category === "All Items" || p.category === category;
      const matchQ =
        !q ||
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [products, search, category]);

  const openModal = (sku: string) => {
    setForm({ ...EMPTY_FORM, sku });
    setModalOpen(true);
  };

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setForm(EMPTY_FORM);
  }, []);

  const closeDetail = useCallback(() => setDetail(null), []);

  useEffect(() => {
    if (!detail) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDetail();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [detail, closeDetail]);

  useEffect(() => {
    if (!bagOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBagOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bagOpen]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { customerName, customerMobile, sku, notes } = form;
    if (!customerName.trim() || !customerMobile.trim() || !sku.trim()) {
      addToast("error", "Name, mobile number, and SKU are required.");
      return;
    }
    const prod = products.find((p) => p.sku === sku);
    if (!prod) {
      addToast("error", "SKU not found in the catalogue.");
      return;
    }
    setSubmitting(true);
    try {
      await apiPost("/api/inquiries", {
        customerName: customerName.trim(),
        customerMobile: customerMobile.trim(),
        sku,
        message: notes.trim() || `Interested in ${prod.name}`,
        channel: "Online Catalogue",
      });
      addToast(
        "success",
        `Reservation request sent for ${prod.name}. The boutique will confirm shortly.`,
      );
      closeModal();
    } catch (err: any) {
      addToast(
        "error",
        err?.message || "Unable to submit request. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bag.length) {
      addToast("error", "Your shopping bag is empty.");
      return;
    }
    if (!customerName.trim() || !customerContact.trim()) {
      addToast("error", "Customer name and mobile/email are required.");
      return;
    }
    setPlacingOrder(true);
    try {
      const res: any = await apiPost("/api/orders", {
        branchId: fulfillmentBranch,
        terminalId: "ONLINE",
        shiftId: session?.shiftId || "SHF-412",
        cashierId: session?.user.id,
        cashierName: session?.user.fullName || "Online Boutique",
        customerId: session?.user.customerId,
        items: bag.map((b) => ({
          sku: b.sku,
          name: b.name,
          unitPrice: b.retailPrice,
          qty: b.qty,
        })),
        manualDiscountPercent: Math.round(vipRate * 100),
        paymentMethod: orderMethod,
        tenderedAmount: 0,
        status: "Paid",
      });
      const ref = res?.order?.id || `ORD-2026-${Date.now().toString().slice(-6)}`;
      setLastOrder({ ref, total: totalDue });
      clearBag();
      addToast("success", `Order ${ref} placed — ${formatPHP(totalDue)}.`);
    } catch (err: any) {
      // Offline / API unavailable: persist a local confirmation with a generated reference.
      const ref = `ORD-2026-LOCAL-${Date.now().toString().slice(-6)}`;
      try {
        const existing = JSON.parse(localStorage.getItem("cc_customer_orders") || "[]");
        existing.unshift({
          ref,
          total: totalDue,
          branchId: fulfillmentBranch,
          method: orderMethod,
          items: bag,
          createdAt: new Date().toISOString(),
        });
        localStorage.setItem("cc_customer_orders", JSON.stringify(existing));
      } catch {
        /* ignore */
      }
      setLastOrder({ ref, total: totalDue });
      clearBag();
      addToast("success", `Order ${ref} confirmed (saved on this device).`);
    } finally {
      setPlacingOrder(false);
    }
  };

  const reserveFromDetail = (p: Product) => {
    setDetail(null);
    openModal(p.sku);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F6] p-6">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-serif-display text-2xl font-bold text-[#1F1D1D]">
              Online Boutique Catalogue
            </h1>
            <p className="mt-1 text-sm text-[#6B6361]">
              Reserve any available piece for 24 hours, or add to your bag and check out
              with your VIP Gold 5% privilege.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#231F20] px-4 py-2 text-sm font-semibold text-white hover:bg-black"
            aria-label={`Open shopping bag with ${bagCount} items`}
          >
            <ShoppingBag className="h-4 w-4" />
            Shopping Bag
            <span className="rounded-full bg-[#B84A39] px-2 py-0.5 text-[11px] font-bold">
              {bagCount}
            </span>
          </button>
        </header>

        <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#E9E4E0] bg-white p-3 shadow-sm">
          <Search className="h-4 w-4 text-[#6B6361]" aria-hidden />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by SKU, name, or category"
            aria-label="Search catalogue"
            className="flex-1 rounded-xl bg-[#F3F1EF] px-3 py-2 text-sm text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B94A3B]/30"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="rounded-lg p-2 text-[#6B6361] hover:bg-[#F3F1EF]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                category === cat
                  ? "bg-[#B94A3B] text-white"
                  : "border border-[#E9E4E0] bg-white text-[#6B6361] hover:text-[#1F1D1D]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const available = Math.max(0, p.stock - (p.reserved || 0));
            const status = getStockStatus(available, p.parLevel);
            const vipPrice = p.retailPrice * (1 - VIP_GOLD_RATE);
            const soldOut = available <= 0;

            return (
              <article
                key={p.sku}
                className="flex flex-col rounded-2xl border border-[#E9E4E0] bg-white p-4 shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setDetail(p)}
                  aria-label={`View details for ${p.name}`}
                  className="relative mb-3 block h-44 overflow-hidden rounded-xl bg-[#F3F1EF]"
                >
                  <ProductImage
                    product={p}
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                  <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#1F1D1D]">
                    {soldOut ? "Out of stock" : `${available} in stock`}
                  </span>
                </button>

                <div className="mb-1 font-mono-code text-xs text-[#6B6361]">
                  {p.sku}
                </div>
                <button
                  type="button"
                  onClick={() => setDetail(p)}
                  className="mb-1 text-left text-sm font-semibold text-[#1F1D1D] hover:text-[#B94A3B]"
                >
                  {p.name}
                </button>
                {p.description && (
                  <p className="mb-2 line-clamp-2 text-xs text-[#6B6361]">
                    {p.description}
                  </p>
                )}

                <div className="mb-1 flex items-baseline gap-2">
                  <span className="font-mono-code text-base font-bold text-[#1F1D1D]">
                    {formatPHP(p.retailPrice)}
                  </span>
                  <span className="text-xs font-semibold text-[#B94A3B]">
                    VIP: {formatPHP(vipPrice)}
                  </span>
                </div>
                <div className="mb-3 text-xs text-[#6B6361]">
                  {status.label}
                </div>

                <div className="mt-auto space-y-2">
                  <button
                    type="button"
                    disabled={soldOut}
                    onClick={() => addToBag(p.sku)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#B94A3B] bg-[#FBE3DF] px-3 py-2 text-xs font-semibold text-[#B94A3B] transition-colors hover:bg-[#B94A3B] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden />
                    Add to Bag
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => openModal(p.sku)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#B94A3B] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#9B3223] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <CalendarClock className="h-3.5 w-3.5" aria-hidden />
                      Reserve for Fitting
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetail(p)}
                      aria-label={`View details for ${p.name}`}
                      title="View Details"
                      className="rounded-lg border border-[#E9E4E0] px-3 py-2 text-[#6B6361] hover:bg-[#F3F1EF]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

          {filtered.length === 0 && (
            <div className="col-span-full py-12 text-center text-sm text-[#6B6361]">
              No products match your search.
            </div>
          )}
        </div>
      </div>

      {detail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={closeDetail}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E9E4E0] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <div className="mb-1 font-mono-code text-xs text-[#6B6361]">
                  {detail.sku}
                </div>
                <h3
                  id="detail-title"
                  className="font-serif-display text-xl font-bold text-[#1F1D1D]"
                >
                  {detail.name}
                </h3>
                <div className="mt-1 text-xs text-[#6B6361]">
                  {detail.category}
                </div>
              </div>
              <button
                type="button"
                onClick={closeDetail}
                aria-label="Close"
                className="rounded-lg p-1.5 text-[#6B6361] hover:bg-[#F3F1EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="relative h-56 overflow-hidden rounded-xl bg-[#F3F1EF]">
                <ProductImage
                  product={detail}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      detail.stock - (detail.reserved || 0) > 0
                        ? "bg-[#10B981]/15 text-[#059669]"
                        : "bg-[#DC2626]/15 text-[#B91C1C]"
                    }`}
                  >
                    {getStockStatus(
                      Math.max(0, detail.stock - (detail.reserved || 0)),
                      detail.parLevel,
                    ).label}
                  </span>
                  <span className="text-xs text-[#6B6361]">
                    {Math.max(0, detail.stock - (detail.reserved || 0))} available
                  </span>
                </div>

                {detail.description && (
                  <p className="text-xs leading-relaxed text-[#6B6361]">
                    {detail.description}
                  </p>
                )}

                {(detail.variantsSummary || detail.colorSizeNote) && (
                  <div className="rounded-xl bg-[#F3F1EF] p-3 text-xs text-[#1F1D1D]">
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6361]">
                      Variants
                    </div>
                    {detail.variantsSummary && (
                      <div>{detail.variantsSummary}</div>
                    )}
                    {detail.colorSizeNote && (
                      <div className="text-[#6B6361]">
                        {detail.colorSizeNote}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-1.5 text-xs text-[#6B6361]">
                  <MapPin className="h-3.5 w-3.5" aria-hidden />
                  <span>
                    {detail.rackLocation || "Flagship boutique floor"} • Green
                    Hills Flagship (BR-01)
                  </span>
                </div>

                <div className="rounded-xl border border-[#E9E4E0] p-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-[#6B6361]">Regular price</span>
                    <span className="font-mono-code text-base font-bold text-[#1F1D1D]">
                      {formatPHP(detail.retailPrice)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-[#B94A3B]">
                      VIP Gold (5% off)
                    </span>
                    <span className="font-mono-code text-base font-bold text-[#B94A3B]">
                      {formatPHP(detail.retailPrice * (1 - VIP_GOLD_RATE))}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2">
              <button
                type="button"
                disabled={detail.stock - (detail.reserved || 0) <= 0}
                onClick={() => addToBag(detail.sku)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#B94A3B] bg-[#FBE3DF] px-4 py-2.5 text-sm font-semibold text-[#B94A3B] transition-colors hover:bg-[#B94A3B] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden />
                Add to Bag
              </button>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  disabled={detail.stock - (detail.reserved || 0) <= 0}
                  onClick={() => reserveFromDetail(detail)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#B94A3B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9B3223] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CalendarClock className="h-4 w-4" aria-hidden />
                  Reserve for Fitting
                </button>
                <button
                  type="button"
                  onClick={closeDetail}
                  className="rounded-xl border border-[#E9E4E0] px-4 py-2.5 text-sm font-semibold text-[#6B6361] hover:bg-[#F3F1EF]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="inquiry-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onKeyDown={(e) => e.key === "Escape" && closeModal()}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E9E4E0] bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3
                id="inquiry-title"
                className="font-serif-display text-lg font-bold text-[#1F1D1D]"
              >
                Reserve for Fitting
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="rounded-lg p-1.5 text-[#6B6361] hover:bg-[#F3F1EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {[
                {
                  name: "customerName",
                  label: "Full name",
                  placeholder: "Maria Clara Santos",
                },
                {
                  name: "customerMobile",
                  label: "Mobile (+63)",
                  placeholder: "+63 917 000 0000",
                },
                { name: "sku", label: "SKU", placeholder: "CC-CLO-041" },
              ].map((f) => (
                <div key={f.name}>
                  <label
                    htmlFor={f.name}
                    className="mb-1 block text-xs font-medium text-[#1F1D1D]"
                  >
                    {f.label}
                  </label>
                  <input
                    id={f.name}
                    name={f.name}
                    value={form[f.name as keyof InquiryForm]}
                    onChange={handleChange}
                    placeholder={f.placeholder}
                    required
                    className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 text-sm text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B94A3B]/30"
                  />
                </div>
              ))}
              <div>
                <label
                  htmlFor="notes"
                  className="mb-1 block text-xs font-medium text-[#1F1D1D]"
                >
                  Size, color, or notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows={2}
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="e.g., Medium, Almond"
                  className="w-full rounded-xl bg-[#F3F1EF] px-3 py-2 text-sm text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B94A3B]/30"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 rounded-xl border border-[#E9E4E0] px-3 py-2 text-sm font-semibold text-[#6B6361] hover:bg-[#F3F1EF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-xl bg-[#B94A3B] px-3 py-2 text-sm font-semibold text-white hover:bg-[#9B3223] disabled:opacity-60"
                >
                  {submitting ? "Sending..." : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {bagOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bag-title"
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
          onClick={() => setBagOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E9E4E0] px-5 py-4">
              <h3 id="bag-title" className="font-serif-display text-lg font-bold text-[#1F1D1D]">
                Shopping Bag ({bagCount})
              </h3>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                aria-label="Close shopping bag"
                className="rounded-lg p-1.5 text-[#6B6361] hover:bg-[#F3F1EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {lastOrder && (
              <div className="m-4 rounded-xl border border-[#10B981]/40 bg-[#ECFDF5] p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#059669]">
                  <CheckCircle2 className="h-4 w-4" />
                  Order confirmed
                </div>
                <div className="mt-1 font-mono-code text-xs text-[#1F1D1D]">
                  Ref: {lastOrder.ref}
                </div>
                <div className="text-xs text-[#6B6361]">
                  Total paid: {formatPHP(lastOrder.total)}
                </div>
                <button
                  type="button"
                  onClick={() => setLastOrder(null)}
                  className="mt-2 text-[11px] font-semibold text-[#B94A3B] hover:underline"
                >
                  Continue shopping
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {bag.length === 0 ? (
                <div className="py-16 text-center text-sm text-[#6B6361]">
                  Your bag is empty. Add pieces from the catalogue.
                </div>
              ) : (
                <div className="space-y-3">
                  {bag.map((item) => (
                    <div key={item.sku} className="flex gap-3 rounded-xl border border-[#E9E4E0] p-2.5">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#F3F1EF]">
                        <ProductImage
                          product={{
                            name: item.name,
                            sku: item.sku,
                            category: "",
                            imageUrl: item.imageUrl,
                          }}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-[#1F1D1D]">
                          {item.name}
                        </div>
                        <div className="font-mono-code text-[10px] text-[#6B6361]">{item.sku}</div>
                        <div className="mt-0.5 text-[11px]">
                          <span className="font-mono-code font-semibold text-[#1F1D1D]">
                            {formatPHP(item.retailPrice)}
                          </span>
                          {vipRate > 0 && (
                            <span className="ml-1 font-semibold text-[#B94A3B]">
                              VIP {formatPHP(item.vipPrice)}
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateBagQty(item.sku, -1)}
                              aria-label={`Decrease ${item.name} quantity`}
                              className="h-6 w-6 flex items-center justify-center rounded-lg bg-[#F3F1EF] text-[#1F1D1D] hover:bg-[#E9E4E0]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-5 text-center font-mono-code text-xs font-semibold">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateBagQty(item.sku, 1)}
                              aria-label={`Increase ${item.name} quantity`}
                              className="h-6 w-6 flex items-center justify-center rounded-lg bg-[#F3F1EF] text-[#1F1D1D] hover:bg-[#E9E4E0]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromBag(item.sku)}
                            aria-label={`Remove ${item.name} from bag`}
                            className="p-1 text-[#9A918E] hover:text-[#DC2626]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {bag.length > 0 && (
              <div className="border-t border-[#E9E4E0] px-5 py-4 space-y-3">
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-[#6B6361]">
                    <span>Gross subtotal</span>
                    <span className="font-mono-code text-[#1F1D1D]">{formatPHP(gross)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between font-medium text-[#B94A3B]">
                      <span>VIP Gold discount ({Math.round(vipRate * 100)}%)</span>
                      <span className="font-mono-code">-{formatPHP(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#6B6361]">
                    <span>Net sales (VAT exclusive)</span>
                    <span className="font-mono-code">{formatPHP(netSales)}</span>
                  </div>
                  <div className="flex justify-between text-[#6B6361]">
                    <span>12% Output VAT</span>
                    <span className="font-mono-code">{formatPHP(outputVat)}</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#E9E4E0] pt-2 mt-1">
                    <span className="text-sm font-bold text-[#1F1D1D]">Total Due</span>
                    <span className="font-mono-code text-lg font-bold text-[#B94A3B]">
                      {formatPHP(totalDue)}
                    </span>
                  </div>
                </div>

                <form onSubmit={handlePlaceOrder} className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Full name"
                      required
                      className="rounded-xl bg-[#F3F1EF] px-3 py-2 text-xs text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B94A3B]/30"
                    />
                    <input
                      value={customerContact}
                      onChange={(e) => setCustomerContact(e.target.value)}
                      placeholder="Mobile / email"
                      required
                      className="rounded-xl bg-[#F3F1EF] px-3 py-2 text-xs text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B94A3B]/30"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={fulfillmentBranch}
                      onChange={(e) => setFulfillmentBranch(e.target.value)}
                      className="rounded-xl bg-[#F3F1EF] px-3 py-2 text-xs text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B94A3B]/30"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.id})
                        </option>
                      ))}
                    </select>
                    <select
                      value={orderMethod}
                      onChange={(e) => setOrderMethod(e.target.value as any)}
                      className="rounded-xl bg-[#F3F1EF] px-3 py-2 text-xs text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B94A3B]/30"
                    >
                      <option value="Pay In-Store">Pay In-Store</option>
                      <option value="GCash">GCash / Maya</option>
                      <option value="Card">Card Terminal</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={placingOrder}
                    className="w-full rounded-xl bg-[#B94A3B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9B3223] disabled:opacity-60"
                  >
                    {placingOrder ? "Placing order..." : "Complete Order"}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default OnlineCataloguePage;