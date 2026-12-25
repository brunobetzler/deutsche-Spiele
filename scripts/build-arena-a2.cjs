const fs = require('node:fs');
const crypto = require('node:crypto');
const data = require('../assets/data/arena-a2.json');
const { replaceMarkedBlock } = require('./lib/static-html.cjs');
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const url = document => '../' + document.file;
const size = bytes => (bytes / 1024 / 1024).toFixed(1) + ' MB';
const version = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 12);
const write = (file, html) => { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== html) fs.writeFileSync(file, html); };
function documentButton(label, href, title) {
  return `<div class="arena-document"><button type="button" data-arena-preview="${escape(href)}" data-title="${escape(title)}" aria-pressed="false">${label}</button><a href="${escape(href)}" target="_blank" rel="noopener">PDF öffnen ↗</a></div>`;
}
function audioPanel(tracks, number) {
  const group = (part, label) => `<details${part === '1' ? ' open' : ''}><summary>${label}</summary><div class="arena-tracks">${tracks.filter(track => part === '4' ? track.part.startsWith('4') : track.part === part).map((track, index) => {
    const suffix = part === '1' ? 'Aufgabe ' + (index + 1) : part === '3' ? 'Aufgabe ' + (index + 11) : part === '4' ? (track.part === '4a' ? 'A' : 'B') : 'Gesamter Teil';
    const title = number ? `Test ${number} · Teil ${part} · ${suffix}` : 'Einleitung';
    return `<button type="button" class="arena-track" data-arena-track="${url(track)}" data-title="${escape(title)}" aria-pressed="false">${suffix}<small>Track ${String(track.number).padStart(2, '0')}</small></button>`;
  }).join('')}</div></details>`;
  return `<aside class="arena-audio" aria-label="Audio für Test ${number}"><h3>Hören <span lang="en">· Listening</span></h3><p class="arena-now" data-arena-now aria-live="polite">Wähle einen Track. <span lang="en">Choose a track to listen.</span></p><audio controls preload="none" aria-label="Audioplayer für Test ${number}"></audio><a class="arena-audio-link" data-arena-audio-link hidden target="_blank" rel="noopener">MP3 öffnen ↗</a>${['1', '2', '3', '4'].map(part => group(part, 'Teil ' + part)).join('')}</aside>`;
}
const tests = data.tests.map(test => {
  const n = test.number, padded = String(n).padStart(2, '0');
  return `<details class="arena-test" id="test-${n}"${n === 1 ? ' open' : ''}><summary><span class="arena-number">${padded}</span><span><strong>Test ${padded}</strong><small>Lesen · Hören · Schreiben · Sprechen</small></span></summary><div class="arena-test-body" data-arena-panel><p class="arena-help">Buchseiten ${test.book.start}–${test.book.end} · ${size(test.book.bytes)} · 13 Hördateien <span lang="en">/ 13 audio tracks</span></p><div class="arena-workspace"><div><div class="arena-documents">${documentButton('Aufgaben · Tasks', url(test.book), 'Arena A2 · Test ' + n + ' · Aufgaben')}${documentButton('Lösungen · Answer key', url(data.documents.solutions) + '#page=' + test.solutionsPage, 'Arena A2 · Test ' + n + ' · Lösungen')}${documentButton('Transkription · Transcript', url(data.documents.transcripts) + '#page=' + test.transcriptsPage, 'Arena A2 · Test ' + n + ' · Transkription')}</div><p class="arena-help" lang="en">The key and transcripts open at this test’s first page in the complete companion PDF. Some key pages contain more than one test.</p><div class="arena-viewer" data-arena-viewer></div></div>${audioPanel(test.tracks, n)}</div></div></details>`;
}).join('\n');
const html = `<!DOCTYPE html>
<html lang="de"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Arena A2 · 10 Modelltests · Deutsche Spiele</title>
<link rel="stylesheet" href="../assets/css/study-theme.css"><link rel="stylesheet" href="../assets/css/study-content.css"><link rel="stylesheet" href="../assets/css/study-navigation.css">
<script src="../assets/js/study-editor-loader.js" defer></script><script src="../assets/js/study-theme.js" defer></script><script src="../assets/js/study-navigation.js" defer></script><script src="../assets/js/arena-a2.js?v=${version('assets/js/arena-a2.js')}" defer></script>
<link rel="stylesheet" href="../assets/css/study-editor.css"><link rel="stylesheet" href="../assets/css/exam-preparation.css"><link rel="stylesheet" href="../assets/css/exam-layout.css"><link rel="stylesheet" href="../assets/css/arena-a2.css?v=${version('assets/css/arena-a2.css')}"><link rel="stylesheet" href="../assets/css/study-readability.css">
</head><body class="study-page study-reference exam-workspace"><nav class="study-nav" aria-label="Hauptnavigation"><a class="study-brand" href="../index.html"><span>DE</span>Deutsche Spiele</a><a class="study-home" href="index.html">Prüfungsvorbereitung</a></nav>
<main class="page-container reference-sheet" data-navigation-scope data-arena-library><header class="sheet-card"><div class="arena-heading"><div><span class="exam-eyebrow">PRÜFUNGSTRAINING · A2</span><h1>Arena A2</h1><p>10 Modelltests · Goethe-Zertifikat A2 „Fit in Deutsch“</p></div><span class="arena-badge" aria-hidden="true">A2</span></div><p class="arena-intro" lang="en">Choose a test, open the tasks and listen to the matching audio. Check the answer key or transcript when you are ready. This collection follows the youth exam format in the supplied Arena A2 book.</p><div class="arena-counts"><span>10 Tests</span><span>4 Fertigkeiten</span><span>131 Hördateien</span><span>Lösungen &amp; Transkriptionen</span></div><p class="arena-help" lang="en">PDFs and audio load only when you select them. If your browser cannot show a PDF here, use “PDF öffnen”.</p><a class="exam-back-link" href="a2.html">Zum A2-Training ↗</a></header>
<nav class="arena-nav" data-study-navigation="sticky" aria-label="Arena A2 · Test wählen">${data.tests.map(test => `<a href="#test-${test.number}">Test ${String(test.number).padStart(2, '0')}</a>`).join('')}<a href="#arena-materialien">Materialien</a></nav>
${tests}
<section class="arena-extras" id="arena-materialien"><h2>Weitere Materialien <span lang="en">· Resources</span></h2><div class="arena-extras-grid"><div data-arena-panel><div class="arena-documents">${documentButton('Einleitung &amp; Inhaltsübersicht', url(data.documents.introduction), 'Arena A2 · Einleitung')}${documentButton('Anhang · Antwortbögen &amp; Grammatik', url(data.documents.appendix), 'Arena A2 · Anhang')}${documentButton('Alle Lösungen · Complete answer key', url(data.documents.solutions), 'Arena A2 · Alle Lösungen')}${documentButton('Alle Transkriptionen · All transcripts', url(data.documents.transcripts), 'Arena A2 · Alle Transkriptionen')}</div><div class="arena-viewer" data-arena-viewer></div></div><div data-arena-panel class="arena-audio"><h3>Einleitung <span lang="en">· Introduction</span></h3><p class="arena-now" data-arena-now aria-live="polite">Track 00 · Intro</p><audio controls preload="none" aria-label="Einleitung zum Hörtraining"></audio><a class="arena-audio-link" data-arena-audio-link hidden target="_blank" rel="noopener">MP3 öffnen ↗</a><button type="button" class="arena-track" data-arena-track="${url(data.introTrack)}" data-title="Track 00 · Einleitung" aria-pressed="false">Einleitung anhören<small>Track 00</small></button><p class="arena-help" lang="en">The appendix includes the original answer sheets, assessment criteria and grammar overview. All 256 book pages are retained across the introduction, ten test PDFs and appendix.</p></div></div></section>
</main></body></html>\n`;
write('pruefung/arena-a2.html', html);
const card = `<a class="arena-link-card" href="arena-a2.html"><div><strong>Arena A2 · 10 Modelltests</strong><span lang="en">Tasks, audio, answer keys &amp; transcripts · All four skills</span></div><b aria-hidden="true">↗</b></a>`;
for (const [file, at] of [['index.html', '<div class="exam-next-levels">'], ['pruefung/index.html', '<div class="exam-next-levels">'], ['pruefung/a2.html', '<nav data-study-navigation="sticky" class="exam-navigation"']]) {
  const current = fs.readFileSync(file, 'utf8');
  const entry = file === 'index.html' ? card.replace('href="arena-a2.html"', 'href="pruefung/arena-a2.html"') : card;
  write(file, replaceMarkedBlock(current, '<!-- arena-library:start -->', '<!-- arena-library:end -->', entry, at));
}
require('./sync-exam-assets.cjs')();
require('node:child_process').execFileSync(process.execPath, ['scripts/sync-editor-assets.cjs']);
console.log('Built Arena A2: ten tests, lazy document previews, all 131 audio tracks and entry links.');
