# System Architecture Discovery (A01)

## 1. Repository & Directory Structure
The Lakshya ecosystem is split into two independent Git repositories under `d:\Lakshya`:

| Directory | Responsibility | Stack |
|---|---|---|
| `d:\Lakshya\lakshya\client` | Public-facing festival website & participant portal | React 18.3.1, Vite 5.4.2, TailwindCSS 3.4.19, GSAP 3.14.2, Framer Motion 12.36.0, Three.js 0.183.2, Lucide React, html2canvas, jsPDF |
| `d:\Lakshya\lakshya\server` | Public & participant REST API, Razorpay checkout, webhooks, email OTP | Node >=20, Express 4.22.1 (ESM), Mongoose 8.4.0, Razorpay 2.9.6, Resend 3.2.0, Zod 3.23.8, Multer 2.1.1, QRCode 1.5.4, Jest 29.7.0 |
| `d:\Lakshya\lakshya-admin\client` | Admin & Coordinator management portal | React 18.3.1, Vite 5.3.1, TailwindCSS 3.4.4, React Router v6.23.1, Axios 1.7.2, Chart.js 4.4.3, html5-qrcode, jsPDF, JSZip, pdfjs-dist, xlsx |
| `d:\Lakshya\lakshya-admin\server` | Admin & Coordinator REST API, analytics, bulk email, hackathon import, exports | Node >=18, Express 4.19.2 (CommonJS), Mongoose 8.4.1, AWS SES, Resend 6.12.2, ExcelJS, Joi 17.13.1, Multer 1.4.5-lts.1, QRCode 1.5.4 |
| `d:\Lakshya\_redesign_audit` | Pre-existing redesign audit artifacts (`phase-00`, `phase-01a`, `phase-01a-r1`, `phase-01a-r2`) | Markdown/audit docs |

## 2. Git Status & Branches (Observed)
- **`d:\Lakshya\lakshya`**: On branch `main`. Uncommitted modifications in `client/package-lock.json`, `server/package-lock.json`, `server/src/models/Ticket.js`, `server/src/services/ticketService.js`. Remote branches: `content-AK`, `feature/content-AK`, `feature/krish`, `feature/kvs`, `main`, `sponosr`, `sponsor`.
- **`d:\Lakshya\lakshya-admin`**: On branch `main`. Uncommitted modifications in `client/package-lock.json`, `server/package-lock.json`, `server/src/services/attendanceService.js`. Remote branches: `changes`, `deploy`, `main`.

## 3. Application Entry Points & Routing
- **Public Website (`lakshya/client`)**: `src/main.jsx` -> `src/App.jsx` + `src/lib/router.js`. Uses a **custom imperative History API router** (no `react-router-dom`) managing 7 full-screen scenes (`Hero`, `About`, `Events`, `Timeline`, `Sponsorship`, `Team`, `FAQs`) and 11 overlay views.
- **Public Backend (`lakshya/server`)**: `src/server.js` -> `src/app.js`. Mounts 13 route groups under `/api/*`, plus `/`, `/health`, `/sysinfo`.
- **Admin Frontend (`lakshya-admin/client`)**: `src/main.jsx` -> `src/App.jsx` (`BrowserRouter` + `AuthProvider`). Uses `@admin` and `@coordinator` Vite aliases (`vite.config.js`).
- **Admin Backend (`lakshya-admin/server`)**: `src/server.js` -> `src/app.js`. Mounts 15 route groups under `/api/*`, plus `/api/health` and static `/uploads/*`.

## 4. Database, Auth, Media & External Integrations
- **Database**: Both backends connect to MongoDB via Mongoose 8.x, sharing collections (`users`, `events`, `registrations`, `teams`, `teammembers`, `tickets`, `orders`, `transactions`, `payments`, `paymentauditlogs`, `auditlogs`, `alumnisubmissions`, `referralcodemappings`). Env var mismatch: `lakshya/server` uses `MONGODB_URI`, `lakshya-admin/server` uses `MONGO_URI`.
- **Authentication**:
  - `lakshya/server`: Stateless Bearer JWT (`lakshya_token` in `localStorage`, `7d` expiry, no refresh token).
  - `lakshya-admin/server`: Dual JWT (`accessToken` 15m, `refreshToken` 7d in `localStorage`).
- **Media Storage**: Static assets in `lakshya/client/public/`, Cloudinary URLs for team/alumni/media logos, Google Drive links for rulebooks/alumni docs, and local disk `uploads/` in `lakshya-admin/server`.
- **Payments & Email**: Razorpay (hosted checkout redirect + HMAC-SHA256 callback + raw-body webhook) in `lakshya/server`; Resend (both servers) and AWS SES (unwired `sesMailService.js` in `lakshya-admin/server`).
- **Deployment**: Both frontends have `vercel.json` SPA rewrites; `lakshya-admin/server` has `Dockerfile` (`node:18-alpine`); `lakshya/server` targets Railway/Node 20+ (no Dockerfile). No CI/CD workflows exist.

