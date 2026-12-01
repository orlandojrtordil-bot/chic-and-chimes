import type { Product } from '../types/brms';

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

/* ------------------------------------------------------------------ */
/* Product image resolution (name-based, with safe raster fallbacks)   */
/* ------------------------------------------------------------------ */

const IMG = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&q=80`;

const NAME_IMAGE_MAP: Record<string, string> = {
  'Silk-Blend Pleated Midi Dress': IMG('photo-1595777457583-95e059d581b8'),
  'Handcrafted Leather Saddle Bag': IMG('photo-1584917865442-de89df76afd3'),
  'Square-Toe Linen Mules': IMG('photo-1560343472-f0cf3f0b8d2e'),
  'Botanical Eau de Parfum (50ml)': IMG('photo-1541643600914-78b084683601'),
  'Artisan Ceramic Bell Chime': IMG('photo-1513519245088-0e12902e5a38'),
  'Structured Mini Crossbody': IMG('photo-1553062407-98eeb64c6a62'),
  'Almond Linen Barong Shirt (SS26)': IMG('photo-1596755094514-f87e34085b2c'),
  'Terra Cotta Cotton Polo Shirt (AW26)': IMG('photo-1618354691373-d851c5c3a990'),
  'Sage Denim Trucker Jacket (Resort26)': IMG('photo-1551028719-00167b16eac5'),
  'Espresso Chino Trousers (SS26)': IMG('photo-1473966968600-fa801b869a1a'),
  'Cream Linen Short-Sleeve Shirt (AW26)': IMG('photo-1598033129183-c4f50c736f10'),
  'Navy Wool Blazer (Resort26)': IMG('photo-1591047139829-d91aecb6caea'),
};

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  'Dresses & Apparel': IMG('photo-1434389677669-e08b4cac3105'),
  Handbags: IMG('photo-1584917865442-de89df76afd3'),
  Footwear: IMG('photo-1543163521-1bf539c55dd2'),
  Fragrances: IMG('photo-1541643600914-78b084683601'),
  'Home & Decor': IMG('photo-1513519245088-0e12902e5a38'),
  Accessories: IMG('photo-1523170335258-f5ed11844a49'),
};

const DEFAULT_IMAGE = IMG('photo-1523275335684-37898b6baf30');

export function getCategoryImage(category?: string): string {
  if (category && CATEGORY_IMAGE_MAP[category]) return CATEGORY_IMAGE_MAP[category];
  return DEFAULT_IMAGE;
}

export function resolveProductImage(product: Pick<Product, 'name' | 'sku' | 'category' | 'imageUrl'>): string {
  const byName = NAME_IMAGE_MAP[product.name];
  if (byName) return byName;
  if (product.imageUrl) return product.imageUrl;
  return getCategoryImage(product.category);
}

const FALLBACK_COLORS: Record<string, string> = {
  'Dresses & Apparel': '#FBE3DF',
  Handbags: '#F3ECE8',
  Footwear: '#EDE7E1',
  Fragrances: '#F5E9E4',
  'Home & Decor': '#EFEAE4',
  Accessories: '#F0EBE6',
};

export function makePlaceholderDataUri(label: string, category?: string): string {
  const bg = (category && FALLBACK_COLORS[category]) || '#F3ECE8';
  if (typeof document === 'undefined') {
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  }
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');
  if (!ctx) return DEFAULT_IMAGE;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#E9E4E0';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
  ctx.fillStyle = '#6B6361';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = String(label || 'Boutique Piece').split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 520 && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  ctx.font = '600 26px Inter, sans-serif';
  const startY = canvas.height / 2 - (lines.length - 1) * 18;
  lines.forEach((l, i) => ctx.fillText(l, canvas.width / 2, startY + i * 36));
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillStyle = '#9A918E';
  ctx.fillText('Image unavailable', canvas.width / 2, canvas.height - 48);
  return canvas.toDataURL('image/png');
}
