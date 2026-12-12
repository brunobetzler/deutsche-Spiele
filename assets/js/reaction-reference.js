document.addEventListener('DOMContentLoaded', () => {
  const sections = [...document.querySelectorAll('details.noticeable-tip')];
  const rows = sections.flatMap(section => [...section.querySelectorAll('tbody tr')]);
  window.StudyFilter.create({ rows, buttons: [...document.querySelectorAll('.filter-btn')],
    search: document.getElementById('filterInput'), empty: document.getElementById('emptyState'),
    categoryKey: 'category', buttonKey: 'category',
    show(node, visible) { node.style.display = visible ? (node.id === 'emptyState' ? 'block' : '') : 'none'; },
    onUpdate() {
      sections.forEach(section => { section.style.display = [...section.querySelectorAll('tbody tr')].some(row => row.style.display !== 'none') ? '' : 'none'; });
    }
  });
});
