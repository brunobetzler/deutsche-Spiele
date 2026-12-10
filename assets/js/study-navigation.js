/** Shared navigation: mark a bar with data-study-navigation="sticky|sidebar|scroll".
 * Put data-navigation-scope on its content wrapper to share anchor offsets.
 * Page-specific tab selection remains the responsibility of its tab controller.
 */
(() => {
  const initialized = new WeakSet();
  const bars = new Set();
  let resizeObserver;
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
    const sidebar = [...bars].find(nav => nav.dataset.studyNavigation === 'sidebar' && nav.getBoundingClientRect().height > 0);
    const stackedHeight = sidebar && getComputedStyle(sidebar).display === 'flex' ? sidebar.getBoundingClientRect().height + 14 : 12;
    bars.forEach(nav => {
      if (nav.dataset.studyNavigation !== 'sticky') return;
      const top = nav.closest('.topic-workshop') ? stackedHeight : 8;
      nav.style.setProperty('--navigation-top', `${top}px`);
      const scope = nav.closest('[data-navigation-scope]') || nav.parentElement;
      scope.style.setProperty('--navigation-scroll-offset', `${top + (nav.getBoundingClientRect().height || 90) + 16}px`);
    });
  }
  function init(root = document) {
    const found = [...root.querySelectorAll('[data-study-navigation]')];
    if (root.matches?.('[data-study-navigation]')) found.unshift(root);
    found.forEach(nav => {
      if (initialized.has(nav)) return;
      initialized.add(nav);
      bars.add(nav);
      nav.classList.add('study-navigation');
      nav.addEventListener('wheel', event => wheel(nav, event), { passive: false });
      nav.addEventListener('click', event => {
        const link = event.target.closest('a[href^="#"]');
        if (!link || !nav.contains(link)) return;
        const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
        if (!target) return;
        // Open enclosing disclosures as well as the target itself before scrolling.
        for (let node = target; node; node = node.parentElement) {
          if (node.tagName === 'DETAILS') node.open = true;
        }
        updateOffsets();
      });
      // Scroll-position feedback is for anchor shortcuts, not controlled tablists.
      if (nav.dataset.studyNavigation === 'sticky' && 'IntersectionObserver' in window) {
        const links = [...nav.querySelectorAll('a[href^="#"]')];
        const observer = new IntersectionObserver(entries => {
          const visible = entries.filter(entry => entry.isIntersecting).sort((a,b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
          if (!visible) return;
          links.forEach(link => {
            if (link.hash === `#${visible.target.id}`) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
          });
        }, { rootMargin: '-15% 0px -65% 0px' });
        links.forEach(link => {
          const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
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
  document.addEventListener('DOMContentLoaded', () => init());
})();
