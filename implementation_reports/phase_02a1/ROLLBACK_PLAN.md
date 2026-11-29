# Rollback Plan (Phase 02A.1)

To roll back Phase 02A.1 changes in `d:\Lakshya\lakshya`:
```powershell
cd d:\Lakshya\lakshya
git checkout -- server/src/routes/coreMembers.routes.js server/src/routes/alumni.routes.js server/src/controllers/registrations.controller.js
Remove-Item server/src/tests/phase02a1Security.test.js
git checkout main
```
No database schemas or records were modified, so no DB rollback is required.

