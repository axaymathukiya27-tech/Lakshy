# 06 — Complete Asset Inventory

## 1. Static Assets (`lakshya/client` & `lakshya-admin/client`)

| Asset Path | Format | Size | Current Usage | Theme | Classification | Optimization / Notes |
|---|---|---|---|---|---|---|
| `lakshya/client/public/principal.jpg` | `.jpg` | **3,019,149 B (2.88 MB)** | `About.jsx` / Legacy section | Heritage | **REQUIRES OPTIMIZATION** | Huge unoptimized JPEG; convert to WebP/AVIF & resize |
| `lakshya/client/public/logo.png` | `.png` | **2,237,665 B (2.13 MB)** | Brand / Hero / Intro | Previous / Brand | **REQUIRES OPTIMIZATION** | 2.1 MB PNG; convert to WebP/SVG or compressed PNG |
| `lakshya/client/src/assets/ldce/ldce2.jpg` | `.jpg` | **623,944 B (609 KB)** | `About.jsx` campus showcase | Heritage | **REQUIRES OPTIMIZATION** | Convert to WebP + responsive `srcset` |
| `lakshya/client/public/razorpay-icon.png` | `.png` | **532,147 B (520 KB)** | `PaymentMethodsModal.jsx` / Checkout | Functional | **REQUIRES OPTIMIZATION** | 520 KB for a small payment icon; compress to <20 KB WebP/SVG |
| `lakshya/client/src/assets/ldce/ldce3.jpg` | `.jpg` | **452,698 B (442 KB)** | `About.jsx` campus showcase | Heritage | **REQUIRES OPTIMIZATION** | Convert to WebP |
| `lakshya/client/src/assets/ldce/ldce1.jpg` | `.jpg` | **270,082 B (264 KB)** | `About.jsx` campus showcase | Heritage | **REQUIRES OPTIMIZATION** | Convert to WebP |
| `lakshya/client/public/Logo_Spinoto-06.jpg.jpeg` | `.jpeg` | 109,625 B (107 KB) | `Sponsorship.jsx` | Sponsor | **REUSABLE** | Convert to WebP |
| `lakshya-admin/client/public/fonts/Sephora & Hayden.ttf` | `.ttf` | 88,608 B (86 KB) | Certificate generation (`Certificates.jsx`) | Functional | **REUSABLE** | Keep for certificate PDF rendering; verify license |
| `lakshya/client/public/connplex.jpeg` | `.jpeg` | 64,316 B (63 KB) | `Sponsorship.jsx` | Sponsor | **REUSABLE** | Sponsor logo |
| `lakshya/client/public/Indian_Red_Cross_Society_Logo.png` | `.png` | 63,658 B (62 KB) | `Sponsorship.jsx` | Sponsor | **REUSABLE** | Sponsor/partner logo |
| `lakshya/client/public/gters.png` | `.png` | 62,273 B (61 KB) | `Sponsorship.jsx` | Sponsor | **REUSABLE** | Sponsor logo |
| `lakshya/client/public/dosepacker.png` | `.png` | 45,374 B (44 KB) | `Sponsorship.jsx` | Sponsor | **REUSABLE** | Sponsor logo |
| `lakshya/client/public/cyfuture.png` | `.png` | 45,325 B (44 KB) | `Sponsorship.jsx` | Sponsor | **REUSABLE** | Sponsor logo |
| `lakshya/client/public/mail-head.png` | `.png` | 43,987 B (43 KB) | Email header / branding | Brand | **POTENTIAL REPLACEMENT** | Check if tied to previous theme |
| `lakshya-admin/client/public/mail-head.png` | `.png` | 43,987 B (43 KB) | Admin bulk email header | Brand | **POTENTIAL REPLACEMENT** | Duplicate of public `mail-head.png` |
| `lakshya/client/public/image.png` | `.png` | 41,032 B (40 KB) | Unclear generic filename | Unknown | **UNUSED — REQUIRES VERIFICATION** | Verify references before keeping/removing |
| `lakshya/client/public/laa_logo.png` | `.png` | 33,828 B (33 KB) | `AlumniPage.jsx` (LDCE Alumni Assoc.) | Functional | **REUSABLE** | Institutional logo |
| `lakshya/client/public/unstop.png` | `.png` | 19,945 B (19 KB) | `Sponsorship.jsx` / Hackathon | Sponsor | **REUSABLE** | Platform partner logo |
| `lakshya/client/public/XDUCE - DEV IT - LIGHT - TRANSPERENT 2.png` | `.png` | 17,605 B (17 KB) | `Sponsorship.jsx` | Sponsor | **REUSABLE** | Sponsor logo |
| `lakshya/client/public/favicon.ico` | `.ico` | 15,406 B (15 KB) | `index.html` | Brand | **POTENTIAL REPLACEMENT** | Update for Parallel Realism if festival mark changes |
| `lakshya/client/public/aeon.jpeg` | `.jpeg` | 11,881 B (12 KB) | `Sponsorship.jsx` | Sponsor | **REUSABLE** | Sponsor logo |
| `lakshya/client/public/mandala.svg` | `.svg` | 6,953 B (7 KB) | Heritage motif | Heritage | **PREVIOUS THEME SPECIFIC** | Replace with Parallel Realism visual motifs |
| `lakshya/client/public/devfolio.png` | `.png` | 5,520 B (5 KB) | `Sponsorship.jsx` / Hackathon | Sponsor | **REUSABLE** | Platform partner logo |
| `lakshya/client/public/lakshyalogo.ico` | `.ico` | 4,286 B (4 KB) | Legacy icon | Previous | **UNUSED — REQUIRES VERIFICATION** | Duplicate favicon |
| `lakshya/client/public/vite.svg` | `.svg` | 1,497 B (1.5 KB) | Default Vite template | Template | **UNUSED — REQUIRES VERIFICATION** | Unused starter asset |

## 2. Missing Asset Categories
- **3D Models (`.glb`/`.gltf`):** None present.
- **Videos / Audio:** None present.
- **Icon Library:** `lucide-react` (`^0.344.0`) in public client; `react-icons` (`^5.2.1`) in admin client.

