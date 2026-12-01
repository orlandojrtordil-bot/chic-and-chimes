import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'data.json');

export function createInitialDatabase() {
  const now = new Date();
  const hoursAgo = (h) => new Date(now.getTime() - h * 3600 * 1000).toISOString();
  const hoursFromNow = (h) => new Date(now.getTime() + h * 3600 * 1000).toISOString();

  const branches = [
    {
      id: 'BR-01',
      name: 'Green Hills Flagship',
      shortName: 'Green Hills',
      address: 'Level 2, Promenade Mall, Greenhills Shopping Centre, San Juan City',
      tin: '402-991-884-000',
      receiptSeries: 'S#0921',
      terminalLicenses: 6,
      activeRegisters: 2,
      dailyTarget: 60000,
    },
    {
      id: 'BR-02',
      name: 'BGC High Street',
      shortName: 'BGC',
      address: 'G/F Bonifacio High Street Central, Taguig City',
      tin: '402-991-885-000',
      receiptSeries: 'S#0411',
      terminalLicenses: 4,
      activeRegisters: 2,
      dailyTarget: 75000,
    },
    {
      id: 'BR-03',
      name: 'Rockwell Power Plant',
      shortName: 'Rockwell',
      address: 'R2 Level, Power Plant Mall, Makati City',
      tin: '402-991-886-000',
      receiptSeries: 'S#0150',
      terminalLicenses: 4,
      activeRegisters: 1,
      dailyTarget: 55000,
    },
  ];

  const terminals = [
    { id: 'TERM-01', branchId: 'BR-01', name: 'Green Hills Flagship — Terminal 01 (Drawer #01)', drawerNumber: 'Drawer #01', status: 'online', openingFloat: 5000 },
    { id: 'TERM-02', branchId: 'BR-01', name: 'Green Hills Flagship — Terminal 02 (Drawer #02)', drawerNumber: 'Drawer #02', status: 'online', openingFloat: 5000 },
    { id: 'TERM-03', branchId: 'BR-02', name: 'BGC High Street — Terminal 01 (Drawer #01)', drawerNumber: 'Drawer #01', status: 'online', openingFloat: 5000 },
    { id: 'TERM-04', branchId: 'BR-03', name: 'Rockwell Power Plant — Terminal 01 (Drawer #01)', drawerNumber: 'Drawer #01', status: 'online', openingFloat: 5000 },
  ];

  const staff = [
    {
      id: 'USR-01',
      fullName: 'Kerwin Noja',
      email: 'KerwinNoja@chicandchimes.ph',
      employeeId: 'EMP-0412',
      mobile: '+63 917 501 2210',
      role: 'manager',
      roleLabel: 'Store Manager',
      branchId: 'BR-01',
      branchName: 'Green Hills Flagship',
      terminalAccess: 'POS + Inv + PO',
      permissions: ['pos_checkout', 'inventory_restock', 'issue_po', 'manual_discount'],
      pin: '1984',
      password: 'Manager@2026',
      status: 'Active',
      failedAttempts: 0,
    },
    {
      id: 'USR-02',
      fullName: 'Dianne Salazar',
      email: 'DianneSalazar@chicandchimes.ph',
      employeeId: 'CC-EMP-0415',
      mobile: '+63 917 812 3340',
      role: 'cashier',
      roleLabel: 'Cashier',
      branchId: 'BR-01',
      branchName: 'Green Hills Flagship',
      terminalAccess: 'POS Terminal 01',
      permissions: ['pos_checkout'],
      pin: '4829',
      password: 'Cashier@2026',
      status: 'Active',
      failedAttempts: 0,
    },
    {
      id: 'USR-03',
      fullName: 'Aira Balane Tabudlong',
      email: 'admin@chicandchimes.ph',
      employeeId: 'HQ-ROOT-0001',
      mobile: '+63 917 100 0001',
      role: 'admin',
      roleLabel: 'Owner / Admin',
      branchId: 'ALL',
      branchName: 'HQ Master Console',
      terminalAccess: 'Master Root Access',
      permissions: ['pos_checkout', 'inventory_restock', 'issue_po', 'manual_discount'],
      pin: '0001',
      password: 'AdminMaster2026!',
      status: 'Active',
      failedAttempts: 0,
    },
    {
      id: 'USR-04',
      fullName: 'Lyza Lachica',
      email: 'LyzaLachica@chicandchimes.ph',
      employeeId: 'EMP-0420',
      mobile: '+63 917 620 4412',
      role: 'manager',
      roleLabel: 'Store Manager',
      branchId: 'BR-02',
      branchName: 'BGC High Street',
      terminalAccess: 'POS + Inv + PO',
      permissions: ['pos_checkout', 'inventory_restock', 'issue_po', 'manual_discount'],
      pin: '2244',
      password: 'Manager@2026',
      status: 'Active',
      failedAttempts: 0,
    },
    {
      id: 'USR-05',
      fullName: 'John Ococa',
      email: 'JohnOcoca@chicandchimes.ph',
      employeeId: 'CC-EMP-0425',
      mobile: '+63 917 732 8891',
      role: 'cashier',
      roleLabel: 'Cashier',
      branchId: 'BR-02',
      branchName: 'BGC High Street',
      terminalAccess: 'POS Terminal 02',
      permissions: ['pos_checkout'],
      pin: '5512',
      password: 'Cashier@2026',
      status: 'Active',
      failedAttempts: 0,
    },
    {
      id: 'USR-06',
      fullName: 'Orlando Jr C. Tordil',
      email: 'admin2@chicandchimes.ph',
      employeeId: 'HQ-EMP-0002',
      mobile: '+63 917 200 0002',
      role: 'admin',
      roleLabel: 'Owner / Admin',
      branchId: 'ALL',
      branchName: 'HQ Master Console',
      terminalAccess: 'Master Root Access',
      permissions: ['pos_checkout', 'inventory_restock', 'issue_po', 'manual_discount'],
      pin: '7777',
      password: 'AdminMaster2026!',
      status: 'Active',
      failedAttempts: 0,
    },
  ];

  const customers = [
    {
      id: 'CUST-01',
      vipCode: 'CC-VIP-884',
      fullName: 'Camille Laurel',
      email: 'camille.laurel@email.ph',
      mobile: '+63 918 552 1109',
      tier: 'VIP Gold',
      discountRate: 0.05,
      lifetimeSpend: 64850,
      visitsCount: 14,
      returnsCount: 0,
      clientSince: 'Oct 2024',
    },
    {
      id: 'CUST-02',
      vipCode: 'CC-VIP-712',
      fullName: 'Sofia Reyes',
      email: 'sofia.reyes@email.ph',
      mobile: '+63 917 441 9023',
      tier: 'VIP Silver',
      discountRate: 0.03,
      lifetimeSpend: 28400,
      visitsCount: 6,
      returnsCount: 0,
      clientSince: 'Jan 2025',
    },
    {
      id: 'CUST-03',
      vipCode: 'CC-REG-309',
      fullName: 'Bea Valdes',
      email: 'bea.valdes@email.ph',
      mobile: '+63 917 203 1145',
      tier: 'Regular',
      discountRate: 0,
      lifetimeSpend: 9200,
      visitsCount: 2,
      returnsCount: 0,
      clientSince: 'Aug 2025',
    },
    {
      id: 'CUST-04',
      vipCode: 'CC-VIP-615',
      fullName: 'Patricia Lim',
      email: 'patricia.lim@email.ph',
      mobile: '+63 917 889 4410',
      tier: 'VIP Gold',
      discountRate: 0.05,
      lifetimeSpend: 51200,
      visitsCount: 11,
      returnsCount: 0,
      clientSince: 'Nov 2024',
    },
    {
      id: 'CUST-05',
      vipCode: 'CC-REG-401',
      fullName: 'Jericho Tan',
      email: 'jericho.tan@email.ph',
      mobile: '+63 917 311 7760',
      tier: 'Regular',
      discountRate: 0,
      lifetimeSpend: 5100,
      visitsCount: 2,
      returnsCount: 0,
      clientSince: 'Feb 2026',
    },
    {
      id: 'CUST-06',
      vipCode: 'CC-VIP-901',
      fullName: 'Beatriz Mendoza',
      email: 'beatriz.mendoza@email.ph',
      mobile: '+63 917 990 1200',
      tier: 'VIP Platinum',
      discountRate: 0.1,
      lifetimeSpend: 142000,
      visitsCount: 26,
      returnsCount: 0,
      clientSince: 'May 2024',
    },
    {
      id: 'CUST-07',
      vipCode: 'CC-VIP-820',
      fullName: 'Maria Clara Santos',
      email: 'm.santos@email.ph',
      mobile: '+63 917 842 1920',
      tier: 'VIP Gold',
      discountRate: 0.05,
      lifetimeSpend: 48900,
      visitsCount: 9,
      returnsCount: 0,
      clientSince: 'Dec 2024',
    },
  ];

  const suppliers = [
    { id: 'SUP-01', name: 'Manila Apparel Co.', categoryFocus: 'Apparel & Silk', contactEmail: 'orders@manilaapparel.ph', leadTimeDays: 2 },
    { id: 'SUP-02', name: 'Kaviar Studio Artisans', categoryFocus: 'Leather Goods & Bags', contactEmail: 'wholesale@kaviarstudio.ph', leadTimeDays: 3 },
    { id: 'SUP-03', name: 'SoleCraft PH', categoryFocus: 'Leather Footwear', contactEmail: 'dispatch@solecraft.ph', leadTimeDays: 2 },
    { id: 'SUP-04', name: 'Luxe Scents Supply', categoryFocus: 'Fragrance & Beauty', contactEmail: 'supply@luxescents.ph', leadTimeDays: 2 },
    { id: 'SUP-05', name: 'Hacienda Crafts Co.', categoryFocus: 'Collectibles & Brass', contactEmail: 'studio@haciendacrafts.ph', leadTimeDays: 3 },
    { id: 'SUP-06', name: 'Botanica Lab Manila', categoryFocus: 'Skincare & Mist', contactEmail: 'orders@botanicalab.ph', leadTimeDays: 2 },
  ];

const CATEGORIES = ['Dresses & Apparel', 'Handbags', 'Footwear', 'Fragrances', 'Home & Decor'];
const GENDERS = ['For Men', 'For Women'];
const PRODUCTS_PER_CATEGORY_GENDER = 100;
const MAX_PRODUCTS = 1000;

const SUPPLIER_BY_CATEGORY = {
  'Dresses & Apparel': 'SUP-01',
  Handbags: 'SUP-02',
  Footwear: 'SUP-03',
  Fragrances: 'SUP-04',
  'Home & Decor': 'SUP-05',
};

const SUPPLIER_NAME_BY_ID = Object.fromEntries(suppliers.map((s) => [s.id, s.name]));

const PRICE_RANGE = {
  'Dresses & Apparel': { min: 895, max: 14950 },
  Handbags: { min: 950, max: 28500 },
  Footwear: { min: 1295, max: 15800 },
  Fragrances: { min: 650, max: 18500 },
  'Home & Decor': { min: 595, max: 12900 },
};

const SKU_PREFIX = {
  'Dresses & Apparel': 'CC-CLO-',
  Handbags: 'CC-BAG-',
  Footwear: 'CC-SHS-',
  Fragrances: 'CC-PRF-',
  'Home & Decor': 'CC-DEC-',
};

const RACK_BY_CATEGORY = {
  'Dresses & Apparel': 'Rack A (Floor Display)',
  Handbags: 'Display Front (Pedestal)',
  Footwear: 'Rack B (Size 36-41)',
  Fragrances: 'Counter Shelf C',
  'Home & Decor': 'Shelf D',
};

const PRICE_ENDINGS = [950, 850, 750, 650, 490, 450, 350, 250, 150, 0];

function phPrice(min, max) {
  const raw = min + Math.random() * (max - min);
  const base = Math.floor(raw / 1000) * 1000;
  const valid = PRICE_ENDINGS.map((e) => base + e).filter((p) => p >= Math.max(min, 100) && p <= max);
  if (valid.length > 0) return valid[Math.floor(Math.random() * valid.length)];
  return Math.min(Math.max(Math.round(raw / 10) * 10, min), max);
}

function branchStock() {
  const stock = {};
  let total = 0;
  for (const b of branches) {
    const n = Math.floor(Math.random() * 26);
    stock[b.id] = n;
    total += n;
  }
  return { stock, total };
}

function pick(arr, i) {
  return arr[i % arr.length];
}

const seedProducts = [
  {
    sku: 'CC-CLO-041',
    name: 'Silk-Blend Pleated Midi Dress',
    subtitle: 'Atelier Solene • Season SS26',
    category: 'Dresses & Apparel',
    gender: 'For Women',
    supplierId: 'SUP-01',
    supplierName: 'Manila Apparel Co.',
    unitCost: 1800,
    retailPrice: 3450,
    stock: 4,
    reserved: 1,
    parLevel: 8,
    rackLocation: 'Rack A-02 (Floor Display)',
    variantsSummary: 'S (1), M (2), L (1)',
    colorSizeNote: 'Almond, Terra Cotta',
    description: 'A lightweight silk-blend pleated midi dress in almond and terra cotta.',
    imageUrl: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=600&q=80',
    branchStock: { 'BR-01': 3, 'BR-02': 1, 'BR-03': 0 },
  },
  {
    sku: 'CC-BAG-023',
    name: 'Handcrafted Leather Saddle Bag',
    subtitle: 'Kaviar Studio • Artisan Leather',
    category: 'Handbags',
    gender: 'For Women',
    supplierId: 'SUP-02',
    supplierName: 'Kaviar Studio Artisans',
    unitCost: 2900,
    retailPrice: 4890,
    stock: 7,
    reserved: 1,
    parLevel: 10,
    rackLocation: 'Display Front (Pedestal 1)',
    variantsSummary: 'One Size',
    colorSizeNote: 'Tan (4), Espresso (3)',
    description: 'Handcrafted artisan leather saddle bag in tan and espresso.',
    imageUrl: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=600&q=80',
    branchStock: { 'BR-01': 4, 'BR-02': 2, 'BR-03': 1 },
  },
  {
    sku: 'CC-SHS-015',
    name: 'Square-Toe Linen Mules',
    subtitle: 'SoleCraft PH Footwear',
    category: 'Footwear',
    gender: 'For Women',
    supplierId: 'SUP-03',
    supplierName: 'SoleCraft PH',
    unitCost: 1650,
    retailPrice: 3100,
    stock: 3,
    reserved: 0,
    parLevel: 6,
    rackLocation: 'Rack B-03 (Size 37-39)',
    variantsSummary: '36 (0), 37 (1), 38 (2), 39 (0)',
    colorSizeNote: 'Sand Beige',
    description: 'Square-toe linen mules in sand beige.',
    imageUrl: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=600&q=80',
    branchStock: { 'BR-01': 2, 'BR-02': 1, 'BR-03': 0 },
  },
  {
    sku: 'CC-PRF-009',
    name: 'Botanical Eau de Parfum (50ml)',
    subtitle: 'Luxe Scents Fragrance Lab',
    category: 'Fragrances',
    gender: 'For Women',
    supplierId: 'SUP-04',
    supplierName: 'Luxe Scents Supply',
    unitCost: 1350,
    retailPrice: 2850,
    stock: 9,
    reserved: 1,
    parLevel: 5,
    rackLocation: 'Counter Shelf C-01',
    variantsSummary: '50ml Dispenser',
    colorSizeNote: 'Fig & Amber Accord',
    description: 'Botanical eau de parfum with fig and amber accord.',
    imageUrl: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=600&q=80',
    branchStock: { 'BR-01': 5, 'BR-02': 3, 'BR-03': 1 },
  },
  {
    sku: 'CC-DEC-008',
    name: 'Artisan Ceramic Bell Chime',
    subtitle: 'Chic & Chimes Studio Signature',
    category: 'Home & Decor',
    gender: 'For Women',
    supplierId: 'SUP-05',
    supplierName: 'Hacienda Crafts Co.',
    unitCost: 780,
    retailPrice: 1650,
    stock: 6,
    reserved: 0,
    parLevel: 5,
    rackLocation: 'Shelf D-04',
    variantsSummary: 'Sage (3), Sand (2), Rust Clay (1)',
    colorSizeNote: 'Terracotta Glaze',
    description: 'Artisan ceramic bell chime, Chic & Chimes studio signature.',
    imageUrl: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=600&q=80',
    branchStock: { 'BR-01': 4, 'BR-02': 1, 'BR-03': 1 },
  },
    {
      sku: 'CC-BAG-031',
      name: 'Structured Mini Crossbody',
      subtitle: 'Kaviar Studio • Atelier Leather',
      category: 'Handbags',
      gender: 'For Women',
      supplierId: 'SUP-02',
      supplierName: 'Kaviar Studio Artisans',
      unitCost: 2100,
      retailPrice: 3790,
      stock: 5,
      reserved: 0,
      parLevel: 6,
      rackLocation: 'Display Front (Pedestal 2)',
      variantsSummary: 'One Size',
      colorSizeNote: 'Terracotta (3), Cream (2)',
      description: 'Structured mini crossbody in terracotta and cream.',
      imageUrl: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=600&q=80',
      branchStock: { 'BR-01': 3, 'BR-02': 1, 'BR-03': 1 },
    },
    {
      sku: 'CC-ACC-064',
      name: 'Sculptural Brass Hair Pin Set (2 pcs)',
      subtitle: 'Hacienda Crafts Co.',
      category: 'Accessories',
      gender: 'For Women',
      supplierId: 'SUP-05',
      supplierName: 'Hacienda Crafts Co.',
      unitCost: 420,
      retailPrice: 890,
      stock: 24,
      reserved: 0,
      parLevel: 8,
      rackLocation: 'Counter Tray A-01',
      variantsSummary: 'Polished Brass (16), Matte Rose (8)',
      colorSizeNote: 'Hand-forged Brass',
      description: 'Sculptural brass hair pin set, hand-forged.',
      imageUrl: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=600&q=80',
      branchStock: { 'BR-01': 12, 'BR-02': 8, 'BR-03': 4 },
    },
    {
      sku: 'CC-BTY-044',
      name: 'Velvet Rose Hydrating Mist',
      subtitle: 'Botanica Lab Manila',
      category: 'Fragrances',
      gender: 'For Women',
      supplierId: 'SUP-06',
      supplierName: 'Botanica Lab Manila',
      unitCost: 480,
      retailPrice: 950,
      stock: 0,
      reserved: 0,
      parLevel: 8,
      rackLocation: 'Counter Shelf C-02',
      variantsSummary: '100ml Glass Dispenser',
      colorSizeNote: 'Standard',
      description: 'Velvet rose hydrating mist in 100ml glass dispenser.',
      imageUrl: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=600&q=80',
      branchStock: { 'BR-01': 0, 'BR-02': 0, 'BR-03': 0 },
    },
    {
      sku: 'CC-CLO-052',
      name: 'Linen Wrap Trench Coat',
      subtitle: 'Manila Apparel Co.',
      category: 'Dresses & Apparel',
      gender: 'For Men',
      supplierId: 'SUP-01',
      supplierName: 'Manila Apparel Co.',
      unitCost: 2650,
      retailPrice: 5290,
      stock: 2,
      reserved: 0,
      parLevel: 6,
      rackLocation: 'Rack A-04',
      variantsSummary: 'S (1), M (1)',
      colorSizeNote: 'Oatmeal Linen',
      description: 'Linen wrap trench coat in oatmeal linen.',
      imageUrl: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=80',
      branchStock: { 'BR-01': 1, 'BR-02': 1, 'BR-03': 0 },
    },
  ];

const ADJECTIVES = [
  'Almond', 'Terra Cotta', 'Sage', 'Espresso', 'Cream', 'Navy', 'Blush', 'Charcoal',
  'Olive', 'Dusty Rose', 'Sandal', 'Ivory', 'Slate', 'Rose Gold', 'Midnight', 'Champagne',
  'Moss', 'Caramel', 'Pearl', 'Onyx', 'Stone', 'Fawn', 'Pecan', 'Biscuit', 'Linen',
];
const SEASONS = ['SS26', 'AW26', 'Resort26'];
const VARIANTS_SUMMARY = ['S (2), M (3), L (2)', '36 (1), 37 (2), 38 (2), 39 (1), 40 (1)', 'One Size', '50ml (3), 100ml (2)', 'Sage (2), Sand (2), Rust (1)'];
const COLOR_NOTES = [
  'Almond & Terra Cotta', 'Sand Beige', 'Fig & Amber Accord', 'Terracotta Glaze',
  'Oatmeal Linen', 'Tan & Espresso', 'Cream & Blush', 'Midnight Navy',
  'Sage Green & Moss', 'Rose Gold', 'Champagne Gold', 'Onyx Black',
];

const NAME_BANK = {
  'Dresses & Apparel': {
    'For Women': [
      'Silk Wrap Midi Dress', 'Linen Tiered Maxi Dress', 'Pleated Chiffon Sundress', 'Floral Print Wrap Dress',
      'Knit Turtleneck Midi Dress', 'Denim Pinafore Dress', 'Satin Slip Dress', 'Lace Overlay Gown',
      'Cotton Shift Dress', 'Wool-Blend Wrap Coat', 'Tweed Blazer Dress', 'Eyelet Embroidered Dress',
      'Velvet Midi Dress', 'Organza Overlay Dress', 'Crepe Wrap Dress', 'Jacquard Midi Dress',
      'Suede Sheath Dress', 'Cashmere Sweater Dress', 'Silk Camisole Dress', 'Linen Shirt Dress'
    ],
    'For Men': [
      'Linen Barong Shirt', 'Cotton Polo Shirt', 'Denim Trucker Jacket', 'Chino Trousers',
      'Linen Short-Sleeve Shirt', 'Wool Blazer', 'Corduroy Trousers', 'Twill Walking Shorts',
      'Knit Crewneck Sweater', 'Oxford Button-Down Shirt', 'Suede Bomber Jacket', 'Herringbone Wool Coat',
      'Pique Polo Shirt', 'Canvas Field Jacket', 'Flannel Shirt', 'Knit Cardigan',
      'Twill Chino Shorts', 'Merino Sweater Vest', 'Silk Necktie Set', 'Leather Belt'
    ],
  },
  Handbags: {
    'For Women': [
      'Leather Tote Bag', 'Suede Shoulder Bag', 'Canvas Crossbody Bag', 'Woven Raffia Bag',
      'Leather Satchel', 'Micro Mini Bag', 'Bucket Bag', 'Clutch Wallet',
      'Hobo Bag', 'Backpack Purse', 'Structured Top-Handle Bag', 'Drawstring Pouch',
      'Saddle Crossbody', 'Quilted Flap Bag', 'Canvas Weekender', 'Leather Doctor Bag',
      'Beaded Evening Clutch', 'Fringe Shoulder Bag', 'Clear PVC Tote', 'Suede Hobo Bag'
    ],
    'For Men': [
      'Leather Messenger Bag', 'Canvas Tote Bag', 'Leather Briefcase', 'Crossbody Sling Bag',
      'Duffel Bag', 'Leather Toiletry Kit', 'Rucksack Backpack', 'Leather Weekender',
      'Card Holder Pouch', 'Camera Sling', 'Leather Portfolio', 'Canvas Gear Bag',
      'Travel Dopp Kit', 'Leather Laptop Sleeve', 'Messenger Satchel', 'Nylon Packable Bag',
      'Leather Passport Holder', 'Weekend Holdall', 'Structured Tote', 'Saddle Crossbody'
    ],
  },
  Footwear: {
    'For Women': [
      'Leather Ankle Boots', 'Block Heel Sandals', 'Ballet Flats', 'Platform Sneakers',
      'Leather Loafers', 'Espadrille Wedges', 'Knee-High Boots', 'Leather Mules',
      'Strappy Sandals', 'Oxford Shoes', 'Chelsea Ankle Boots', 'Kitten Heel Pumps',
      'Suede Desert Boots', 'Espadrille Flats', 'Loafer Moccasins', 'Slingback Heels',
      'Ankle-Strap Sandals', 'Platform Loafers', 'Rain Boots', 'Running Sneakers'
    ],
    'For Men': [
      'Leather Derby Shoes', 'Canvas Sneakers', 'Leather Loafers', 'Chelsea Boots',
      'Suede Desert Boots', 'Monk Strap Shoes', 'Running Sneakers', 'Leather Sandals',
      'Oxford Brogues', 'Work Boots', 'Suede Loafers', 'Canvas High-Tops',
      'Leather Monk Shoes', 'Chelsea Suede Boots', 'Driving Moccasins', 'Trekking Boots',
      'Cap-Toe Oxfords', 'Suede Chukka Boots', 'Leather Boat Shoes', 'Minimalist Sneakers'
    ],
  },
  Fragrances: {
    'For Women': [
      'Floral Eau de Parfum', 'Vanilla Amber Mist', 'Rose Garden Perfume', 'Citrus Blossom Cologne',
      'Musk & Sandalwood', 'White Tea Fragrance', 'Jasmine Nuit', 'Peony Bloom',
      'Coconut Sun Mist', 'Lavender Fields', 'Orange Blossom EDP', 'Sandalwood Rose',
      'Fig & Amber Accord', 'White Musk Cologne', 'Green Tea Mist', 'Peach Blossom',
      'Night-Blooming Jasmine', 'Velvet Plum', 'Sea Salt & Freesia', 'Golden Mimosa'
    ],
    'For Men': [
      'Woody Spice Cologne', 'Citrus Bergamot', 'Leather & Tobacco', 'Aquatic Marine',
      'Vetiver Essence', 'Black Pepper Musk', 'Sandalwood Noir', 'Fresh Lime Cologne',
      'Oud Accord', 'Marine Breeze', 'Cedarwood & Sage', 'Spiced Amber',
      'Cool Mint Cologne', 'Tonka Bean & Vanilla', 'Vetiver & Grapefruit', 'Irish Leather',
      'Aqua Oceanic', 'Saffron & Oud', 'Bergamot & Neroli', 'Dark Patchouli'
    ],
  },
  'Home & Decor': {
    'For Women': [
      'Ceramic Table Lamp', 'Velvet Throw Pillow', 'Scented Soy Candle', 'Brass Wall Mirror',
      'Marble Serving Tray', 'Linen Curtain Panel', 'Ceramic Vase Set', 'Wall Clock',
      'Essential Oil Diffuser', 'Picture Frame Set', 'Silk Throw Blanket', 'Glass Terrarium',
      'Marble Coaster Set', 'Floral Wall Art', 'Ceramic Planter Pot', 'Velvet Curtain Tieback',
      'Pearl Jewelry Tray', 'Lavender Sachet Set', 'Ceramic Trinket Dish', 'Lace Table Runner'
    ],
    'For Men': [
      'Leather Desk Mat', 'Brass Desk Organizer', 'Whiskey Glass Set', 'Canvas Wall Art',
      'Leather Bookend Set', 'Industrial Desk Lamp', 'Cigar Humidor Box', 'World Map Wall Art',
      'Leather Coaster Set', 'Wooden Magazine Rack', 'Brass Paperweight', 'Leather Catchall Tray',
      'Wooden Desk Clock', 'Metal Bookends', 'Canvas Tote Organizer', 'Leather Key Tray',
      'Glass Decanter Set', 'Wooden Cutting Board', 'Brass Compass Decor', 'Wool Floor Rug'
    ],
  },
};

function productName(category, gender, index) {
  const bank = NAME_BANK[category][gender];
  const base = pick(bank, index);
  const adj = pick(ADJECTIVES, index);
  const season = pick(SEASONS, index);
  const extra = index >= bank.length ? ` • ${Math.floor(index / bank.length) + 1}` : '';
  return `${adj} ${base} (${season})${extra}`;
}

function shortDesc(category, gender, name) {
  const templates = {
    'Dresses & Apparel': `A curated ${gender.toLowerCase()} boutique piece from our atelier collection.`,
    Handbags: `Handcrafted ${gender.toLowerCase()} leather bag for everyday elegance.`,
    Footwear: `Comfort-focused ${gender.toLowerCase()} footwear crafted in leather and canvas.`,
    Fragrances: `A fine ${gender.toLowerCase()} fragrance blended with natural essences.`,
    'Home & Decor': `A tasteful ${gender.toLowerCase()} home accent for curated living spaces.`,
  };
  return templates[category] || 'A Chic & Chimes boutique original.';
}

  const shifts = [
    {
      id: 'SHF-412',
      branchId: 'BR-01',
      terminalId: 'TERM-01',
      cashierId: 'USR-02',
      cashierName: 'Dianne Salazar',
      openingFloat: 5000,
      floatVerifiedBy: 'Kerwin Noja (Store Manager)',
      status: 'Open',
      openedAt: hoursAgo(6),
    },
  ];

  const makeOrder = (id, receiptNumber, hoursOffset, customer, method, items, discountRate = 0, tendered = 0) => {
    const gross = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const disc = Number((gross * discountRate).toFixed(2));
    const totalDue = Number((gross - disc).toFixed(2));
    const net = Number((totalDue / 1.12).toFixed(2));
    const vat = Number((totalDue - net).toFixed(2));
    const paidAmount = tendered > 0 ? tendered : totalDue;
    return {
      id,
      receiptNumber,
      branchId: 'BR-01',
      terminalId: 'TERM-01',
      shiftId: 'SHF-412',
      cashierId: 'USR-02',
      cashierName: 'Dianne Salazar',
      customerId: customer ? customer.id : null,
      customerName: customer ? customer.fullName : 'Walk-in Guest',
      customerTier: customer ? customer.tier : 'Walk-in',
      status: 'Paid',
      items,
      grossSubtotal: gross,
      discountAmount: disc,
      discountLabel: discountRate > 0 ? `${customer.tier} (-${Math.round(discountRate * 100)}%)` : '',
      netSalesExVat: net,
      outputVat: vat,
      totalDue,
      paymentMethod: method,
      tenderedAmount: paidAmount,
      changeDue: Number(Math.max(0, paidAmount - totalDue).toFixed(2)),
      reprintCount: 0,
      createdAt: hoursAgo(hoursOffset),
    };
  };

  const orders = [
    makeOrder(
      'ORD-2026-884',
      'CC-INV-2026-0884',
      0.5,
      customers[0],
      'Cash',
      [
        { sku: 'CC-BAG-023', productName: 'Handcrafted Leather Saddle Bag', qty: 1, unitPrice: 4890, lineTotal: 4890 },
        { sku: 'CC-PRF-009', productName: 'Botanical Eau de Parfum (50ml)', qty: 2, unitPrice: 2850, lineTotal: 5700 },
        { sku: 'CC-DEC-008', productName: 'Artisan Ceramic Bell Chime', qty: 1, unitPrice: 1650, lineTotal: 1650 },
      ],
      0.05,
      12000
    ),
    makeOrder(
      'ORD-2026-883',
      'CC-INV-2026-0883',
      1.2,
      customers[1],
      'Maya',
      [{ sku: 'CC-CLO-041', productName: 'Silk-Blend Pleated Midi Dress', qty: 1, unitPrice: 3450, lineTotal: 3450 }],
      0.03
    ),
    makeOrder(
      'ORD-2026-882',
      'CC-INV-2026-0882',
      2.0,
      customers[5],
      'Card',
      [
        { sku: 'CC-BAG-031', productName: 'Structured Mini Crossbody', qty: 1, unitPrice: 3790, lineTotal: 3790 },
        { sku: 'CC-BAG-023', productName: 'Handcrafted Leather Saddle Bag', qty: 1, unitPrice: 4890, lineTotal: 4890 },
      ],
      0.1
    ),
    makeOrder(
      'ORD-2026-881',
      'CC-INV-2026-0881',
      2.8,
      null,
      'Cash',
      [{ sku: 'CC-PRF-009', productName: 'Botanical Eau de Parfum (50ml)', qty: 1, unitPrice: 2850, lineTotal: 2850 }],
      0,
      3000
    ),
    makeOrder(
      'ORD-2026-880',
      'CC-INV-2026-0880',
      3.5,
      null,
      'GCash',
      [
        { sku: 'CC-SHS-015', productName: 'Square-Toe Linen Mules', qty: 1, unitPrice: 3100, lineTotal: 3100 },
        { sku: 'CC-ACC-064', productName: 'Sculptural Brass Hair Pin Set (2 pcs)', qty: 1, unitPrice: 890, lineTotal: 890 },
      ],
      0
    ),
    makeOrder(
      'ORD-2026-879',
      'CC-INV-2026-0879',
      4.1,
      customers[4],
      'Card',
      [{ sku: 'CC-DEC-008', productName: 'Artisan Ceramic Bell Chime', qty: 1, unitPrice: 1650, lineTotal: 1650 }],
      0
    ),
    makeOrder(
      'ORD-2026-878',
      'CC-INV-2026-0878',
      4.8,
      customers[3],
      'Cash',
      [
        { sku: 'CC-CLO-052', productName: 'Linen Wrap Trench Coat', qty: 1, unitPrice: 5290, lineTotal: 5290 },
        { sku: 'CC-ACC-064', productName: 'Sculptural Brass Hair Pin Set (2 pcs)', qty: 1, unitPrice: 890, lineTotal: 890 },
      ],
      0.05,
      6000
    ),
    makeOrder(
      'ORD-2026-877',
      'CC-INV-2026-0877',
      5.4,
      null,
      'Cash',
      [
        { sku: 'CC-BAG-023', productName: 'Handcrafted Leather Saddle Bag', qty: 1, unitPrice: 4890, lineTotal: 4890 },
        { sku: 'CC-PRF-009', productName: 'Botanical Eau de Parfum (50ml)', qty: 1, unitPrice: 2850, lineTotal: 2850 },
      ],
      0,
      8000
    ),
  ];

  const holds = [
    {
      id: 'HOLD-2026-042',
      branchId: 'BR-01',
      customerId: 'CUST-07',
      customerName: 'Maria Clara Santos',
      customerTier: 'VIP Gold',
      sku: 'CC-BAG-023',
      productName: 'Handcrafted Leather Saddle Bag',
      variantNote: 'Tan / One Size',
      qty: 1,
      unitPrice: 4890,
      rackLocation: 'Held at Cashier Drawer Shelf #01',
      status: 'Confirmed Hold',
      expiresAt: hoursFromNow(4.25),
      createdAt: hoursAgo(19.75),
    },
    {
      id: 'HOLD-2026-039',
      branchId: 'BR-01',
      customerId: 'CUST-04',
      customerName: 'Patricia Lim',
      customerTier: 'VIP Gold',
      sku: 'CC-PRF-009',
      productName: 'Botanical Eau de Parfum (50ml)',
      variantNote: 'Fig & Amber Accord',
      qty: 2,
      unitPrice: 2850,
      rackLocation: 'Held behind Register 01',
      status: 'Confirmed Hold',
      expiresAt: hoursFromNow(14),
      createdAt: hoursAgo(10),
    },
    {
      id: 'HOLD-2026-035',
      branchId: 'BR-01',
      customerId: 'CUST-01',
      customerName: 'Camille Laurel',
      customerTier: 'VIP Gold',
      sku: 'CC-CLO-041',
      productName: 'Silk-Blend Pleated Midi Dress',
      variantNote: 'M / Almond',
      qty: 1,
      unitPrice: 3450,
      rackLocation: 'Fitting Rack VIP-01',
      status: 'Ready for Pickup',
      expiresAt: hoursFromNow(6),
      createdAt: hoursAgo(18),
    },
  ];

  const inquiries = [
    {
      id: 'INQ-2026-104',
      holdId: 'HOLD-2026-035',
      branchId: 'BR-01',
      customerId: 'CUST-01',
      customerName: 'Camille Laurel',
      customerTier: 'VIP Gold',
      customerEmail: 'camille.laurel@email.ph',
      customerMobile: '+63 918 552 1109',
      lifetimeSpend: 64850,
      visitsCount: 14,
      returnsCount: 0,
      clientSince: 'Oct 2024',
      sku: 'CC-CLO-041',
      productName: 'Silk-Blend Pleated Midi Dress',
      variantNote: 'M / Almond',
      unitPrice: 3450,
      matchingSku: 'CC-SHS-015',
      channel: 'Online Catalogue QR • Instagram Story',
      message: 'Hi! Could you hold the medium almond midi dress? I will drop by the Green Hills boutique before 5 PM to try it on. Also, does it match the linen mules?',
      status: 'New Request',
      internalNotes: [
        { author: 'Kerwin Noja (Store Manager)', text: 'Verified size M in stockroom. Ready to reserve on Fitting Rack VIP-01.', timestamp: '11:30 AM' },
      ],
      createdAt: hoursAgo(0.2),
    },
    {
      id: 'INQ-2026-103',
      holdId: 'HOLD-2026-042',
      branchId: 'BR-01',
      customerId: 'CUST-02',
      customerName: 'Sofia Reyes',
      customerTier: 'VIP Silver',
      customerEmail: 'sofia.reyes@email.ph',
      customerMobile: '+63 917 441 9023',
      lifetimeSpend: 28400,
      visitsCount: 6,
      returnsCount: 0,
      clientSince: 'Jan 2025',
      sku: 'CC-BAG-023',
      productName: 'Handcrafted Leather Saddle Bag',
      variantNote: 'Tan / One Size',
      unitPrice: 4890,
      matchingSku: 'CC-BAG-031',
      channel: 'VIP Portal Concierge',
      message: 'Looking for the tan saddle bag. Is it available in Green Hills today?',
      status: 'Reserved / 24h Hold',
      internalNotes: [
        { author: 'Dianne Salazar (Cashier)', text: 'Placed 1 unit on Cashier Drawer Shelf #01.', timestamp: '10:45 AM' },
      ],
      createdAt: hoursAgo(0.75),
    },
    {
      id: 'INQ-2026-101',
      branchId: 'BR-01',
      customerId: 'CUST-03',
      customerName: 'Bea Valdes',
      customerTier: 'Regular',
      customerEmail: 'bea.valdes@email.ph',
      customerMobile: '+63 917 203 1145',
      lifetimeSpend: 9200,
      visitsCount: 2,
      returnsCount: 0,
      clientSince: 'Aug 2025',
      sku: 'CC-SHS-015',
      productName: 'Square-Toe Linen Mules',
      variantNote: 'Sand Beige / 37',
      unitPrice: 3100,
      channel: 'Online Catalogue',
      message: 'Confirmed pickup for 3:30 PM today.',
      status: 'Ready for Pickup',
      internalNotes: [],
      createdAt: hoursAgo(2),
    },
    {
      id: 'INQ-2026-098',
      branchId: 'BR-01',
      customerId: 'CUST-04',
      customerName: 'Patricia Lim',
      customerTier: 'VIP Gold',
      customerEmail: 'patricia.lim@email.ph',
      customerMobile: '+63 917 889 4410',
      lifetimeSpend: 51200,
      visitsCount: 11,
      returnsCount: 0,
      clientSince: 'Nov 2024',
      sku: 'CC-PRF-009',
      productName: 'Botanical Eau de Parfum (50ml)',
      variantNote: 'Fig & Amber / 50ml',
      unitPrice: 2850,
      channel: 'VIP Portal',
      message: 'Do you have gift packaging available for this perfume?',
      status: 'New Request',
      internalNotes: [],
      createdAt: hoursAgo(3),
    },
  ];

  const purchaseOrders = [
    {
      id: 'PO-2026-089',
      branchId: 'BR-01',
      supplierId: 'SUP-01',
      supplierName: 'Manila Apparel Co.',
      supplierCategory: 'Apparel & Silk',
      status: 'In Transit',
      items: [
        { sku: 'CC-CLO-041', productName: 'Silk-Blend Pleated Midi Dress', orderedQty: 12, receivedQty: 0, unitCost: 1800 },
        { sku: 'CC-CLO-052', productName: 'Linen Wrap Trench Coat', orderedQty: 8, receivedQty: 0, unitCost: 2650 },
      ],
      totalCost: 42800,
      expectedDelivery: 'Today, 3:00 PM',
      createdAt: 'Oct 20, 2026',
    },
    {
      id: 'PO-2026-088',
      branchId: 'BR-01',
      supplierId: 'SUP-03',
      supplierName: 'SoleCraft PH',
      supplierCategory: 'Leather Footwear',
      status: 'In Transit',
      items: [
        { sku: 'CC-SHS-015', productName: 'Square-Toe Linen Mules', orderedQty: 15, receivedQty: 0, unitCost: 1650 },
      ],
      totalCost: 24750,
      expectedDelivery: 'Tomorrow, Oct 24',
      createdAt: 'Oct 19, 2026',
    },
    {
      id: 'PO-2026-085',
      branchId: 'BR-01',
      supplierId: 'SUP-04',
      supplierName: 'Luxe Scents Supply',
      supplierCategory: 'Fragrance & Beauty',
      status: 'Partially Received',
      items: [
        { sku: 'CC-PRF-009', productName: 'Botanical Eau de Parfum (50ml)', orderedQty: 14, receivedQty: 10, unitCost: 1350 },
      ],
      totalCost: 18900,
      expectedDelivery: 'Oct 26, 2026',
      createdAt: 'Oct 16, 2026',
    },
    {
      id: 'PO-2026-082',
      branchId: 'BR-01',
      supplierId: 'SUP-02',
      supplierName: 'Kaviar Studio Artisans',
      supplierCategory: 'Leather Goods & Bags',
      status: 'Pending Confirmation',
      items: [
        { sku: 'CC-BAG-023', productName: 'Handcrafted Leather Saddle Bag', orderedQty: 10, receivedQty: 0, unitCost: 2900 },
      ],
      totalCost: 29000,
      expectedDelivery: 'Oct 28, 2026',
      createdAt: 'Oct 14, 2026',
    },
    {
      id: 'PO-2026-076',
      branchId: 'BR-01',
      supplierId: 'SUP-06',
      supplierName: 'Botanica Lab Manila',
      supplierCategory: 'Skincare & Mist',
      status: 'Received',
      items: [
        { sku: 'CC-BTY-044', productName: 'Velvet Rose Hydrating Mist', orderedQty: 20, receivedQty: 20, unitCost: 480 },
      ],
      totalCost: 9600,
      expectedDelivery: 'Rec\'d Oct 21',
      createdAt: 'Oct 08, 2026',
    },
  ];

  const auditLogs = [];
  const appendSeedAudit = (actorName, actorRole, branchId, action, entityType, entityId, hoursBack) => {
    const prevHash = auditLogs.length === 0 ? 'GENESIS_0000000000' : auditLogs[0].entryHash;
    const createdAt = hoursAgo(hoursBack);
    const payload = JSON.stringify({ actorName, actorRole, branchId, action, entityType, entityId, prevHash, createdAt });
    const entryHash = sha256(payload);
    auditLogs.unshift({
      id: auditLogs.length + 1,
      actorName,
      actorRole,
      branchId,
      terminalId: 'TERM-01',
      action,
      entityType,
      entityId,
      prevHash,
      entryHash,
      createdAt,
    });
  };

  appendSeedAudit('Lyza Lachica', 'Store Manager', 'BR-02', 'Performed Stock Audit on CC-BAG-023 (+2 units adjusted)', 'inventory', 'CC-BAG-023', 4.5);
  appendSeedAudit('Dianne Salazar', 'Cashier', 'BR-01', 'Opened Cash Drawer #01 (Shift #412 float: ₱5,000.00)', 'shift', 'SHF-412', 6.0);
  appendSeedAudit('Aira Balane Tabudlong', 'Owner / Admin', 'ALL', 'Updated 12% VAT receipt footer template & BIR series CC-2024', 'policy', 'BIR-VAT', 2.0);
  appendSeedAudit('Kerwin Noja', 'Store Manager', 'BR-01', 'Approved PO-2026-082 (₱29,000.00)', 'purchase_order', 'PO-2026-082', 0.4);

  const policies = {
    requireManagerPinOver15: true,
    autoLock5MinIdle: true,
    require2FAForAdminManager: true,
    vatRate: 0.12,
    currency: 'PHP',
    receiptSeries: 'CC-2026',
  };

  function generateProducts() {
    const products = [...seedProducts];
    let skuCounter = {
      'Dresses & Apparel': 1001,
      Handbags: 1001,
      Footwear: 1001,
      Fragrances: 1001,
      'Home & Decor': 1001,
    };

    for (const category of CATEGORIES) {
      const { min, max } = PRICE_RANGE[category];
      const supplierId = SUPPLIER_BY_CATEGORY[category];
      const supplierName = SUPPLIER_NAME_BY_ID[supplierId];
      const rack = RACK_BY_CATEGORY[category];

      for (const gender of GENDERS) {
        for (let i = 0; i < PRODUCTS_PER_CATEGORY_GENDER; i++) {
          const { stock, total } = branchStock();
          const reserved = Math.floor(Math.random() * 3);
          const retail = phPrice(min, max);
          const costPrice = Math.round(retail * (0.40 + Math.random() * 0.15) / 10) * 10;
          const sku = `${SKU_PREFIX[category]}${skuCounter[category]++}`;
          const name = productName(category, gender, i);

          products.push({
            sku,
            name,
            subtitle: `${SUPPLIER_NAME_BY_ID[supplierId]} • Atelier Collection`,
            category,
            gender,
            supplierId,
            supplierName,
            unitCost: costPrice,
            retailPrice: retail,
            stock: total,
            reserved,
            parLevel: Math.floor(Math.random() * 6) + 6,
            rackLocation: category === 'Dresses & Apparel' ? `${rack} A-0${i % 9 + 1}` : rack,
            variantsSummary: pick(VARIANTS_SUMMARY, i),
            colorSizeNote: pick(COLOR_NOTES, i),
            description: shortDesc(category, gender, name),
            imageUrl: imageUrlFor(category, i),
            branchStock: stock,
          });
        }
      }
    }

    return products.slice(0, MAX_PRODUCTS);
  }

  return {
    branches,
    terminals,
    staff,
    customers,
    suppliers,
    products: generateProducts(),
    shifts,
    orders,
    holds,
    inquiries,
    purchaseOrders,
    auditLogs,
    policies,
    nextReceiptSeq: 885,
  };
}

