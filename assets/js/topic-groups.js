(function (root) {
  const translated = {
    'Pronouns Come Early (Word Order Rule)': 'Pronomen im Satz',
    'How to Read Emails & Special Characters in German': 'E-Mail-Adressen und Sonderzeichen vorlesen',
    'When to use Wie (How) vs. Was (What)?': 'Wie vs. was',
    'Countries & Their Languages in German (Länder & Sprachen)': 'Länder & Sprachen',
    'Nuance & Usage — Angaben vs. Informationen': 'Angaben vs. Informationen',
    'Ways to say "is near / close to something" in German': 'Nähe ausdrücken',
    'Ways to say "What do you think of...?" in German': 'Nach Meinungen fragen',
    'Ways to Say "There is a lot to do" in German': 'Viel zu tun haben',
    'Ways to say "NEVER" in German': 'Nie und niemals',
    'Words and Phrases for "Here" / "Present" in German': 'Hier und anwesend',
    'Why There Is No Article (Nullartikel)': 'Der Nullartikel',
    'du-Imperative & The -e Ending Exception': 'Du-Imperativ und die Endung -e',
    'How to address coworkers, employees, sellers & cashiers in German': 'Kollegen, Mitarbeiter und Verkaufspersonal',
    'Phân biệt: die Leitung vs. der Anschluss': 'Die Leitung vs. der Anschluss'
  };
  const escape = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function extract(html) {
    const groups = { grammar: [], reference: [] };
    for (const m of html.matchAll(/<details\b[^>]*class="([^"]*)"[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>/g)) {
      const classes = m[1].split(/\s+/);
      if (!classes.some(c => ['grammar-tip', 'noticeable-tip', 'guide-details'].includes(c))) continue;
      let name = m[2].replace(/<span\b[^>]*class="topic-title-en"[^>]*>[\s\S]*?<\/span>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/^[^\p{L}]+/u, '').replace(/^(?:Medizinischer )?(?:SPICKZETTEL|Leitfaden|Wortschatz-Unterschied|ACHTUNG):\s*/i, '').trim();
      name = translated[name] || name.replace(/\s*\([^)]*\)\s*$/g, '').trim();
      const group = classes.includes('reference-details') ? groups.reference : groups.grammar;
      if (name && !group.includes(name)) group.push(name);
    }
    return groups;
  }
  function render(groups) {
    return [['grammar', 'Grammatik & Hinweise'], ['reference', 'Wortschatz & Themen']].map(([key, label]) =>
      `<section class="topic-group topic-group-${key}"><h4>${escape(label)}</h4>${groups[key].length ? `<ul class="topic-list">${groups[key].map(n => `<li>${escape(n)}</li>`).join('')}</ul>` : '<p class="topics-placeholder">Themen folgen.</p>'}</section>`
    ).join('');
  }
  const api = { extract, render, escape };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ChapterTopicGroups = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
