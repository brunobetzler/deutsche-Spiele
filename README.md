# Deutsche Spiele

German vocabulary, grouped bilingual example tables, A1/A2 lessons, exam preparation and grammar references.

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

## Lightweight lesson content

- Run `node sync-topics.cjs` after changing lesson topics. It updates homepage dropdowns and the generated `assets/data/chapter-topics.js` search index; the homepage does not fetch every chapter.
- Chapter examples and groups live in assets/data/study/, one JSON file per chapter. Run node scripts/build-study-tables.cjs after editing them, then node sync-topics.cjs. Tables are static: no quiz engine, scoring or extra data requests. Preserve de, en, term, achtung and acceptedDe.
- All A2 chapters import `assets/css/a2-lesson.css`. Bilingual conversations, reading profiles and collapsible workshops use `assets/css/study-content.css`. Use these existing classes instead of copying inline style blocks. Page-specific tables may keep genuinely local styles.
- Reusable content patterns: `conversation-lesson / conversation-turn / conversation-translation`; `reading-profile-grid / reading-profile / reading-translation`; `topic-workshop / topic-section / topic-section-body`. Use the shared navigation attributes described above for workshop shortcuts.

Validation:

```sh
node tests/content-integrity.test.cjs
node tests/study-navigation.test.cjs
node tests/study-data.test.cjs
node tests/css-optimizer.test.cjs
node tests/topic-index.test.cjs
```

The integrity baseline protects lesson wording and complete example data during refactors. For intentional content edits, review the edits first, then refresh it with `node scripts/update-content-baseline.cjs`. Do not refresh it just to silence an unexpected content mismatch.

## Lightweight defaults

Use the existing static stack and native controls; avoid adding a framework or large dependency for routine changes. Fonts come from the device, audio uses `preload="none"`, and vocabulary examples are static HTML. `study-tables.js` prepares scrollable tables when their chapter panel or disclosure is opened.

Run `node tests/performance-budget.test.cjs` and `node tests/study-tables.test.cjs` alongside the content/navigation checks. The budgets prevent external font requests, eager audio/quiz loading, chapter startup JavaScript above 40 KiB and a homepage topic index above 32 KiB.
# Owner publishing

The owner-authenticated editor backend and deployment instructions are in [admin-backend/README.md](admin-backend/README.md). Browser drafts remain recoverable; public edits require GitHub owner authentication and an explicit Publish action.

## Topic pages and migration

The live site has three destinations: Themen, Grammatik and Prüfung. The fifteen pages in `themen/` and seven pages in `grammatik/` contain the actual lessons. Every section has one primary home; secondary topic associations link to that same home. Published notes remain on the active topic page.

Assignments live in `assets/data/topic-catalog.json`. Choose a primary topic by communicative context, followed by any useful secondary topics. General rules use a grammar group. Vocabulary constructions and Achtung notes stay with their words.

The original chapter HTML and `assets/data/study/` remain internal build inputs to preserve all original material. Chapter URLs redirect to the matching new section, and the compatibility script copies matching browser drafts to stable topic unit IDs while retaining the old draft for recovery. Unmatched drafts stop navigation and offer an export. The active editor allowlist excludes chapter sources.

Install the existing build-time parser with `npm ci --prefix admin-backend --ignore-scripts` if needed; no parser runs in the browser. After intentional source edits, run `node scripts/build-study-tables.cjs` and `node sync-topics.cjs`. Synchronization builds topic pages, the homepage and direct links. It preserves each active page's published metadata and fails on unassigned content or an unresolved migrated note. Never overwrite that metadata with a source-only render.

Run `node tests/topic-pages.test.cjs`, `node tests/chapter-redirect.test.cjs` and `node tests/topic-catalog.test.cjs` alongside the standard data, integrity, navigation, table and performance checks. The migration manifest is `assets/data/topic-migration.json`.
