# Global Admin UI & UX Audit (A05)

Inspected `d:\Lakshya\lakshya-admin\client` (read-only). *Note: Live browser screenshots were not captured in this audit-only pass; findings are code-verified.*

## 1. Visual & Structural Inconsistencies
- **Competing Color Palettes**: `src/index.css` uses `slate-950`/`slate-900`/`indigo-600`, `EventForm`/`OrderDetail` use `primary-500`, while `HackathonImport.jsx:492` and `coordinator/components/Layout.jsx:14` hardcode hex `#1A1D27`, `#2E3348`, `#0F1117`. `index.html:10` sets `<body class="bg-dark-100 text-dark-800">` causing a potential light flash.
- **Typography**: Excessive `text-[8px]`–`text-[10px]` all-caps with `tracking-[0.3em]`–`0.4em` on body text (`OrderDetail.jsx:225`, `BulkEmail.jsx:732`).
- **Cards & Spacing**: Radii vary between `rounded-2xl`, `rounded-3xl`, and `rounded-[2.5rem]`; expanded table row padding swings from `py-10` to `py-20`.
- **Sidebar (`admin/components/Sidebar.jsx`)**: Certificates placed under `Email` divider; duplicate icons (`HiOutlineSparkles` for Alumni & Certificates; `HiOutlineShieldCheck` for Cert Validator & Audit Logs). No breadcrumbs on detail pages.

## 2. Component & Interaction Gaps
- **Search & Filtering**: Zero debouncing on search inputs across all list pages except `BulkEmail.jsx:87` (every keystroke triggers an API call). Zero column sorting anywhere.
- **Pagination**: 5 pages (`Events`, `AlumniManagementPage`, `AuditLogs`, `HackathonImport`, `BulkEmailJobs`) re-implement pagination manually instead of using `src/components/Pagination.jsx` (3 render `[...Array(total)]` without truncation). `TicketsList` Team View has no pagination.
- **Tables & Empty States**: Missing empty states in `TeamsList`, `TicketsList`, `OrdersList`, and `Referrals` (3 tabs). `Users.jsx:220` mixes a huge `px-8 py-3` button into `w-9 h-9` icon rows.
- **Status Badges**: `.badge-*` classes in `index.css:63-69` are almost unused; 7+ pages redefine bespoke `STATUS_CONFIG` objects.
- **Modals & Gates**: `Registrations.jsx` and `Payments.jsx` duplicate Password Gate UIs; custom modals lack `Escape`-key close, focus trapping, and `aria-modal="true"`. `TicketsList.jsx:80` uses `window.confirm()`.
- **Accessibility & Touch**: `opacity-0 group-hover:opacity-100` hides row actions on touch/keyboard (`TeamsList`, `TicketsList`, `OrdersList`, `BulkEmail`, `BulkEmailJobs`). Icon-only buttons lack `aria-label`.

## 3. Recommended Centralized Design System
1. `<PageHeader>` (title, subtitle, breadcrumbs, action slot)
2. `<FilterToolbar>` & `<SearchInput>` (300ms debounce, dark-styled `<DateInput>`)
3. `<DataTable>` (sortable headers, loading/empty states, accessible row actions)
4. `<StatusBadge>` (single centralized status-to-variant map)
5. `<Modal>` (accessible dialog, Esc close, focus trap, consistent surface)
6. `<PasswordGate>` (shared across `Registrations` & `Payments`)
7. Consolidate `<Pagination>` everywhere and remove dead `.module.css` / `cleanup_typography.cjs` / `steganography.js`.

