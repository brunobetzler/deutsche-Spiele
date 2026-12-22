const fs = require('node:fs');
const topics = require('../assets/data/a2-speaking-part2.json');
const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const translation = s => `<details class="reading-translation"><summary>English translation</summary><p lang="en">${esc(s)}</p></details>`;
const render = t => `<details class="exam-topic conversation-notes" id="${t.id}"><summary>${esc(t.title)} <span class="topic-title-en" lang="en">— ${esc(t.titleEn)}</span><small>1 Musterpräsentation · ${t.openings.length} Einstiege</small></summary><div class="exam-topic-body"><p lang="de"><strong>Alle Stichpunkte:</strong> ${esc(t.promptsDe)}</p><p lang="en"><strong>All prompts:</strong> ${esc(t.promptsEn)}</p><details data-study-examples class="speaking-openings"><summary>Den ersten Satz wählen <span class="topic-title-en" lang="en">— Choose your opening sentence</span><small>${t.openings.length} Möglichkeiten</small></summary><div class="exercise-content"><p lang="en">Choose just one opening. Replace only the first sentence of the model below, then continue with its second sentence. These are alternatives, not extra sentences to say together.</p><div class="table-wrap"><table><thead><tr><th scope="col">Einstieg <span lang="en">· Opening</span></th><th scope="col" lang="en">English translation</th></tr></thead><tbody>${t.openings.map(([de,en])=>`<tr><td lang="de">${esc(de)}</td><td>${translation(en)}</td></tr>`).join('')}</tbody></table></div></div></details><details data-study-examples class="speaking-model" open><summary>Musterpräsentation <span class="topic-title-en" lang="en">— Model presentation</span></summary><div class="exercise-content">${t.mapHtml}<div class="table-wrap"><table><thead><tr><th scope="col">Deutsch · Model presentation</th><th scope="col" lang="en">English translation</th></tr></thead><tbody><tr><td lang="de"><p>${t.deHtml}</p></td><td>${translation(t.en)}</td></tr></tbody></table></div></div></details></div></details>`;
const file = 'pruefung/a2.html';
let html = fs.readFileSync(file, 'utf8');
let previousEnd = -1;
for (const topic of topics) {
  const at = html.indexOf(`id="${topic.id}"`);
  const start = html.lastIndexOf('<details', at);
  if (at < 0) {
    if(previousEnd < 0) throw Error(`Missing insertion point for ${topic.id}`);
    const block=render(topic);
    html=html.slice(0,previousEnd)+block+html.slice(previousEnd);
    previousEnd+=block.length;
    continue;
  }
  if(start < 0) throw Error(`Missing topic ${topic.id}`);
  const re = /<\/?details\b[^>]*>/g;
  re.lastIndex = start;
  let depth = 0, end = -1, match;
  while ((match = re.exec(html))) {
    depth += match[0].startsWith('</') ? -1 : 1;
    if (!depth) { end = re.lastIndex; break; }
  }
  if (end < 0) throw Error(`Unclosed topic ${topic.id}`);
  const block=render(topic);
  html = html.slice(0, start) + block + html.slice(end);
  previousEnd=start+block.length;
}
html = html.replace('Wähle eine Variante und passe die Angaben an dein Leben an.', 'Wähle einen Einstieg und passe die Angaben der Musterpräsentation an dein Leben an.');
html = html.replace('Choose one version and adapt its details to your own life.', 'Each topic has one model presentation and several alternative first sentences. Choose one opening and adapt the model to your own life.');
html = html.replace('These linking expressions already appear in the model answers.', 'Use these linking expressions to connect ideas in your presentation.');
fs.writeFileSync(file, html);
console.log(`Built ${topics.length} Part 2 models and ${topics.reduce((n,t)=>n+t.openings.length,0)} opening choices.`);
