# 02 — Frontend Architecture Audit

## 1. Public Frontend (`D:\Lakshya\lakshya\client`)

### 1.1 Navigation & Routing Architecture
- **No `react-router-dom`:** Uses a custom History API router (`src/lib/router.js`) paired with React state in `src/App.jsx`.
- **7 Discrete Full-Viewport Scenes:**
  - `0`: `/` (`/home` skips intro) → `Hero`
  - `1`: `/legacy` (`/about` alias) → `About`
  - `2`: `/events` → `Events`
  - `3`: `/schedule` (`/timeline` alias) → `Timeline`
  - `4`: `/sponsors` → `Sponsorship`
  - `5`: `/team` → `Team`
  - `6`: `/faqs` (`/faq` alias) → `FAQs`
- **Scene Transitions:** Wheel (`wheel`), touch (`touchstart`/`touchmove`/`touchend`), and right-side/bottom `Navigation.jsx` trigger `navigateToScene()` with `PageTransitionLoader.jsx` GSAP curtains.
- **Overlay System (`App.jsx` lines 830–946):**
  - Overlays render inside a `fixed inset-0 z-50 bg-black overflow-y-auto` portal-like wrapper above the active scene:
  - `/events/:slug` → `EventDetails`
  - `/profile` → `ProfilePage`
  - `/login` → `LoginPage`
  - `/signup` → `SignUpPage`
  - `/cart` → `CartSidebar`
  - `/checkout` → `CheckoutPage`
  - `hackathon-checkout` (state-triggered) → `HackathonCheckoutPage`
  - `/alumni` → `AlumniPage`
  - `/accommodation` → `AccommodationPage`
  - `/payment/success?orderId=...` → `PaymentSuccessPage`
  - `rulebook` (state-triggered) → `Rulebook`

### 1.2 State Management
- **Local React State in `App.jsx`:** Holds `currentUser`, `myRegistrations`, `registrationsLoading`, `registrationStatus`, `isTester`, `cart` (persisted to `localStorage`), `cartFormData`, `cartAcceptedTnC`, `cartAcceptedNoRefund`, `activeScene`, `overlay`, `overlayData`, `toasts`.
- **Tight Coupling Warning:** `App.jsx` is 956 lines long and mixes scene wheel/touch physics, History API routing, auth restoration, cart state, portal status polling, and overlay rendering in a single component.

### 1.3 Shared UI & Motion Components
- `Navigation.jsx` (desktop right-rail + mobile bottom pill)
- `SceneBackground.jsx` (global fixed 2D canvas + ambient blobs + scanline)
- `Particles.jsx` (per-scene 2D canvas)
- `PageTransitionLoader.jsx` (GSAP heritage curtain transition)
- `IntroAnimation.jsx` (GSAP mandala + Sanskrit/ornamental glyphs + `ENTER` gate)
- `CustomCursor.jsx` (desktop-only `pointer: fine` dual-ring cursor)
- `Toast.jsx`, `SlotMachineText.jsx`, `UPIMarketingBanner.jsx`, `PricingDisplay.jsx`, `PaymentMethodsModal.jsx`, `TicketTemplate.jsx`, `GlobalErrorBoundary.jsx`

---

## 2. Admin & Coordinator Frontend (`D:\Lakshya\lakshya-admin\client`)

### 2.1 Routing & Role Architecture
- Uses `react-router-dom` v6 (`src/App.jsx`):
  - Public: `/login`, `/verify-certificate`
  - Protected wrapper: `<PrivateRoute><RoleLayout /></PrivateRoute>`
  - Role guards: `<RoleRoute role="admin" [requireSuperadmin]>` and `<RoleRoute role="coordinator">`
- **Context:** `src/context/AuthContext.jsx` manages `user`, `login`, `logout`, `accessToken`, `refreshToken`.
- **Shared Components:** `RoleLayout.jsx`, `PrivateRoute.jsx`, `RoleRoute.jsx`, `Pagination.jsx`, `ConfirmWithPassword.jsx`, `coordinator/components/Layout.jsx`.

### 2.2 Decoupling Assessment for Redesign
- **Safely Redesignable Independently:** `Hero`, `About`, `Timeline`, `Sponsorship`, `FAQs`, `Team`, `AccommodationPage`, `AlumniPage`, `Rulebook`, `IntroAnimation`, `SceneBackground`, `CustomCursor`, `Navigation`.
- **Requires Architectural Separation Before Redesign:** `App.jsx` (extract router/cart/auth/scroll into dedicated providers/hooks), `Events.jsx` (coupled to cart & registration status), `EventDetails.jsx` (coupled to team/solo registration & policies), `CheckoutPage.jsx` & `HackathonCheckoutPage.jsx` (coupled to Razorpay & cart state), `ProfilePage.jsx` (coupled to tickets, teams, and hackathon checkout).

