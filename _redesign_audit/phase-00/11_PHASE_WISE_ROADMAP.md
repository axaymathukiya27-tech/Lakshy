# 11 — Phase-Wise Migration Roadmap

Each phase requires **explicit user approval (PR-09)**, **live browser verification across devices (PR-08)**, and **functional regression checks (PR-07)** before proceeding.

| Phase | Scope | Dependencies | Key Gate / Verification |
|---|---|---|---|
| **Phase 00** | Complete Website Audit & Baseline | None | Read-only audit reports + screenshots + Git diff clean |
| **Phase 01A** | Creative Direction & Visual Exploration (Parallel Realism) | Phase 00 | Approved mood, color, typography & spatial concept |
| **Phase 01B** | Global Website Experience & Navigation Architecture | Phase 01A | Approved navigation, z-index & responsive shell spec |
| **Phase 01C** | Global Design System & Token Architecture | Phase 01B | Shared tokens, typography, accessible controls (`>=44px`), reduced-motion |
| **Phase 01D** | Responsive 3D Infrastructure (`SceneStage`, `QualityManager`, Fallback) | Phase 01C | WebGL + fallback verified across 19 viewports, zero memory leaks |
| **Phase 02** | Global Immersive Website Shell & Intro/Transition System | Phase 01D | Extract `App.jsx` providers; zero functional regression |
| **Phase 03** | Landing / Hero Experience | Phase 02 | Mobile CTA/HUD non-overlap verified; LCP/CLS check |
| **Phase 04** | About / Legacy Experience | Phase 03 | Optimized `ldce1-3` & `principal` assets |
| **Phase 05** | Events Catalogue & Event Details | Phase 02 | Cart, spots, policies, and `/events/:slug` regression pass |
| **Phase 06** | Schedule / Timeline Experience | Phase 02 | Responsive timeline across mobile/tablet/desktop/ultrawide |
| **Phase 07** | Sponsorship & Core Team | Phase 02 | Sponsor logos + `/api/core-members` verified |
| **Phase 08** | FAQs & Rulebook | Phase 02 | Keyboard accordion & rulebook overlay verified |
| **Phase 09** | Auth Flows (Login, SignUp, OTP, Password Reset) | Phase 02 | Auth & OTP flows verified |
| **Phase 10** | Participant Profile & QR Tickets | Phase 09 | Tickets, PDF export, and team invites verified |
| **Phase 11** | Cart, Checkout, Hackathon Checkout & Payment Success | Phase 05, 09 | Cart validation, Razorpay/HDFC flow & status polling verified |
| **Phase 12** | Accommodation, Alumni & Error/Empty States | Phase 02 | Form submissions & error boundaries verified |
| **Phase 13** | Public Website Acceptance | Phases 02–12 | Full 19-viewport + cross-browser + E2E regression |
| **Phase 14** | Admin Portal Redesign (Page by Page) | Phase 01C | Dashboard, Insights, Events, Users, Orders, Bulk Email, Certificates |
| **Phase 15** | Coordinator Portal Redesign (Page by Page) | Phase 14 | Dashboard, Participants, Teams, Attendance, QR Scanner |
| **Phase 16** | Final System Acceptance | Phases 13–15 | End-to-end public + admin + coordinator sign-off |

