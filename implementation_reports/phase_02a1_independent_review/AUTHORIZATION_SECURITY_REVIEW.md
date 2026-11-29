# Authorization Security Review (REVIEW-02)
- **`coreMembers.routes.js`**: `authenticate` + `requireAdmin` enforced before `handleUpload` and `importMembers`, `updateMember`, `deleteMember`. Public `GET /` and `GET /team/:team` preserved.
- **`alumni.routes.js`**: `authenticate` + `requireAdmin` enforced on `GET /submissions`.
- **Token & Role Integrity**: `authenticate` queries `User.findById(decoded.id)` and checks `user.isActive`; `requireAdmin` checks `req.user.role === 'admin'` (client-supplied roles cannot elevate).

