// Vocabulary filter accessibility; static exercise behavior lives in study-exercises.js.
(() => {
  document.querySelectorAll('#adj-filters button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.classList.contains('active')));
  });
})();
