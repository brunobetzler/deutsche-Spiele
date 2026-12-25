/* Keyword cards reuse the existing solved examples; no extra data request. */
(() => {
  function shuffle(items, random = Math.random) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  function createDeck(size, random = Math.random) {
    let remaining;
    const reset = () => { remaining = Array.from({ length: size }, (_, i) => i); };
    reset();
    return {
      reset,
      get remaining() { return remaining.length; },
      take(index) {
        const at = remaining.indexOf(index);
        if (at !== -1) remaining.splice(at, 1);
        return index;
      },
      draw() {
        if (!remaining.length) return null;
        return this.take(remaining[Math.floor(random() * remaining.length)]);
      }
    };
  }
  function createDealDeck(size, random = Math.random) {
    let order, position;
    const reset = () => { order = shuffle(Array.from({ length: size }, (_, i) => i), random); position = -1; };
    reset();
    return {
      reset,
      get current() { return order[position] ?? null; },
      get dealt() { return position + 1; },
      get remaining() { return size - position - 1; },
      give() { if (position < size - 1) position++; return this.current; },
      undo() { if (position >= 0) position--; return this.current; }
    };
  }
  function fillExamples(source, container) {
    window.StudyEditor?.flushProxies?.();
    container.replaceChildren();
    (source.content || source).querySelectorAll('tbody > tr').forEach(row => {
      const item = document.createElement('li');
      const question = document.createElement('p');
      const answer = document.createElement('p');
      const level = document.createElement('span');
      level.className = 'speaking-game-level';
      level.textContent = row.cells[0].querySelector('small')?.textContent.trim() || 'Beispiel';
      const cell = row.cells[0].cloneNode(true);
      cell.querySelectorAll('small').forEach(label => label.remove());
      const questionSource = row.cells[0].querySelector('[data-card-source="question"]');
      const answerSource = row.cells[1].querySelector('[data-card-source="answer"]');
      if (questionSource) question.innerHTML = questionSource.innerHTML;
      else question.textContent = cell.textContent.trim();
      question.className = 'speaking-game-question';
      answer.className = 'speaking-game-answer';
      const text = row.cells[1].textContent.trim();
      const common = source.dataset.memorySentence;
      if (answerSource?.querySelector('*')) {
        answer.innerHTML = answerSource.innerHTML;
      } else if (common && text.endsWith(common)) {
        answer.append(document.createTextNode(text.slice(0, -common.length).trim()));
        const shared = document.createElement('span');
        shared.className = 'speaking-shared-sentence';
        shared.textContent = common;
        answer.append(shared);
      } else answer.textContent = text;
      item.append(level, question, answer);
      container.append(item);
      if (questionSource) window.StudyEditor?.bindProxy?.(question, questionSource);
      if (answerSource) window.StudyEditor?.bindProxy?.(answer, answerSource);
    });
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { createDeck, createDealDeck, shuffle };
  if (typeof document === 'undefined') return;
  document.addEventListener('DOMContentLoaded', () => {
    const game = document.querySelector('[data-speaking-card-game]');
    if (!game || game.dataset.ready) return;
    game.dataset.ready = 'true';
    const sources = shuffle([...document.querySelectorAll('template[data-speaking-keyword]')]);
    const deck = createDeck(sources.length);
    const board = game.querySelector('[data-card-board]');
    const status = game.querySelector('[data-card-status]');
    const title = game.querySelector('[data-card-title]');
    const result = game.querySelector('[data-card-result]');
    const examples = game.querySelector('[data-card-examples]');
    const disclosure = game.querySelector('[data-card-disclosure]');
    const draw = game.querySelector('[data-card-draw]');
    const buttons = sources.map((source, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'speaking-game-card';
      button.dataset.cardKeyword = source.dataset.speakingKeyword;
      button.textContent = String(index + 1);
      button.setAttribute('aria-label', `Karte ${index + 1} öffnen`);
      button.addEventListener('click', () => show(deck.take(index)));
      return button;
    });
    const fragment = document.createDocumentFragment();
    buttons.forEach(button => fragment.append(button));
    board.replaceChildren(fragment);
    function update() {
      status.textContent = `${sources.length - deck.remaining} von ${sources.length} Karten geöffnet${deck.remaining ? '' : ' · Alle Wörter geschafft!'}`;
      draw.disabled = !deck.remaining;
    }
    function show(index) {
      if (index === null) return;
      const source = sources[index];
      buttons.forEach(button => button.removeAttribute('aria-current'));
      const button = buttons[index];
      button.classList.add('is-open');
      button.setAttribute('aria-current', 'true');
      button.textContent = source.dataset.speakingKeyword;
      button.setAttribute('aria-label', `${source.dataset.speakingKeyword} · Karte ${index + 1} erneut ansehen`);
      title.textContent = source.dataset.speakingKeyword;
      fillExamples(source, examples);
      disclosure.open = false;
      result.hidden = false;
      update();
      title.focus({ preventScroll: true });
      result.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
    draw.addEventListener('click', () => show(deck.draw()));
    game.querySelector('[data-card-reset]').addEventListener('click', () => {
      window.StudyEditor?.flushProxies?.();
      deck.reset();
      shuffle(sources);
      buttons.forEach((button, index) => {
        button.dataset.cardKeyword = sources[index].dataset.speakingKeyword;
        button.textContent = String(index + 1);
        button.classList.remove('is-open');
        button.removeAttribute('aria-current');
        button.setAttribute('aria-label', `Karte ${index + 1} öffnen`);
      });
      result.hidden = true;
      examples.replaceChildren();
      disclosure.open = false;
      update();
      draw.focus();
    });
    game.querySelector('[data-card-controls]').hidden = false;
    update();
  });
  document.addEventListener('DOMContentLoaded', () => {
    const game = document.querySelector('[data-speaking-deal-game]');
    if (!game || game.dataset.ready) return;
    game.dataset.ready = 'true';
    const sources = [...document.querySelectorAll('template[data-speaking-keyword]')];
    if (!sources.length) return;
    const deck = createDealDeck(sources.length);
    const stack = game.querySelector('[data-deal-stack]');
    const card = game.querySelector('[data-deal-card]');
    const word = game.querySelector('[data-deal-word]');
    const placeholder = game.querySelector('[data-deal-placeholder]');
    const status = game.querySelector('[data-deal-status]');
    const stackCount = game.querySelector('[data-deal-count]');
    const give = game.querySelector('[data-deal-give]');
    const undo = game.querySelector('[data-deal-undo]');
    const examples = game.querySelector('[data-deal-examples]');
    const disclosure = game.querySelector('[data-deal-disclosure]');
    const reveal = disclosure.querySelector('summary');
    let animation;
    function show(animate = false) {
      window.StudyEditor?.flushProxies?.();
      animation?.cancel();
      const source = deck.current === null ? null : sources[deck.current];
      word.textContent = source?.dataset.speakingKeyword || '';
      card.hidden = !source;
      placeholder.hidden = !!source;
      disclosure.open = false;
      reveal.textContent = 'Fragen und Antworten anzeigen';
      card.classList.remove('answers-open');
      examples.replaceChildren();
      give.disabled = !deck.remaining;
      stack.disabled = !deck.remaining;
      undo.disabled = !deck.dealt;
      stackCount.textContent = deck.remaining + ' Karten';
      status.textContent = deck.dealt + ' von ' + sources.length + ' Karten gegeben' + (!deck.remaining ? ' · Alle Wörter geschafft!' : '');
      if (source && animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        animation = card.animate([{ opacity: 0, transform: 'translateX(-65px) rotateY(75deg)' }, { opacity: 1, transform: 'translateX(0) rotateY(0)' }], { duration: 320, easing: 'ease-out' });
      }
    }
    function deal() { if (deck.remaining) { deck.give(); show(true); } }
    give.addEventListener('click', deal);
    stack.addEventListener('click', deal);
    undo.addEventListener('click', () => { deck.undo(); show(); });
    game.querySelector('[data-deal-shuffle]').addEventListener('click', () => { deck.reset(); show(); });
    disclosure.addEventListener('toggle', () => {
      card.classList.toggle('answers-open', disclosure.open);
      reveal.textContent = disclosure.open ? 'Fragen und Antworten ausblenden' : 'Fragen und Antworten anzeigen';
      if (disclosure.open && deck.current !== null) fillExamples(sources[deck.current], examples);
    });
    game.querySelector('[data-deal-stage]').hidden = false;
    show();
  });
})();
