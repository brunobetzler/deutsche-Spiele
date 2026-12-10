/** Optional answer masking for shared native exercise disclosures. */
(() => {
  function init(root = document) {
    root.querySelectorAll('[data-study-exercise][data-hide-answers]').forEach((section, index) => {
      if (section.querySelector('.answer-toggle')) return;
      const content = section.querySelector('.exercise-content');
      if (!content) return;
      section.id ||= `study-exercise-${index}`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'answer-toggle';
      button.setAttribute('aria-controls', section.id);
      const setHidden = hidden => {
        section.classList.toggle('answers-hidden', hidden);
        button.setAttribute('aria-pressed', String(hidden));
        button.textContent = hidden ? 'Antworten zeigen · Show answers' : 'Antworten verdecken · Hide answers';
      };
      button.addEventListener('click', () => setHidden(!section.classList.contains('answers-hidden')));
      setHidden(true);
      content.prepend(button);
    });
  }
  window.StudyExercises = { init };
  document.addEventListener('DOMContentLoaded', () => init());
})();
