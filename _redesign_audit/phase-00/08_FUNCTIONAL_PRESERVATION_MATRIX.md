# 08 — Functional Preservation Matrix

All items below **must remain 100% functional** across the Parallel Realism redesign (PR-07).  
*Note: No real external payments, emails, or OTPs were triggered during Phase 00.*

| # | Capability | Frontend Files | Backend Endpoints | Data Models | Redesign Risk | Verification Status |
|---|---|---|---|---|---|---|
| 1 | **Authentication & Password Reset** | `LoginPage.jsx`, `api.js`, `App.jsx` | `/api/auth/login`, `/me`, `/forgot-password`, `/verify-reset-otp`, `/reset-password` | `User`, `OtpVerification` | Medium | Static verified (Admin login runtime verified) |
| 2 | **Signup & OTP Verification** | `SignUpPage.jsx`, `api.js` | `/api/auth/send-otp`, `/register`, `/api/otp/resend` | `User`, `OtpVerification` | Medium | Static verified |
| 3 | **Participant Profile** | `ProfilePage.jsx`, `api.js` | `/api/profile`, `/profile/events`, `/profile/tickets`, `/change-password` | `User`, `Registration`, `Ticket` | High | Static verified |
| 4 | **Event Discovery & Policies** | `Events.jsx`, `EventDetails.jsx`, `eventPolicies.js` | `/api/events`, `/events/:slug`, `/fields`, `/spots`, `/api/portal-status` | `Event`, `EventField` | High | Runtime verified (`/events` rendered) |
| 5 | **Solo & Team Registration** | `EventDetails.jsx`, `CheckoutPage.jsx` | `/api/registrations/solo`, `/team`, `/batch`, `/check`, `/verify-member/*` | `Registration`, `Team`, `TeamMember` | Critical | Static verified |
| 6 | **Team Invites & Management** | `ProfilePage.jsx`, `api.js` | `/api/teams/invite/initiate`, `/invite/verify`, `/teams/:teamId` | `Team`, `TeamMember` | High | Static verified |
| 7 | **Cart & Pricing Engine** | `CartSidebar.jsx`, `pricingCalculator.js`, `App.jsx` | `/api/checkout/validate-cart`, `/prepare-payment` | `Order` | High | Runtime verified (empty cart) |
| 8 | **Razorpay & HDFC Checkout** | `CheckoutPage.jsx`, `HackathonCheckoutPage.jsx`, `PaymentSuccessPage.jsx` | `/api/payment/status/:orderId`, `/razorpay/webhook`, `/razorpay/callback` | `Payment`, `PaymentAttempt`, `PaymentAuditLog`, `Transaction`, `WebhookEvent` | **Critical** | Static verified (no real txn) |
| 9 | **QR Tickets & PDF Export** | `ProfilePage.jsx`, `TicketTemplate.jsx` | `/api/tickets`, `/tickets/:ticketId` | `Ticket` | High | Static verified |
| 10 | **Accommodation & Alumni** | `AccommodationPage.jsx`, `AlumniPage.jsx`, `AlumniForm.jsx` | `/api/accommodation`, `/api/alumni` | `AlumniSubmission` | Low | Runtime verified (pages render) |
| 11 | **Admin RBAC & Read-Only Guard** | `PrivateRoute.jsx`, `RoleRoute.jsx`, `AuthContext.jsx` | `lakshya-admin`: `/api/auth/*`, `authorize.js`, `readOnlyAdmin.js`, `verifyAdminPassword.js` | `User` | Critical | Runtime verified (Admin login & dashboard) |
| 12 | **Admin Event, User & Finance Ops** | `admin/pages/*` (`Events`, `Users`, `Registrations`, `OrdersList`, `Payments`, `Referrals`, `EventInsights`) | `/api/events`, `/users`, `/registrations`, `/orders`, `/payments`, `/referrals`, `/analytics`, `/admin/event-*` | `Event`, `User`, `Registration`, `Order`, `Payment`, `ReferralCodeMapping` | Medium | Runtime verified (`/dashboard`, `/events`) |
| 13 | **Coordinator Ops & QR Scanner** | `coordinator/pages/*` (`Dashboard`, `Participants`, `Teams`, `Attendance`, `QRScanner.jsx`) | `/api/attendance`, `/api/tickets`, `/api/teams` | `Registration`, `Ticket`, `Team` | High | Static verified |
| 14 | **Certificates & Validation** | `Certificates.jsx`, `CertificateValidator.jsx` | `/api/certificates/*` | `IssuedCertificate` | Medium | Runtime verified (`/verify-certificate`) |
| 15 | **Bulk Email, Imports & Exports** | `BulkEmail*.jsx`, `HackathonImport.jsx`, `Export.jsx`, `AuditLogs.jsx` | `/api/mail/*`, `/api/hackathon/*`, `/api/export/*`, `/api/audit-logs` | `BulkEmailJob`, `BulkEmailRecipient`, `HackathonTeam`, `AuditLog` | High | Static verified |

