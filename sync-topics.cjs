const {writeIfChanged}=require('./scripts/lib/static-html.cjs');
const fs = require('node:fs');
const path = require('node:path');
const { extract, render, escape } = require('./assets/js/topic-groups.js');
const root = __dirname;
const chaptersDir = path.join(root, 'chapters');
const topics = {};
const chapterIndex = [];
for (const level of ['A1', 'A2', 'B1', 'B2']) {
  const levelDir = path.join(chaptersDir, level);
  for (const file of fs.readdirSync(levelDir).filter(name => /^(?:(?:A[12]|B[12])_)?KAPITEL.*\.html$/i.test(name))) {
    let html = fs.readFileSync(path.join(levelDir, file), 'utf8');
    topics[file] = extract(html);
    chapterIndex.push({ file, href: 'chapters/' + level + '/' + file, level, ...topics[file] });
    const names = topics[file].reference;
    if (!names.length) continue;
    const paragraph = `<p class="chapter-topics">${names.map(escape).join(' · ')}</p>`;
    if (/<p class="chapter-topics">[^<]*<\/p>/.test(html)) html = html.replace(/<p class="chapter-topics">[^<]*<\/p>/, () => paragraph);
    else html = html.replace(/(<span class="chapter-badge">[^<]*<\/span>)/, (_, badge) => `${badge}\n        ${paragraph}`);
    writeIfChanged(path.join(levelDir, file), html);
  }
}
const indexPath = path.join(root, 'index.html');
let index = fs.readFileSync(indexPath, 'utf8');
index = index.replace(/(<article class="chapter-tile"><a class="chapter-link" href="([^"]+)"[\s\S]*?<\/a>)([\s\S]*?)(<\/article>)/g, (all, link, href, previous, end) => {
  const file = path.basename(href);
  const groups = topics[file] || { grammar: [], reference: [] };
  if (!groups.grammar.length && !groups.reference.length) return `${link}${end}`;
  return `${link}<details class="tile-topics"><summary>Themen</summary>${render(groups)}</details>${end}`;
});
writeIfChanged(indexPath, index);
writeIfChanged(path.join(root, 'assets/data/chapter-topics.js'), 'window.CHAPTER_TOPIC_INDEX=' + JSON.stringify(chapterIndex) + ';\n');
console.log('Synchronized both topic categories for all chapters.');

// Keep the thematic view synchronized without copying lesson content.
require('./scripts/build-topic-pages.cjs');
require('./scripts/build-topic-catalog.cjs');
require('./scripts/rewrite-topic-links.cjs');
require('./scripts/sync-study-assets.cjs')();
