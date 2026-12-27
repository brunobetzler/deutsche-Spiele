const fs = require('node:fs');
const crypto = require('node:crypto');
const data = require('../assets/data/arena-a2.json');
const { replaceMarkedBlock } = require('./lib/static-html.cjs');
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const url = document => '../' + document.file;
const size = bytes => (bytes / 1024 / 1024).toFixed(1) + ' MB';
const version = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 12);
const write = (file, html) => { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== html) fs.writeFileSync(file, html); };
function documentButton(label, href, title, skill) {
  return `<div class="arena-document"><button type="button" data-arena-preview="${escape(href)}" data-title="${escape(title)}"${skill ? ` data-arena-skill="${skill}"` : ''} aria-pressed="false">${label}</button><a href="${escape(href)}" target="_blank" rel="noopener">PDF öffnen ↗</a></div>`;
}
function audioPanel(tracks, number) {
  const group = (part, label) => `<details${part === '1' ? ' open' : ''}><summary>${label}</summary><div class="arena-tracks">${tracks.filter(track => part === '4' ? track.part.startsWith('4') : track.part === part).map((track, index) => {
    const suffix = part === '1' ? 'Aufgabe ' + (index + 1) : part === '3' ? 'Aufgabe ' + (index + 11) : part === '4' ? (track.part === '4a' ? 'A' : 'B') : 'Gesamter Teil';
    const title = number ? `Test ${number} · Teil ${part} · ${suffix}` : 'Einleitung';
    return `<button type="button" class="arena-track" data-arena-track="${url(track)}" data-title="${escape(title)}" aria-pressed="false">${suffix}<small>Track ${String(track.number).padStart(2, '0')}</small></button>`;
  }).join('')}</div></details>`;
  return `<aside class="arena-audio" aria-label="Audio für Test ${number}" hidden><h3>Hören <span lang="en">· Listening</span></h3><p class="arena-now" data-arena-now aria-live="polite">Wähle einen Track. <span lang="en">Choose a track to listen.</span></p><audio controls preload="none" aria-label="Audioplayer für Test ${number}"></audio><a class="arena-audio-link" data-arena-audio-link hidden target="_blank" rel="noopener">MP3 öffnen ↗</a>${['1', '2', '3', '4'].map(part => group(part, 'Teil ' + part)).join('')}</aside>`;
}
const tests = data.tests.map(test => {
  const n = test.number, padded = String(n).padStart(2, '0');
  return `<details class="arena-test" id="test-${n}"${n === 1 ? ' open' : ''}><summary><span class="arena-number">${padded}</span><span><strong>Test ${padded}</strong><small>Lesen · Hören · Schreiben · Sprechen</small></span></summary><div class="arena-test-body" data-arena-panel><p class="arena-help">Buchseiten ${test.book.start}–${test.book.end} · ${size(test.book.bytes)} · 13 Hördateien <span lang="en">/ 13 audio tracks</span></p><div class="arena-workspace"><div><div class="arena-skills">${test.skills.map(skill => documentButton(skill.label + ' · ' + skill.labelEn, url(skill), 'Arena A2 · Test ' + n + ' · ' + skill.label, skill.key)).join('')}</div><div class="arena-documents">${documentButton('Lösungen · Answer key', url(data.documents.solutions) + '#page=' + test.solutionsPage, 'Arena A2 · Test ' + n + ' · Lösungen')}${documentButton('Transkription · Transcript', url(data.documents.transcripts) + '#page=' + test.transcriptsPage, 'Arena A2 · Test ' + n + ' · Transkription')}</div><p class="arena-help"><a href="${url(test.book)}" target="_blank" rel="noopener">Ganzer Test als PDF ↗</a> · <span lang="en">Audio is available under Hören.</span></p><p class="arena-help" lang="en">The key and transcripts open at this test’s first page in the complete companion PDF. Some key pages contain more than one test.</p><div class="arena-viewer-tools"><button type="button" data-arena-fullscreen hidden>Vollbild · Full screen</button></div><div class="arena-viewer" data-arena-viewer></div></div>${audioPanel(test.tracks, n)}</div></div></details>`;
}).join('\n');
const library = `<section class="sheet-card exam-area arena-library" id="modelltests" data-navigation-scope data-arena-library><header><div class="arena-heading"><div><span class="exam-eyebrow">ALLE VIER FERTIGKEITEN</span><h2>10 komplette Modelltests</h2><p>Arena A2 · Goethe-Zertifikat A2 „Fit in Deutsch“</p></div><span class="arena-badge" aria-hidden="true">A2</span></div><p class="arena-intro" lang="en">Choose a test and work on reading, listening, writing and speaking. Preview the tasks here, play the matching audio and check the key or transcript when you are ready. The supplied Arena A2 book follows the youth exam format.</p><div class="arena-counts"><span>10 Tests</span><span>1 Zusatztest · ohne Audio</span><span>4 Fertigkeiten</span><span>131 Hördateien</span><span>Lösungen &amp; Transkriptionen</span></div><p class="arena-help" lang="en">PDFs and audio load only when selected. Everything is hosted on this website. “PDF öffnen” is an optional full-size view in another tab.</p></header>
<nav class="arena-nav" data-study-navigation="scroll" aria-label="Modelltest wählen">${data.tests.map(test => `<a href="#test-${test.number}">Test ${String(test.number).padStart(2, '0')}</a>`).join('')}<a href="#zusatztest-11">Zusatztest 11 · CMMB</a><a href="#arena-materialien">Materialien</a></nav>
${tests}
<section class="arena-extras" id="arena-materialien"><h2>Weitere Materialien <span lang="en">· Resources</span></h2><div class="arena-extras-grid"><div data-arena-panel><div class="arena-documents">${documentButton('Einleitung &amp; Inhaltsübersicht', url(data.documents.introduction), 'Arena A2 · Einleitung')}${documentButton('Anhang · Antwortbögen &amp; Grammatik', url(data.documents.appendix), 'Arena A2 · Anhang')}${documentButton('Alle Lösungen · Complete answer key', url(data.documents.solutions), 'Arena A2 · Alle Lösungen')}${documentButton('Alle Transkriptionen · All transcripts', url(data.documents.transcripts), 'Arena A2 · Alle Transkriptionen')}</div><div class="arena-viewer-tools"><button type="button" data-arena-fullscreen hidden>Vollbild · Full screen</button></div><div class="arena-viewer" data-arena-viewer></div></div><div data-arena-panel class="arena-audio"><h3>Einleitung <span lang="en">· Introduction</span></h3><p class="arena-now" data-arena-now aria-live="polite">Track 00 · Intro</p><audio controls preload="none" aria-label="Einleitung zum Hörtraining"></audio><a class="arena-audio-link" data-arena-audio-link hidden target="_blank" rel="noopener">MP3 öffnen ↗</a><button type="button" class="arena-track" data-arena-track="${url(data.introTrack)}" data-title="Track 00 · Einleitung" aria-pressed="false">Einleitung anhören<small>Track 00</small></button><p class="arena-help" lang="en">The appendix includes the original answer sheets, assessment criteria and grammar overview. All 256 book pages are retained across the introduction, ten test PDFs and appendix.</p></div></div></section>
${require('./lib/render-cmmb-test.cjs')()}</section>`;
let page = fs.readFileSync('pruefung/a2.html', 'utf8');
page = page.replace(/<!-- arena-library:start -->[\s\S]*?<!-- arena-library:end -->\s*/g, '');
page = page.replace('Prüfungsspezifische Aufgaben werden hier ergänzt.', 'Zehn vollständige Tests mit passenden Audios findest du unter Modelltests.')
  .replace('Dedicated exam tasks will be added here.', 'The Modelltests tab contains ten complete tests with matching audio.')
  .replace('Dedicated exam reading tasks will be added here.', 'The Modelltests tab also contains ten complete reading tests.');
