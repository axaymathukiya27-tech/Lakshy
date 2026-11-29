# Global Shell, Route and Permission Matrix
**Phase 05A.2 & 05A.4 — Authoritative Routing, Shell & RBAC Preservation**

---

## 1. Shell & Command Palette Integration
- Both `admin/components/Layout.jsx` and `coordinator/components/Layout.jsx` now delegate to `src/components/layout/ApplicationShell.jsx`.
- **Top Command Strip**: Authentic Lakshya logo (`/assets/lakshyalogo.ico`), `LAKSHYA CONTROL` identity, active workspace/page indicator, `Ctrl+K` global command palette trigger, and authenticated user account menu (`user.name`, `user.role`, `selectedRole`, Sign Out). No fake edition switcher, no role switcher, no fake notification counts.
- **Floating Dock**: Role-filtered routes from `src/navigation/routeRegistry.js` grouped into workspaces (`Command Centre`, `Festival Manager`, `Participant Centre`, `Finance Centre`, `Operations Centre`, `Communications`, `Analytics`, `Administration`), with expandable labels, tooltips, and mobile slide-down + bottom rail navigation.

## 2. Route Preservation Matrix (All 31 Route Entries Preserved)
| Route | Role Guard | Workspace | Status in 05A |
|---|---|---|---|
| `/login` | Public | Auth | Upgraded to Titanium & Ice |
| `/verify-certificate` | Public | Operations Centre | Preserved |
| `/dashboard` | `PrivateRoute` (`admin` / `superadmin` / `coordinator`) | Command Centre | Rendered in Titanium Shell (`Dashboard.jsx` "View audit logs" wired to `/audit-logs`) |
| `/event-insights` | `admin` / `superadmin` | Analytics | Preserved in Titanium Shell |
| `/events`, `/events/new`, `/events/:id/edit` | `admin` / `superadmin` (`new`/`edit`: `superadmin`) | Festival Manager | Preserved in Titanium Shell |
| `/users`, `/users/:id` | `admin` / `superadmin` | Participant Centre | Preserved in Titanium Shell |
| `/registrations`, `/registrations/:id` | `admin` / `superadmin` | Participant Centre | Preserved in Titanium Shell |
| `/teams`, `/tickets-list`, `/alumni` | `admin` / `superadmin` | Participant Centre | Preserved in Titanium Shell (`TicketsList` uses `DestructiveConfirmation`) |
| `/payments`, `/orders`, `/orders/:id`, `/referrals` | `admin` / `superadmin` | Finance Centre | Preserved in Titanium Shell |
| `/coordinators`, `/coordinators/new` | `admin` / `superadmin` (`new`: `superadmin`) | Operations Centre | Preserved in Titanium Shell |
| `/hackathon`, `/certificates`, `/certificates/validator` | `superadmin` | Operations Centre | Preserved in Titanium Shell |
| `/bulk-email`, `/bulk-email/jobs`, `/bulk-email/jobs/:jobId` | `superadmin` | Communications | Preserved in Titanium Shell |
| `/export` | `admin` / `superadmin` | Analytics | Preserved in Titanium Shell |
| `/audit-logs` | `superadmin` | Administration | Rebuilt with `AuditLog` + `PaymentAuditLog` tabs |
| `/events/:id/{participants,teams,attendance,scan}` | `coordinator` | Operations Centre | Preserved in Titanium Shell (`Participants` search fixed) |

