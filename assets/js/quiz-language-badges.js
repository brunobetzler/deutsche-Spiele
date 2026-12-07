(function () {
  const flags = {
    vi: '<svg viewBox="0 0 30 20" role="img" aria-hidden="true"><rect width="30" height="20" fill="#da251d"/><path d="m15 3 1.65 5.05H22l-4.3 3.1 1.65 5.05L15 13.1l-4.35 3.1 1.65-5.05L8 8.05h5.35z" fill="#ffdf00"/></svg>',
    en: '<svg viewBox="0 0 30 20" role="img" aria-hidden="true"><rect width="30" height="20" fill="#23406a"/><path d="M0 0 30 20M30 0 0 20" stroke="#fff" stroke-width="5"/><path d="M0 0 30 20M30 0 0 20" stroke="#c8102e" stroke-width="2"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="7"/><path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="3.5"/></svg>'
  };
  window.quizLanguageBadge = function (language) {
    const code = language === 'vi' ? 'vi' : 'en';
    const label = code === 'vi' ? 'Vietnamese' : 'English';
    return '<span class="quiz-language-badge" role="img" aria-label="' + label + ' language">' + flags[code] + '</span>';
  };
})();
