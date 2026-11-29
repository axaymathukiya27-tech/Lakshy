# Hardcoded Content & CMS Readiness Matrix (A03)

## 1. Content-Management Matrix

| # | Content Field / Feature | Current Source | File & Line Number | Existing DB Model / API | Editable from Admin? | Recommended Future Mechanism | Validation Requirements | Dependencies & Risks | Migration Complexity |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Festival Edition, Year & Title (`Lakshya 2026`, `2.0`) | Hardcoded JSX & HTML | `index.html:11-20`, `IntroAnimation.jsx:321-330`, `Hero.jsx:337,370`, `About.jsx:18` | None | No | `SiteConfig` / `Edition` singleton model + Admin Settings | Non-empty string, year `2020-2100` | Must also sync to email templates & QR issuer | Medium |
| 2 | Festival Dates & Countdown Target | Hardcoded JS constant | `Hero.jsx:218,385-388`, `Timeline.jsx:188,226,307` | None | No | `Edition` model (`startDate`, `endDate`, `countdownTarget`) | Valid ISO 8601 date | Timezone handling (IST) | Low |
| 3 | Hero Stats (`10000+ Visitors`, `35+ Events`, `100+ Colleges`) | Hardcoded array | `Hero.jsx:211-215` | None | No | `SiteConfig.heroStats[]` | Label + value strings | None | Low |
| 4 | Page Headings, Descriptions & Chapter Labels | Hardcoded JSX | `About.jsx:6-61`, `Events.jsx:547-576`, `Timeline.jsx:298-303`, `Sponsorship.jsx:339-346,469`, `Team.jsx:413-421,516` | None | No | `SiteConfig.sections` CMS JSON | Max length, plain text/markdown | Parallel Realism layout compatibility | Medium |
| 5 | Navigation & Section Visibility / Order | Hardcoded arrays | `App.jsx:36-44,432-440`, `Navigation.jsx:22-40` | Partial (`/portal-status`) | No (except reg status) | `SiteConfig.navigation[]` (`visible`, `order`, `label`) | Unique slugs, valid order | Scene index coupling in `App.jsx` | High |
| 6 | Events, Categories, Prices, Rules, Venues | Static JSON (`events.json`) | `lakshya/server/src/config/events.json:1-1640` | `Event` model (unused by public server!) | **Broken** (writes to DB, public reads JSON) | Unify public server to read MongoDB `Event` | Schema validation for `pricingConfig`, `teamSizeMin/Max` | **Critical**: Split-brain between `events.json` and MongoDB | High |
| 7 | Event Schedule / Timeline | Hardcoded array | `Timeline.jsx:186-259` | None (partially on `Event.eventDate/venue`) | No | `ScheduleItem` model or `Event.scheduleSlots[]` | Valid day, time, venue | Currently out of sync with `events.json` | Medium |
| 8 | Rulebooks & Downloadable Docs | Static JSON + GDrive URLs | `src/data/rules.json:1-359`, `AlumniForm.jsx:42-49` | `Event.rulebookUrl` (unused in public UI) | No | `Event.rulesSections[]` + managed PDF upload | Valid URL or structured sections | `Rulebook.jsx` skips nested objects | Medium |
| 9 | Sponsors & Partners | Hardcoded array + base64 | `Sponsorship.jsx:6-317` | None | No | `Sponsor` model (name, tier, logoUrl, websiteUrl, order) | Valid tier enum, URL format | Inline base64 bloat in `Sponsorship.jsx` | Low |
| 10 | Team Members & Categories | API `/coreMembers` + hardcoded categories | `Team.jsx:24-37`, `lakshya/server/src/config/coreTeam.json` | `coreTeam.json` (no Mongoose model) | No (unauthenticated API exists) | `CoreMember` Mongoose model + Admin CRUD | Valid email, team category enum | Unauthenticated `/api/core-members` security risk | Medium |
| 11 | FAQs | Hardcoded array | `FAQs.jsx:7-26` | None | No | `FAQ` model (question, answer, category, order) | Non-empty Q&A | None | Low |
| 12 | Contact Info & Social Links | Hardcoded JSX | `FAQs.jsx:24,79-81,99`, `Sponsorship.jsx:443` | None | No | `SiteConfig.contact` & `SiteConfig.socials[]` | Valid email/URL | Currently conflicting emails (`techfest@ldce.ac.in` vs `contact@lakshyaldce.in`) | Low |
| 13 | SEO Metadata | Hardcoded HTML | `index.html:10-20` | None | No | `SiteConfig.seo` (injected via SSR/edge or `document.title`) | Title/desc length | SPA SEO requires server/edge meta injection | Medium |
| 14 | Terms & Conditions / No-Refund Copy | Hardcoded JSX | `CheckoutPage.jsx:1353-1358,1440-1490` | None | No | `SiteConfig.legal` | Non-empty rich text | Legal review | Low |

## 2. Engineering-Controlled Logic (Must NOT Be Admin-Editable)
- Pricing calculation engine (`pricingCalculator.js` / `pricingEngine.service.js`), Razorpay signature/webhook verification, JWT/OTP auth & RBAC rules, capacity/atomic lock logic, and `c2c-project-display` / hackathon payment gating rules (unless formalized as typed boolean flags on `Event`).

