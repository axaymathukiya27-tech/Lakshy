# Website Studio and Public Content Gap Analysis
**Phase 05-0 — Public Website Content Ownership & Studio Blueprint**
**Public Consumer**: `D:\Lakshya\lakshya\client` (Parallel Realism Architecture)

---

## 1. Public Website Content Inventory (`lakshya/client`)

| Content Area | Current Source (`lakshya/client`) | Current Control | Gap & Target Studio Ownership |
|---|---|---|---|
| **Festival Identity & Edition** | `index.html`, `components/Hero.jsx` (`LAKSHYA 2.0`), `About.jsx` | **Static** | `Edition` + `SiteConfig.identity` (Website Studio -> Brand & Identity) |
| **Dates & Countdown** | `Hero.jsx` (`EVENT_DATE = '2026-04-18T09:00:00'`), `Timeline.jsx` | **Static** | `Edition.startDate`, `Edition.endDate`, `SiteConfig.countdownTarget` |
| **Venue & Coordinates** | `Hero.jsx` (`L.D. College of Engineering · Ahmedabad`) | **Static** | `SiteConfig.venue` (address, label, coordinates) |
| **Branding, Logos & SEO** | `public/{logo.png,lakshyalogo.ico,mandala.svg}`, `index.html` (`og:*`, `twitter:*`) | **Static** | `MediaAsset` references + `SiteConfig.seo` |
| **Homepage Hero, Stats & About** | `Hero.jsx` (`STATS`, CTAs), `About.jsx` (`CARDS`) | **Static** | `SiteConfig.sections.hero` & `SiteConfig.sections.about` (structured fields + visibility toggle) |
| **Navigation & Footer** | `App.jsx` (`scenes`), `Navigation.jsx`, `CheckoutPage.jsx` / `eventPolicies.js` (T&C) | **Static** | `SiteConfig.navigation` & `SiteConfig.legal` |
| **Events & Workshops** | `Events.jsx`, `EventDetails.jsx` via `GET /events` | **Admin/API** | Authoritative MongoDB `Event` scoped by `editionId` (workshops flagged via `category` / `eventType`) |
| **Event Categories & Descriptions** | `Events.jsx` (`flagship` vs `others`, `ICON_MAP`), `EventDetails.jsx` | **Hybrid** | `Event.category`, `Event.iconKey`, `Event.description`, `Event.tagline` |
| **Fees & Pricing** | `PricingDisplay.jsx`, `pricingCalculator.js` (`event.pricingConfig`) | **Admin/API** | Authoritative `Event.pricingConfig` (backend-enforced) |
| **Schedules** | `Timeline.jsx` (`schedule` array for Day 1 & Day 2) | **Static** | New `ScheduleItem` collection (`editionId`, `day`, `startTime`, `endTime`, `venue`, `eventId?`) |
| **Rules, Eligibility & Documents** | `data/rules.json` (`Rulebook.jsx`), `EventDetails.jsx` (`rulebookDownloadUrl`) | **Hybrid** | `SiteConfig.generalRules` + `Event.rulebookMediaId` (Media Library) |
| **Prizes** | `Event.prizePool` (API); unused `Prizes.jsx` (`$100,000` placeholder) | **Hybrid** | Remove/retire unused `Prizes.jsx`; manage via `Event.prizePool` |
| **Sponsors** | `Sponsorship.jsx` (`SPONSOR_TIERS` hardcoded + base64/public images) | **Static** | New `Sponsor` collection (`editionId`, `tier`, `name`, `logoMediaId`, `url`, `order`) |
| **Gallery** | Absent route; `src/assets/ldce/ldce1..3.jpg` | **Static / Absent** | Optional `MediaAsset` gallery collection in Website Studio |
| **Team Members** | `Team.jsx` (`GET /coreMembers` + static `TEAM_CATEGORIES`) | **Hybrid** | Edition-scoped `CoreMember` admin CRUD + category order in `SiteConfig` |
| **Alumni** | `AlumniPage.jsx` (static copy/Cloudinary photo), `AlumniForm.jsx` (`POST /alumni/submit`) | **Hybrid** | `SiteConfig.sections.alumni` + existing `AlumniManagementPage` |
| **Accommodation** | `AccommodationPage.jsx` (`GET /accommodation`) | **Admin/API** | Add admin CRUD inside Website Studio / Festival Manager |
| **FAQs** | `FAQs.jsx` (`FAQ_DATA` 18 items) | **Static** | New `FAQ` collection (`editionId`, `category`, `question`, `answer`, `order`, `visible`) |
| **Announcements & Portal Status** | `UPIMarketingBanner.jsx` (static), `GET /portal-status` (API) | **Hybrid** | `SiteConfig.announcements` + `Edition.registrationOpen` |
| **Contact & Social Links** | `FAQs.jsx` (`contact@lakshyaldce.in`, Instagram/LinkedIn/YouTube) | **Static** | `SiteConfig.contact` & `SiteConfig.socialLinks` |
| **Theme-Specific Assets (Parallel Realism)** | `App.jsx` (`SCENE_ERAS`), `BackgroundImages.jsx`, `Navigation.jsx` (`ERA_COLORS`) | **Static** | `SiteConfig.realities.{heritage,transformation,modern}` (visual/asset overrides only; **never** separate event prices/rules) |

---

## 2. Target Website Studio Architecture (Phase 03 Alignment)

1. **Authoritative Content Separation**:
   - **Website Publishing** (`SiteConfig`, `Sponsor`, `FAQ`, `ScheduleItem`, `ContentRevision`) is strictly isolated from **Operational Mutations** (`Registration`, `Order`, `Ticket`, `Payment`). Publishing a landing-page text or theme change never touches registration or payment state.
2. **Parallel Realism Single-Truth Contract**:
   - Both Parallel Realism public worlds consume the single `GET /api/public/site-bundle?edition=active` payload.
   - `SiteConfig.realities` holds only presentation tokens/theme-specific media manifests; both realities read the exact same `Event`, `ScheduleItem`, `Sponsor`, and `FAQ` records.
3. **Structured Editing & Publishing Workflow**:
   - **Draft**: `content_editor` or `superadmin` edits structured sections in Website Studio (`PUT /api/studio/draft` with optimistic concurrency `version`).
   - **Validation**: Schema checks required fields (festival name, dates, valid URLs, referenced `MediaAsset` existence).
   - **Preview**: Opens public site with `?previewToken=<signed-short-lived-token>` inside responsive viewport frames (`360px`, `768px`, `1440px`) plus a **Parallel Realism reality toggle**.
   - **Publish & Rollback**: `POST /api/studio/publish` snapshots an immutable `ContentRevision` (`v1.0`, `v1.1`, ...) and marks it live; `POST /api/studio/rollback/:version` restores any prior snapshot into draft or live with full `AuditLog` attribution.

