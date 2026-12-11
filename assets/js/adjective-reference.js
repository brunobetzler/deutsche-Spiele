// Vocabulary filter accessibility; grouped examples need no answer-toggle script.
(() => {
  document.querySelectorAll('#adj-filters button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.classList.contains('active')));
  });
})();
