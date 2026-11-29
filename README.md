# Chic & Chimes — Boutique Retail Management System (BRMS)

A full-stack Boutique Retail Management System built for a Philippine luxury boutique retailer, featuring BIR-compliant 12% VAT computation, Philippine DPA 2012 (RA 10173) audit logging with SHA-256 hash chaining, role-based access control, and 24-hour VIP fitting reservations.

## Tech Stack
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4, React Router v6, `lucide-react`
- **Backend:** Node.js + Express REST API (`server/index.js`) with persistent JSON storage (`server/data.json`)
- **PostgreSQL / Supabase Schema:** Complete schema with Row Level Security (RLS) in `supabase/schema.sql`

## Quick Start

```bash
npm install
npm run dev
```

- Frontend runs on `http://localhost:5173`
- Backend API runs on `http://localhost:3001` (proxied via `/api`)

## Production Build

```bash
npm run build
```

## Seeded Test Accounts (Not Prefilled on Login)

| Role | Email / Identifier | Password / PIN | 2FA Code |
| --- | --- | --- | --- |
| **Cashier** | `DianneSalazar@chicandchimes.ph` or `CC-EMP-0415` | PIN `4829` (or `Cashier@2026`) | — |
| **Store Manager** | `KerwinNoja@chicandchimes.ph` or `EMP-0412` | `Manager@2026` (Manager PIN: `1984`) | — |
| **Owner / Admin** | `admin@chicandchimes.ph` or `HQ-ROOT-0001` | `AdminMaster2026!` (Admin PIN: `0001`) | Any 6 digits (e.g. `849201`) |
| **VIP Gold Customer** | `camille.laurel@email.ph` or `+63 918 552 1109` | Any 6+ char password (e.g. `VipMember2026!`) | — |

## Keyboard Shortcuts
- `Ctrl/Cmd + K` — Focus global SKU / receipt search
- `F1` — Jump to POS & Checkout
- `F2` — Activate Barcode Scanner / SKU search
- `F4` — Park / Hold active POS cart
- `F8` — New order / inquiry lookup
- `Enter` — Complete Sale & Print Receipt (in POS) or Submit login form
- `Esc` — Clear POS cart or login form
