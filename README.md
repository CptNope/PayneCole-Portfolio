# American Farmhouse: an interactive architectural visualization study

A single-page site: fourteen stills, four 360° rooms and the exact workflow behind them.
The house is Jay Osborne's open-source *American Farmhouse* plan set, rebuilt in 3ds Max and rendered in V-Ray.

## Hosting on GitHub Pages

1. Merge this branch into `main` (or keep it on its own branch).
2. In the repository: **Settings → Pages → Build and deployment → Deploy from a branch**.
3. Pick the branch and the `/ (root)` folder, then save.

The page is plain HTML, CSS and JavaScript with no build step. `.nojekyll` tells Pages to serve the files as they are.

## What is in here

| Path | What it holds |
| --- | --- |
| `index.html` | The page |
| `assets/site.css`, `assets/site.js` | Layout and behaviour |
| `assets/pano.js` | The 360° viewer: plain WebGL, no libraries |
| `assets/renders/` | Stills at 800, 1600 and 2880 pixels wide; the hero at up to 3840 |
| `assets/pano/` | Four 360° renders at 6000 × 3000, with 4096 × 2048 copies for phones |
| `assets/plans/` | Excerpts from the plan set |
| `assets/props/` | Concept images of the generated props |
| `assets/models/` | The nine generated props as GLB, reduced for the web |
| `assets/props3d.js` | The orbit viewer, bundled from `src/props3d.js` with three.js (MIT) |
| `workflows/` | The two ComfyUI workflow files, the negative prompt and all nine prompts |

The only 3D files published here are the nine AI-generated props. No library models and no scene file are included.

## Credits and licences

- **Plans:** *American Farmhouse: A Design* (extended edition, 25 December 2021) by Jay Osborne, <https://www.freefarmhouse.com/>, licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The drawing excerpts in `assets/plans/` are his.
- **Renders:** adaptations of that design, shared under CC BY-SA 4.0 as the plan licence asks.
- **Software:** Autodesk 3ds Max 2027 and Chaos V-Ray 7 (evaluation licences), ComfyUI, Python with OpenCV and PyMuPDF.
- **Library models:** Chaos Cosmos, used in the renders only.
- **Dusk sky:** "Qwantani Dusk 2 (Pure Sky)" from Poly Haven, CC0.
- **Generated props:** MOSS-Image for concept images, Microsoft TRELLIS.2 for image-to-3D, both run locally in ComfyUI.
- **Made by:** Jeremy Anderson: workflow design, 3D implementation, interactive web development, and AI-assisted scripting with Claude (Anthropic), which wrote and ran the 3ds Max scripts under his direction. An earlier draft scene was started with ChatGPT.
- **Fonts:** Zodiak (Fontshare) and Hanken Grotesk (Google Fonts), loaded from their own servers.
