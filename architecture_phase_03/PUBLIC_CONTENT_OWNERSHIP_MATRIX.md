# Public Content Ownership Matrix (Phase 03)

| Content Element | Current Source | Authoritative Target | Editing Interface |
|---|---|---|---|
| Festival Name, Edition, Dates, Countdown | `Hero.jsx`, `Timeline.jsx`, `index.html` | `Edition` model | Website Studio -> Brand & Edition |
| Navigation, Footer, Sections, Order | `App.jsx`, `Navigation.jsx` | `SiteConfig` model | Website Studio -> Structure |
| Events, Fees, Rules, Venues, Capacity | `lakshya/server/src/config/events.json` | `Event` model (MongoDB) | Festival Manager |
| Rulebooks & Brochures | `src/data/rules.json`, Google Drive | `Event.rulesSections[]` + `MediaAsset` | Festival Manager / Media Library |
| Sponsors & Partners | `Sponsorship.jsx` (hardcoded + base64) | `Sponsor` model + `MediaAsset` | Website Studio -> Sponsors |
| Team & Committee | `coreTeam.json` | `CoreMember` model | Website Studio -> Team |
| FAQs, Contact, Socials, Legal | `FAQs.jsx`, `CheckoutPage.jsx` | `FAQ` & `SiteConfig` models | Website Studio -> Content |

