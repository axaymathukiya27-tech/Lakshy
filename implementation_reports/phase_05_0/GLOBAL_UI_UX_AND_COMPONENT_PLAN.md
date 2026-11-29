# Global UI, UX and Component Plan
**Phase 05-0 — Design System Unification, Reusable Primitives & RBAC Matrix**
**Approved Design Identity**: Dark Titanium & Ice Spatial Glass OS (Permanent Dark Theme — no Light/Dark/System switching)

---

## 1. Current UI/UX Inconsistencies (`D:\Lakshya\lakshya-admin\client`)

| Pattern | Current State | Inconsistencies & Gaps | Target Reusable Solution |
|---|---|---|---|
| **Navigation & Shell** | `admin/components/Sidebar.jsx` (`slate-950`, `indigo-500`) + `coordinator/components/Layout.jsx` | Two separate shells; 20 admin links with no command search, no edition context, no expandable dock. | Unified **Titanium & Ice Spatial Shell** (`SpatialEnvironment`, `.top.glass` command strip with `Ctrl+K`, `.dock.glass` with role-filtered workspace groups + mobile bottom dock). |
| **Page Headers & Breadcrumbs** | Inline `<h1>` + ad-hoc action bars per page | Inconsistent spacing, missing breadcrumbs on deep detail pages (`/orders/:id`, `/registrations/:id`, `/users/:id`). | Shared `<PageHeader eyebrow title subtitle breadcrumbs actions />`. |
| **Tables & Pagination** | `src/components/Pagination.jsx` exists, **but 6 pages duplicate inline pagination** (`Events`, `AuditLogs`, `AlumniManagementPage`, `HackathonImport`, `BulkEmailJobs`, `Participants`). | Divergent prev/next styles, inconsistent empty states (`OrdersList` lacks an empty row). | Shared `<DataTable />` + unified `<Pagination />` + `<EmptyState />` + `<LoadingState />`. |
| **Search & Filters** | 13 pages fire API requests on every keystroke (`BulkEmail` is the only page with 300ms debounce). | UI jank and redundant server queries. | Shared `useDebouncedValue(value, 300)` hook + `<FilterBar />`. |
| **Confirmation Dialogs** | `ConfirmWithPassword.jsx` used on most destructive actions, **except `TicketsList.jsx:80` uses `window.confirm`**. | Native browser confirm breaks UX and skips password/audit consistency. | Standardize on `<ConfirmWithPassword />` (and Titanium `<GlassModal />`). |
| **Loading, Error & Unsaved States** | Mix of spinners (`Dashboard`), skeletons (`Coordinator Dashboard`), and missing load/error states (`EventForm` edit fetch). | `EventForm` can render blank fields if `GET /events/:id` fails; unsaved-changes warning absent. | Shared `<LoadingPanel />`, `<ErrorBanner onRetry />`, and `useUnsavedChangesWarning`. |
| **Legacy Styling** | Tailwind `slate-950` + `indigo-500` + `Step5EmailDelivery.jsx` empty CSS modules (`ISS-014`). | Flat dark cards; disconnected from approved Titanium & Ice identity. | Permanent Dark Titanium & Ice CSS variables + `.glass` / `.glass-analytics` / `.glass-data` surfaces. |

---

## 2. Prototype Integration Plan (`D:\Lakshya\lakshya-admin-prototype`)

### Safe to Reuse (Adapt into `lakshya-admin/client/src/`)
1. `design-system/glass.css` & `styles/tokens.css` — Permanent dark Titanium & Ice variables (`color-scheme: dark`), `.glass*` dual-gradient materials, `.top`, `.dock`, `.hero`, `.metric-strip`, `.mini-site`, responsive breakpoints (`320px`–`2560px`), `prefers-reduced-motion` rules.
2. `components/spatial/SpatialEnvironment.jsx` — Purely decorative `aria-hidden` spatial backdrop & directional SVG orbital ring.
3. `components/Primitives.jsx` — `StatusBadge`, `PageHeader`, `StatCard` primitives.
4. `components/charts/RegistrationAreaChart.jsx` — Glowing SVG cubic-bezier area chart component (decoupled from `prototypeStore`, fed real `/api/analytics/dashboard` series).
5. `public/assets/{lakshyalogo.ico,ldce1.jpg,mandala.svg}` — Authentic Lakshya branding & LDCE campus imagery.
6. `App.jsx` layout structure — Reference for `.shell`, `.top.glass`, `Ctrl+K` `<dialog>`, and `.dock.glass` (wired to real `react-router-dom` + `AuthContext`).

### Strictly Excluded from Production
- `src/data/prototypeStore.jsx` (synthetic `INITIAL_CMS`, `INITIAL_EVENTS`, `INITIAL_PARTICIPANTS`, `INITIAL_MEDIA`, fake client-side role switcher).
- `src/pages/{DesignDirections,ComponentShowcase,Workspaces}.jsx` (prototype-only exploration/stubs).
- Hardcoded stats in `CommandCentre.jsx` (`105`, `213`, `₹37,600`) and simulated publish/version state in `WebsiteStudio.jsx`.

### Exact Target Files for Phase 05A Introduction / Modification
- **New**: `client/src/design-system/titanium.css`, `client/src/components/spatial/SpatialEnvironment.jsx`, `client/src/components/ui/{PageHeader,StatusBadge,StatCard,EmptyState,CommandPalette}.jsx`, `client/src/hooks/useDebouncedValue.js`, `client/src/components/charts/RegistrationAreaChart.jsx`.
- **Modified**: `client/index.html` (`data-theme="dark"`), `client/src/index.css`, `client/src/App.jsx` (`React.lazy` + Titanium shell), `client/src/components/RoleLayout.jsx`, `client/admin/components/{Layout,Sidebar}.jsx`, `client/admin/pages/Dashboard.jsx`, `client/src/pages/Login.jsx`.

---

## 3. Current vs. Proposed RBAC Permission Matrix

| Capability | Current Enforcement | Proposed Target Enforcement |
|---|---|---|
| **Superadmin** (`superadmin`) | Full access; `authorize()` bypasses role checks; `verifyAdminPassword` skips password prompt. | Full access across all 10 workspaces; **require explicit confirmation + AuditLog** for destructive/financial actions. |
| **Admin** (`admin`) | Blocked from non-GET mutations via `readOnlyAdmin` middleware (`403`), even on pages where UI shows buttons (`TeamsList`). | Clean read-only operational admin or scoped permissions; UI hides/disables unauthorized mutations consistently. |
| **Coordinator** (`coordinator`) | Event-scoped in `participants`/`attendance`/`tickets`; separate `coordinator/` layout. | Unified Titanium mobile-first Operations view; strict server-side `requireEventScope(eventId)` on all coordinator routes. |
| **Content Editor** (`content_editor`) | **MISSING** | New role scoped exclusively to **Website Studio** (draft/preview) & **Media Library** (public assets); blocked from financial/user mutations. |
| **Finance Viewer** (`finance_viewer`) | **MISSING** | Optional read-only role for **Finance Centre** & **Export** (orders, payments, reconciliation). |

