const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createDeck, createDealDeck, shuffle } = require('../assets/js/speaking-card-game.js');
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
assert(html.indexOf('id="teil1-kartenspiel"') < html.indexOf('id="teil1-flashcards"'), 'Opening game remains first');
for (const asset of ['speaking-card-game.js', 'speaking-card-game.css']) assert.equal(html.split(asset).length - 1, 1, 'Load shared game asset once');
assert(html.includes('data-card-disclosure') && html.includes('<noscript>'), 'Voluntary model disclosure and static fallback');
assert(html.includes('href="#teil1-kartenspiel"'), 'Use the existing Part 1 tab navigation');
console.log('Speaking cards: all keywords, non-repeating draws, manual reopen, shuffle, restart and page integration passed.');

const dealt = createDealDeck(topics.length, () => 0.23);
assert.equal(dealt.current, null, 'Start with an empty dealt pile');
assert.equal(dealt.remaining, topics.length);
assert.equal(dealt.undo(), null, 'Undo cannot move before the first card');
const first = dealt.give();
const second = dealt.give();
assert.notEqual(first, second);
assert.equal(dealt.undo(), first, 'Undo restores the preceding card');
assert.equal(dealt.remaining, topics.length - 1, 'Undo returns one card to the stack');
assert.equal(dealt.give(), second, 'The returned card can be dealt again');
const seen = new Set([first, second]);
while (dealt.remaining) { const current=dealt.give(); assert(!seen.has(current)); seen.add(current); }
assert.equal(seen.size, topics.length, 'Every word is dealt exactly once per pass');
assert.equal(dealt.dealt, topics.length);
const last = dealt.current;
assert.equal(dealt.give(), last, 'Giving from an empty stack keeps the current card');
dealt.reset();
assert.equal(dealt.current, null);
assert.equal(dealt.remaining, topics.length, 'Shuffle restores the whole pile');
assert.equal(dealt.dealt, 0);
assert.equal(createDealDeck(0).give(), null, 'An empty source remains safe');
for (const id of ['teil1-kartenspiel', 'teil1-flashcards']) assert(html.includes('id="'+id+'"') && html.includes('href="#'+id+'"'), 'Keep the existing opening game and stable random-card link');
for (const attribute of ['data-deal-stack','data-deal-card','data-deal-undo','data-deal-give','data-deal-shuffle','data-deal-examples']) assert(html.includes(attribute));
assert(html.includes('data-speaking-card-game') && html.includes('data-speaking-deal-game'));
assert(!html.includes('data-speaking-flip-game'), 'Replace only the requested two-sided game');
assert(fs.readFileSync('assets/js/speaking-card-game.js','utf8').includes('prefers-reduced-motion'));
console.log('Random cards: empty start, deal all words without repeats, undo, exhausted pile, shuffle and original opening game preserved.');

assert(/<div class="speaking-deal-card"[\s\S]*?data-deal-word[\s\S]*?data-deal-examples/.test(html),"Questions and answers remain within the dealt card");
assert(!html.includes("data-deal-solution"),"No separate answer disclosure in random cards");

assert.equal((html.match(/data-memory-sentence=/g)||[]).length,topics.length,"Each card retains its reusable sentence");

const answerDisclosure=html.match(/<details class="speaking-deal-disclosure"[^>]*>/)?.[0];
assert(answerDisclosure && !/\bopen(?:[\s=>]|$)/.test(answerDisclosure),"Random card answers start collapsed");
assert(fs.readFileSync("assets/js/speaking-card-game.js","utf8").includes("disclosure.open = false;"),"Reset the answer disclosure on every draw, undo and shuffle");

const savedOpen=createDeck(8,()=>0);savedOpen.take(2);savedOpen.take(5);const openCopy=createDeck(8);openCopy.restore(savedOpen.snapshot());assert.deepEqual(openCopy.snapshot(),savedOpen.snapshot());assert.equal(openCopy.remaining,6);openCopy.restore([2,2]);assert.equal(openCopy.remaining,6,'Malformed progress cannot replace a valid deck');
const savedDeal=createDealDeck(8,()=>0.4);savedDeal.give();savedDeal.give();savedDeal.give();const dealCopy=createDealDeck(8,()=>0);dealCopy.restore(savedDeal.snapshot());assert.equal(dealCopy.current,savedDeal.current);assert.equal(dealCopy.dealt,3);assert.equal(dealCopy.give(),savedDeal.give(),'Restoring keeps the next card and original shuffled order');dealCopy.restore({order:[0,0],position:0});assert.equal(dealCopy.dealt,4);
console.log('Speaking progress: both decks restore independently, preserve next/previous cards and reject invalid saved state.');

// Clearing lookup search must restore the still-selected answer, not leave it hidden.
{
 const vm=require('node:vm'),ready=[];
 const node=()=>({textContent:'',value:'',hidden:false,children:[],events:{},attrs:{},addEventListener(k,f){this.events[k]=f;},append(v){this.children.push(v);},replaceChildren(){this.children=[];},setAttribute(k,v){this.attrs[k]=v;},focus(){},scrollIntoView(){}});
 const input=node(),list=node(),status=node(),result=node(),title=node(),examples=node(),clear=node();
 const fields={'input':input,'[data-lookup-keywords]':list,'[data-lookup-status]':status,'[data-lookup-result]':result,'[data-lookup-title]':title,'[data-lookup-examples]':examples,'[data-lookup-clear]':clear};
 const panel={querySelector:s=>fields[s]},sources=['Familie','Wohnen','Schulweg'].map(term=>({dataset:{speakingKeyword:term,speakingAliases:term==='Schulweg'?'Kursweg':''},content:{querySelectorAll:()=>[]}}));
 vm.runInNewContext(fs.readFileSync('assets/js/speaking-card-game.js','utf8'),{window:{addEventListener(){}},document:{addEventListener(k,f){if(k==='DOMContentLoaded')ready.push(f);},querySelector:s=>s==='[data-speaking-lookup]'?panel:null,querySelectorAll:()=>sources,createElement:node}});
 ready.forEach(f=>f());assert(result.hidden,'No answer selected at startup');
 list.children[0].events.click();assert(!result.hidden);assert.equal(title.textContent,'Familie');
 input.value='Wohnen';input.events.input();assert(result.hidden);
 clear.events.click();assert(!result.hidden,'Clearing the query reveals the selected answer again');assert.equal(title.textContent,'Familie');
 input.value='Kursweg';input.events.input();const schoolButton=list.children.find(n=>n.textContent==='Schulweg');assert(!schoolButton.hidden,'Merged keyword remains searchable by its old name');schoolButton.events.click();input.events.input();assert(!result.hidden);assert.equal(title.textContent,'Schulweg');
}
