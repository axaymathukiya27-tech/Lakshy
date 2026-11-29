# Reproducible Browser & Regression Report — Phase 05C-C2

## 1. Reproducible In-Repo Browser Verification Harness
- **Script**: `D:\Lakshya\lakshya-admin\server\src\tests\e2e\verifyPhase05cBrowser.cjs`
- **Execution Command**: `node src/tests/e2e/verifyPhase05cBrowser.cjs` (executed from `D:\Lakshya\lakshya-admin\server`)
- **Exit Code**: `0`

## 2. Browser Verification Assertions (`c2_browser_results.json`)
- `registrations2026Scoped`: `true` — `Lakshya 2026` renders `Diya Shah` / `HACKLAKSHYA 2026` without `Rohan Mehta`.
- `registrationsSwitchedTo2025`: `true` — switching to `Lakshya 2025` renders the `ARCHIVED historical edition` banner and `Rohan Mehta` / `ROBOWARS 2025` without `Diya Shah`.
- `registrationsSwitchedBack2026`: `true` — switching back to `Lakshya 2026` restores `Diya Shah` / `HACKLAKSHYA 2026`.
- `port5000RequestCount`: `0` — zero requests directed to legacy port `5000`; admin backend runs on `5100`.
- `runtimeErrorCount`: `0` — zero console/page runtime errors.

## 3. Visual Evidence
- `D:\Lakshya\implementation_reports\phase_05c_c2\evidence\c2_registrations_2026.png`
- `D:\Lakshya\implementation_reports\phase_05c_c2\evidence\c2_registrations_2025.png`
- `D:\Lakshya\implementation_reports\phase_05c_c2\evidence\c2_browser_results.json`

## 4. Backend, Frontend & Diff Hygiene Regression
- `npm test` (`node --test src/tests/*.test.js`): **21/21 passed** across 5 suites (`0` failed, `21776.0543ms`).
- `npm run build` (`vite build` in `D:\Lakshya\lakshya-admin\client`): **passed** (`1m 45s`).
- `git -C D:\Lakshya\lakshya-admin diff --check`: **passed** (`0` whitespace/conflict errors).

