/** Search and paging for long reference tables, preserving row groups and notes. */
(() => {
  const ready = new WeakSet();
  const controllers = new WeakMap();
  const refreshers = new WeakMap();
  const norm = s => s.toLocaleLowerCase('de').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
  const isHeader = row => row.classList.contains('category-banner-row') || row.classList.contains('sub-rule-row');
  function groupRows(rows) {
    const groups = []; let category = null, sub = null;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (row.classList.contains('study-column-header')) continue;
      if (row.classList.contains('category-banner-row')) { category = row; sub = null; continue; }
      if (row.classList.contains('sub-rule-row')) { sub = row; continue; }
      if (row.cells.length === 1 && row.cells[0].colSpan > 1 && groups.length) { groups.at(-1).rows.push(row); continue; }
      if (sub && groups.at(-1)?.headers.includes(sub)) { groups.at(-1).rows.push(row); continue; }
      const unit = { rows: [row], headers: [category, sub].filter(Boolean) };
      let until = i + Math.max(1, ...[...row.cells].map(c => c.rowSpan || 1));
      while (i + 1 < Math.min(until, rows.length) && !isHeader(rows[i + 1])) {
        i++; unit.rows.push(rows[i]);
        until = Math.max(until, i + Math.max(1, ...[...rows[i].cells].map(c => c.rowSpan || 1)));
      }
      groups.push(unit);
    }
    return groups;
  }
  const available = row => !row.hidden && !row.classList.contains('is-hidden') && row.style.display !== 'none';
  function matching(groups, query) {
    const words = norm(query).trim().split(/\s+/).filter(Boolean);
    return groups.filter(g => {
      if (!g.rows.some(available)) return false;
      if (!words.length) return true;
      const text = norm([...g.headers, ...g.rows].map(r => r.textContent).join(' '));
      return words.every(word => text.includes(word));
    });
  }
  const slicePage = (groups, page, size) => groups.slice((page - 1) * size, page * size);
  function enhance(table, frame) {
    if (ready.has(table) || table.parentElement.closest('table')) return;
    let rows = [...table.tBodies].flatMap(b => [...b.rows]);
    let groups = groupRows(rows);
    if (groups.length < 12 || table.hasAttribute('data-no-pagination')) return;
    ready.add(table);
    const size = table.querySelector('.sub-rule-row') ? 5 : 10;
    const scope = table.closest('[data-reference-table], .table-card');
    const existing = scope?.querySelector('.search-input, #adj-search');
    const controls = document.createElement('div'); controls.className = 'study-table-controls';
    let search = existing;
    if (!search) {
      const label = document.createElement('label'); label.textContent = 'Suchen · Search this table';
      search = document.createElement('input'); search.type = 'search'; search.placeholder = 'Deutsch / English…';
      label.append(search); controls.append(label);
      const clear = document.createElement('button'); clear.type = 'button'; clear.textContent = 'Clear';
      clear.addEventListener('click', () => { search.value = ''; page = 1; render(); search.focus(); }); controls.append(clear);
    }
    const status = document.createElement('span'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); controls.append(status);
    const pages = document.createElement('nav'); pages.className = 'study-table-pages'; pages.setAttribute('aria-label', 'Tabellenseiten · Table pages');
    frame.before(controls); frame.after(pages);
    let page = 1;
    function render() {
      rows = [...table.tBodies].flatMap(b => [...b.rows]);
      groups = groupRows(rows);
      const matches = matching(groups, search.value), count = Math.max(1, Math.ceil(matches.length / size));
      page = Math.min(page, count);
      const shown = new Set(slicePage(matches, page, size).flatMap(g => [...g.headers, ...g.rows]));
      rows.forEach(row => { if (!row.classList.contains('study-column-header')) row.toggleAttribute('data-study-page-hidden', !shown.has(row)); });
      status.textContent = matches.length ? matches.length + ' Einträge · entries — ' + page + ' / ' + count : 'Keine Treffer · No matches';
      pages.replaceChildren(); pages.hidden = count < 2;
      function button(label, target, active = false) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.disabled = target < 1 || target > count;
        b.setAttribute('aria-label', 'Page ' + target); if (active) b.setAttribute('aria-current', 'page');
        b.addEventListener('click', () => { page = target; render(); frame.scrollTop = 0; controls.scrollIntoView({ block: 'nearest', behavior: 'instant' }); pages.querySelector('[aria-current]')?.focus({ preventScroll: true }); }); pages.append(b);
      }
      button('‹', page - 1);
      let previous = 0;
      for (let n = 1; n <= count; n++) if (n === 1 || n === count || Math.abs(n - page) <= 2) {
        if (previous && n - previous > 1) { const dots = document.createElement('span'); dots.textContent = '…'; pages.append(dots); }
        button(String(n), n, n === page); previous = n;
      }
      button('›', page + 1);
    }
    search.addEventListener('input', () => { page = 1; render(); });
    if (existing) {
      new MutationObserver(() => { page = 1; render(); }).observe(table, { subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
      scope.querySelector('.clear-btn, #adj-clear')?.addEventListener('click', () => { page = 1; render(); });
    }
    controllers.set(table, target => {
      const unit = groups.find(g => [...g.headers, ...g.rows].some(row => row === target || row.contains(target)));
      if (!unit) return;
      let matches = matching(groups, search.value);
      if (!matches.includes(unit)) {
        if (existing) scope.querySelector('.clear-btn, #adj-clear')?.click();
        search.value = ''; search.dispatchEvent(new Event('input', { bubbles: true }));
        matches = matching(groups, search.value);
      }
      const index = matches.indexOf(unit);
      if (index >= 0) { page = Math.floor(index / size) + 1; render(); }
    });
    refreshers.set(table, options => {
      // A page-level topic search takes precedence over a previous table query.
      if (options?.resetSearch && !existing) { search.value = ''; page = 1; }
      render();
    });
    render();
    revealHash();
  }
  function reveal(target) {
    const table = target.closest?.('table');
    if (table) controllers.get(table)?.(target);
  }
  function revealHash() {
    let id; try { id = decodeURIComponent(window.location?.hash?.slice(1) || ''); } catch { return; }
    const target = id && document.getElementById(id); if (target) reveal(target);
  }
  if (typeof module !== 'undefined') module.exports = { groupRows, matching, slicePage };
  if (typeof window !== 'undefined') { window.StudyTableTools = { enhance, reveal, refresh(table,options){refreshers.get(table)?.(options);} }; window.addEventListener('hashchange', revealHash); }
})();
