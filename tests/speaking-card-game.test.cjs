const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createDeck, createFlipDeck, shuffle } = require('../assets/js/speaking-card-game.js');
const topics = require('../assets/data/a2-speaking-part1.json').groups.flatMap(group => group.topics);
const deck = createDeck(topics.length, () => 0.37);
assert.equal(deck.take(8), 8);
assert.equal(deck.remaining, topics.length - 1);
deck.take(8);
assert.equal(deck.remaining, topics.length - 1, 'Reopening a card never advances progress twice');
const opened = new Set([8]);
while (deck.remaining) {
  const card = deck.draw();
  assert(!opened.has(card), 'Random draws do not repeat opened cards');
  opened.add(card);
}
assert.equal(opened.size, topics.length, 'Every keyword can be drawn');
assert.equal(deck.draw(), null, 'A completed round has no further card');
deck.reset();
assert.equal(deck.remaining, topics.length, 'Restart restores the entire deck');
const original = topics.map(topic => topic.term);
const shuffled = shuffle([...original], () => 0);
assert.notDeepEqual(shuffled, original, 'Restart can change card positions');
assert.deepEqual([...shuffled].sort(), [...original].sort(), 'Shuffle retains every unique keyword');
const html = fs.readFileSync('pruefung/a2.html', 'utf8');
assert.equal((html.match(/data-speaking-keyword=/g) || []).length, topics.length);
assert(html.indexOf('id="teil1-kartenspiel"') < html.indexOf('id="teil1-themen"'), 'Card game appears first');
for (const asset of ['speaking-card-game.js', 'speaking-card-game.css']) assert.equal(html.split(asset).length - 1, 1, 'Load shared game asset once');
assert(html.includes('data-card-disclosure') && html.includes('<noscript>'), 'Voluntary model disclosure and static fallback');
assert(html.includes('href="#teil1-kartenspiel"'), 'Use the existing Part 1 tab navigation');
console.log('Speaking cards: all keywords, non-repeating draws, manual reopen, shuffle, restart and page integration passed.');

const flip = createFlipDeck(topics.length, () => 0.23);
const first = flip.current;
assert.equal(flip.flipped, false);
flip.flip();
assert.equal(flip.flipped, true, 'Turn shows the back');
flip.flip();
assert.equal(flip.flipped, false, 'Turn again shows the keyword');
flip.move(-1);
assert.equal(flip.position, 0, 'Previous stays within the deck');
const seen = new Set([first]);
for (let i = 1; i < topics.length; i++) {
  flip.flip();
  flip.move(1);
  assert.equal(flip.flipped, false, 'Every new card starts on the front');
  assert(!seen.has(flip.current), 'A pass through the deck never repeats a word');
  seen.add(flip.current);
}
assert.equal(seen.size, topics.length);
flip.move(1);
assert.equal(flip.position, topics.length - 1, 'Next stays within the deck');
flip.move(-1);
flip.move(-(topics.length - 2));
assert.equal(flip.current, first, 'Back returns to the same card in this round');
flip.flip();
flip.reset();
assert.equal(flip.position, 0);
assert.equal(flip.flipped, false, 'Shuffle starts a new round on the front');
for (const id of ['teil1-kartenspiel', 'teil1-flashcards']) {
  assert(html.includes(`id="${id}"`) && html.includes(`href="#${id}"`), 'Keep two separate games');
}
assert(html.includes('data-flip-previous') && html.includes('data-flip-next') && html.includes('data-flip-shuffle'));
assert(fs.readFileSync('assets/css/speaking-card-game.css', 'utf8').includes('prefers-reduced-motion'));
console.log('Flip cards: all keywords, front/back, previous/next bounds, reshuffle and separate game preserved.');
