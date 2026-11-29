# Phase 05B — Adaptive Spatial Environment Verification

The `SpatialEnvironment` component (`client/src/components/spatial/SpatialEnvironment.jsx`) adapts its visual intensity by route without introducing any user-facing theme or background switcher (preserving the Global Dark Theme Lock).

| Variant (`data-env-variant`) | Routes | Visual Behaviour |
| :--- | :--- | :--- |
| `command` | `/dashboard` (Admin / Superadmin) | Full Titanium & Ice luminous orbit, architectural glass panels, and horizon glow. |
| `management` | `/analytics-overview`, `/events`, `/registrations`, `/payments`, `/users`, `/coordinators`, `/orders`, `/audit-logs`, `/dashboard` (Coordinator) | Reduced orbit (`0.42`) and arch (`0.52`) opacity for crisp table and operational legibility. |
| `editor` | `/events/new`, `/events/:id/edit`, `/coordinators/new`, `/bulk-email`, `/certificates` | Low-distraction backdrop (`0.22` orbit, `0.28` arch) for focused form & editor workflows. |
| `auth` | `/login` | Centered orbital framing behind the Titanium & Ice role-selection and login card. |

