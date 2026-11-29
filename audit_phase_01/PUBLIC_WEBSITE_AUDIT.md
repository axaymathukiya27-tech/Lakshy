# Public Website Audit (A02)

Inspected `d:\Lakshya\lakshya\client` (read-only).

## 1. Routing & View Inventory
Custom History API router (`src/lib/router.js`, `src/App.jsx`) with 7 scenes and 11 overlays:
- **Scenes**: `/` (`Hero.jsx`), `/legacy` (`About.jsx`), `/events` (`Events.jsx`), `/schedule` (`Timeline.jsx`), `/sponsors` (`Sponsorship.jsx`), `/team` (`Team.jsx`), `/faqs` (`FAQs.jsx`).
- **Overlays**: `/events/:slug` (`EventDetails.jsx`), `Rulebook` (`Rulebook.jsx`, no URL), `/accommodation` (`AccommodationPage.jsx`), `/alumni` (`AlumniPage.jsx`), `/login` (`LoginPage.jsx`), `/signup` (`SignUpPage.jsx`), `/cart` (`CartSidebar.jsx`), `/profile` (`ProfilePage.jsx`, protected), `/checkout` (`CheckoutPage.jsx`, protected), `HackathonCheckoutPage.jsx` (no URL, protected), `/payment/success` (`PaymentSuccessPage.jsx`).

## 2. Page-by-Page Findings

| Page / Component | Data Source | Loading / Empty / Error States | Bugs & Incomplete Functionality |
|---|---|---|---|
| `Hero.jsx` | Hardcoded (`STATS`, `EVENT_DATE`) | Staggered reveal; countdown zeroes out | Unused `RippleButton` & `ScanLine` (`lines 171-208`). |
| `About.jsx` | Hardcoded `CARDS` (`lines 6-35`) | Staggered reveal; no error state | Uses `font-playfair` (`lines 59, 109`), which is undefined in `tailwind.config.js` / `index.html`. |
| `Events.jsx` | API `GET /events` | Loading spinner; **silent `.catch(() => {})` (`line 493`)** | Failed fetch shows empty `0` events with no error/retry UI; `c2c-project-display` hardcoded exclusion (`lines 207, 250, 381, 420`). |
| `EventDetails.jsx` | API `GET /events/:slug` | No 404/not-found UI if deep-link fails (`App.jsx:149`) | Hardcodes `https://tarkshaastra.lakshyaldce.in/` display text (`line 195`) whenever `event.websiteUrl` exists; "View Rulebook" restricted to flagship events (`lines 260, 479-497`). |
| `Rulebook.jsx` | Static `src/data/rules.json` | Empty fallback exposes developer instructions (`lines 244-264`) | Only 9 events in `rules.json`; `aero-struct-challenges` nested `round_1_details`/`round_2_details` skipped by `Array.isArray` check (`line 74`); stale `[REGISTRATIONS CLOSED]` tags (`lines 72, 222`). |
| `Timeline.jsx` | Hardcoded `schedule` (`lines 186-259`) | No loading/error state | **CRITICAL CRASH**: `ScheduleModal` renders `<Globe size={16} />` (`line 171`) for Hackathon without importing `Globe` (`line 2`). Typo `"civil zengineering"` (`line 202`). |
| `Sponsorship.jsx` | Hardcoded `SPONSOR_TIERS` (`lines 6-317`) | Image `onError` falls back to text | Duplicate `CHAPTER V` (`line 469`, same as `Team.jsx`); `#` placeholder links; personal Gmail `dhairyavora1234@gmail.com` (`line 443`). |
| `Team.jsx` | API `GET /coreMembers` + hardcoded `TEAM_CATEGORIES` | Loading spinner & error state | Empty `organizers` renders blank grid. |
| `FAQs.jsx` | Hardcoded `FAQ_DATA` (`lines 7-26`) | Accordion toggle | `md:grid-cols-4` for 3 social links (`line 77`); typo `"or or receipt"` (`line 13`); references non-existent Downloads/Contact pages; conflicting emails (`techfest@ldce.ac.in` vs `contact@lakshyaldce.in`). |
| `AccommodationPage.jsx` | API `GET /accommodation` | Loading, error with reload, empty search state | Works cleanly. |
| `AlumniPage.jsx` & `AlumniForm.jsx` | Hardcoded letter/docs + `POST /alumni/submit` | Image fallback, toasts, success modal | `'alumni-contribution'` has `url: '#'` (`line 48`); Axios-style `err.response?.data?.message` (`line 304`) swallows Fetch errors. |
| `LoginPage.jsx` & `SignUpPage.jsx` | API `/auth/*` | Loading, inline errors, OTP countdown | Unused `showConfirm` (`SignUpPage.jsx:14`) and `registrationStatus` prop. |
| `ProfilePage.jsx` & `TicketTemplate.jsx` | API `/auth/me`, `/profile/*` | Loading, empty events/tickets | Uses blocking `alert()` (`lines 131, 649`); `user.id` vs `user._id` mismatch risk in `TicketTemplate.jsx:87,114`. |
| `CheckoutPage.jsx` & `HackathonCheckoutPage.jsx` | API `/checkout/*`, `/events/*`, `/payment/*` | Empty cart, loading, spot-full, error list | **Double-click bug** in `PaymentMethodsModal` (`CheckoutPage.jsx:604`, `HackathonCheckoutPage.jsx:57`); `selectedPaymentMethod` never sent to backend; Axios error parsing bug (`HackathonCheckoutPage.jsx:133`). |

## 3. Unused / Dead Code
- `Prizes.jsx`, `BackgroundImages.jsx` (+ `src/assets/ldce/ldce1-3.jpg`), `InteractiveBackground.jsx`, `ui/animated-grid-pattern.jsx`, `ui/background-beams.jsx`, `ui/dotted-surface.jsx`, `ui/falling-pattern.jsx`, and `@supabase/supabase-js` dependency.

