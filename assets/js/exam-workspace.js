document.addEventListener('DOMContentLoaded', () => {
  // Keep long English introductions available without pushing tasks off-screen.
  document.querySelectorAll('.exam-area > p[lang="en"]').forEach(paragraph => {
    const disclosure = document.createElement('details');
    disclosure.className = 'reading-translation exam-intro-translation';
    const summary = document.createElement('summary');
    summary.textContent = 'English instructions';
    paragraph.before(disclosure);
    disclosure.append(summary, paragraph);
  });
  const navigation = document.querySelector('.exam-navigation');
  if (!navigation) return;
  const items = [...navigation.querySelectorAll('a[href^="#"]')].map(trigger => ({ trigger, panel: document.getElementById(trigger.hash.slice(1)) }));
  if (items.some(item => !item.panel)) return;
  window.StudyTabs.create({ navigation, items, initial: Math.max(0, items.findIndex(item => item.panel.id === 'modelltests')) });
  const speakingParts = document.querySelector('[data-speaking-parts]');
  if (speakingParts) {
    const parts = [...speakingParts.querySelectorAll('a[href^="#"]')].map(trigger => ({ trigger, panel: document.getElementById(trigger.hash.slice(1)) }));
    if (parts.every(item => item.panel)) window.StudyTabs.create({ navigation: speakingParts, items: parts });
  }
  const speakingModes = document.querySelector('[data-speaking-part1-modes]');
  if (speakingModes) {
    const modes = [...speakingModes.querySelectorAll('a[href^="#"]')].map(trigger => ({ trigger, panel: document.getElementById(trigger.hash.slice(1)) }));
    if (modes.every(item => item.panel)) window.StudyTabs.create({ navigation: speakingModes, items: modes });
  }
});
