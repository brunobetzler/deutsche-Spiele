/* Cached topic filtering. Search never changes canonical examples or saved editor units. */
(() => {
  const normalize = text => text.toLocaleLowerCase('de').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('ß', 'ss');
  if (typeof module !== 'undefined') module.exports = { normalize };
  if (typeof document === 'undefined') return;
  document.addEventListener('DOMContentLoaded', () => {
    const root = document.querySelector('[data-topic-document]');
    if (!root) return;
    const search = root.querySelector('[data-topic-search]');
    const level = root.querySelector('[data-topic-level]');
    const status = root.querySelector('[data-topic-status]');
    const empty = root.querySelector('[data-topic-empty]');
    const blocks = [...root.querySelectorAll('[data-lesson-level]')];
    const sections = [...root.querySelectorAll('.topic-document-section')].map(section => ({
      section, blocks: [...section.querySelectorAll('[data-lesson-level]')]
    }));
    const initial = new Map();
    let index, searching = false, frame;
    const makeIndex = () => blocks.map(block => {
      const rows = [...block.querySelectorAll('[data-study-entry]')].map(row => ({ row, text: normalize(row.textContent) }));
      const groups = [...block.querySelectorAll('.vocabulary-word-class')].map(group => ({
        group, rows: rows.filter(({ row }) => row.closest('.vocabulary-word-class') === group)
      }));
      return { block, title: normalize(block.querySelector('summary').textContent), text: normalize(block.textContent), rows, groups,
        tables: [...block.querySelectorAll('table')] };
    });
    function apply() {
      const words = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
      const wasSearching = searching;
      // Index DOM and text once, rather than walking every table on each keypress.
      index ||= makeIndex();
      if (words.length && !searching) for (const block of blocks) initial.set(block, block.open);
      searching = words.length > 0;
      let count = 0;
      for (const entry of index) {
        const { block, rows, groups, title, text } = entry;
        const titleMatch = words.every(word => title.includes(word));
        let matchingRows = 0;
        for (const item of rows) {
          const visible = !searching || words.every(word => title.includes(word) || item.text.includes(word));
          if (visible) matchingRows++;
          item.row.hidden = !visible;
          item.row.toggleAttribute('data-topic-filtered', !visible);
        }
        const textMatch = !searching || titleMatch || (rows.length ? matchingRows > 0 : words.every(word => text.includes(word)));
        const match = (!level.value || block.dataset.lessonLevel === level.value) && textMatch;
        block.hidden = !match;
        if (match) count++;
        if (searching) block.open = match;
        else if (wasSearching) block.open = initial.get(block) || false;
        for (const { group, rows: members } of groups) group.hidden = !members.some(({ row }) => !row.hidden);
        // A row may still be on a hidden pagination page from the previous query.
        // Refresh only matching tables; unenhanced/closed tables remain lazy.
        if (match) for (const table of entry.tables) window.StudyTableTools?.refresh(table,{resetSearch:true});
      }
      for (const { section, blocks: members } of sections) section.hidden = !members.some(block => !block.hidden);
      status.textContent = count + ' / ' + blocks.length + ' Lernabschnitte';
      empty.hidden = count > 0;
    }
    // Coalesce rapid typing; clear/select actions stay immediate and deterministic.
    search.addEventListener('input', () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(apply); });
    search.addEventListener('change', () => { cancelAnimationFrame(frame); apply(); });
    level.addEventListener('change', apply);
    root.querySelector('[data-topic-clear]').addEventListener('click', () => {
      cancelAnimationFrame(frame); search.value = ''; level.value = ''; apply(); search.focus();
    });
    search.addEventListener('keydown', event => {
      if (event.key === 'Escape') { cancelAnimationFrame(frame); search.value = ''; apply(); }
    });
    const levels = new Set(blocks.map(block => block.dataset.lessonLevel));
    for (const option of level.options) if (option.value && !levels.has(option.value)) option.disabled = true;
    root.addEventListener('input', event => { if (event.target.closest('[contenteditable=true]')) index = undefined; });
    document.addEventListener('study-cards-refresh', () => { index = undefined; });
    window.StudyNavigation?.init(root);
  });
})();
