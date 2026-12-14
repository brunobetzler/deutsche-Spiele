document.addEventListener('DOMContentLoaded', () => {
  const rows = [...document.querySelectorAll('#adj-tbody tr')];
  window.StudyFilter.create({ rows, buttons: [...document.querySelectorAll('#adj-filters .filter-btn')],
    search: document.getElementById('adj-search'), clear: document.getElementById('adj-clear'),
    empty: document.getElementById('adj-empty'), categoryKey: 'group', buttonKey: 'group', clearCategory: 'all',
    onUpdate({ count, category }) {
      const practice = document.getElementById('emotion-practice');
      if (practice) {
        practice.hidden = category !== 'emotion';
        if (!practice.hidden) window.StudyTables?.prepare(practice);
      }
      document.getElementById('adjective-count').textContent = count + ' / ' + rows.length + ' adjective pairs';
    }
  });
});
