// Keep wide reference tables readable without changing their contents.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('table').forEach((table) => {
    let frame = table.parentElement;
    if (!frame.classList.contains('table-wrap')) {
      frame = document.createElement('div');
      table.before(frame);
      frame.append(table);
    }
    frame.classList.add('study-table-scroll');
    frame.tabIndex = 0;
    frame.setAttribute('role', 'region');
    const heading = table.querySelector('caption, th');
    frame.setAttribute('aria-label', `${heading?.textContent.trim() || 'Reference table'} — scroll to see more`);
    // Older chapters use a header row without a thead element.
    const firstRow = table.rows[0];
    if (!table.tHead && firstRow && [...firstRow.cells].every(cell => cell.tagName === 'TH')) {
      firstRow.classList.add('study-column-header');
    }
  });

  const initializeTopicTabs = (nav) => {
    const tabs = [...nav.querySelectorAll('[role="tab"]')];
    const panelFor = (tab) => document.getElementById(tab.getAttribute('aria-controls'));
    const initiallySelected = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true' || tab.classList.contains('is-active')) || tabs[0];
    tabs.forEach((tab) => {
      const selected = tab === initiallySelected;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      const panel = panelFor(tab);
      if (panel) panel.hidden = !selected;
    });

    const activate = (tab, focus = false) => {
      tabs.forEach((item) => {
        const selected = item === tab;
        item.classList.toggle('is-active', selected);
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        const panel = panelFor(item);
        if (panel) panel.hidden = !selected;
      });
      if (focus) tab.focus();
    };
    nav.addEventListener('click', (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (tab && tabs.includes(tab)) { event.preventDefault(); activate(tab); }
    });
    nav.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(document.activeElement);
      if (index < 0) return;
      let next;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      activate(tabs[next], true);
    });
  };

  // Build the six-panel chapter explorer when a page does not provide one.
  const chapter = document.querySelector('body.study-page.study-quiz > .container');
  if (!chapter) return;
  const chapterTitle = chapter.querySelector('.header .chapter-badge')?.textContent.trim();
  const mainHeading = chapter.querySelector('.header h1');
  if (chapterTitle && mainHeading) mainHeading.textContent = chapterTitle;
  const panels = { texte: [], wortschatz: [], grammatik: [], themen: [], uebungen: [], gespraeche: [] };
  const chapterTopics = [...chapter.querySelectorAll(':scope > .header .chapter-topics')]
    .flatMap((paragraph) => paragraph.textContent.split('·').map((topic) => topic.trim()).filter(Boolean));
  const topicLinks = { texte: [], wortschatz: [], grammatik: [], themen: [], uebungen: [], gespraeche: [] };
  const candidates = [...chapter.querySelectorAll(':scope > details.grammar-tip, :scope > details.noticeable-tip, :scope > details.guide-details, :scope > details.reference-details')];
  const detailTopics = [];
  candidates.forEach((details) => {
    const summary = details.querySelector(':scope > summary');
    if (!summary) return;
    const copy = summary.cloneNode(true);
    copy.querySelectorAll('.topic-title-en').forEach((span) => span.remove());
    const title = copy.textContent.replace(/^[^\p{L}\p{N}]+/u, '').trim();
    const explicitGroup = details.dataset.topicGroup;
    const isReference = explicitGroup ? explicitGroup === 'wortschatz' : details.classList.contains('reference-details');
    const isReading = explicitGroup ? explicitGroup === 'texte' : /Transkription|Brief|E-Mail|Nachrichten|Lesen/i.test(title) && !isReference;
    const group = explicitGroup || (isReference ? 'wortschatz' : isReading ? 'texte' : 'grammatik');
    const target = panels[group];
    target.push(details);
    if (!details.id) details.id = 'kapitel-thema-' + detailTopics.length;
    const normalizedTitle = title.toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    detailTopics.push({ details, title, group, normalizedTitle });
  });
  chapterTopics.forEach((title) => {
    const normalized = title.toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const match = detailTopics.find((item) => item.normalizedTitle === normalized);
    const group = match?.group || (/\b(?:übung|aufgabe|training)\b/i.test(title) ? 'uebungen' : 'wortschatz');
    topicLinks[group].push({ title, href: '#' + (match?.details.id || '') });
  });
  chapter.querySelectorAll(':scope > .header .chapter-topics').forEach((paragraph) => paragraph.remove());
  const referenceHeading = document.createElement('h2');
  referenceHeading.className = 'a2-reference-heading';
  referenceHeading.innerHTML = 'Themen &amp; Nachschlagen <span class="topic-title-en" lang="en">— Topics &amp; study materials</span>';
  const explorer = document.createElement('div');
  explorer.className = 'topic-explorer';
  const nav = document.createElement('nav');
  nav.className = 'topic-switcher';
  nav.setAttribute('role', 'tablist');
  nav.setAttribute('aria-label', 'Themenbereiche');
  const content = document.createElement('div');
  content.className = 'topic-content';
  const labels = [
    ['texte', 'Texte & Lesen', 'Texts & readings'],
    ['wortschatz', 'Wortschatz', 'Vocabulary'],
    ['grammatik', 'Grammatik & Hinweise', 'Grammar & notes'],
    ['themen', 'Themen', 'Topics'],
    ['uebungen', 'Übungen', 'Exercises'],
    ['gespraeche', 'Gespräche', 'Conversations']
  ];
  const firstPopulatedIndex = Math.max(0, labels.findIndex(([key]) => panels[key].length || topicLinks[key].length));
  labels.forEach(([key, german, english], index) => {
    const isInitial = index === firstPopulatedIndex;
    const id = 'themen-' + key;
    const tab = document.createElement('a');
    tab.id = 'tab-' + id;
    tab.href = '#' + id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', id);
    tab.setAttribute('aria-selected', String(isInitial));
    tab.tabIndex = isInitial ? 0 : -1;
    if (isInitial) tab.classList.add('is-active');
    tab.append(document.createTextNode(german));
    const count = document.createElement('span');
    count.className = 'topic-count';
    count.setAttribute('aria-hidden', 'true');
    const countableTopics = new Set([
      ...panels[key].map((details) => {
        const summary = details.querySelector(':scope > summary')?.cloneNode(true);
        summary?.querySelectorAll('.topic-title-en').forEach((span) => span.remove());
        return summary?.textContent.toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      }),
      ...topicLinks[key].map(({ title }) => title.toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]+/gu, ' ').trim())
    ].filter(Boolean));
    count.textContent = String(countableTopics.size);
    tab.append(count);
    nav.append(tab);
    const panel = document.createElement('section');
    panel.id = id;
    panel.className = 'topic-group-page' + (key === 'wortschatz' ? ' topic-group-vocabulary' : '');
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', 'titel-' + key);
    panel.tabIndex = 0;
    panel.hidden = !isInitial;
    const heading = document.createElement('h3');
    heading.id = 'titel-' + key;
    heading.append(document.createTextNode(german));
    const translation = document.createElement('span');
    translation.className = 'topic-title-en';
    translation.lang = 'en';
    translation.textContent = '— ' + english;
    heading.append(translation);
    panel.append(heading);
    if (topicLinks[key].length) {
      const themeList = document.createElement('ul');
      themeList.className = 'chapter-theme-links';
      topicLinks[key].forEach(({ title, href }) => {
        const item = document.createElement('li');
        if (href && href !== '#') {
          const link = document.createElement('a');
          link.href = href;
          link.textContent = title;
          item.append(link);
        } else item.textContent = title;
        themeList.append(item);
      });
      panel.append(themeList);
    }
    if (panels[key].length) panels[key].forEach((details) => panel.append(details));
    else if (!topicLinks[key].length) {
      const placeholder = document.createElement('p');
      placeholder.className = 'topics-placeholder';
      placeholder.textContent = 'Für diesen Bereich gibt es in diesem Kapitel keine eigenen Abschnitte.';
      panel.append(placeholder);
    }
    content.append(panel);
  });
  explorer.append(nav, content);
  const footer = chapter.querySelector(':scope > .page-footer');
  chapter.insertBefore(referenceHeading, footer || null);
  chapter.insertBefore(explorer, footer || null);

  initializeTopicTabs(nav);
});

