document.addEventListener('DOMContentLoaded', () => {
  const root = document.querySelector('[data-reference-table]');
  if (!root) return;
  const search = root.querySelector('.search-input');
  const clear = root.querySelector('.clear-btn');
  const buttons = [...root.querySelectorAll('.filter-btn')];
  const rows = [...root.querySelectorAll('tr.data-row')];
  const headers = [...root.querySelectorAll('tr.category-banner-row, tr.sub-rule-row')];
  const empty = root.querySelector('.empty-state');
  let category = 'all';
  const update = () => {
    const query = search.value.trim().toLocaleLowerCase('de');
    let count = 0;
    rows.forEach(row => {
      const text = `${row.textContent} ${row.dataset.search || ''}`.toLocaleLowerCase('de');
      const show = (category === 'all' || row.dataset.cat === category) && (!query || text.includes(query));
      row.classList.toggle('is-hidden', !show);
      if (show) count++;
    });
    headers.forEach(header => {
      let next = header.nextElementSibling;
      let show = false;
      while (next && !next.classList.contains('category-banner-row') && !(header.classList.contains('sub-rule-row') && next.classList.contains('sub-rule-row'))) {
        if (next.classList.contains('data-row') && !next.classList.contains('is-hidden')) show = true;
        next = next.nextElementSibling;
      }
      header.classList.toggle('is-hidden', !show);
    });
    buttons.forEach(button => {
      const active = button.dataset.filter === category;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    empty.classList.toggle('is-hidden', count !== 0);
  };
  buttons.forEach(button => button.addEventListener('click', () => {
    category = button.dataset.filter;
    update();
  }));
  search.addEventListener('input', update);
  clear.addEventListener('click', () => {
    search.value = '';
    category = 'all';
    update();
    search.focus();
  });
  update();
});
