# Platform Architecture Blueprint (Phase 03)

## 1. Current vs. Target Architecture
- **Retain & Extend**: Keep both repositories (`D:\Lakshya\lakshya` for public/participant plane; `D:\Lakshya\lakshya-admin` for operations/CMS plane) sharing one MongoDB instance, avoiding a risky big-bang repo merge.
- **Unify Source of Truth**: Migrate `events.json`, `coreTeam.json`, `rules.json`, `accommodation.json`, sponsors, FAQs, and site settings into MongoDB (`Event`, `Edition`, `SiteConfig`, `Sponsor`, `FAQ`, `ScheduleItem`, `CoreMember`, `MediaAsset`, `ContentRevision`).

```mermaid
flowchart LR
  PublicUI["lakshya/client (Parallel Realism + 3D)"] --> PublicAPI["lakshya/server (Public & Checkout Plane)"]
  AdminUI["lakshya-admin/client (Lakshya Control)"] --> AdminAPI["lakshya-admin/server (Operations & Website Studio Plane)"]
  PublicAPI --> Mongo[(Shared MongoDB: Operational + Published CMS)]
  AdminAPI --> Mongo
  PublicAPI --> Razorpay["Razorpay Gateway"]
  AdminAPI --> Mail["Resend / AWS SES"]
```

