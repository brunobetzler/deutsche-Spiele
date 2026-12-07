// Open the reference library when following a Grammar shortcut or return link.
document.addEventListener('DOMContentLoaded', () => {
  const library = document.getElementById('grammar');
  const openFromHash = () => {
    if (library && location.hash === '#grammar') library.open = true;
  };
  document.querySelectorAll('a[href="#grammar"]').forEach(link => {
    link.addEventListener('click', () => { if (library) library.open = true; });
  });
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  const navigation = document.querySelector('.level-navigation');
  const tabs = [...document.querySelectorAll('.level-navigation .level-link')];
  const panels = tabs.map(tab => document.querySelector(tab.getAttribute('href')));
  const container = document.querySelector('.dashboard-columns');
  if (!navigation || !container || panels.some(panel => !panel)) return;
  panels.forEach(panel => container.append(panel));
  document.querySelector('.future-levels')?.remove();
  container.classList.add('level-panels');
  navigation.setAttribute('role', 'tablist');
  navigation.setAttribute('aria-label', 'Sprachniveau');
  let active = 'a1';
  const selectLevel = id => {
    if (!panels.some(panel => panel.id === id)) return;
    active = id;
    tabs.forEach((tab, index) => {
      const selected = panels[index].id === id;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      tab.classList.toggle('level-current', selected);
      panels[index].hidden = !selected;
    });
  };
  tabs.forEach((tab, index) => {
    tab.id = `level-tab-${panels[index].id}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[index].id);
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].setAttribute('aria-labelledby', tab.id);
    panels[index].tabIndex = 0;
    tab.addEventListener('click', event => {
      event.preventDefault();
      selectLevel(panels[index].id);
      if (location.hash !== tab.hash) history.pushState(null, '', tab.hash);
    });
    tab.addEventListener('keydown', event => {
      if (event.key === ' ') {
        event.preventDefault();
        tab.click();
        return;
      }
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
  });
  // Header shortcuts reveal their target before the browser scrolls to it.
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    if (tabs.includes(link)) return;
    link.addEventListener('click', () => selectLevel(link.hash.slice(1)));
  });
  const selectFromHash = () => selectLevel(location.hash.slice(1) || 'a1');
  window.addEventListener('hashchange', selectFromHash);
  window.addEventListener('popstate', selectFromHash);
  selectLevel(active);
  selectFromHash();
});
