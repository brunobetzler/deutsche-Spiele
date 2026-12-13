/* Search is independent of the selected level and the collapsed grammar library. */
(() => {
  const normalize = value => value.toLocaleLowerCase('de').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const matches = (text, query) => normalize(query).trim().split(/\s+/).every(word => normalize(text).includes(word));
  const aliases = {
    'satzbau.html': 'word order sentence structure Satzstellung TeKaMoLo Mittelfeld Objekt Pronomen ganz allein füttern Bruder Satzverbindungen Konjunktionen Subjunktionen Konnektoren Verbindungsadverbien Nebensätze dass weil ob wenn als obwohl deshalb trotzdem linking clauses conjunctions zu Infinitiv um zu purpose infinitive clauses',
    'komparativ_superlativ.html': 'Komparativ Superlativ Gleichheit Vergleich so wie als genauso ebenso comparison',
    'simple_german_adjectives_opposites_einfache_adjektive_gegenteile.html': 'adjectives opposites Wortschatz',
    'german_verb_conjugation_reference.html': 'Verben conjugation present perfect',
    'kasus_adjektivendungen.html': 'Nominativ Akkusativ Dativ Genitiv cases adjective endings',
    'praepositionen.html': 'prepositions praepositionen',
    'nicht_oder_kein.html': 'Negation Verneinung',
    'vokale_lang_oder_kurz.html': 'pronunciation vowels'
  };
  const chapterEntries = () => (window.CHAPTER_TOPIC_INDEX || []).flatMap(chapter => {
    const tile = [...document.querySelectorAll('.chapter-link')].find(link => link.getAttribute('href') === chapter.href);
    const number = Number(chapter.file.match(/KAPITEL_?(\d+)/i)?.[1] || 0);
    const title = tile?.querySelector('h3')?.textContent.trim() || chapter.file;
    const context = chapter.level + ' · Kapitel ' + number + ' · ' + title;
    return [['grammar','Grammatik & Hinweise'],['reference','Wortschatz']].flatMap(([key,category]) =>
      chapter[key].map(title => ({title,context,href:chapter.href,category})));
  });
  const grammarEntries = () => [...document.querySelectorAll('#grammar .reference-link')].map(link => ({
    title: link.querySelector('h3').textContent.trim(),
    context: link.querySelector('p')?.textContent.trim() || '',
    href: link.getAttribute('href'),
    category: [...link.closest('.reference-group').querySelector('.reference-group-heading h3').childNodes].map(node => node.textContent.trim()).filter(Boolean).join(' · '),
    aliases: aliases[link.getAttribute('href').split('/').pop()] || ''
  }));
  const updates = [];
  document.querySelectorAll('.hub-search-card').forEach(card => {
    const input = card.querySelector('input');
    const clear = card.querySelector('button');
    const status = card.querySelector('[role="status"]');
    const results = card.querySelector('ul');
    const getEntries = card.dataset.searchKind === 'topics' ? chapterEntries : grammarEntries;
    const render = () => {
      const entries = getEntries();
      const query = input.value.trim();
      results.replaceChildren();
      results.hidden = !query;
      clear.disabled = !input.value;
      if (!query) {
        status.textContent = `${entries.length} ${card.dataset.searchKind === 'topics' ? 'Kapitelthemen' : 'Referenzen'} durchsuchbar.`;
        return;
      }
      const found = entries.filter(entry => matches(`${entry.title} ${entry.context} ${entry.category} ${entry.aliases || ''}`, query));
      status.textContent = found.length ? `${found.length} Treffer` : 'Keine Treffer. Versuche einen anderen Suchbegriff.';
      found.forEach(entry => {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = entry.href;
        const title = document.createElement('strong');
        title.textContent = entry.title;
        const context = document.createElement('span');
        context.textContent = entry.context;
        const category = document.createElement('small');
        category.textContent = entry.category;
        link.append(title, context, category);
        li.append(link);
        results.append(li);
      });
    };
    input.addEventListener('input', render);
    input.addEventListener('keydown', event => { if (event.key === 'Escape') { input.value = ''; render(); } });
    clear.addEventListener('click', () => { input.value = ''; render(); input.focus(); });
    updates.push(render);
    render();
  });
})();
