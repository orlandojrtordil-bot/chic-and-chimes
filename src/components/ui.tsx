import React from 'react';
import { formatPHP, getCategoryImage, makePlaceholderDataUri, resolveProductImage } from '../utils/format';
import type { Product } from '../types/brms';

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-[#E9E4E0] bg-[#FAF9F7] px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-[#1F1D1D]">
      {children}
    </kbd>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="section-label">{children}</span>
  );
}

export function Card({ children, className = '', ...props }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={["card", className].filter(Boolean).join(" ")} {...props}>
      {children}
    </div>
  );
}

export function Pill({ variant = "dark", children }: { variant?: "green"|"amber"|"red"|"blue"|"dark"|"primary"|"outline"; children: React.ReactNode }) {
  return (
    <span className={`pill pill-${variant}`}>{children}</span>
  );
}

export function Badge({ variant = "green", children }: { variant?: "green"|"amber"|"red"|"primary"; children: React.ReactNode }) {
  return (
    <span className={`badge badge-${variant}`}>{children}</span>
  );
}

export function ProgressBar({ value = 0, max = 100, variant = "primary" }: { value?: number; max?: number; variant?: "primary"|"dark" }) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className="progress-track">
      <div className={`progress-fill ${variant === "dark" ? "progress-fill-dark" : ""}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Toggle({ checked = false, onChange, label }: { checked?: boolean; onChange?: (v: boolean) => void; label?: string }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange?.(e.target.checked)} />
      <span className="toggle-track"><span className="toggle-thumb" /></span>
      {label && <span>{label}</span>}
    </label>
  );
}

export function Checkbox({ checked = false, onChange, label }: { checked?: boolean; onChange?: (v: boolean) => void; label?: string }) {
  return (
    <label className="checkbox cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange?.(e.target.checked)} className="h-4 w-4 rounded accent-[#B94A3B]" />
      {label && <span>{label}</span>}
    </label>
  );
}

export function FormField({
  label, hint, icon: Icon, children, error, className = "",
}: {
  label?: string; hint?: string; icon?: React.ElementType; children: React.ReactNode;
  error?: string; className?: string;
}) {
  return (
    <div className={["space-y-1", className].filter(Boolean).join(" ")}>
      {label && (
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-medium text-[#1F1D1D]">{label}</label>
          {hint && <span className="text-[11px] text-[#6B6361]">{hint}</span>}
        </div>
      )}
      {Icon && (
        <div className="input-wrap relative">
          <Icon className="input-icon" />
          {children}
        </div>
      )}
      {!Icon && children}
      {error && (
        <div className="rounded-xl bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-[#DC2626] mt-1.5">{error}</div>
      )}
    </div>
  );
}

export function SegmentedControl({
  items, value, onChange, className = "",
}: {
  items: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div className={["grid grid-cols-"+items.length+" rounded-xl bg-[#F3F1EF] p-1 gap-1", className].filter(Boolean).join(" ")}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          className={[
            "rounded-lg py-2 text-xs font-semibold transition-all",
            value === item.id ? "bg-[#B94A3B] text-white shadow-sm" : "text-[#6B6361] hover:text-[#1F1D1D]",
          ].join(" ")}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export interface DataTableColumn {
  key: string;
  label: string;
  align?: "left" | "right" | "center";
  width?: string;
  render?: (row: any) => React.ReactNode;
}

export function DataTable({
  columns, rows, selectedKey, onRowClick, className = "",
}: {
  columns: DataTableColumn[];
  rows: any[];
  selectedKey?: string | null;
  onRowClick?: (row: any) => void;
  className?: string;
}) {
  return (
    <div className={["table-wrap", className].filter(Boolean).join(" ")}>
      <table className="table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : ""} style={{ width: c.width }}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F3F1EF]">
          {rows.map((row) => {
            const isSelected = selectedKey != null && row[columns[0]?.key ?? "id"] === selectedKey;
            return (
              <tr
                key={row.id}
                onClick={() => onRowClick?.(row)}
                className={[
                  "cursor-pointer transition-colors",
                  isSelected ? "selected" : "hover:bg-[#fbfaf8]",
                ].filter(Boolean).join(" ")}
              >
                {columns.map((c) => (
                  <td key={c.key} className={c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : ""}>
                    {c.render ? c.render(row) : (row[c.key] ?? "")}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Backdrop({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return <div className="backdrop" onClick={onClick}>{children}</div>;
}

export function ProductImage({
  product,
  className = '',
}: {
  product: Pick<Product, 'name' | 'sku' | 'category' | 'imageUrl'>;
  className?: string;
}) {
  const [stage, setStage] = React.useState(0);
  React.useEffect(() => {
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

export function Modal({
  open, onClose, title, children, className = "",
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  if (!open) return null;
  return (
    <Backdrop onClick={onClose}>
      <div className={["modal", className].filter(Boolean).join(" ")} style={{ maxHeight: "85vh" }} onClick={(e) => e.stopPropagation()}>
        {title && (
          <div className="flex items-center justify-between mb-4">
            <span className="font-heading text-xl font-bold text-[#1F1D1D]">{title}</span>
            <button type="button" onClick={onClose} className="modal-close" aria-label="Close">
              <span className="sr-only">Close</span>
              <span aria-hidden="true">✕</span>
            </button>
          </div>
        )}
        {children}
      </div>
    </Backdrop>
  );
}

export function IconButton({
  icon: Icon, variant = "gray", onClick, "aria-label": ariaLabel, title, className = "",
}: {
  icon: React.ElementType;
  variant?: "red"|"gray"|"dark"|"delete";
  onClick?: () => void;
  "aria-label"?: string;
  title?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "btn-icon",
        `btn-icon-${variant}`,
        className,
      ].filter(Boolean).join(" ")}
      aria-label={ariaLabel}
      title={title}
    >
      <Icon aria-hidden="true" />
    </button>
  );
}

interface ChartDatum { label: string; value: number; peak?: boolean; }

export function ChartBar({
  data, target, height = 160,
}: {
  data: ChartDatum[];
  target?: number;
  height?: number;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const barWidth = 44;
  const gap = 18;
  const width = data.length * (barWidth + gap) + 40;
  return (
    <div className="w-full">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Sales velocity chart">
        <defs>
          <linearGradient id="gradRed" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B84A39" />
            <stop offset="100%" stopColor="#9A2F22" />
          </linearGradient>
        </defs>
        {target != null && (
          <line
            x1={40}
            y1={height - 24 - (target / max) * (height - 60)}
            x2={width - 20}
            y2={height - 24 - (target / max) * (height - 60)}
            stroke="#B94A3B" strokeWidth="1.5" strokeDasharray="4 4"
          />
        )}
        {data.map((d, i) => {
          const barHeight = (d.value / max) * (height - 60);
          const x = 40 + i * (barWidth + gap);
          const y = height - 24 - barHeight;
          return (
            <g key={d.label}>
              <rect
                x={x} y={y} width={barWidth} height={barHeight}
                rx="1.5" fill={d.peak ? "#7A1F16" : "url(#gradRed)"}
              />
              <text
                x={x + barWidth / 2} y={y - 8}
                textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="#6B6361" fontWeight="600"
              >
                {formatPHP(d.value).replace("₱","")}
              </text>
              {d.peak && (
                <text
                  x={x + barWidth / 2} y={height - 8}
                  textAnchor="middle" fontSize="10" fontFamily="var(--font-heading)" fill="#1F1D1D" fontWeight="700"
                >
                  Max
                </text>
              )}
              <text
                x={x + barWidth / 2} y={height - 2}
                textAnchor="middle" fontSize="10" fill="#6B6361"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}