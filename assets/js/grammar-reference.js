document.addEventListener('DOMContentLoaded', () => {
  const root = document.querySelector('[data-reference-table]');
  if (!root) return;
  const search = root.querySelector('.search-input');
  const clear = root.querySelector('.clear-btn');
  const buttons = [...root.querySelectorAll('.filter-btn')];
  const rows = [...root.querySelectorAll('tr.data-row')];
  const headers = [...root.querySelectorAll('tr.category-banner-row, tr.sub-rule-row')];
  const empty = root.querySelector('.empty-state');
  window.StudyFilter.create({ rows, buttons, search, clear, empty, clearCategory: 'all',
    onUpdate() {
      headers.forEach(header => {
        let next = header.nextElementSibling, visible = false;
        while (next && !next.classList.contains('category-banner-row') && !(header.classList.contains('sub-rule-row') && next.classList.contains('sub-rule-row'))) {
          if (next.classList.contains('data-row') && !next.classList.contains('is-hidden')) visible = true;
          next = next.nextElementSibling;
        }
        header.classList.toggle('is-hidden', !visible);
      });
    }
  });
});
