const fs = require('node:fs');

function writeIfChanged(file, content) {
  if (fs.readFileSync(file, 'utf8') === content) return false;
  fs.writeFileSync(file, content);
  return true;
}

function replaceMarkedBlock(html, start, end, content, insertionPoint) {
  const a = html.indexOf(start), b = html.indexOf(end);
  const block = start + content + end;
  if (a < 0 && b < 0) {
    const at = html.indexOf(insertionPoint);
    if (at < 0) throw Error(`Missing insertion point: ${insertionPoint}`);
    return html.slice(0, at) + block + '\n' + html.slice(at);
  }
  if (a < 0 || b < a || html.indexOf(start, a + start.length) >= 0 || html.indexOf(end, b + end.length) >= 0) {
    throw Error(`Invalid generated block: ${start}`);
  }
  return html.slice(0, a) + block + html.slice(b + end.length);
}

module.exports = { writeIfChanged, replaceMarkedBlock };
