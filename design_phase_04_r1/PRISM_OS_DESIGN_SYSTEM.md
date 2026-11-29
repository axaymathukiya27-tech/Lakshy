# Prism OS Design System (Phase 04-R1)
- **Atmospheric Aurora**: Multi-point radial gradient canvas (`--bg-base`, `--aurora-1..3`) for both **Prism Light** (pearl white, frosted silver, pale lavender, ice blue) and **Prism Dark** (midnight blue, indigo, cyan).
- **Liquid Glass Surfaces**:
  - `.prism-glass-nav`: Detached floating navigation & spatial header (`blur(24px) saturate(180%)`, inner specular highlight).
  - `.prism-glass-panel`: Bento spatial panels (`blur(18px) saturate(160%)`, `border-radius: 20px`).
  - `.prism-glass-data`: High-opacity data/table surface (`--glass-data`) for WCAG 2.2 AA readability.
- **Fallbacks**: `@supports not (backdrop-filter: blur(1px))` solid fallback and `@media (prefers-reduced-motion: reduce)`.

