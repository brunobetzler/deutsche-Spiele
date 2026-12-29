// Enhance tables only when their disclosure and chapter panel are actually visible.
(() => {
  const prepared = new WeakSet();
  function prepare(root = document) {
    root.querySelectorAll('table').forEach(table => {
      if (prepared.has(table) || table.closest('details:not([open]), [hidden]')) return;
      prepared.add(table);
      let frame=table.parentElement;
      if (!frame.classList.contains('table-wrap') && !frame.classList.contains('study-table-scroll')) {
        frame=document.createElement('div');
        table.before(frame);
        frame.append(table);
      }
      frame.classList.add('study-table-scroll');
      frame.tabIndex=0;
      frame.setAttribute('role','region');
      const heading=table.querySelector('caption, th');
      frame.setAttribute('aria-label',`${heading?.textContent.trim() || 'Reference table'} — scroll to see more`);
      const firstRow=table.rows[0];
      if (!table.tHead && firstRow && [...firstRow.cells].every(cell=>cell.tagName==='TH')) firstRow.classList.add('study-column-header');
      window.StudyTableTools?.enhance(table, frame);
    });
  }
  window.StudyTables={prepare};
  document.addEventListener('DOMContentLoaded',()=>prepare());
  document.addEventListener('toggle',event=>{
    if (event.target.tagName==='DETAILS' && event.target.open) prepare(event.target);
  },true);
})();
