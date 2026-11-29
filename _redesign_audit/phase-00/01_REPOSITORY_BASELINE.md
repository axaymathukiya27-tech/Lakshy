# 01 — Repository & Architecture Baseline

**Audit Scope:** `D:\Lakshya` (`lakshya` public platform + `lakshya-admin` portal)  
**Mode:** Strictly Read-Only Audit

---

## 1. Git Repositories & Initial Working-Tree Status

| Repository | Path | Branch | Tracking | Latest Commit | Pre-Existing Uncommitted Changes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Public (`lakshya`)** | `D:\Lakshya\lakshya` | `main` | `origin/main` | `e385f59` (`feat: implement interactive event discovery components...`) | `M client/package-lock.json`, `M server/package-lock.json`, `M server/src/models/Ticket.js`, `M server/src/services/ticketService.js` |
| **Admin (`lakshya-admin`)** | `D:\Lakshya\lakshya-admin` | `main` | `origin/main` | `c20446d` (`feat: implement email delivery system with checkpointing...`) | `M client/package-lock.json`, `M server/package-lock.json`, `M server/src/services/attendanceService.js` |

---

## 2. Directory Structure & Entry Points

### 2.1 Public Website (`D:\Lakshya\lakshya`)
- **Client (`lakshya/client`):**
  - Entry: `index.html` → `src/main.jsx` → `src/App.jsx`
  - Directories: `public/`, `src/assets/ldce/`, `src/components/`, `src/components/ui/`, `src/data/`, `src/lib/`
  - Scripts: `dev` (`vite`), `build` (`vite build`), `lint` (`eslint .`), `preview` (`vite preview`)
- **Server (`lakshya/server`):**
  - Entry: `src/server.js` (mounts `src/app.js`, connects MongoDB via `src/config/db.js`, listens on `PORT || 5001`)
  - Directories: `src/config/`, `src/controllers/`, `src/middlewares/`, `src/models/`, `src/routes/`, `src/scripts/`, `src/services/`, `src/tests/`, `src/utils/`, `src/validators/`
  - Scripts: `dev` (`nodemon src/server.js`), `start` (`node src/server.js`), `seed`, `seed:core-members`, `backfill:hackathon-tickets`, `test` (`jest --runInBand --forceExit`)

### 2.2 Admin & Coordinator Portal (`D:\Lakshya\lakshya-admin`)
- **Client (`lakshya-admin/client`):**
  - Entry: `index.html` → `src/main.jsx` → `src/App.jsx`
  - Directories: `public/`, `src/` (shared auth/layout/login), `admin/pages/`, `coordinator/pages/`, `coordinator/components/`
  - Vite Aliases (`vite.config.js`): `@admin` → `client/admin`, `@coordinator` → `client/coordinator`, plus redirects for `AuthContext`, `api`, and `ConfirmWithPassword`
  - Scripts: `dev` (`vite`), `build` (`vite build`), `preview` (`vite preview`)
- **Server (`lakshya-admin/server`):**
  - Entry: `src/server.js` (mounts `src/app.js`, connects MongoDB, runs `recoverStaleJobs()`, listens on `PORT || 5000`)
  - Directories: `src/config/`, `src/controllers/`, `src/middleware/`, `src/models/`, `src/routes/`, `src/scripts/`, `src/services/`, `src/utils/`, `src/validations/`
  - Scripts: `start`, `dev`, `seed`, `add-ticket`

---

## 3. Exact Dependency Versions

### Public Client (`lakshya/client/package.json`)
- **Core:** `react` `^18.3.1`, `react-dom` `^18.3.1`, `vite` `^5.4.2`, `tailwindcss` `^3.4.19`
- **Motion / 3D:** `three` `^0.183.2`, `gsap` `^3.14.2`, `framer-motion` `^12.36.0`
- **UI / Utilities:** `lucide-react` `^0.344.0`, `@fontsource/oxanium` `^5.2.8`, `@number-flow/react` `^0.6.0`, `clsx` `^2.1.1`, `tailwind-merge` `^3.5.0`, `next-themes` `^0.4.6`, `html2canvas` `^1.4.1`, `jspdf` `^4.2.0`, `@supabase/supabase-js` `^2.57.4`
- **Dev / Testing:** `vitest` `^4.0.18`, `fast-check` `^4.5.3`, `eslint` `^9.9.1`

### Public Server (`lakshya/server/package.json`)
- `express` `^4.22.1`, `mongoose` `^8.4.0`, `razorpay` `^2.9.6`, `resend` `^3.2.0`, `jsonwebtoken` `^9.0.2`, `bcryptjs` `^2.4.3`, `zod` `^3.23.8`, `qrcode` `^1.5.4`, `multer` `^2.1.1`, `xlsx` `^0.18.5`, `helmet` `^7.1.0`, `cors` `^2.8.5`, `express-rate-limit` `^7.3.1`, `winston` `^3.13.0`
- **Testing:** `jest` `^29.7.0`, `supertest` `^7.0.0` (only `src/tests/pricingEngine.test.js` exists)

### Admin Client (`lakshya-admin/client/package.json`)
- `react` `^18.3.1`, `react-dom` `^18.3.1`, `react-router-dom` `^6.23.1`, `vite` `^5.3.1`, `tailwindcss` `^3.4.4`, `axios` `^1.7.2`, `chart.js` `^4.4.3`, `react-chartjs-2` `^5.2.0`, `html5-qrcode` `^2.3.8`, `jspdf` `^4.2.1`, `jszip` `^3.10.1`, `pdfjs-dist` `^5.6.205`, `xlsx` `^0.18.5`, `react-hot-toast` `^2.4.1`, `react-icons` `^5.2.1`

### Admin Server (`lakshya-admin/server/package.json`)
- `express` `^4.19.2`, `mongoose` `^8.4.1`, `jsonwebtoken` `^9.0.2`, `bcryptjs` `^2.4.3`, `joi` `^17.13.1`, `exceljs` `^4.4.0`, `json2csv` `^6.0.0-alpha.2`, `multer` `^1.4.5-lts.1`, `qrcode` `^1.5.4`, `resend` `^6.12.2`, `@aws-sdk/client-ses` `^3.1025.0`, `helmet` `^7.1.0`, `cors` `^2.8.5`, `morgan` `^1.10.0`, `winston` `^3.13.0`

---

## 4. Database & Integration Patterns
- Both backends share local MongoDB `mongodb://127.0.0.1:27017/lakshya` (21 collections; currently populated with 32 seeded users, 49 events, 30 teams, 93 team members, 159 registrations, 107 payments, 93 tickets).
- **Public Frontend → Backend:** `lakshya/client/src/api.js` uses `fetch` against `import.meta.env.VITE_API_URL` with `localStorage.getItem('lakshya_token')` Bearer JWT.
- **Admin Frontend → Backend:** `lakshya-admin/client/src/services/api.js` uses `axios` with `/api` baseURL (proxied by Vite to `http://localhost:5000`), `accessToken` + `refreshToken` auto-refresh interceptor on `401`.

