# Titanium & Ice Design System and Component Contract
**Phase 05A.1 & 05A.3 — Design Foundations & Shared Component Library**

---

## 1. Permanent Dark Theme & Semantic Tokens
- **Location**: `client/src/design-system/tokens.css`, `client/src/design-system/titanium.css`, `client/index.html` (`data-theme="dark"`, `color-scheme: dark`), `client/src/index.css`.
- **Theme Lock**: No Light/Dark/System switcher, no sun/moon toggle, no `prefers-color-scheme` theme switching. Accessibility `@media (prefers-reduced-motion: reduce)` and `@supports not (backdrop-filter: blur(1px))` fallbacks are enforced.
- **Core Palette**: Midnight Titanium (`#07121C`), Abyss (`#050A12`), Smoked Titanium (`#122633`), Titanium Alloy (`#29495E`), Ice Crystal (`#83D8FF`), Arctic Blue (`#37B9F4`), Frosted Silver (`#D2E8F5`), Platinum White (`#F2F8FC`), Emerald Success (`#42D99B`).

## 2. Physical Glass Material Hierarchy
- `.ti-environment` (`SpatialEnvironment.jsx`): Deep midnight backdrop, architectural planes, directional SVG orbital ring (`aria-hidden="true"`, `pointer-events: none`).
- `.ti-glass-top`: Command strip glass.
- `.ti-glass-dock`: Floating navigation rail glass.
- `.ti-glass-primary`: Elevated hero / auth / primary workspace surfaces.
- `.ti-glass-analytics`: Crisp dark slate glass for charts & KPIs.
- `.ti-glass-data`: High-readability smoked surface for tables & forms.
- `.ti-glass-dialog`, `.ti-glass-drawer`, `.ti-glass-menu`: Elevated modal, drawer, and dropdown surfaces.

## 3. New Reusable Component Inventory (`D:\Lakshya\lakshya-admin\client\src\`)
| Category | File | Exports |
|---|---|---|
| **Spatial** | `components/spatial/SpatialEnvironment.jsx` | `SpatialEnvironment` |
| **Shell & Layout** | `components/layout/ApplicationShell.jsx` | `ApplicationShell` |
| **Panels** | `components/layout/GlassPanel.jsx` | `GlassPanel`, `SectionPanel`, `ContentContainer`, `ResponsiveGrid`, `SectionDivider` |
| **Headers** | `components/layout/PageHeader.jsx` | `PageHeader`, `WorkspaceHeader`, `Breadcrumbs` |
| **Navigation** | `navigation/routeRegistry.js` | `WORKSPACE_GROUPS`, `ROUTE_REGISTRY`, `getAuthorizedRoutes`, `resolveRouteMeta` |
| **Command Palette** | `components/navigation/CommandPalette.jsx` | `CommandPalette` (`Ctrl+K` / `Cmd+K`, arrow keys, Enter, Escape, focus restoration) |
| **Buttons** | `components/ui/Buttons.jsx` | `PrimaryButton`, `SecondaryButton`, `DestructiveButton`, `GhostButton`, `IconButton`, `ButtonGroup` |
| **Form Controls** | `components/ui/FormControls.jsx` | `TextInput`, `NumberInput`, `Textarea`, `Select`, `SearchInput`, `Checkbox`, `Switch`, `SegmentedControl`, `FormField`, `FieldLabel`, `FieldDescription`, `FieldError`, `FormSection`, `FormActions` |
| **Badges** | `components/ui/StatusBadge.jsx` | `StatusBadge` |
| **Data** | `components/data/DataTable.jsx` | `DataTable`, `TableToolbar`, `TableRowActions`, `TableSkeleton`, `TableErrorState` |
| **Feedback** | `components/feedback/States.jsx` | `LoadingState`, `EmptyState`, `ErrorState`, `InlineAlert`, `ErrorBoundary` |
| **Overlays** | `components/overlays/Overlays.jsx` | `Modal`, `ConfirmationDialog`, `DestructiveConfirmation`, `Drawer`, `MobileSheet` |
| **Hooks** | `hooks/useDebouncedValue.js` | `useDebouncedValue` |

