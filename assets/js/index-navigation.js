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
  document.querySelector('.coming-levels')?.remove();
  container.classList.add('level-panels');
  window.StudyTabs.create({ navigation, items: tabs.map((trigger,index) => ({trigger,panel:panels[index]})) });
});
