# Version 4 — browser testing and QA

## Environments

| Where | What was tested |
|---|---|
| Headless Google Chrome (SwiftShader software WebGL) | The whole site. Desktop 1440×900, laptop 1280×800, tablet 820×1180 and mobile 390×844 with touch emulation. Also reduced motion, WebGL disabled and JavaScript disabled. |
| The user's own browser through Claude in Chrome (Brave, a real GPU) at 1536×782 | The complete WebGL journey (micro-world plus lab, both shaders unchanged, three r170 from a CDN), with frame timing at eight scroll positions and visual comparison. The full page could not be loaded there: the user's browser cannot reach the build sandbox and the client's domain blocks CDN scripts. |
| Not tested | Safari and Firefox, and physical phones (only emulated). |

In the sandbox the client's image host (`wlimg.com`) is blocked. Product photos and the logo therefore show their fallbacks in every screenshot (powder-coloured discs and a blank seal). They load normally on the open internet, as they did for V1–V3.

## Pass 1 — visual

| # | Issue found | Fix |
|---|---|---|
| 1 | Leaf: wedge artefacts in the vein network (F2−F1 Voronoi) | Exact border-distance Voronoi |
| 2 | Leaf: veins drawn too thick; defocused veins stayed bright | Thinner hierarchy; defocus that conserves energy (lines spread *and* dim) |
| 3 | Hero: the sharp band of the tilted focus plane sat under the headline | Focus starts at 0.3 (upper right) and pulls through the frame |
| 4 | Cells: chloroplasts read as dotted rings | Larger lens-shaped plastids in a band along the walls |
| 5 | Red blood cells drawn with a dark centre | Corrected to central pallor |
| 6 | Bench: a hard horizon line against the wall | The bench blends into the wall colour (cyclorama) |
| 7 | Amber broth looked like orange juice | Darker, more translucent amber, appearing only in the Innovation chapter |
| 8 | Innovation: vials passed through the flask, the flask was clipped, the panel overlapped the vials | Re-staged layout, staggered timing and a new camera |
| 9 | Science text overlapped the flask | Flask framed left of centre; both science panels on the right |
| 10 | Explorer tabs wrapped to two lines | Smaller desktop tabs; 2×2 grid on mobile |
| 11 | Chelation SVG paths were malformed | Redrawn |
| 12 | No-JS showed an empty full-screen frame before the hero | Stage hidden without JS; the hero panel is full height |

## Pass 2 — animation, 3D and interaction

| # | Issue found | Fix |
|---|---|---|
| 1 | Hand-over from microscope field to flask | Measured pixel-identical: mean difference 0.011/255, under 0.005 % of pixels differ by more than 10 levels |
| 2 | Microbes stayed huge as the camera pulled back | `uOut` shrinks them with the distance, then the liquid clears to broth |
| 3 | Science text arrived before the flask was visible | Pull-back starts earlier (p 2.08); panel timings re-cut |
| 4 | Vial labels collided with the chapter rail on laptops | On wide screens the rail fades out as the labels arrive |

Interaction script results, with 0 JavaScript errors:

| Check | Result |
|---|---|
| Kingdom tabs | Click, ArrowLeft, Home and End all work |
| Field caption | Updates per kingdom |
| Product sheet | Opens; ArrowRight steps to the next product |
| Sheet "Enquire" | Closes the sheet, pre-selects the product and checks CoA and MSDS |
| Form validation | Error shown and focus moved |
| Form submission | Produces a `mailto:` to mkt.cabt@chaitanyagroupindia.com with cc |
| Vial label | Visible at the end of the journey. Clicking "Feed" selects Animals, scrolls to the explorer and focuses the first feed product |
| Menu | Opens with focus on the first link; Escape closes it and hides it |

## Pass 3 — performance, responsiveness, functionality

**Real GPU:** 60 fps at every journey position (16.5–16.8 ms per frame), as detailed in `02-animation-3d-technical.md` §7.

**Software renderer:** the frame-time watchdog lowers resolution as intended. The page stays usable, but SwiftShader is not representative of real devices.

**Responsive layout:**

| Viewport | Layout |
|---|---|
| Desktop and laptop | Panels sit to the left or right of the subject |
| Tablet and mobile | Panels sit at the bottom over a stronger shade, the chapter rail moves under the bar, and the cameras switch to portrait framing (flask higher, single row of vials, alternating label rows) |
| 390 px wide | No horizontal overflow |

**Fallbacks** (screenshots in `screenshots/fallback-*`):

| Condition | Behaviour |
|---|---|
| Reduced motion | No zoom and no ticking time. The journey crossfades still frames, the diagrams show their final states and the explorer shows still images |
| No WebGL | Same still frames; explorer stills |
| No JavaScript | Five stacked panels over still frames, all content readable, the form visible (submission needs JavaScript or the listed email address) |

## Known limitations
1. **Scroll length.** The journey is about 6.6 screens long. "Go straight to the ingredients" in the hero and the top navigation let buyers skip it.
2. **Imagery is illustration.** Every image is labelled as illustration. Real factory, lab and team photography would still make the company section stronger.
3. **Hosting.** Product photos and the logo are hot-linked from the client's current CMS host. Self-host them before launch, and supply a vector logo.
4. **Browser coverage.** No Safari, Firefox or physical-device testing yet. The WebGL uses only WebGL1-level features, so wide support is expected but not verified.
