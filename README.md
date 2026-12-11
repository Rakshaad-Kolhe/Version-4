# Version 4 — "The Living World"

One continuous scroll-driven shot runs through four chapters:

1. **Nature:** a backlit leaf, with light moving through its veins.
2. **Biology:** a dive into the plant's cells, then a microscope field of yeast and bacteria.
3. **Science:** the camera pulls back and that field turns out to be a culture in an Erlenmeyer flask.
4. **Innovation:** the broth turns amber and six vials fill with the real powder colours of Chaitanya's six divisions.

After the journey comes an interactive kingdom explorer: a live microscope field beside a product list for People, Animals, Plants and Microbes. The page is set in Version 2's emerald and champagne palette with its Bodoni and Jost typography.

## Run
```bash
cd version-4 && python3 -m http.server 8084    # http://localhost:8084
```
- A local server is required because the site uses ES modules.
- The site is self-contained: three.js and the fonts are vendored.
- Product photos and the logo still load from the client's current image host.

## Files
```
index.html · css/styles.css
js/main.js        scroll orchestration, explorer, sheet, form, diagrams
js/microworld.js  leaf → cells → microbes shader
js/lab.js         flask, culture, vials and bench (three.js)
js/data.js        verified product dataset
img/              still frames rendered from the shaders (fallbacks)
docs/             creative direction, animation/3D/tech, assets, QA, screenshots
```

## Docs
| Doc | Covers |
|---|---|
| `docs/01-creative-direction.md` | Response to feedback, concept, four-world narrative, palette HEX, typography |
| `docs/02-animation-3d-technical.md` | Animation and interaction, 3D, performance, accessibility |
| `docs/03-asset-inventory.md` | Assets and their sources |
| `docs/04-qa-report.md` | Three refinement passes, browser tests, limitations |
| `docs/screenshots/` | Desktop, laptop, tablet, mobile, real-GPU and fallback captures |
