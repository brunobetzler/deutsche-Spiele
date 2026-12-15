document.addEventListener('DOMContentLoaded', () => {
  const navigation = document.querySelector('.tense-tabs');
  if (!navigation) return;
  const items = [...navigation.querySelectorAll('a[aria-controls]')].map(trigger => ({
    trigger, panel: document.getElementById(trigger.getAttribute('aria-controls'))
  })).filter(item => item.panel);
  window.StudyTabs?.create({ navigation, items });
  window.StudyNavigation?.init(navigation);
});
