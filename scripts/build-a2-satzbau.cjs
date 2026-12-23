const fs=require('node:fs');
const {replaceMarkedBlock,writeIfChanged}=require('./lib/static-html.cjs');
const d=require('../assets/data/a2-satzbau-exercises.json');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const groups=Array.from({length:3},(_,i)=>{
  const items=d.items.slice(i*6,i*6+6);
  return `<details data-study-examples><summary>Sätze ${items[0].number}–${items.at(-1).number}</summary><div class="exercise-content"><ol start="${items[0].number}">${items.map(x=>`<li><p lang="de">${esc(x.prompt)}<br><small>(${esc(x.hint)})</small></p><p lang="de"><strong>Lösung:</strong> ${esc(x.answer)}</p><details class="reading-translation"><summary>English translation</summary><p lang="en">${esc(x.en)}</p></details></li>`).join('')}</ol></div></details>`;
}).join('');
const content=`<details class="exam-topic conversation-notes" id="a2-satzbau"><summary>${esc(d.title)} <span class="topic-title-en" lang="en">— Sentence construction</span><small>18 gelöste Aufgaben</small></summary><div class="exam-topic-body"><p lang="de">${esc(d.instruction)}</p>${groups}</div></details>`;
const file='pruefung/a2.html';
const html=fs.readFileSync(file,'utf8');
writeIfChanged(file,replaceMarkedBlock(html,'<!-- a2-satzbau:start -->','<!-- a2-satzbau:end -->',content,'</section></main>'));
console.log('Built all 18 A2.1 sentence-construction exercises in the grammar section.');
