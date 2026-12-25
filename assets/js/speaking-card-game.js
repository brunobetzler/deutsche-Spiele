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
  if (typeof module !== 'undefined' && module.exports) module.exports = { createDeck, shuffle };
  if (typeof document === 'undefined') return;
  document.addEventListener('DOMContentLoaded', () => {
    const game = document.querySelector('[data-speaking-card-game]');
    if (!game || game.dataset.ready) return;
    game.dataset.ready = 'true';
    const sources = shuffle([...document.querySelectorAll('details[data-speaking-keyword]')]);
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
      examples.replaceChildren();
      source.querySelectorAll('tbody > tr').forEach(row => {
        const item = document.createElement('li');
        const question = document.createElement('p');
        const answer = document.createElement('p');
        const cell = row.cells[0].cloneNode(true);
        cell.querySelectorAll('small').forEach(label => label.remove());
        question.textContent = cell.textContent.trim();
        question.className = 'speaking-game-question';
        answer.textContent = row.cells[1].textContent.trim();
        item.append(question, answer);
        examples.append(item);
      });
      disclosure.open = false;
      result.hidden = false;
      update();
      title.focus({ preventScroll: true });
      result.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
    draw.addEventListener('click', () => show(deck.draw()));
    game.querySelector('[data-card-reset]').addEventListener('click', () => {
      deck.reset();
      shuffle(sources);
      buttons.forEach((button, index) => {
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
})();
