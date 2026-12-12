document.addEventListener('DOMContentLoaded', () => {
  const rows = [...document.querySelectorAll('#adj-tbody tr')];
  window.StudyFilter.create({ rows, buttons: [...document.querySelectorAll('#adj-filters .filter-btn')],
    search: document.getElementById('adj-search'), clear: document.getElementById('adj-clear'),
    empty: document.getElementById('adj-empty'), categoryKey: 'group', buttonKey: 'group', clearCategory: 'all',
    onUpdate({ count }) {
      document.getElementById('adjective-count').textContent = count + ' / ' + rows.length + ' adjective pairs';
    }
  });
});
