const fs = require('node:fs');
const data = require('../assets/data/reflexive-feelings-exercises.json');
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paras = (lines, lang) => lines.map(s=>`<p lang="${lang}">${esc(s)}</p>`).join('');
const translated = html => `<details class="reading-translation"><summary>English translation</summary>${html}</details>`;
const passage = g => g.passageDe ? `<details class="reading-translation"><summary>Text lesen <span lang="en">— Read the text</span></summary>${paras(g.passageDe,'de')}${translated(paras(g.passageEn,'en'))}</details>` : '';
const rows = g => g.rows && g.showRows !== false ? `<div class="table-wrap"><table><thead><tr><th scope="col">Deutsch · Lösung</th><th scope="col" lang="en">English translation</th></tr></thead><tbody>${g.rows.map(r=>`<tr><td lang="de">${esc(r[0])}${r[2]?`<details class="reading-translation"><summary>Hinweis <span lang="en">— Note</span></summary><p lang="en">${esc(r[2])}</p></details>`:''}</td><td>${translated(`<p lang="en">${esc(r[1])}</p>`)}</td></tr>`).join('')}</tbody></table></div>` : '';
const listening = g => g.choices ? `<p lang="de"><strong>Audio fehlt: Die Lösungen sind noch nicht überprüfbar.</strong></p><div class="table-wrap"><table><thead><tr><th scope="col">Frage / Situation</th><th scope="col">Antwortmöglichkeiten</th></tr></thead><tbody>${g.choices.map((r,i)=>`<tr><td><p lang="de">${i}. ${esc(r[0])}</p>${translated(`<p lang="en">${esc(r[2])}</p>`)}</td><td><ol type="a">${r[1].map(s=>`<li lang="de">${esc(s)}</li>`).join('')}</ol>${translated(`<ol type="a">${r[3].map(s=>`<li lang="en">${esc(s)}</li>`).join('')}</ol>`)}</td></tr>`).join('')}</tbody></table></div>` : '';
const start = '<!-- reflexive-feelings:start -->', end = '<!-- reflexive-feelings:end -->';
const content = `${start}<section id="reflexive-gefuehle"><h4>${esc(data.title)} <span lang="en">— ${esc(data.titleEn)}</span></h4><p lang="en">${esc(data.noteEn)}</p>${data.groups.map(g=>`<details data-study-examples id="${g.id}"><summary>${esc(g.title)} <span lang="en">— ${esc(g.titleEn)}</span>${g.pendingAudio?'<small>Audio fehlt</small>':''}</summary><div class="exercise-content"><p lang="de">${esc(g.instructionDe)}</p>${translated(`<p lang="en">${esc(g.instructionEn)}</p>`)}${g.wordBank?`<p lang="de"><strong>Wörter:</strong> ${esc(g.wordBank)}</p>`:''}${g.noteEn?`<p class="study-note" lang="en">${esc(g.noteEn)}</p>`:''}${passage(g)}${rows(g)}${listening(g)}</div></details>`).join('')}</section>${end}`;
const file = 'references/german_verb_conjugation_reference.html';
let html = fs.readFileSync(file,'utf8');
if (html.includes(start)) {
  const a=html.indexOf(start),b=html.indexOf(end,a);
  if(b<0)throw Error('End marker missing');
  html=html.slice(0,a)+content+html.slice(b+end.length);
} else {
  const at=html.indexOf('<section id="reflexive-uebungen">');
  if(at<0)throw Error('Reflexive exercise section missing');
  const re=/<\/?section\b[^>]*>/g;re.lastIndex=at;
  let depth=0,insert=-1,m;
  while(m=re.exec(html)){depth+=m[0].startsWith('</')?-1:1;if(!depth){insert=m.index;break;}}
  if(insert<0)throw Error('Unclosed exercise section');
  html=html.slice(0,insert)+content+html.slice(insert);
}
fs.writeFileSync(file,html);
console.log(`Built ${data.groups.length} reflexive/feelings worksheet panels; audio and cut-off information remain explicitly unverified.`);
