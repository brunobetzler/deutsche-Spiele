document.addEventListener('DOMContentLoaded', () => {
  const tabs = [...document.querySelectorAll('.tense-tabs [role="tab"]')];
  const select = name => {
    tabs.forEach(tab => {
      const selected = tab.id === `tab-${name}`;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
    });
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      const tense = tab.id.slice(4);
      select(tense);
      history.replaceState(null, '', `#${tense}`);
    });
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + 1) % tabs.length;
      tabs[next].focus();
      tabs[next].click();
    });
  });
  const fromHash = () => select(location.hash === '#perfekt' || location.hash.startsWith('#perfekt-') ? 'perfekt' : 'praesens');
  window.addEventListener('hashchange', fromHash);
  fromHash();
});
