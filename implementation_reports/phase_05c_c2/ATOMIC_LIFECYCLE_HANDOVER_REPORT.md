# Phase 05C-C2 — Atomic Lifecycle Handover Report (`F-05C-006` / `F-05C-FINAL-04`)

- **File**: `D:\Lakshya\lakshya-admin\server\src\services\editionService.js` (`transitionEditionLifecycle`)
- **Zero-Active Crash Window Eliminated**:
  - Before closing an existing `ACTIVE` edition during `READY -> ACTIVE` handover, the service inspects `admin().command({ hello: 1 })` to verify whether the MongoDB deployment supports multi-document ACID transactions (`setName` or `msg === 'isdbgrid'`).
  - On replica sets / `mongos`: executes `close_existing` + `activate` inside `session.withTransaction(...)` atomically.
  - On standalone MongoDB (without multi-doc transactions): **blocks** the handover (`409`) *before* modifying the existing `ACTIVE` edition, preventing any partial zero-active state. Operators explicitly close the current edition first (`ACTIVE -> CLOSED`) and then activate the new edition (`READY -> ACTIVE`, atomic single-doc `findOneAndUpdate` + partial unique index).