function imageUrlFor(category, index) {
  const pools = {
    'Dresses & Apparel': [
      '1595777457583-95e059d581b8', '1515372039744-b8f02a3ae44e', '1517841905240-472988babdf9',
      '1483985988355-763728e1945b', '1534528741775-53994a69daeb', '1515886657613-9f3515b0c78f',
      '1502691876237-64b200af3d5d', '1521573537067-3e8877ad82c9', '1523381210434-271e8be1f52b',
      '1533453830671-ea259c1a003e', '1516979187457-637ab9784620', '1526525160842-76751c350714',
      '1520975704599-777122f5145f', '1541712977284-5376f1692ca2', '1560812689-2233893548e4',
    ],
    Handbags: [
      '1548036328-c9fa89d128fa', '1590874103328-eac38a683ce7', '1515886657613-9f3515b0c78f',
      '1544015203-7149a95e492d', '1515460797016-1c4a3e6f5f2e', '1533323991844-64bf0e8f8a00',
      '1552393528-6d0267227834', '1544962617-b97d1685d15b', '1533518013799-7b0d3c56d083',
      '1553704406-c055e2774a9a', '1544393685-3e82434e10f1', '1526522326234-1255f19b170e',
      '1584486729439-0912e76e8f44', '1515809685723-88d879d9e6f9', '1535738983145-4e6e0a2f7c7d',
    ],
    Footwear: [
      '1543163521-1bf539c55dd2', '1607082348722-38751761714b', '1595458510842-528fdf49c1f2',
      '1533296266993-30e246e2f0e2', '1542620851-c9cc4e68ef22', '1526172000647-3207da49e74e',
      '1593069603827-5e3c9c9657f9', '1543346168-4e8b9a2f6d1f', '1526103571634-17209f66df5a',
      '1522312346375-ed5585c38871', '1605577102279-026e786f571e', '1543116054-d97408913ed8',
      '1574568620611-48a4052cd1c3', '1532883231481-f3e5d437d565', '1529137401569-b109d8234b23',
    ],
    Fragrances: [
      '1594035910387-fea47794261f', '1608248597279-f99d160bfcbc', '1527982075561-c6460e5a71c1',
      '1569008329515-7f53a447cb4d', '1507003211169-0a1dd7228f2d', '1556228578-0d45b3942756',
      '1522336537079-66b1c0a69e27', '1584481618609-585f9d3a2b84', '1518377013117-7f3752e20c32',
      '1520773267385-d39d9e167f5b', '1529189366860-7b447b8e0b8b', '1513461248061-42615f636f66',
      '1555176705-83e3523e0c72', '1522257879878-37e6089142d2', '1508142188820-219469c990df',
    ],
    'Home & Decor': [
      '1610701596007-11502861dcfa', '1513519245086-02ff2442a3ea', '1507003211169-0a1dd7228f2d',
      '1519389888247-414406103cae', '1560438752-fb91d9d31f0c', '1512917774380-69e4f142b763',
      '1530357029586-1c0b8c5b6a0d', '1568605117036-5fe5e7bab0b7', '1544986536-e3f6a615187b',
      '1558918218-f3e649e0581b', '1503376780353-7e6692767b70', '1534444350715-cf55e1638860',
      '1571189354861-325dd8bd4ea6', '1544015302-1320a0383d35', '1518780668749-d75e717fbb87',
    ],
  };
  const id = pools[category][index % pools[category].length];
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&q=80`;
}

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=600&q=80';

// ------------------------------------------------------------
// When run directly: regenerate server/data.json while preserving
// existing users, staff (incl. Orlando Jr C. Tordil), orders,
// receipts, shifts, holds, inquiries and the audit trail.
// ------------------------------------------------------------

const argv0 = process.argv[1];
const isDirectRun = Boolean(argv0) && argv0.toLowerCase().endsWith('seed.js');

if (isDirectRun) {
  let previous = null;
  if (fs.existsSync(DB_PATH)) {
    try {
      previous = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    } catch {
      previous = null;
    }
  }

  const fresh = createInitialDatabase();

  // Preserve existing live-state collections; only products are regenerated.
  const ensuredStaff = previous?.staff ? [...previous.staff] : [...fresh.staff];
  if (!ensuredStaff.some((s) => s.email.toLowerCase() === 'admin2@chicandchimes.ph')) {
    ensuredStaff.push({
      id: 'USR-06',
      fullName: 'Orlando Jr C. Tordil',
      email: 'admin2@chicandchimes.ph',
      employeeId: 'HQ-EMP-0002',
      mobile: '+63 917 200 0002',
      role: 'admin',
      roleLabel: 'Owner / Admin',
      branchId: 'ALL',
      branchName: 'HQ Master Console',
      terminalAccess: 'Master Root Access',
      permissions: ['pos_checkout', 'inventory_restock', 'issue_po', 'manual_discount'],
      pin: '7777',
      password: 'AdminMaster2026!',
      status: 'Active',
      failedAttempts: 0,
    });
  }

  const db = {
    branches: previous?.branches ?? fresh.branches,
    terminals: previous?.terminals ?? fresh.terminals,
    staff: ensuredStaff,
    customers: previous?.customers ?? fresh.customers,
    suppliers: previous?.suppliers ?? fresh.suppliers,
    products: fresh.products,
    shifts: previous?.shifts ?? fresh.shifts,
    orders: previous?.orders ?? fresh.orders,
    holds: previous?.holds ?? fresh.holds,
    inquiries: previous?.inquiries ?? fresh.inquiries,
    purchaseOrders: previous?.purchaseOrders ?? fresh.purchaseOrders,
    auditLogs: previous?.auditLogs ?? fresh.auditLogs,
    policies: previous?.policies ?? fresh.policies,
    nextReceiptSeq: previous?.nextReceiptSeq ?? fresh.nextReceiptSeq,
  };

  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  const counts = {};
  for (const p of db.products) {
    counts[p.category] = (counts[p.category] || 0) + 1;
  }
  // eslint-disable-next-line no-console
  console.log(`Seed complete. Wrote ${DB_PATH}`);
  // eslint-disable-next-line no-console
  console.log(`Staff: ${db.staff.length} (incl. Orlando Jr C. Tordil / admin2@chicandchimes.ph)`);
  // eslint-disable-next-line no-console
  console.log(`Products: ${db.products.length} total`);
  // eslint-disable-next-line no-console
  console.log(`Per category: ${JSON.stringify(counts)}`);
  // eslint-disable-next-line no-console
  console.log(`Orders: ${db.orders.length} | Shifts: ${db.shifts.length} | Holds: ${db.holds.length} | Inquiries: ${db.inquiries.length}`);
}
