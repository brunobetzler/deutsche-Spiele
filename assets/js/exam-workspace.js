document.addEventListener('DOMContentLoaded', () => {
  const navigation = document.querySelector('.exam-navigation');
  if (!navigation) return;
  const items = [...navigation.querySelectorAll('a[href^="#"]')].map(trigger => ({ trigger, panel: document.getElementById(trigger.hash.slice(1)) }));
  if (items.some(item => !item.panel)) return;
  window.StudyTabs.create({ navigation, items, initial: items.findIndex(item => item.panel.id === 'sprechen') });
  const speakingModes = document.querySelector('[data-speaking-part1-modes]');
  if (speakingModes) {
    const modes = [...speakingModes.querySelectorAll('a[href^="#"]')].map(trigger => ({ trigger, panel: document.getElementById(trigger.hash.slice(1)) }));
    if (modes.every(item => item.panel)) window.StudyTabs.create({ navigation: speakingModes, items: modes });
  }
});
