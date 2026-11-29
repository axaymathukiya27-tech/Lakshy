# Admin UI Readiness Review (B08)

- **Coverage Verified**: All 25+ admin routes, coordinator routes, modals, forms, and tables were audited in Phase 01.
- **Preserve**: `AuthContext`, `PrivateRoute`, `RoleRoute`, `Pagination.jsx`, `ConfirmWithPassword.jsx`, and `CertificateSystem` core logic.
- **Refactor**: Unify `Registrations.jsx` & `Payments.jsx` PasswordGates; replace 7+ bespoke `STATUS_CONFIG` maps with `<StatusBadge>`; add 300ms debounce to search inputs; replace `opacity-0 group-hover:opacity-100` row actions for touch/keyboard accessibility.
- **Replace**: Empty `.module.css` files in `CertificateSystem`, `window.confirm()` in `TicketsList.jsx`, and manual `[...Array(total)]` pagination loops.

