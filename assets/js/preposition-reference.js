document.addEventListener('DOMContentLoaded', () => {
  const root = document.querySelector('[data-reference-table]');
  if (!root) return;
  const search = root.querySelector('.search-input');
  const buttons = [...root.querySelectorAll('[role="tab"]')];
  const rows = [...root.querySelectorAll('.data-row')];
  const headers = [...root.querySelectorAll('.category-banner-row')];
  const empty = root.querySelector('.empty-state');
  const accusativeExercises = document.getElementById('akkusativ-exercises');
  const filter = window.StudyFilter.create({ rows, buttons, search, empty,
    clear: root.querySelector('.clear-btn'), initialCategory: buttons.some(b => b.dataset.filter === location.hash.slice(1)) ? location.hash.slice(1) : 'vergleich',
    searchAll: true, clearOnSelect: true,
    onSelect(category) { history.replaceState(null, '', '#' + category); },
    onUpdate({ category, query }) {
      if (accusativeExercises) accusativeExercises.hidden = Boolean(query) || category !== 'akkusativ';
      headers.forEach(header => header.classList.toggle('is-hidden', !rows.some(row => row.dataset.cat === header.dataset.cat && !row.classList.contains('is-hidden'))));
      buttons.forEach(button => {
        button.setAttribute('aria-selected', String(!query && button.dataset.filter === category));
        button.tabIndex = button.dataset.filter === category ? 0 : -1;
      });
      root.querySelectorAll('table').forEach(table => { table.hidden = ![...table.querySelectorAll('.data-row')].some(row => !row.classList.contains('is-hidden')); });
    }
  });
  buttons.forEach((button, index) => {
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowLeft' ? -1 : 1) + buttons.length) % buttons.length;
      buttons[next].focus();
      buttons[next].click();
    });
  });
  document.querySelectorAll('[data-exercise-category]').forEach(link => {
    link.addEventListener('click', () => {
      filter.select(link.dataset.exerciseCategory, true);
    });
  });
  window.addEventListener('hashchange', () => {
    if (buttons.some(b => b.dataset.filter === location.hash.slice(1))) { filter.select(location.hash.slice(1), true); }
  });
});