// Reveal a workshop section before following its local shortcut.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.topic-section-nav a').forEach(link => {
    link.addEventListener('click', () => {
      const target = document.getElementById(link.hash.slice(1));
      if (target?.matches('details.topic-section')) target.open = true;
    });
  });
});

// Size sticky workshop navigation around the shared mobile chapter menu.
document.addEventListener('DOMContentLoaded', () => {
  const workshops = [...document.querySelectorAll('.topic-workshop')];
  if (!workshops.length) return;
  const menu = document.querySelector('.topic-switcher');
  const updateOffsets = () => {
    const menuHeight = menu && getComputedStyle(menu).display === 'flex' ? menu.getBoundingClientRect().height : 0;
    const top = menuHeight ? menuHeight + 14 : 12;
    workshops.forEach(workshop => {
      const nav = workshop.querySelector(':scope > .topic-section-nav');
      workshop.style.setProperty('--workshop-sticky-top', `${top}px`);
      workshop.style.setProperty('--workshop-scroll-offset', `${top + (nav?.getBoundingClientRect().height || 90) + 16}px`);
    });
  };
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(updateOffsets);
    if (menu) observer.observe(menu);
    workshops.forEach(workshop => observer.observe(workshop.querySelector(':scope > .topic-section-nav')));
  }
  window.addEventListener('resize', updateOffsets);
  updateOffsets();
});

// A mouse wheel moves workshop shortcuts sideways while they can still scroll.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.topic-section-nav').forEach(nav => {
    nav.addEventListener('wheel', event => {
      if (event.ctrlKey || nav.scrollWidth <= nav.clientWidth) return;
      const scale = event.deltaMode === 1 ? 20 : event.deltaMode === 2 ? nav.clientWidth : 1;
      const delta = (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * scale;
      const max = nav.scrollWidth - nav.clientWidth;
      if ((delta > 0 && nav.scrollLeft < max - 1) || (delta < 0 && nav.scrollLeft > 1)) {
        event.preventDefault();
        nav.scrollLeft = Math.max(0, Math.min(max, nav.scrollLeft + delta));
      }
    }, { passive: false });
  });
});
