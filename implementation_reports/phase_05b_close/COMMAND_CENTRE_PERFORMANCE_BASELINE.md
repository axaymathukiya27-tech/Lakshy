# Phase 05B — Command Centre Performance Baseline (NB-2)

> **Environment Note**: All measurements below were captured locally against the production Vite build (`D:\Lakshya\lakshya-admin\client\dist`) and an isolated `mongod` instance (`mongodb-memory-server` / local MongoDB 9.0) on Windows. They establish a reproducible local baseline and are **not** production traffic estimates. Historical pre-Phase 05B dashboard query counts and response times are **unavailable** and are not fabricated.

## 1. Documented Synthetic Dataset
- **Users**: `120` (`1` superadmin, `1` admin, `8` coordinators [`7` active, `1` inactive], `110` participants)
- **Events**: `12` (`8` solo, `4` team; `10` open, `2` closed)
- **Coordinator Assignments**: `11`
- **Teams**: `25` (`24` active, `1` withdrawn)
- **Registrations**: `180` unique `(userId, eventId)` records (confirmed, pending, cancelled, free, paid)
- **Orders**: `130` (`100` success, `15` pending, `10` failed, `5` refunded)
- **Transactions**: `130` (`100` `SUCCESS`, `15` `PENDING`, `15` `FAILED`)

## 2. Backend Measurements (`GET /api/dashboard/command-centre`)

| Metric | Measurement |
| :--- | :--- |
| Initial Cold Instrumented Probe (`30d`) | `628.88 ms` (`30` Mongoose operations incl. `User.findOne` auth) |
| Cold `30d` (15 repeated runs) | min `70.50 ms` • median **`76.24 ms`** • p95 **`126.52 ms`** • max `126.52 ms` |
| Warm Cached `30d` (30 repeated runs) | min `7.32 ms` • median **`8.27 ms`** • p95 **`9.61 ms`** • max `9.71 ms` |
| Warm Cache DB Query Count | `1` (`User.findOne` auth middleware only; `0` dashboard queries; `cached: true`) |
| Date Filter Change `7d` (10 cold runs) | min `36.00 ms` • median **`51.56 ms`** • p95 **`63.96 ms`** |
| Date Filter Change `90d` (10 cold runs) | min `36.81 ms` • median **`50.67 ms`** • p95 **`86.00 ms`** |
| Event Filter Change `eventId` (10 cold runs) | min `19.57 ms` • median **`22.33 ms`** • p95 **`25.19 ms`** |
| `30d` JSON Response Payload Size | `11,413 bytes` (`11.15 kB`) |

## 3. Frontend Measurements (`client/dist` in Headless Chromium)

| Metric | Measurement |
| :--- | :--- |
| Entry JS (`index-B9-ql1RS.js`) | `280,527 bytes` (`273.95 kB`) • gzip **`86.28 kB`** |
| Entry CSS (`index-7NWl_IQ5.css`) | `97,282 bytes` (`95.00 kB`) • gzip **`16.66 kB`** |
| Command Centre Chunk (`RoleDashboard-Be-7vc38.js`) | `35,799 bytes` (`34.96 kB`) • gzip **`8.65 kB`** |
| Initial JS Files Requested on `/dashboard` | `4` files (`319,207 bytes` transferred) |
| Initial CSS Files Requested on `/dashboard` | `1` file (`97,474 bytes` transferred) |
| Heavy Dependency Isolation | **Verified (`false` requested on `/dashboard`)** — `Certificates` (`425.21 kB`), `pdf` (`442.75 kB`), `xlsx` (`419.42 kB`), `QRScanner` (`337.89 kB`), `html2canvas` (`197.56 kB`) stay lazy-loaded |
| Initial API Request Count | `2` (`/api/auth/me` + `/api/dashboard/command-centre?range=30d`) |
| Requests per Manual Refresh | `1` |
| Requests per Filter Change | `1` |
| Requests per Auto-Refresh (60s visible) | `1` |
| DOM Content Loaded / Load Event | `360 ms` / `366 ms` |

