/** Render the supplied office phone dialogue from its canonical bilingual source. */
const fs=require('node:fs');
const {replaceMarkedBlock,writeIfChanged}=require('./lib/static-html.cjs');
const source=require('../assets/data/study/a2-kapitel-3.json'),reading=source.officePhoneReading;
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const turns=reading.turns.map(([speaker,de,en])=>`<li class="conversation-turn${speaker==='B'?' conversation-turn-b':''}"><span class="conversation-avatar" aria-label="${speaker==='A'?'Maria Scholz':'Herr Jeschke'}">${speaker}</span><div class="conversation-words"><p lang="de">${esc(de)}</p><p class="conversation-translation" lang="en">${esc(en)}</p></div></li>`).join('');
const content=`<details data-topic-group="texte" class="grammar-tip conversation-lesson" id="telefonat-durchwahl"><summary>${esc(reading.title)} <span class="topic-title-en" lang="en">— ${esc(reading.titleEn)}</span></summary><div><header class="conversation-intro"><p class="conversation-kicker">LESEN · TELEFONIEREN IM BERUF</p><div class="conversation-speakers"><span>A · Maria Scholz</span><span>B · Herr Jeschke</span></div></header><ol class="conversation-turns">${turns}</ol></div></details>`;
writeIfChanged(source.chapter,replaceMarkedBlock(fs.readFileSync(source.chapter,'utf8'),'<!-- office-phone-reading:start -->','<!-- office-phone-reading:end -->',content,'</main>'));
console.log('Built eleven bilingual office phone dialogue turns.');
