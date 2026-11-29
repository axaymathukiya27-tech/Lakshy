# Responsive Wireframes — Multi-Device Creative Direction

## 1. Desktop (`1920×1080`) & Ultrawide (`3440×1440`)
```
+-----------------------------------------------------------------------+
| LAKSHYA // PARALLEL REALISM    [01 Home] [02 Events] [03 Schedule]... |
+-----------------------------------------------------------------------+
|                                    |                                  |
|  EYEBROW / COORDINATE TELEMETRY    |     PERSISTENT 3D SCENESTAGE     |
|  DISPLAY HEADLINE                  |     (Adaptive Camera Framing:    |
|  Concise Editorial Lead            |      offset right on wide,       |
|  [ Primary Action >=48px ]         |      depth-parallax on pointer)  |
|                                    |                                  |
+------------------------------------+----------------------------------+
|  REALITY AXIS / SCROLL PROGRESS    |            CART / PROFILE / FAQ  |
+-----------------------------------------------------------------------+
```

## 2. Tablet Portrait (`768×1024`) & Landscape (`1024×768`)
- Top bar condenses into compact index links + Cart/Profile triggers (`>=44×44px`).
- 3D camera shifts upward (`y + 0.6`), placing editorial typography in the lower half with high-contrast scrim.

## 3. Standard Mobile (`390×844`) & Small Mobile (`320×568`)
```
+-------------------------------+
| LAKSHYA 26    [Cart] [SignIn] |  <- Top bar (>=44px targets, safe-area)
+-------------------------------+
|                               |
|   [ 3D Scene Upper Viewport ] |  <- Reduced draw calls, DPR <= 1.5
|                               |
+-------------------------------+
|  EYEBROW                      |
|  HEADLINE                     |  <- Natural vertical flow, no overlap
|  Lead Copy                    |
|  [ PRIMARY CTA >= 48px ]      |
+-------------------------------+
|  [Home] [Events] [More...]    |  <- Docked with pb-safe, NEVER covers CTA
+-------------------------------+
```

