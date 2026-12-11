# Version 4 — asset inventory

| Asset | Source | Licence / status | Used for |
|---|---|---|---|
| `vendor/three.module.min.js` (r170) | three.js | MIT | All WebGL |
| `fonts/bodoni.woff2`, `bodoni-italic.woff2` | Bodoni Moda, via Fontsource (copied from V2) | SIL Open Font License | Display type |
| `fonts/jost.woff2` | Jost, via Fontsource (copied from V2) | SIL Open Font License | Text and UI |
| `img/poster-{leaf,cells,microbes,flask,bench}.jpg` | Rendered from this project's own shaders (`microworld.js`, `lab.js`) | Original work | Reduced-motion, no-WebGL and no-JS still frames |
| `img/field-{people,animals,plants,microbes}.jpg` | Rendered from `microworld.js` | Original work | Explorer field fallback |
| Product photographs (26 of 33 products) | Client's own photos on their current image host (`2.wlimg.com`) | Client-owned. **Download and self-host before launch.** | Specimen dishes, cropped to the quadrant that shows the real powder |
| Logo | Client's raster logo (`catalog.wlimg.com`) | Client-owned. A vector logo is still needed. | Header seal (cropped) |
| Powder colours (12 HEX) | Sampled from the client's product photos (V2) | Derived | Vials, dish fallbacks, division dots |
| All copy | `version-1/docs/01-company-intelligence.md` and product pages | Client facts | Text throughout |

**Not used:**
- stock photography;
- AI-generated imagery;
- photographs of a factory, laboratory or people.

None of those exist publicly for this client, and none were invented.

**Products without a usable photograph:** Protein Digest, Protein Digest NutriMin, Bacteriological Peptone (each of these site photos shows stock imagery with no product in it) and Protein Digest Mineral Proteinate (no photo at all). These four show a powder-coloured disc instead, and the product sheet says no photograph has been published.

**Removed from the vendor folder during the build:** GSAP, ScrollTrigger and the three.js postprocessing modules. They were not used.
