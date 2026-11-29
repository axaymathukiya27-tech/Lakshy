# 03 — Complete Page Inventory

## 1. Public Website (`D:\Lakshya\lakshya\client`)

| # | Page / Component | File Path | Route / Entry | Functionality & API Dependencies | Responsive / Issues | Complexity | Target Phase |
|---|---|---|---|---|---|---|---|
| 1 | **IntroAnimation** | `src/components/IntroAnimation.jsx` | `/` (initial load) | GSAP mandala & ornamental glyphs; `ENTER` button | Mobile reduces particles 50→10; **no reduced-motion**; blocks initial LCP | Medium | Phase 02 / 03 |
| 2 | **Hero** | `src/components/Hero.jsx` | `/` (`/home`, Scene 0) | Countdown, stats, `SlotMachineText`, `UPIMarketingBanner`, CTA | **Mobile CTA overlapped by bottom nav**; countdown shows `00:00:00:00` | High | Phase 03 |
| 3 | **About (Legacy)** | `src/components/About.jsx` | `/legacy` (`/about`, Scene 1) | LDCE & Lakshya story, `ldce1-3.jpg` | Heritage-coupled; dual canvas (`Particles` + `SceneBackground`) | Medium | Phase 04 |
| 4 | **Events Catalogue** | `src/components/Events.jsx` | `/events` (Scene 2) | Fetches `/api/events`, `/api/portal-status`; cart add/remove; era split | `EventCard` computes dynamic era via `getBoundingClientRect` on scroll; desktop-only spotlight | High | Phase 05 |
| 5 | **Event Details** | `src/components/EventDetails.jsx` | `/events/:slug` (Overlay) | Fetches `/api/events/:slug`, `/fields`, `/spots`; rulebook; cart | Overlay `z-50`; coupled to `eventPolicies.js` & cart | High | Phase 05 |
| 6 | **Timeline** | `src/components/Timeline.jsx` | `/schedule` (`/timeline`, Scene 3) | Day-wise schedule with heritage/modern toggle | Hardcoded era state; fixed-height scroll container | Medium | Phase 06 |
| 7 | **Sponsorship** | `src/components/Sponsorship.jsx` | `/sponsors` (Scene 4) | Sponsor tiers & logos from `/public` | Uses `Particles`; some unoptimized PNG/JPEG logos | Low | Phase 07 |
| 8 | **Team** | `src/components/Team.jsx` | `/team` (Scene 5) | Fetches `/api/core-members`; GSAP door/seal reveal | Heavy GSAP timeline; `Particles` canvas | Medium | Phase 07 |
| 9 | **FAQs** | `src/components/FAQs.jsx` | `/faqs` (`/faq`, Scene 6) | Accordion FAQ list | Uses `faq-item-modern` & `Particles` | Low | Phase 08 |
| 10 | **Login** | `src/components/LoginPage.jsx` | `/login` (Overlay) | `/api/auth/login`, `/api/auth/forgot-password`, `/verify-reset-otp`, `/reset-password` | Overlay modal; preserve auth & password reset flows | Medium | Phase 09 |
| 11 | **SignUp & OTP** | `src/components/SignUpPage.jsx` | `/signup` (Overlay) | `/api/auth/send-otp`, `/api/otp/resend`, `/api/auth/register` | Multi-step OTP verification; preserve validation | Medium | Phase 09 |
| 12 | **Participant Profile** | `src/components/ProfilePage.jsx` | `/profile` (Overlay) | `/api/profile`, `/profile/events`, `/profile/tickets`, `/teams/*`, `TicketTemplate`, `jsPDF` | Heavy workflow hub (tickets, teams, hackathon checkout) | High | Phase 10 |
| 13 | **Cart Sidebar** | `src/components/CartSidebar.jsx` | `/cart` (Overlay) | Displays cart items, fee preview, routes to `/checkout` | Empty state verified; GSAP drawer animation | Low | Phase 11 |
| 14 | **Checkout** | `src/components/CheckoutPage.jsx` | `/checkout` (Overlay) | `/api/checkout/validate-cart`, `/prepare-payment`, Razorpay / HDFC CollectNow, `/registrations/verify-member/*` | Critical payment & team-member OTP verification flow | Critical | Phase 11 |
| 15 | **Hackathon Checkout** | `src/components/HackathonCheckoutPage.jsx` | `hackathon-checkout` (Overlay) | Hackathon-specific team/payment flow | Coupled to `ProfilePage` & Razorpay | High | Phase 11 |
| 16 | **Payment Success** | `src/components/PaymentSuccessPage.jsx` | `/payment/success` (Overlay) | Polls `/api/payment/status/:orderId` | Handles success, pending, and failure states | High | Phase 11 |
| 17 | **Accommodation** | `src/components/AccommodationPage.jsx` | `/accommodation` (Overlay) | Fetches `/api/accommodation` | Uses `amber` heritage/modern styling | Low | Phase 12 |
| 18 | **Alumni & Form** | `src/components/AlumniPage.jsx`, `AlumniForm.jsx` | `/alumni` (Overlay) | `/api/alumni` submission | GSAP animations | Low | Phase 12 |
| 19 | **Rulebook** | `src/components/Rulebook.jsx` | `rulebook` (Overlay) | Reads `src/data/rules.json` | Coupled to `isHeritage` flag | Low | Phase 12 |
| 20 | **Error / Modals** | `GlobalErrorBoundary.jsx`, `PaymentMethodsModal.jsx`, `TicketTemplate.jsx` | Global / Embedded | Error fallback, UPI/card info modal, QR ticket PDF/HTML | `TicketTemplate` used by `html2canvas`/`jsPDF` | Medium | Phase 02 / 10 |

