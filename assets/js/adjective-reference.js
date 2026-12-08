// Cover answers until the learner chooses to reveal them.
(() => {
  document.querySelectorAll('.comparison-exercises').forEach((section, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'answer-toggle';
    const listId = `comparison-answers-${index}`;
    section.id = listId;
    button.setAttribute('aria-controls', listId);
    section.classList.add('answers-hidden');
    button.setAttribute('aria-pressed', 'true');
    button.textContent = 'Antworten zeigen · Show answers';
    button.addEventListener('click', () => {
      const hidden = section.classList.toggle('answers-hidden');
      button.setAttribute('aria-pressed', String(hidden));
      button.textContent = hidden ? 'Antworten zeigen · Show answers' : 'Antworten verdecken · Hide answers';
    });
    section.querySelector('.exercise-content').prepend(button);
  });
  document.querySelectorAll('#adj-filters button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.classList.contains('active')));
  });
  const links = [...document.querySelectorAll('.adjective-jump-nav a')];
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        links.forEach(link => {
          if (link.hash === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-15% 0px -65% 0px' });
    links.forEach(link => observer.observe(document.querySelector(link.hash)));
  }
})();
