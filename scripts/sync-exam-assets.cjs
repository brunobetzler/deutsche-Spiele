const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { writeIfChanged } = require('./lib/static-html.cjs');

function syncExamAssets() {
  const walk = directory => fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(file) : entry.name.endsWith('.html') ? [file] : [];
  });
  const assets = [['exam-preparation.css', 'css'], ['exam-layout.css', 'css'], ['exam-workspace.js', 'js']].map(([name, kind]) => ({
    name,
    kind,
    hash: crypto.createHash('sha256').update(fs.readFileSync('assets/' + kind + '/' + name)).digest('hex').slice(0, 12)
  }));
  const speaking = require('../assets/data/a2-speaking-part1.json');
  const topics = speaking.groups.flatMap(group => group.topics).length;
  const presentations = require('../assets/data/a2-speaking-part2.json').length;
  for (const file of [...walk('pruefung'), 'index.html']) {
    let html = fs.readFileSync(file, 'utf8');
    if (!html.includes('exam-workspace') && !html.includes('exam-hub-entry')) continue;
    for (const { name, kind, hash } of assets) {
      const relative = path.relative(path.dirname(file), 'assets/' + kind + '/' + name).replaceAll('\\', '/');
      const tag = kind === 'css' ? `<link rel="stylesheet" href="${relative}?v=${hash}">` : `<script src="${relative}?v=${hash}" defer></script>`;
      const expression = new RegExp(kind === 'css' ? '<link[^>]+href="[^" ]*' + name.replace('.', '\\.') + '[^" ]*"[^>]*>' : '<script[^>]+src="[^" ]*' + name.replace('.', '\\.') + '[^" ]*"[^>]*><\\/script>');
      if (expression.test(html)) html = html.replace(expression, tag);
      else if (kind === 'css') html = html.replace(/<link[^>]+href="[^" ]*study-readability\.css[^" ]*"[^>]*>/, tag + '\n$&');
    }
    html = html.replaceAll('href="a2.html#teil1-person"', 'href="a2.html#teil1-kartenspiel"').replaceAll('href="#teil1-person"', 'href="#teil1-kartenspiel"');
    html = html.replaceAll('href="pruefung/a2.html#teil1-person"', 'href="pruefung/a2.html#teil1-kartenspiel"');
    if (path.basename(file) === 'index.html') {
      html = html.replace(/<small>Teil 1 · [^<]*<\/small>/, `<small>Teil 1 · ${topics} Stichwörter · 2 Kartenspiele</small>`)
        .replace(/<small>Teil 2 · [^<]*<\/small>/, `<small>Teil 2 · ${presentations} Themen · ${presentations} Musterpräsentationen</small>`);
    }
    writeIfChanged(file, html);
  }
}
module.exports = syncExamAssets;
if (require.main === module) { syncExamAssets(); console.log('Shared exam styles, links and overview counts synchronized.'); }
