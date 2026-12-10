// Load only the requested chapter's practice data, and only after an explicit start.
(() => {
  const script = document.currentScript;
  const source = script?.dataset.quizSrc;
  const base = new URL('.', script.src);
  const loaded = new Map();
  const load = url => {
    const key = String(url);
    if (loaded.has(key)) return loaded.get(key);
    const promise = new Promise((resolve,reject) => {
      const element = document.createElement('script');
      element.src = key;
      element.onload = resolve;
      element.onerror = () => { loaded.delete(key); element.remove(); reject(new Error('Script could not be loaded')); };
      document.head.append(element);
    });
    loaded.set(key,promise);
    return promise;
  };
  document.addEventListener('DOMContentLoaded', () => {
    const stage=document.querySelector('.practice-stage');
    if (!stage || !source) return;
    const launcher=document.createElement('section');
    launcher.className='quiz-launcher';
    launcher.setAttribute('aria-label','Thementests starten');
    const count=Number(script.dataset.questionCount)||0;
    launcher.innerHTML='<h2>Thementests</h2><p lang="en">'+count+' questions · Load practice when you are ready.</p><button type="button" class="btn-primary" data-start-quiz>Thementests starten · Start practice</button><p role="status" aria-live="polite" data-quiz-status></p>';
    stage.before(launcher);
    const button=launcher.querySelector('[data-start-quiz]');
    const status=launcher.querySelector('[data-quiz-status]');
    button.addEventListener('click', async () => {
      button.disabled=true;
      status.textContent='Thementests werden geladen … · Loading practice …';
      try {
        await load(new URL(source,location.href));
        await load(new URL('quiz-language-badges.js',base));
        await load(new URL('topic-tests.js',base));
        await load(new URL('quiz-engine.js',base));
        launcher.remove();
      } catch {
        status.textContent='Laden fehlgeschlagen. Bitte erneut versuchen. · Could not load practice. Please retry.';
        button.disabled=false;
      }
    });
  });
})();
