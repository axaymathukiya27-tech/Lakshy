# Phase 05C — Global Edition Switcher Contract

- **Context Provider**: `D:\Lakshya\lakshya-admin\client\src\context\EditionContext.jsx` (wrapped in `client/src/main.jsx`).
- **UI Component**: `D:\Lakshya\lakshya-admin\client\src\components\navigation\EditionSwitcher.jsx` integrated into `ApplicationShell.jsx` command strip.
- **Transport**: Sets `x-edition-id` header on all Axios requests via `setApiEditionHeader` in `client/src/services/api.js`.
- **Account-Scoped Persistence**: Stored in `localStorage` under `lakshya_selected_edition_${user.id}`, cleared on logout/account switch, and revalidated against `GET /api/editions` on login.
- **Historical Context**: Displays an amber `Historical Context` banner in `ApplicationShell.jsx` when viewing `CLOSED` or `ARCHIVED` editions.
- **Request Cancellation**: `CommandCentrePage.jsx` includes `selectedEditionId` in its `fetchCommandCentre` dependencies, aborting in-flight requests via `AbortController` on edition switches.

