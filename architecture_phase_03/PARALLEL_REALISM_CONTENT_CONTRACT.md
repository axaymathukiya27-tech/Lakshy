# Parallel Realism Content Contract (Phase 03)
- **Single Content Truth**: Both Parallel Realism worlds consume the exact same `/api/public/site-bundle?edition=...` payload (`Edition`, `Event[]`, `Sponsor[]`, `FAQ[]`, `ScheduleItem[]`, `SiteConfig`).
- **Reality-Specific Presentation**: `SiteConfig.realities.{worldA, worldB}` stores only spatial/lighting/accent/asset-manifest overrides — never duplicate event prices, dates, or rules.
- **Accessibility & Fallback**: Respects `prefers-reduced-motion` and degrades WebGL/Three.js scenes gracefully on low-power mobile devices.