---

## 2. Admin & Coordinator Portals (`D:\Lakshya\lakshya-admin\client`)

All Admin pages live under `client/admin/pages/` and Coordinator pages under `client/coordinator/pages/` (plus `src/pages/Login.jsx` and `RoleDashboard.jsx`).

| # | Page | File Path | Route | Role | Complexity | Target Phase |
|---|---|---|---|---|---|---|
| 1 | **Login** | `src/pages/Login.jsx` | `/login` | Public | Low | Admin Phase 1 |
| 2 | **Certificate Validator** | `admin/pages/CertificateValidator.jsx` | `/verify-certificate` & `/certificates/validator` | Public / Superadmin | Low | Admin Phase 1 |
| 3 | **Admin Dashboard** | `admin/pages/Dashboard.jsx` | `/dashboard` | Admin | Medium | Admin Phase 1 |
| 4 | **Event Insights** | `admin/pages/EventInsights.jsx` | `/event-insights` | Admin | Medium | Admin Phase 1 |
| 5 | **Events & Form** | `admin/pages/Events.jsx`, `EventForm.jsx` | `/events`, `/events/new`, `/events/:id/edit` | Admin / Superadmin | Medium | Admin Phase 2 |
| 6 | **Coordinators & Form** | `admin/pages/Coordinators.jsx`, `CoordinatorForm.jsx` | `/coordinators`, `/coordinators/new` | Admin / Superadmin | Low | Admin Phase 2 |
| 7 | **Users & Detail** | `admin/pages/Users.jsx`, `UserDetail.jsx` | `/users`, `/users/:id` | Admin | Medium | Admin Phase 2 |
| 8 | **Registrations & Detail** | `admin/pages/Registrations.jsx`, `RegistrationDetail.jsx` | `/registrations`, `/registrations/:id` | Admin | Medium | Admin Phase 3 |
| 9 | **Teams & Tickets** | `admin/pages/TeamsList.jsx`, `TicketsList.jsx` | `/teams`, `/tickets-list` | Admin | Low | Admin Phase 3 |
| 10 | **Orders, Detail & Payments** | `admin/pages/OrdersList.jsx`, `OrderDetail.jsx`, `Payments.jsx` | `/orders`, `/orders/:id`, `/payments` | Admin | Medium | Admin Phase 3 |
| 11 | **Referrals & Alumni** | `admin/pages/Referrals.jsx`, `AlumniManagementPage.jsx` | `/referrals`, `/alumni` | Admin | Low | Admin Phase 4 |
| 12 | **Hackathon Import & Certificates** | `admin/pages/HackathonImport.jsx`, `Certificates.jsx` | `/hackathon`, `/certificates` | Superadmin | High | Admin Phase 4 |
| 13 | **Bulk Email & Jobs** | `admin/pages/BulkEmail.jsx`, `BulkEmailJobs.jsx`, `BulkEmailJobDetail.jsx` | `/bulk-email`, `/bulk-email/jobs`, `/bulk-email/jobs/:jobId` | Superadmin | High | Admin Phase 4 |
| 14 | **Export & Audit Logs** | `admin/pages/Export.jsx`, `AuditLogs.jsx` | `/export`, `/audit-logs` | Admin / Superadmin | Low | Admin Phase 4 |
| 15 | **Coordinator Dashboard** | `coordinator/pages/Dashboard.jsx` | `/dashboard` | Coordinator | Low | Coord Phase 1 |
| 16 | **Participants & Teams** | `coordinator/pages/Participants.jsx`, `Teams.jsx` | `/events/:id/participants`, `/events/:id/teams` | Coordinator | Medium | Coord Phase 1 |
| 17 | **Attendance & QR Scanner** | `coordinator/pages/Attendance.jsx`, `QRScanner.jsx` | `/events/:id/attendance`, `/events/:id/scan` | Coordinator | High | Coord Phase 2 |