// Append the new source units after existing lessons to preserve saved editor IDs.
page = page.replace(/<!-- arena-tests:start -->[\s\S]*?<!-- arena-tests:end -->\s*/g, '');
page = replaceMarkedBlock(page, '<!-- arena-tests:start -->', '<!-- arena-tests:end -->', library, '</main>');
page = page.replace(/<nav[^>]*class="exam-navigation"[^>]*>[\s\S]*?<\/nav>/, navigation => navigation
  .replace(/<a href="#modelltests">[\s\S]*?<\/a>/g, '')
  .replace('</nav>', '<a href="#modelltests">Modelltests<small lang="en">10 complete tests</small></a></nav>'));
for (const [asset, kind] of [['arena-a2.css','css'], ['arena-a2.js','js']]) {
  const href = '../assets/' + kind + '/' + asset + '?v=' + version('assets/' + kind + '/' + asset);
  const tag = kind === 'css' ? `<link rel="stylesheet" href="${href}">` : `<script src="${href}" defer></script>`;
  const expression = new RegExp(kind === 'css' ? '<link[^>]+href="[^" ]*arena-a2\\.css[^" ]*"[^>]*>' : '<script[^>]+src="[^" ]*arena-a2\\.js[^" ]*"[^>]*><\\/script>');
  if (expression.test(page)) page = page.replace(expression, tag);
  else page = page.replace(kind === 'css' ? '<link rel="stylesheet" href="../assets/css/study-readability.css">' : '</head>', kind === 'css' ? tag + '\n$&' : tag + '\n</head>');
}
write('pruefung/a2.html', page);
// Keep old bookmarks usable while maintaining one actual A2 preparation page.
write('pruefung/arena-a2.html', '<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>A2 · Prüfungsvorbereitung</title><meta http-equiv="refresh" content="0;url=a2.html#modelltests"><script>location.replace("a2.html"+(location.hash||"#modelltests"));</script></head><body><a href="a2.html#modelltests">A2 · Prüfungsvorbereitung</a></body></html>\n');
for (const file of ['index.html', 'pruefung/index.html']) {
  const current = fs.readFileSync(file, 'utf8');
  const updated = current.replace(/<!-- arena-library:start -->[\s\S]*?<!-- arena-library:end -->\s*/g, '')
    .replace(/<span class="exam-status">[^<]*<\/span>/, '<span class="exam-status">10 Modelltests · 131 Hördateien · Kartenspiele</span>');
  write(file, updated);
}
require('./sync-exam-assets.cjs')();
require('node:child_process').execFileSync(process.execPath, ['scripts/sync-editor-assets.cjs']);
console.log('Merged all ten Arena tests and 131 tracks into the single A2 preparation page.');
