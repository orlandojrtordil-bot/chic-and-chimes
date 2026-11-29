export function formatPHP(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return (
    '₱' +
    safe.toLocaleString('en-PH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function computeVatBreakdown(totalInclusive: number) {
  const total = Math.max(0, Number(totalInclusive.toFixed(2)));
  const net = Number((total / 1.12).toFixed(2));
  const vat = Number((total - net).toFixed(2));
  return { total, net, vat };
}

export function getStockStatus(stock: number, parLevel: number): {
  label: 'Out of Stock' | 'Critical' | 'Low Stock' | 'Healthy';
  tone: 'red' | 'amber' | 'green';
} {
  if (stock <= 0) return { label: 'Out of Stock', tone: 'red' };
  if (stock < 3) return { label: 'Critical', tone: 'red' };
  if (stock < parLevel) return { label: 'Low Stock', tone: 'amber' };
  return { label: 'Healthy', tone: 'green' };
}

export function formatTimePHT(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-PH', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return iso;
  }
}

export function formatDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-PH', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
