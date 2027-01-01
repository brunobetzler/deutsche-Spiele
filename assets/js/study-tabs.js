/** Small, reusable hash-aware tab controller. Keeps existing anchors usable. */
(() => {
  function create({ navigation, items, initial = 0, scrollOnSelect = false }) {
    if (!navigation || !items.length || navigation.dataset.tabsReady) return;
    navigation.dataset.tabsReady = 'true';
    navigation.setAttribute('role', 'tablist');
    let current = -1;
    const select = index => {
      if (index === current) return;
      current = index;
      items.forEach(({ trigger, panel }, i) => {
        const active = i === index;
        trigger.setAttribute('aria-selected', String(active));
        trigger.tabIndex = active ? 0 : -1;
        trigger.classList.toggle('is-selected', active);
        panel.hidden = !active;
        if (active && panel.tagName === 'DETAILS') panel.open = true;
      });
      window.StudyTables?.prepare(items[index].panel);
      window.StudyNavigation?.init(items[index].panel);
    };
    items.forEach(({ trigger, panel }, index) => {
      trigger.id ||= `tab-${panel.id}`;
      trigger.setAttribute('role', 'tab');
      trigger.setAttribute('aria-controls', panel.id);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', trigger.id);
      trigger.addEventListener('click', event => {
        event.preventDefault();
        select(index);
        if (scrollOnSelect) panel.scrollIntoView({ block: 'start', behavior: 'instant' });
        if (location.hash !== trigger.hash) history.pushState(null, '', trigger.hash);
      });
      trigger.addEventListener('keydown', event => {
        const keys = { ArrowRight: (index + 1) % items.length, ArrowLeft: (index + items.length - 1) % items.length, Home: 0, End: items.length - 1 };
        if (event.key === ' ') { event.preventDefault(); trigger.click(); return; }
        if (!(event.key in keys)) return;
        event.preventDefault();
        items[keys[event.key]].trigger.focus();
        items[keys[event.key]].trigger.click();
      });
    });
    const route = () => {
      if (!location.hash) { select(initial); return; }
      let id; try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
      const target = document.getElementById(id);
      const index = items.findIndex(({ trigger, panel }) => trigger.hash === location.hash || target && panel.contains(target));
      if (index >= 0) select(index);
    };
    // Reveal a destination before the browser performs its default anchor scroll.
    document.addEventListener('click', event => {
      const link = event.target.closest?.('a[href^="#"]');
      if (!link || items.some(item => item.trigger === link)) return;
      let target; try { target = document.getElementById(decodeURIComponent(link.hash.slice(1))); } catch { return; }
      const index = items.findIndex(({ panel }) => target && panel.contains(target));
      if (index >= 0) select(index);
    });
    window.addEventListener('hashchange', route);
    window.addEventListener('popstate', route);
    route(); if (current < 0) select(initial);
    return { select };
  }
  window.StudyTabs = { create };
})();
