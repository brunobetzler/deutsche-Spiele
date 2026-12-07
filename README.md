# Deutsche Spiele

German vocabulary and sentence-practice games with A1 chapters, A2 lessons, and grammar references.

## Project layout

- `chapters/A1/` through `chapters/B2/` — chapter lesson pages, grouped by level
- `references/` — standalone grammar and vocabulary reference pages
- `assets/css/`, `assets/js/`, `assets/data/` — shared site files
- `index.html` — site homepage
- `sync-topics.cjs` — refreshes chapter topic headers and homepage topic lists

## Run locally

Open `index.html` with a local static web server. No build or backend is required.

## Publish with GitHub Pages

In repository Settings → Pages, select **Deploy from a branch**, branch **main**, folder **/(root)**.

## Maintain chapter topics

After changing chapter details blocks, run:

```sh
node sync-topics.cjs
```
