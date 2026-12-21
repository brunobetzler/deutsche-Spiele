const fs = require('node:fs');
const data = require('../assets/data/adjective-ending-exercises.json');
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const filled = s => s.split(/(\[\[[\s\S]*?\]\])/g).map(part => part.startsWith('[[') ? `<u class="adjective-gap-answer">${esc(part.slice(2,-2))}</u>` : esc(part)).join('');
const note = s => s ? `<details class="reading-translation"><summary>Hinweis</summary><p lang="de">${esc(s)}</p></details>` : '';
const list = (items,start=1) => `<ol start="${start}">${items.map(item=>`<li${item.number!==undefined?` value="${item.number}"`:''}>${item.prompt?`<p lang="de">${esc(item.prompt)}</p>`:''}${item.text.split('\n').map(s=>`<p lang="de">${filled(s)}</p>`).join('')}${note(item.note)}</li>`).join('')}</ol>`;
const render = g => `<details data-study-examples id="adjektivuebung-${g.id}"><summary>${esc(g.title)} <small>· ${g.items.length} Aufgaben</small></summary><div class="exercise-content"><p lang="de">${esc(g.instruction)}</p>${g.wordBank?`<p lang="de">${filled(g.wordBank)}</p>`:''}${g.lead?`<p lang="de">${esc(g.lead)}</p>`:''}${note(g.note)}${g.chunkSize?Array.from({length:Math.ceil(g.items.length/g.chunkSize)},(_,i)=>{const a=i*g.chunkSize,b=Math.min(a+g.chunkSize,g.items.length);return `<details data-study-examples><summary>Sätze ${a+1}–${b}</summary><div class="exercise-content">${list(g.items.slice(a,b),a+1)}</div></details>`;}).join(''):list(g.items)}</div></details>`;
const start='<!-- adjective-ending-exercises:start -->',end='<!-- adjective-ending-exercises:end -->';
const content=`${start}<section id="kasus-endungen-uebungen"><h3>Übungen: Artikel und Adjektivendungen</h3><p lang="de">Die Lösungen stehen direkt in den Sätzen. Ergänzte Artikel, Endungen und Antworten sind <u>unterstrichen</u>. Bei unveränderten Wörtern ohne zusätzliche Endung ist das ganze Wort unterstrichen. Hinweise zu Korrekturen findest du unter dem jeweiligen Satz.</p>${data.groups.map(render).join('\n')}</section>${end}`;
const file='references/kasus_adjektivendungen.html';
let html=fs.readFileSync(file,'utf8');
if(html.includes(start)){
  const a=html.indexOf(start),b=html.indexOf(end,a);
  if(b<0)throw Error('Exercise end marker missing');
  html=html.slice(0,a)+content+html.slice(b+end.length);
}else{
  const marker='<h2 class="reference-table-title" id="personalpronomen">';
  const at=html.indexOf(marker);
  if(at<0)throw Error('Insertion point after case table missing');
  html=html.slice(0,at)+content+'\n'+html.slice(at);
}
if(!html.includes('href="../assets/css/study-examples.css"')){
  const readability='<link rel="stylesheet" href="../assets/css/study-readability.css">';
  if(!html.includes(readability))throw Error('Readability stylesheet missing');
  html=html.replace(readability,'<link rel="stylesheet" href="../assets/css/study-examples.css">\n'+readability);
}
fs.writeFileSync(file,html);
console.log(`Built ${data.groups.length} adjective exercise groups with ${data.groups.reduce((n,g)=>n+g.items.length,0)} completed items.`);
