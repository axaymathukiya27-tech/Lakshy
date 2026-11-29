# CMS Readiness Review (B06)

## 1. Content Classification
- **Global Website Settings**: Branding (`LAKSHYA 2.0`), contact emails, social links, legal/no-refund copy.
- **Festival Edition Settings**: Edition/year (`2026`), dates (`18 & 19 APRIL`), countdown target, hero stats.
- **Page & Reusable Sections**: Hero, About cards, Chapter labels, FAQs, Sponsors, Core Team, Schedule/Timeline.
- **Event Content & Ops**: Title, slug, description, rulesSections, rulebookUrl, `pricingConfig`, `participationConfig`, `isRegistrationOpen`.
- **Engineering-Controlled**: Pricing engine math, Razorpay verification, JWT/OTP/RBAC, atomic capacity locks.

## 2. Website Studio & Parallel Realism Compatibility
- Store CMS content in MongoDB with `edition`, `status` (`draft | published | archived`), `version`, and `ContentRevision` snapshots for 1-click rollback.
- Support `?previewToken=...` for safe draft previews without redeployment.

