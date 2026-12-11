# Version 4 — "The Living World": creative direction

## 1. What the feedback asked for, and what changed

| Feedback | Version 4 response |
|---|---|
| V1 "clean, good hierarchy, interesting molecular visual — too static and conventional" | Keeps V1's clear information order (journey → ingredients → method → quality → company → contact) but makes the opening a continuous, scroll-driven shot. Nothing on the first screen is static. |
| V2 "deep emerald palette, champagne typography, sophisticated — the bowl of floating particles looks artificial" | V2's palette and Bodoni/Jost typography are kept almost unchanged. The bowl and particle mound are gone. Every 3D object is something a lab really uses: an Erlenmeyer flask, a culture, sample vials. |
| V3 "experimental and dynamic — the repetitive yellow particles feel decorative, not enough connection to products" | No particle fields and no saffron. Each motion explains something: light travels through veins, chloroplasts stream, a microscope refocuses, a culture turns out to be the liquid in a flask, the flask's level drops as the vials fill with powder (liquid → powder, which is what spray drying does). The journey ends on the six divisions' real powder colours, and every vial label opens those products. |

## 2. The concept

One unbroken camera move from the natural world to the company's products, in four chapters:

1. **Nature.** A backlit leaf, seen in macro. A vein network (midrib, secondaries, a reticulate tertiary mesh, quaternary veinlets) glows chartreuse against the dark lamina. Pulses of light travel outward through the veins. The focal plane is tilted and is pulled as you scroll, so the sharp band moves across the leaf.
2. **Biology.** The camera dives into one areole, the small patch of tissue between veins. A focus pull resolves it as plant cells: walls, a nucleus, and chloroplasts that circulate as the cytoplasm streams (cyclosis). A second focus pull opens onto a microscope field with three depths of yeast cells (some budding) and rod-shaped bacteria with pili.
3. **Science.** The camera pulls straight back. The microscope field turns out to be the liquid inside an Erlenmeyer flask on a dark emerald bench. The organisms shrink with the distance until the broth is clear. The text explains hydrolysis, chelation and spray drying, and then the lab's analytical work.
4. **Innovation.** The flask steps back and the broth turns amber, the colour of a hydrolysate. As the flask's level drops, six vials rise and fill with powder in each division's colour, sampled from the client's own product photographs. Their labels link straight into the ingredient explorer.

The **kingdom explorer** follows the journey. It is a circular microscope field that renders a live view for whichever kingdom is selected:

| Kingdom | Field shows | Link to the products |
|---|---|---|
| People | Red blood cells | Oral iron complexes |
| Animals | Yeast | Mineral-enriched and inactive feed yeasts |
| Plants | Leaf venation | Foliar sprays and fertilisers |
| Microbes | Rod-shaped bacteria | Culture-media peptones |

Switching kingdoms defocuses the field and refocuses on the new sample. Visitors can drag the slide and move the light. The product list for that kingdom sits beside the field.

## 3. Authenticity rules followed
- Every rendered image carries a visible label naming it as an illustration, "not microscopy" or "not a photograph". The label changes with each chapter, appears on the explorer field, and is repeated in the footer.
- No invented imagery of the factory or processes. "How it's made" uses simplified line diagrams and says plainly that no plant photographs have been published.
- All copy comes from the verified intelligence in `version-1/docs/01-company-intelligence.md` and the product pages. Where V4 links a product to biology, it uses only what the client states: hydrolysates are amino acids and peptides; peptones go into culture media; iron complexes are for iron deficiency; yeast products are made from yeast.
- The powder colours are the same samples taken from the client's photos that V2 used.

## 4. Palette (HEX)

| Token | HEX | Role |
|---|---|---|
| Night emerald | `#07201A` | Stage, explorer, footer background |
| Deep emerald | `#0F3D2E` | Quality band, primary buttons, headings on ivory |
| Botanical green | `#2E6B4F` | Diagram strokes, award years |
| Sage | `#A9B8A2` | Quiet accents on dark |
| Champagne | `#E6D3A8` | Display type and UI on dark, primary CTA on dark |
| Muted gold | `#B8955A` | Hairlines, seals, focus rings, progress fills |
| Warm ivory | `#F3EEE3` | Day sections (method, company, contact) |
| Linen | `#FAF6EE` | Form and sheet panels |
| Earth | `#8A6E4B` | Small labels on ivory |
| Text / muted / rule | `#22302A` / `#5C665E` / `#D6CCB8` | Body copy on ivory |

The rendered world adds its own colours, all within the emerald family. The only exceptions are the amber hydrolysate and the real powder colours.

| Rendered colour | Approx. HEX |
|---|---|
| Lamina | `#04170A`–`#1A5717` |
| Veins | `#D1ED66` → `#E6D694` |
| Culture | `#0A2619` |
| Amber hydrolysate | `#B37830` |

## 5. Typography system
- **Display:** Bodoni Moda, self-hosted variable font, with optical size fixed at `opsz 28` so the hairlines survive on screens. It is used for the hero, headings, tab names, the specimen names in the explorer, and the ledger years in italic. This is V2's champagne Bodoni, which the client praised.
- **Text and UI:** Jost, variable, at weight 380 for body text and 450–500 for UI.

| Role | Size | Line height / tracking |
|---|---|---|
| Hero title | `clamp(3rem, 7.6vw, 7.8rem)` | 0.93, tracking −0.025em |
| Section heading (h2) | `clamp(2.3rem, 4.6vw, 4.4rem)` | 1.0 |
| Journey panel heading | `clamp(2.1rem, 3.7vw, 3.6rem)` | — |
| h3 | `1.45–1.85rem` | — |
| Body | `1.0625rem` | 1.65 |
| Small text, captions | `0.84–0.92rem` | — |

- Measure is at most 62ch for body text and 44–52ch on the dark stage.
- No all-caps labels, and no single-word accents in headlines.
