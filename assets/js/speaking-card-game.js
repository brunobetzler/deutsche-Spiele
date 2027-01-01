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
      snapshot:()=>[...remaining],
      restore(values){if(Array.isArray(values)&&new Set(values).size===values.length&&values.every(i=>Number.isInteger(i)&&i>=0&&i<size))remaining=[...values];},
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
      snapshot:()=>({order:[...order],position}),
      restore(value){if(value&&Array.isArray(value.order)&&value.order.length===size&&new Set(value.order).size===size&&value.order.every(i=>Number.isInteger(i)&&i>=0&&i<size)&&Number.isInteger(value.position)&&value.position>=-1&&value.position<size){order=[...value.order];position=value.position;}},
      get current() { return order[position] ?? null; },
      get dealt() { return position + 1; },
      get remaining() { return size - position - 1; },
      give() { if (position < size - 1) position++; return this.current; },
      undo() { if (position >= 0) position--; return this.current; }
    };
  }
  const viewKey=typeof location==='undefined'?'':'deutsche-spiele:game-view:'+location.pathname;
  const gameViews=new Map();
  function remembered(id){try{return JSON.parse(sessionStorage.getItem(viewKey)||'{}')[id];}catch{return null;}}
  function saveGames(){try{sessionStorage.setItem(viewKey,JSON.stringify(Object.fromEntries([...gameViews].map(([id,capture])=>[id,capture()]))));}catch{}}
  if(typeof window!=='undefined'){window.addEventListener('pagehide',saveGames);document.addEventListener('study-game-view-save',saveGames);}
  const visibleExamples=new Map();
  if(typeof document!=='undefined')document.addEventListener('study-cards-refresh',()=>{for(const [container,source]of visibleExamples)if(container.isConnected)fillExamples(source,container);else visibleExamples.delete(container);});
  function fillExamples(source, container) {
    window.StudyEditor?.flushProxies?.();
    container.replaceChildren();visibleExamples.set(container,source);
    const app=window.StudyEditor,structure=app?.cardStructures?.get(source);
    const deleted=new Set([...structure?.querySelectorAll('.card-deleted')||[]].map(e=>e.textContent));
    const rows=[...(source.content || source).querySelectorAll('tbody > tr')].map((row,index)=>({row,key:String(index)})).filter(({key})=>!deleted.has(key));
    for(const added of structure?.querySelectorAll('.card-added')||[])rows.push({row:{cells:[added.querySelector('.card-added-question'),added.querySelector('.card-added-answer')]},added});
    rows.forEach(({row,key,added}) => {
      const item = document.createElement('li');
      const question = document.createElement('p');
      const answer = document.createElement('p');
      const level = document.createElement('span');
      level.className = 'speaking-game-level';
      level.textContent = row.cells[0].querySelector('small')?.textContent.trim() || 'Beispiel';
      const cell = row.cells[0].cloneNode(true);
      cell.querySelectorAll('small').forEach(label => label.remove());
      const questionSource = added?row.cells[0]:row.cells[0].querySelector('[data-card-source="question"]');
      const answerSource = added?row.cells[1]:row.cells[1].querySelector('[data-card-source="answer"]');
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
      if(app?.canEdit&&structure){const remove=document.createElement('button');remove.type='button';remove.className='speaking-card-edit-control';remove.textContent='Frage und Antwort löschen';remove.addEventListener('click',()=>{if(!confirm('Diese Frage und Antwort löschen? Mit Undo kannst du sie wiederherstellen.'))return;app.changeCards?.(()=>{if(added)added.remove();else{const marker=document.createElement('span');marker.className='card-deleted';marker.textContent=key;structure.append(marker);}});});item.append(remove);}
    });
    if(app?.canEdit&&structure){const item=document.createElement('li');item.className='speaking-card-edit-control';const add=document.createElement('button');add.type='button';add.textContent='+ Frage und Antwort';add.addEventListener('click',()=>{app.changeCards?.(()=>{const pair=document.createElement('div');pair.className='card-added';const question=document.createElement('span'),answer=document.createElement('span');question.className='card-added-question';answer.className='card-added-answer';question.textContent='Neue Frage?';answer.textContent='Neue Antwort.';pair.append(question,answer);structure.append(pair);});container.querySelector('li:nth-last-child(2) .speaking-game-question')?.focus();});item.append(add);container.append(item);}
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
    let current=null;
    function show(index, restoring=false) {
      if (index === null) return;
      current=index;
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
      if(!restoring){title.focus({ preventScroll: true });result.scrollIntoView({ block: 'nearest', behavior: 'instant' });}
    }
    draw.addEventListener('click', () => show(deck.draw()));
    game.querySelector('[data-card-reset]').addEventListener('click', () => {
      window.StudyEditor?.flushProxies?.();
      deck.reset();current=null;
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
    const previous=remembered('open');
    if(previous&&Array.isArray(previous.words)&&previous.words.length===sources.length&&new Set(previous.words).size===sources.length){const byWord=new Map(sources.map(source=>[source.dataset.speakingKeyword,source]));if(previous.words.every(word=>byWord.has(word))){sources.splice(0,sources.length,...previous.words.map(word=>byWord.get(word)));deck.restore(previous.deck);const remaining=new Set(deck.snapshot());buttons.forEach((button,index)=>{button.dataset.cardKeyword=sources[index].dataset.speakingKeyword;if(!remaining.has(index)){button.classList.add('is-open');button.textContent=sources[index].dataset.speakingKeyword;}});if(Number.isInteger(previous.current)&&previous.current>=0&&previous.current<sources.length){show(previous.current,true);disclosure.open=!!previous.open;}}}
    gameViews.set('open',()=>({words:sources.map(source=>source.dataset.speakingKeyword),deck:deck.snapshot(),current,open:disclosure.open}));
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
    const previous=remembered('deal');if(previous)deck.restore(previous.deck);
    game.querySelector('[data-deal-stage]').hidden = false;
    show();
    if(previous&&deck.current!==null){disclosure.open=!!previous.open;if(disclosure.open)fillExamples(sources[deck.current],examples);requestAnimationFrame(()=>{card.scrollTop=previous.scroll||0;});}
    gameViews.set('deal',()=>({deck:deck.snapshot(),open:disclosure.open,scroll:card.scrollTop}));
  });
  document.addEventListener('DOMContentLoaded',()=>{
    const panel=document.querySelector('[data-speaking-lookup]');if(!panel)return;
    panel.innerHTML='<header class="exam-part1-panel-heading"><h4>Wörter suchen <span lang="en">— Keyword lookup</span></h4><p>Suche ein Stichwort und öffne die Fragen und Antworten.<br><span lang="en">Search for a keyword, then select it to see its questions and answers.</span></p></header><label for="speaking-keyword-search">Stichwort suchen · Find a keyword</label><div class="speaking-lookup-search"><input id="speaking-keyword-search" type="search" autocomplete="off" placeholder="z. B. Familie, Wohnen, Musik"><button type="button" data-lookup-clear>Suche leeren</button></div><p role="status" aria-live="polite" data-lookup-status></p><div class="speaking-lookup-keywords" data-lookup-keywords role="group" aria-label="Stichwörter"></div><section class="speaking-game-result" data-lookup-result hidden><h5 data-lookup-title tabindex="-1"></h5><ol data-lookup-examples lang="de"></ol></section>';
    const input=panel.querySelector('input'),list=panel.querySelector('[data-lookup-keywords]'),status=panel.querySelector('[data-lookup-status]'),result=panel.querySelector('[data-lookup-result]'),title=panel.querySelector('[data-lookup-title]'),examples=panel.querySelector('[data-lookup-examples]');
    const normalize=text=>text.toLocaleLowerCase('de').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ß','ss').trim();
    const sources=[...document.querySelectorAll('template[data-speaking-keyword]')].sort((a,b)=>a.dataset.speakingKeyword.localeCompare(b.dataset.speakingKeyword,'de'));
    let selectedTerm='';
    const entries=sources.map(source=>{const button=document.createElement('button');button.type='button';button.textContent=source.dataset.speakingKeyword;button.addEventListener('click',()=>{for(const entry of entries)entry.button.setAttribute('aria-pressed',String(entry.button===button));title.textContent=source.dataset.speakingKeyword;selectedTerm=normalize(source.dataset.speakingKeyword+' '+(source.dataset.speakingAliases||''));fillExamples(source,examples);result.hidden=false;title.focus({preventScroll:true});result.scrollIntoView({block:'nearest',behavior:'instant'});});button.setAttribute('aria-pressed','false');list.append(button);return{button,term:normalize(source.dataset.speakingKeyword+' '+(source.dataset.speakingAliases||''))};});
    function filter(){const query=normalize(input.value);let count=0;for(const entry of entries){entry.button.hidden=!entry.term.includes(query);if(!entry.button.hidden)count++;}result.hidden=!title.textContent.trim()||!selectedTerm.includes(query);status.textContent=count?count+(count===1?' Stichwort gefunden':' Stichwörter gefunden'):'Keine Stichwörter gefunden. Versuche ein anderes Wort.';}
    input.addEventListener('input',filter);panel.querySelector('[data-lookup-clear]').addEventListener('click',()=>{input.value='';filter();input.focus();});filter();
  });
})();
