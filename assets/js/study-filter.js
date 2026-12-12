/** Shared row search/category filtering; page adapters own their grouping and tabs. */
(() => {
  function create(options) {
    const { rows, buttons = [], search, clear, empty, onUpdate, onSelect } = options;
    const key = options.categoryKey || 'cat', buttonKey = options.buttonKey || 'filter';
    let category = options.initialCategory || 'all';
    const show = options.show || ((node, visible) => node.classList.toggle('is-hidden', !visible));
    function update() {
      const query = (search?.value || '').trim().toLocaleLowerCase('de');
      let count = 0;
      rows.forEach(row => {
        const categories = (row.dataset[key] || '').split(/\s+/);
        const categoryMatch = category === 'all' || categories.includes(category) || (query && options.searchAll);
        const matches = !query || (row.textContent + ' ' + (row.dataset.search || '')).toLocaleLowerCase('de').includes(query);
        const visible = Boolean(categoryMatch && matches);
        show(row, visible);
        if (visible) count++;
      });
      buttons.forEach(button => {
        const active = button.dataset[buttonKey] === category && !(query && options.searchAll);
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      if (empty) show(empty, count === 0);
      onUpdate?.({ category, query, count, rows });
    }
    function select(next, clearQuery = false) {
      category = next;
      if (clearQuery && search) search.value = '';
      update();
    }
    buttons.forEach(button => button.addEventListener('click', () => {
      select(button.dataset[buttonKey] || 'all', options.clearOnSelect);
      onSelect?.(category);
    }));
    search?.addEventListener('input', update);
    clear?.addEventListener('click', () => {
      select(options.clearCategory || category, true);
      search?.focus();
    });
    update();
    return { update, select };
  }
  window.StudyFilter = { create };
})();
