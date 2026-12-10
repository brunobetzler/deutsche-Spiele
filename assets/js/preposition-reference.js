document.addEventListener('DOMContentLoaded', () => {
  const root = document.querySelector('[data-reference-table]');
  const search = root.querySelector('.search-input');
  const buttons = [...root.querySelectorAll('[role="tab"]')];
  const rows = [...root.querySelectorAll('.data-row')];
  const headers = [...root.querySelectorAll('.category-banner-row')];
  const empty = root.querySelector('.empty-state');
  const accusativeExercises = document.getElementById('akkusativ-exercises');
  let category = buttons.some(b => b.dataset.filter === location.hash.slice(1)) ? location.hash.slice(1) : 'vergleich';
  function update() {
    const query = search.value.trim().toLocaleLowerCase('de');
    if (accusativeExercises) accusativeExercises.hidden = Boolean(query) || category !== 'akkusativ';
    let count = 0;
    rows.forEach(row => {
      const show = query ? `${row.textContent} ${row.dataset.search}`.toLocaleLowerCase('de').includes(query) : row.dataset.cat === category;
      row.classList.toggle('is-hidden', !show);
      if (show) count++;
    });
    headers.forEach(header => header.classList.toggle('is-hidden', !rows.some(row => row.dataset.cat === header.dataset.cat && !row.classList.contains('is-hidden'))));
    buttons.forEach(button => {
      const active = !query && button.dataset.filter === category;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
      button.setAttribute('aria-pressed', String(active));
      button.tabIndex = button.dataset.filter === category ? 0 : -1;
    });
    root.querySelectorAll('table').forEach(table => { table.hidden = ![...table.querySelectorAll('.data-row')].some(row => !row.classList.contains('is-hidden')); });
    empty.classList.toggle('is-hidden', count > 0);
  }
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      category = button.dataset.filter;
      search.value = '';
      history.replaceState(null, '', `#${category}`);
      update();
    });
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowLeft' ? -1 : 1) + buttons.length) % buttons.length;
      buttons[next].focus();
      buttons[next].click();
    });
  });
  search.addEventListener('input', update);
  document.querySelectorAll('[data-exercise-category]').forEach(link => {
    link.addEventListener('click', () => {
      category = link.dataset.exerciseCategory;
      search.value = '';
      update();
    });
  });
  root.querySelector('.clear-btn').addEventListener('click', () => { search.value = ''; update(); search.focus(); });
  window.addEventListener('hashchange', () => {
    if (buttons.some(b => b.dataset.filter === location.hash.slice(1))) { category = location.hash.slice(1); search.value = ''; update(); }
  });
  update();
});
