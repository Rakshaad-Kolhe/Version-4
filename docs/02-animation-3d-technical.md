# Version 4 — animation, 3D and technical summary

## 1. Stack
- A static site: one HTML file, one CSS file and four ES modules. There is no build step.
- three.js r170 is vendored (`vendor/three.module.min.js`) and loaded through an import map. GSAP is not used.
- Fonts are self-hosted woff2: Bodoni Moda and Jost.
- `img/` holds still frames rendered from the same shaders. They are used for reduced motion, for browsers without WebGL and for no-JS visitors.

| File | Role |
|---|---|
| `js/microworld.js` | One full-screen fragment shader for the leaf, the cells and the microbes, plus its render target |
| `js/lab.js` | The 3D laboratory: flask, liquid, meniscus, vials, powder, bench, wall |
| `js/main.js` | Scroll orchestration, panels, labels, kingdom explorer, sheet, menu, form, the "How it's made" diagrams |
| `js/data.js` | Products, divisions, powder colours, awards, documents, contacts (the same verified dataset as V2 and V3) |

## 2. The journey (scroll-driven, sticky stage)
- `#journey` is `100svh + 560vh` tall, and its stage is `position: sticky`.
- Scroll position maps to `p ∈ [0, 4]`. It is smoothed with a 0.12 lerp per frame for inertia, and is exact when reduced motion is on.
- The text panels are faded by `p` using `data-in` and `data-out`. Shade gradients behind them strengthen only while a panel is visible.
- The chapter rail (Nature, Biology, Science, Innovation) shows progress and jumps to any chapter. A link to `#w-science` lands on the right moment of the shot.

| p | What happens |
|---|---|
| 0 → 1 | **Leaf.** `uStage` 0 → 0.62, an exponential zoom. The tilted focal plane pulls from 0.3 to −0.25 to 0. Light pulses travel through the veins: `sin(|y−midrib|·8 − x·1.4 − t·1.1)`. Pointer movement shifts the backlight. |
| 1 → 2.1 | **Dive into an areole.** Zoom continues to about 33×. Gaussian focus pulls fire at `uStage` 1.25 and 2.3. Crossfades go leaf → cells (1.1–1.45) and cells → microbes (2.15–2.45). Chloroplasts in each cell stream round at their own rate and direction. |
| 2.1 → 3.0 | **Pull-back.** The micro-world renders into a render target. The liquid in the flask samples that target in screen space, so the hand-over frame is pixel-identical: the measured mean difference is 0.01/255. The camera then flies back from inside the liquid. As it does, `uOut` shrinks the organisms to match the distance, refraction and edge darkening fade in, and the culture becomes clear broth. |
| 3.1 → 3.95 | **Bench.** The flask moves aside and the broth turns amber. The liquid level drops from 0.66 to 0.40 while six vials rise and fill with grain-textured powder, staggered. DOM labels are projected from the 3D vial positions each frame and lead into the explorer. On wide screens they replace the chapter rail at this point. |

### The hero load moment
The page has one orchestrated entrance. The leaf opens fully defocused (`uDefocus` 1 → 0 over about 2.2 s) while the hero text fades in, and the "Scroll" cue draws a single line.

## 3. Shader notes (`microworld.js`)
- **Leaf**
  - Rotated, curved midrib.
  - Secondary veins arcing off the midrib: `x − |y|·1.15 − .35·y²`.
  - Tertiary and quaternary networks from an exact border-distance Voronoi (Quilez two-pass) on domain-warped coordinates, which gives no wedge artefacts.
  - Domed areoles.
  - A defocus model that spreads and dims lines, conserving energy.
- **Cells**
  - Voronoi walls with light pooling at junctions.
  - Lens-shaped chloroplasts in a band along each wall, rotating about the cell centre (cyclosis).
  - Occasional nucleus.
- **Microbes**
  - Three parallax depth layers: far is soft, near is sharp.
  - Budding yeast ellipsoids with a vacuole.
  - Capsule-shaped rods with pili and granular cytoplasm.
  - Biconcave red blood cells with a pale centre (explorer only).
