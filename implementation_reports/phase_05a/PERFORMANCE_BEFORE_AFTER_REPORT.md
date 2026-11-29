# Performance Before-and-After Report
**Phase 05A.6 — Route-Level Code Splitting, Heavy Dependency Isolation & Request Efficiency**

---

## 1. Before-and-After Production Build Comparison (`D:\Lakshya\lakshya-admin\client`)
Command: `npm run build` (`vite build`, Vite `v5.4.21`)

| Metric | Before (Baseline) | After (Phase 05A) | Measured Delta |
|---|---|---|---|
| **Initial Entry JS (`index-*.js`)** | `1,990.69 kB` (`585.24 kB` gzip) | `279.06 kB` (`87.84 kB` gzip) | **-85.98% raw / -84.99% gzip** |
| **Vite `>500 kB` Chunk Warnings** | Yes (`index` chunk > 500 kB) | **0 warnings** | Eliminated |
| **Total JS Chunks Generated** | `7` | `38` (route & library chunks) | Lazy route-level splitting |
| **CSS (`index-*.css`)** | `90.83 kB` (`13.99 kB` gzip) | `99.80 kB` (`16.73 kB` gzip) | `+2.74 kB` gzip (Titanium & Ice tokens + spatial glass) |

### Isolated Heavy Dependency Chunks (Loaded On-Demand Only)
- `xlsx-D_0l8YDs.js`: `429.03 kB` (`143.08 kB` gzip) — dynamically imported inside `excelParser.js` on spreadsheet upload.
- `Certificates-BUJ7j45P.js`: `435.37 kB` (`141.50 kB` gzip) — lazy-loaded on `/certificates`.
- `pdf-CXh85JJT.js`: `453.37 kB` (`135.11 kB` gzip) — lazy-loaded on `/certificates` / `/verify-certificate`.
- `QRScanner-DMpMKwbS.js`: `346.06 kB` (`103.75 kB` gzip) — lazy-loaded on `/events/:id/scan`.
- `index-Dsl26R0E.js` (`chart.js` / `react-chartjs-2`): `185.54 kB` (`64.74 kB` gzip) — lazy-loaded on analytics routes (`/dashboard`, `/event-insights`, `/hackathon`).

## 2. Request Efficiency Improvements
- **Coordinator Participants (`/events/:id/participants`)**: Eliminated duplicate initial `GET /api/registrations` request on mount (`2` -> `1`), added `300ms` debounce via `useDebouncedValue`, and added `AbortController` + sequence guard to discard stale search responses.
- **Audit Logs (`/audit-logs`)**: Added `300ms` search debounce via `useDebouncedValue`.
- **Glass Rendering**: Scoped `backdrop-filter` to primary surfaces (`--ti-blur-sm/md/lg`), hid peripheral decorative architectural layers on `<960px`, and added `@media (prefers-reduced-motion: reduce)` + `@supports not (backdrop-filter: blur(1px))` fallback.

