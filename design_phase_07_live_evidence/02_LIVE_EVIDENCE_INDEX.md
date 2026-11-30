# Live application evidence index

## Live link

- **Local preview:** http://127.0.0.1:4176/
- This is the **existing production client** (`lakshya/client`) running with Vite on the dev server, not the rejected Phase 06 prototype.
- The prototype server on port 4175 was stopped.

## What was captured

All frames were captured from the real WebGL application with the interface visible. `evidence_manifest.json` records the exact DOM state and camera progress for every frame.

### Desktop — 1920 × 1080

| File | State / proof |
|---|---|
| `01_loading_1920x1080.png` | `ENTRANCE`, loading overlay active, camera progress at start. |
| `02_tunnel_1920x1080.png` | `ENTRANCE`, real tunnel at `s/L ≈ 0.52`. |
| `03_gateway_1920x1080.png` | `ENTRANCE`, `s ≈ L − 13`, gateway assets ready. |
| `04_above_arrival_1920x1080.png` | `ABOVE_READY`, `p = 0`, `data-l3-ready = 1`. |
| `05_transition_mid_1920x1080.png` | `TRANSITION_TO_BELOW`, `p = 0.5`, waterline crossing. |
| `06_below_arrival_1920x1080.png` | `BELOW_READY`, `p = 1`, `data-l3-reality = below`. |
| `07_register_above_1920x1080.png` | Existing interest form open while Above is active. |
| `08_register_below_1920x1080.png` | Existing interest form open while Below is active. |

### Mobile portrait — 390 × 844

| File | State / proof |
|---|---|
| `09_loading_390x844.png` | `ENTRANCE`, loading overlay active. |
| `10_tunnel_390x844.png` | `ENTRANCE`, real tunnel at `s/L ≈ 0.55`. |
| `11_gateway_390x844.png` | `ENTRANCE`, `s ≈ L − 22`, gateway hold. |
| `12_above_arrival_390x844.png` | `ABOVE_READY`, `p = 0`. |
| `13_transition_mid_390x844.png` | `TRANSITION_TO_BELOW`, `p = 0.5`. |
| `14_below_arrival_390x844.png` | `BELOW_READY`, `p = 1`. |
| `15_register_below_390x844.png` | Interest form open in portrait Below state. |

## Live interaction verification performed

- `?intro=none` reaches `ABOVE_READY` with `data-l3-ready="1"`.
- The `BELOW` control enters `BELOW_PREPARING`, then `TRANSITION_TO_BELOW`, then `BELOW_READY` with `p = 1`.
- The existing `Register Interest` dialog opens in both Above and Below without navigation.
- The dialog exposes the real fields and consent checkbox. No submission was performed in this design-review pass.
- Browser console showed no errors during the Above → Below → registration checks.

## Repository state

- HEAD: `7ab52b2 Checkpoint F: production hardening, canonical MONGODB_URI, DNS & sysinfo fix`
- `git diff --stat`: no tracked modifications.
- `git status --short`: only the two untracked design-review folders:
  - `design_phase_06_complete_experience/` — rejected prototype, preserved for reference.
  - `design_phase_07_live_evidence/` — this evidence and plan.

No production source, database, Git state, configuration or deployment was changed.