- **Framing**
  - Coordinates are normalised to the shorter side, so a phone in portrait sees the same scale of detail.
  - Backlight centre, vignette, a filmic curve and fine grain.

## 4. 3D summary (`lab.js`)

| Object | Geometry | Material |
|---|---|---|
| Flask | `LatheGeometry`, Erlenmeyer profile, 96 segments | Custom glass shader: fresnel rim plus two soft "softbox" reflections, double-sided, depth-write off |
| Liquid | Lathe up to the fill level, rebuilt only when the level changes by more than 0.004 | Samples the micro-world target in screen space with normal-based refraction. Path-length tint: culture green → clear → amber |
| Meniscus | Circle | Same target, with a highlight ring and a slow ripple |
| Vials (6) | Lathe with a rounded bottom and lip | Same glass shader, alpha-faded in |
| Powder | Lathe column with a rounded bottom and a heap top, scaled in Y to fill | 3D value-noise grain between the two sampled powder colours, front-left key light, occasional bright crystal |
| Bench | Plane | Light pool, seven soft contact shadows (flask plus vials), and a cyclorama blend into the wall colour so there is no horizon line |
| Wall | Plane | Diffuse emerald glow behind the flask, seen out of focus |

- Camera paths differ for landscape and portrait (`aspect < 0.85`).
- All custom shaders write display-space colour, so the handover is exact.
- Postprocessing was prototyped and removed. Depth of field is simulated in the shaders, which costs far less.

## 5. Kingdom explorer
- A second, small WebGL context renders the same shader into a circular field, only while it is on screen.
- `setMode` animates a microscope refocus: blur in over 0.22 s, swap the sample, blur out over 0.7 s.
- Drag pans the slide (`touch-action: pan-y`, so vertical page scroll still works on phones). Pointer position moves the light.
- The tabs follow the ARIA tab pattern: arrow keys, Home and End, roving tabindex. The panel lists divisions with powder-colour dots and products with real photo crops.
- Each product opens the full-screen sheet (a `<dialog>`), which has previous and next, keyboard arrows, and "Enquire", which pre-fills the form.

## 6. "How it's made" diagrams (scroll-linked SVG)
- **Hydrolysis:** dashed enzyme cut-lines appear, then the chain separates into four peptides.
- **Chelation:** two glycine arms draw in toward the mineral ion (stroke-dashoffset), and a dashed coordination ring appears.
- **Spray drying:** droplets fall from the nozzle, spreading and shrinking as they dry and changing to powder colour. The powder heap at the outlet grows with scroll.
- With reduced motion, every diagram shows its final state.

## 7. Performance
- Pixel ratio is capped at 1.15 on desktop and 1.25 on small screens.
- A frame-time watchdog lowers the render resolution in steps of 0.15, down to 0.55, if the 90-frame average exceeds 24 ms.
- Nothing renders while the stage or the field is off screen.
- Product photos are lazy-loaded. Posters are lazy-loaded except the first.

**Real-GPU measurement** was taken in the user's Chrome-family browser (Brave, which masks the GPU name) at 1536×782 with pixel ratio 1.15, using the WebGL scene bundled with three from a CDN:

| p | Frame time |
|---|---|
| 0 (leaf) | 16.6–16.7 ms |
| 0.7 | 16.8 ms |
| 1.4 / 1.6 (cells) | 16.5 / 16.8 ms |
| 1.9 (microbes) | 16.7 ms |
| 2.5 (inside the flask) | 16.7 ms |
| 2.9 (flask) | 16.7 ms |
| 3.6 / 3.95 (bench) | 16.5 / 16.7 ms |

That is 60 fps throughout. One first sample read 30 ms because of shader compilation; it was re-measured at 16.7 ms.

## 8. Accessibility
- Every panel is real text in the DOM.
- The canvas and fields are `aria-hidden`.
- There is a skip link and visible focus rings (gold).
- The menu makes `main` inert and closes with Escape.
- The sheet returns focus to the button that opened it.
- Form errors use `aria-invalid` plus `role=alert`.
- The vial labels become focusable only once they are visible.
- Reduced motion swaps the zooming journey for crossfading still frames.
- Without WebGL, the same still frames are used. Without JavaScript, the five worlds are stacked as panels over still frames.
