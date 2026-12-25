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
  function createFlipDeck(size, random = Math.random) {
    let order, position, flipped;
    const reset = () => {
      order = shuffle(Array.from({ length: size }, (_, i) => i), random);
      position = 0;
      flipped = false;
    };
    reset();
    return {
      reset,
      get current() { return order[position] ?? null; },
      get position() { return position; },
      get flipped() { return flipped; },
      flip() { if (size) flipped = !flipped; },
      move(delta) {
        const next = Math.max(0, Math.min(size - 1, position + delta));
        if (next !== position) { position = next; flipped = false; }
      }
    };
  }
  function fillExamples(source, container) {
    container.replaceChildren();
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
      container.append(item);
    });
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { createDeck, createFlipDeck, shuffle };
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
      fillExamples(source, examples);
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
  document.addEventListener('DOMContentLoaded', () => {
    const game = document.querySelector('[data-speaking-flip-game]');
    if (!game || game.dataset.ready) return;
    game.dataset.ready = 'true';
    const sources = [...document.querySelectorAll('details[data-speaking-keyword]')];
    if (!sources.length) return;
    const deck = createFlipDeck(sources.length);
    const card = game.querySelector('[data-flip-card]');
    const front = game.querySelector('[data-flip-front]');
    const back = game.querySelector('[data-flip-back]');
    const title = game.querySelector('[data-flip-title]');
    const examples = game.querySelector('[data-flip-examples]');
    const status = game.querySelector('[data-flip-status]');
    const turn = game.querySelector('[data-flip-turn]');
    const previous = game.querySelector('[data-flip-previous]');
    const next = game.querySelector('[data-flip-next]');
    function show() {
      const source = sources[deck.current];
      front.textContent = source.dataset.speakingKeyword;
      front.setAttribute('aria-label', `${source.dataset.speakingKeyword} · Karte umdrehen`);
      title.textContent = source.dataset.speakingKeyword;
      // Build only the current card's back; the original answers remain canonical.
      if (card.dataset.current !== String(deck.current)) {
        fillExamples(source, examples);
        card.dataset.current = String(deck.current);
        back.scrollTop = 0;
      }
      card.classList.toggle('is-flipped', deck.flipped);
      front.inert = deck.flipped;
      back.inert = !deck.flipped;
      front.setAttribute('aria-hidden', String(deck.flipped));
      back.setAttribute('aria-hidden', String(!deck.flipped));
      turn.textContent = deck.flipped ? 'Zur Vorderseite' : 'Karte umdrehen';
      turn.setAttribute('aria-expanded', String(deck.flipped));
      previous.disabled = deck.position === 0;
      next.disabled = deck.position === sources.length - 1;
      status.textContent = `Karte ${deck.position + 1} von ${sources.length} · ${deck.flipped ? 'Rückseite' : 'Vorderseite'}`;
    }
    function flip() {
      deck.flip();
      if (deck.flipped && document.activeElement === front) turn.focus();
      show();
    }
    front.addEventListener('click', flip);
    turn.addEventListener('click', flip);
    previous.addEventListener('click', () => { deck.move(-1); show(); });
    next.addEventListener('click', () => { deck.move(1); show(); });
    game.querySelector('[data-flip-shuffle]').addEventListener('click', () => {
      deck.reset();
      card.removeAttribute('data-current');
      show();
    });
    game.querySelector('[data-flip-controls]').hidden = false;
    card.hidden = false;
    show();
  });
})();
