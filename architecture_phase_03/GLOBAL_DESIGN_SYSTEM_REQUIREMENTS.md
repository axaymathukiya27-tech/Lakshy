# Global Design System Requirements (Phase 03)
- **Appearance**: Light, Dark, and System theme tokens (eliminating competing `#1A1D27` vs `slate-950` palettes).
- **Core Primitives**: `<PageHeader>`, `<FilterToolbar>` + debounced `<SearchInput>`, `<DataTable>` (sortable, accessible, no `opacity-0 group-hover:opacity-100`), `<StatusBadge>`, `<Modal>` (Esc-close, focus trap, `aria-modal="true"`), `<Drawer>`, `<Pagination>`, `<Skeleton>`, `<EmptyState>`, `<ErrorState>`, and unsaved-change guards.
- **No 3D in Admin**: Keep operational admin UI crisp, fast, and keyboard-accessible.

