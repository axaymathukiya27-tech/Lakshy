# Responsive and Performance Report
**Phase 05A-V1 — Responsive Verification & Bundle Impact**

---

## 1. Bundle Payload Impact (`npm run build`, Vite `v5.4.21`)
| Asset | Phase 05A | Phase 05A-V1 | Delta |
|---|---|---|---|
| **Initial Entry JS (`index-*.js`)** | `279.06 kB` (`87.84 kB` gzip) | `279.55 kB` (`88.07 kB` gzip) | `+0.23 kB` gzip (`chartTheme.js` shared) |
| **CSS (`index-*.css`)** | `99.80 kB` (`16.73 kB` gzip) | `93.80 kB` (`16.47 kB` gzip) | `-0.26 kB` gzip |
| **Heavy Lazy Chunks** | Preserved (`xlsx`, `Certificates`, `pdf`, `QRScanner`, `chart.js`) | Preserved (`0` chunk warnings) | Route-level code splitting intact |

## 2. 11-Viewport Responsive Matrix (`overflow === false` across all 11)
Verified on `/events` in headless Chromium (`1248`):
- `320×568` (`sw: 320, iw: 320, overflow: false`)
- `360×800` (`sw: 360, iw: 360, overflow: false`)
- `390×844` (`sw: 390, iw: 390, overflow: false`) — [12_mobile_390x844.png](file:///D:/Lakshya/implementation_reports/phase_05a_v1/evidence/12_mobile_390x844.png)
- `430×932` (`sw: 430, iw: 430, overflow: false`)
- `768×1024` (`sw: 768, iw: 768, overflow: false`) — [13_tablet_768x1024.png](file:///D:/Lakshya/implementation_reports/phase_05a_v1/evidence/13_tablet_768x1024.png)
- `1024×768` (`sw: 1009, iw: 1024, overflow: false`)
- `1280×720` (`sw: 1265, iw: 1280, overflow: false`)
- `1366×768` (`sw: 1351, iw: 1366, overflow: false`) — [14_laptop_1366x768.png](file:///D:/Lakshya/implementation_reports/phase_05a_v1/evidence/14_laptop_1366x768.png)
- `1440×900` (`sw: 1425, iw: 1440, overflow: false`) — [02_admin_dashboard_1440x900.png](file:///D:/Lakshya/implementation_reports/phase_05a_v1/evidence/02_admin_dashboard_1440x900.png)
- `1920×1080` (`sw: 1920, iw: 1920, overflow: false`)
- `2560×1440` (`sw: 2560, iw: 2560, overflow: false`)

