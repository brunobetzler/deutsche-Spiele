/** Topic selection uses shared tabs; section shortcuts use shared navigation. */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-study-topic-browser]').forEach(root => {
    const navigation = root.querySelector('[data-topic-tabs]');
    if (!navigation) return;
    const items = [...navigation.querySelectorAll('a[href^="#"]')].map(trigger => ({
      trigger, panel: document.getElementById(trigger.hash.slice(1))
    })).filter(item => item.panel);
    window.StudyTabs?.create({ navigation, items, scrollOnSelect: true });
    window.StudyNavigation?.init(root);
  });
});
