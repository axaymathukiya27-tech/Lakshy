# Phase 01 — Executive Summary

## 1. Audit Scope & Verification Confirmation
This Phase 01 audit inspected both repositories (`d:\Lakshya\lakshya` and `d:\Lakshya\lakshya-admin`) in strict read-only mode. **No application source code, database records, or schemas were modified.**

## 2. Architecture & Discovery Metrics
- **Public Routes (`lakshya/client`)**: 7 main scenes + 11 overlay views (custom History API router).
- **Admin Routes (`lakshya-admin/client`)**: 25+ admin/coordinator/public routes (`BrowserRouter`).
- **API Endpoints**: 50+ endpoints in `lakshya/server`; 80+ endpoints in `lakshya-admin/server`.
- **Database Models**: 17 Mongoose models in `lakshya/server`; 18 Mongoose models in `lakshya-admin/server` (13 shared collections with schema drift).

## 3. Top Critical & High-Priority Findings
1. **Security (P0)**: Unauthenticated core-member mutations (`coreMembers.routes.js`), public coordinator self-registration (`lakshya-admin` `/auth/register`), paid-event payment bypass (`registrations.controller.js`), publicly exposed `/uploads` PII, and path traversal in hackathon import.
2. **Data & Operations (P1)**: Event split-brain (`events.json` vs MongoDB `Event`), incompatible shared schemas (`User.year`, `Team.status`, `Order.itemsSnapshot`), broken `RegistrationDetail` status endpoint, and `CertificateValidator` env var mismatch.
3. **CMS & Multi-Edition Readiness**: Festival year (`2026`), dates, sponsors, timeline, FAQs, and rulebooks are hardcoded in `lakshya/client` and `lakshya/server/src/config/*.json`.
4. **Testing & Readiness**: Only 1 mocked unit test file exists across all 4 projects; no CI/CD, no automated DB backups, and no ESLint on 3 of 4 projects.

## 4. Recommended Implementation Sequence
- **Phase 02 (Security & Data Hotfixes)**: Patch P0 security vulnerabilities, unify shared Mongoose schemas, and fix critical runtime crashes (`Timeline.jsx`, `RegistrationDetail.jsx`, `CertificateValidator.jsx`).
- **Phase 03 (Unified CMS & Multi-Edition Core)**: Migrate `events.json`, `coreTeam.json`, `rules.json`, sponsors, timeline, FAQs, and site config to MongoDB with `edition` scoping and draft/preview/publish support.
- **Phase 04 (Admin Design System & Operations)**: Build the centralized admin UI component library, fix coordinator scoping, wire real Razorpay refunds, and add bulk/duplication workflows.
- **Phase 05 (Testing, CI/CD & Parallel Realism Integration)**: Add `supertest` API integration tests, `vitest` UI tests, GitHub Actions CI, and automated backup/reconciliation jobs.

