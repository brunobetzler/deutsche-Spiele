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

## Shared section navigation

All chapter menus and in-page shortcut bars use `assets/js/study-navigation.js` and `assets/css/study-navigation.css`. The chapter menu itself is built by `study-theme.js`. Reference tab controllers retain their own selection/filter logic.

`data-study-navigation="sticky"` creates a horizontal bar that stays at the top of its content; `sidebar` is for the responsive chapter menu; `scroll` adds horizontal scrolling to an existing tab bar without making it sticky. Put `data-navigation-scope` on the wrapper containing the sticky bar and its target sections.

Example:

```html
<div data-navigation-scope>
  <nav data-study-navigation="sticky" aria-label="Sections">
    <a href="#example-section">Beispiel</a>
  </nav>
  <details id="example-section"><summary>Beispiel</summary>…</details>
</div>
```

The shared module handles mouse-wheel scrolling, sticky offsets, opening target disclosures, and current-section markers. For dynamically inserted navigation, call `window.StudyNavigation.init(container)`; initialization is safe to repeat. Run `node tests/study-navigation.test.cjs` to check these behaviors.
