/** Shared navigation: mark a bar with data-study-navigation="sticky|sidebar|scroll".
 * Put data-navigation-scope on its content wrapper to share anchor offsets.
 * Page-specific tab selection remains the responsibility of its tab controller.
 */
(() => {
  const initialized = new WeakSet();
  const bars = new Set();
  let resizeObserver;
  function hashTarget(hash) {
    try { return document.getElementById(decodeURIComponent(hash.slice(1))); }
    catch { return null; }
  }
  function revealTarget(target) {
    for (let node = target; node; node = node.parentElement) {
      if (node.tagName === 'DETAILS') node.open = true;
    }
    window.StudyTableTools?.reveal(target);
    updateOffsets();
  }
  function revealHash() {
    const hash = window.location?.hash;
    if (!hash) return;
    let target;
    try { target = document.getElementById(decodeURIComponent(hash.slice(1))); } catch { return; }
    if (!target?.closest('[data-navigation-scope]')) return;
    revealTarget(target);
    target.scrollIntoView?.({ block: 'start' });
  }
  function revealLink(nav, link) {
    if (nav.scrollWidth <= nav.clientWidth) return;
    const bar = nav.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    const left = bar.left + nav.clientLeft;
    const right = left + nav.clientWidth;
    let delta = 0;
    if (item.width > nav.clientWidth || item.left < left) delta = item.left - left;
    else if (item.right > right) delta = item.right - right;
    if (Math.abs(delta) < 1) return;
    // Move only this bar: scrollIntoView can also move the document vertically.
    nav.scrollTo({ left: Math.max(0, Math.min(nav.scrollWidth - nav.clientWidth, nav.scrollLeft + delta)),
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  function wheel(nav, event) {
    if (event.ctrlKey || nav.scrollWidth <= nav.clientWidth) return;
    const scale = event.deltaMode === 1 ? 20 : event.deltaMode === 2 ? nav.clientWidth : 1;
    const delta = (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * scale;
    const max = nav.scrollWidth - nav.clientWidth;
    if ((delta > 0 && nav.scrollLeft < max - 1) || (delta < 0 && nav.scrollLeft > 1)) {
      event.preventDefault();
      nav.scrollLeft = Math.max(0, Math.min(max, nav.scrollLeft + delta));
    }
  }
  function updateOffsets() {
    // Read layout first, then write offsets: avoid alternating layout reads/writes.
    const heights = [...bars].map(nav => ({ nav, height: nav.getBoundingClientRect().height }));
    const sidebar = heights.find(item => item.nav.dataset.studyNavigation === 'sidebar' && item.height > 0);
    const stackedHeight = sidebar && getComputedStyle(sidebar.nav).display === 'flex' ? sidebar.height + 14 : 12;
    heights.forEach(({ nav, height }) => {
      if (nav.dataset.studyNavigation !== 'sticky') return;
      const top = nav.closest('.topic-workshop, [data-navigation-stacked]') ? stackedHeight : 8;
      nav.style.setProperty('--navigation-top', `${top}px`);
      const scope = nav.closest('[data-navigation-scope]') || nav.parentElement;
      scope.style.setProperty('--navigation-scroll-offset', `${top + (height || 90) + 16}px`);
    });
  }
  // Anchor shortcuts follow the document, including bars created dynamically.
  // Controlled tabs keep the order chosen by their tab controller.
  function orderShortcuts(nav) {
    if (nav.dataset.studyNavigation !== 'sticky') return;
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const items = links.map(link => {
      let target;
      try { target = document.getElementById(decodeURIComponent(link.hash.slice(1))); } catch { return null; }
      return target && link.parentElement === nav ? { link, target } : null;
    });
    if (items.length < 2 || items.some(item => !item)) return;
    const sorted = [...items].sort((a, b) => {
      const position = a.target.compareDocumentPosition?.(b.target) || 0;
      if (position & 1) return 0;
      return position & 4 ? -1 : position & 2 ? 1 : 0;
    });
    if (sorted.some((item, index) => item !== items[index])) {
      sorted.forEach(item => nav.appendChild(item.link));
    }
  }
  function init(root = document) {
    const found = [...root.querySelectorAll('[data-study-navigation]')];
    if (root.matches?.('[data-study-navigation]')) found.unshift(root);
    found.forEach(nav => {
      orderShortcuts(nav);
      if (initialized.has(nav)) return;
      initialized.add(nav);
      bars.add(nav);
      nav.classList.add('study-navigation');
      nav.addEventListener('wheel', event => wheel(nav, event), { passive: false });
      nav.addEventListener('click', event => {
        const link = event.target.closest('a[href^="#"]');
        if (!link || !nav.contains(link)) return;
        const target = hashTarget(link.hash);
        if (!target) return;
        revealTarget(target);
      });
      // Scroll-position feedback is for anchor shortcuts, not controlled tablists.
      if (nav.dataset.studyNavigation === 'sticky' && 'IntersectionObserver' in window) {
        const links = [...nav.querySelectorAll('a[href^="#"]')];
        const intersecting = new Set();
        let current;
        const observer = new IntersectionObserver(entries => {
          entries.forEach(entry => {
            if (entry.isIntersecting) intersecting.add(entry.target);
            else intersecting.delete(entry.target);
          });
          const visible = [...intersecting].sort((a,b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];
          if (!visible) return;
          const active = links.find(link => link.hash === `#${visible.id}`);
          if (!active || active === current) return;
          current = active;
          links.forEach(link => {
            if (link === active) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
          });
          revealLink(nav, active);
        }, { rootMargin: '-15% 0px -65% 0px' });
        links.forEach(link => {
          const target = hashTarget(link.hash);
          if (target) observer.observe(target);
        });
      }
      if ('ResizeObserver' in window) {
        resizeObserver ||= new ResizeObserver(updateOffsets);
        resizeObserver.observe(nav);
      }
    });
    updateOffsets();
  }
  window.StudyNavigation = { init };
  window.addEventListener('resize', updateOffsets);
  window.addEventListener('hashchange', revealHash);
  document.addEventListener('DOMContentLoaded', () => { init(); revealHash(); });
})();
