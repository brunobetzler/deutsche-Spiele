/* Search is independent of the selected level and the collapsed grammar library. */
(() => {
  const normalize = value => value.toLocaleLowerCase('de').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const compileEntries = entries => entries.map(entry => ({ ...entry,
    searchText: normalize(`${entry.title} ${entry.context} ${entry.category} ${entry.aliases || ''}`)
  }));
  const searchEntries = (entries, query) => {
    const words = normalize(query).trim().split(/\s+/).filter(Boolean);
    return entries.filter(entry => words.every(word => entry.searchText.includes(word)));
  };
  if (typeof module !== 'undefined') module.exports = { normalize, compileEntries, searchEntries };
  if (typeof document === 'undefined') return;
  const aliases = {
    'satzbau.html': 'word order sentence structure Satzstellung TeKaMoLo Mittelfeld Objekt Pronomen ganz allein füttern Bruder Satzverbindungen Konjunktionen Subjunktionen Konnektoren Verbindungsadverbien Nebensätze dass weil ob wenn als obwohl deshalb trotzdem linking clauses conjunctions zu Infinitiv um zu purpose infinitive clauses',
    'komparativ_superlativ.html': 'Komparativ Superlativ Gleichheit Vergleich so wie als genauso ebenso comparison',
    'simple_german_adjectives_opposites_einfache_adjektive_gegenteile.html': 'adjectives opposites Wortschatz',
    'german_verb_conjugation_reference.html': 'Verben conjugation present perfect Präteritum Reflexive Konjunktiv II hätte wäre könnte sollte würde möchte Modalverben können müssen dürfen sollen wollen mögen',
    'kasus_adjektivendungen.html': 'Nominativ Akkusativ Dativ Genitiv cases adjective endings',
    'praepositionen.html': 'prepositions praepositionen',
    'nicht_oder_kein.html': 'Negation Verneinung',
    'vokale_lang_oder_kurz.html': 'pronunciation vowels'
  };
  const chapterEntries = () => {
    const tiles = new Map([...document.querySelectorAll('.chapter-link')].map(link => [link.getAttribute('href'), link]));
    return (window.CHAPTER_TOPIC_INDEX || []).flatMap(chapter => {
      const tile = tiles.get(chapter.href);
      const number = Number(chapter.file.match(/KAPITEL_?(\d+)/i)?.[1] || 0);
      const title = tile?.querySelector('h3')?.textContent.trim() || chapter.file;
      const context = chapter.level + ' · Kapitel ' + number + ' · ' + title;
      return [['grammar','Grammatik & Hinweise'],['reference','Wortschatz']].flatMap(([key,category]) =>
        chapter[key].map(title => ({title,context,href:chapter.href,category})));
    });
  };
  const grammarEntries = () => [...document.querySelectorAll('#grammar .reference-link')].map(link => ({
    title: link.querySelector('h3').textContent.trim(),
    context: link.querySelector('p')?.textContent.trim() || '',
    href: link.getAttribute('href'),
    category: [...link.closest('.reference-group').querySelector('.reference-group-heading h3').childNodes].map(node => node.textContent.trim()).filter(Boolean).join(' · '),
    aliases: aliases[link.getAttribute('href').split('/').pop()] || ''
  })).concat([...document.querySelectorAll('.chapter-grammar-catalog [data-catalog-item]')].map(item=>({
    title:item.querySelector('strong').textContent.trim(),context:item.dataset.level+' · '+(item.querySelector('.catalog-source')?.textContent||'Kapitel'),
    href:item.querySelector('a').getAttribute('href'),category:'Grammatik & Wortgebrauch',aliases:item.dataset.search
  })));
  const invalidate = [];
  document.querySelectorAll('.hub-search-card').forEach(card => {
    const input = card.querySelector('input');
    const clear = card.querySelector('button');
    const status = card.querySelector('[role="status"]');
    const results = card.querySelector('ul');
    const getEntries = card.dataset.searchKind === 'topics' ? chapterEntries : grammarEntries;
    let index;
    invalidate.push(() => { index = undefined; });
    const render = () => {
      const entries = index ||= compileEntries(getEntries());
      const query = input.value.trim();
      results.replaceChildren();
      results.hidden = !query;
      clear.disabled = !input.value;
      if (!query) {
        status.textContent = `${entries.length} ${card.dataset.searchKind === 'topics' ? 'Kapitelthemen' : 'Referenzen'} durchsuchbar.`;
        return;
      }
      const found = searchEntries(entries, query);
      status.textContent = found.length ? `${found.length} Treffer` : 'Keine Treffer. Versuche einen anderen Suchbegriff.';
      const fragment = document.createDocumentFragment();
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
        fragment.append(li);
      });
      results.append(fragment);
    };
    input.addEventListener('input', render);
    input.addEventListener('keydown', event => { if (event.key === 'Escape') { input.value = ''; render(); } });
    clear.addEventListener('click', () => { input.value = ''; render(); input.focus(); });
    render();
  });
  // Re-index after local edits; search result rendering is outside these sources.
  if (typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver(() => invalidate.forEach(reset => reset()));
    document.querySelectorAll('#grammar .grammar-groups, .chapters-section').forEach(source => {
      observer.observe(source, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['href'] });
    });
  }
})();
