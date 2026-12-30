const {writeIfChanged,replaceMarkedBlock}=require('./lib/static-html.cjs');
const fs = require('node:fs');
const topics = require('../assets/data/a2-speaking-part2.json');
const guide = require('../assets/data/a2-speaking-part2-guide.json');
const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const translation = s => `<details class="reading-translation"><summary>English translation</summary><p lang="en">${esc(s)}</p></details>`;
const phrasePair = ([de,en]) => `<div class="speaking-alt-phrase"><p lang="de">${esc(de)}</p><details class="reading-translation speaking-alt-meaning"><summary>English translation</summary><p lang="en">${esc(en)}</p></details></div>`;
const alternatives = a => !a ? '' : `<details data-study-examples class="speaking-alternatives"><summary>Andere Möglichkeiten <span class="topic-title-en" lang="en">— Other ways to answer</span></summary><div class="exercise-content"><p lang="en">${esc(a.intro)}</p><div class="speaking-alternatives-grid">${a.branches.map(b=>`<details data-study-examples class="speaking-alternative"><summary>${esc(b.title)}</summary><div class="exercise-content">${b.terms?`<dl class="speaking-alt-terms">${b.terms.map(([de,en])=>`<dt lang="de">${esc(de)}</dt><dd lang="en">${esc(en)}</dd>`).join('')}</dl>`:''}${b.items.map(phrasePair).join('')}${b.note?`<p class="speaking-alt-note" lang="en">${esc(b.note)}</p>`:''}</div></details>`).join('')}</div><details data-study-examples class="speaking-alt-frames"><summary>Satzmuster <span class="topic-title-en" lang="en">— Sentence frames</span></summary><div class="exercise-content">${a.frames.map(phrasePair).join('')}</div></details></div></details>`;
const render = t => `<details class="exam-topic conversation-notes" id="${t.id}"><summary>${esc(t.title)} <span class="topic-title-en" lang="en">— ${esc(t.titleEn)}</span><small>1 Musterpräsentation · ${t.openings.length} Einstiege</small></summary><div class="exam-topic-body"><p lang="de"><strong>Alle Stichpunkte:</strong> ${esc(t.promptsDe)}</p><details class="reading-translation"><summary>Prompts in English</summary><p lang="en">${esc(t.promptsEn)}</p></details>${t.speakingPlan?`<details class="speaking-alt-note"><summary>Speaking plan</summary><p lang="en">${esc(t.speakingPlan)}</p></details>`:""}<details data-study-examples class="speaking-openings"><summary>Den ersten Satz wählen <span class="topic-title-en" lang="en">— Choose your opening sentence</span><small>${t.openings.length} Möglichkeiten</small></summary><div class="exercise-content"><p lang="en">Choose just one opening. Replace only the first sentence of the model below, then continue with its second sentence. These are alternatives, not extra sentences to say together.</p><div class="table-wrap"><table><thead><tr><th scope="col">Einstieg <span lang="en">· Opening</span></th><th scope="col" lang="en">English translation</th></tr></thead><tbody>${t.openings.map(([de,en])=>`<tr><td lang="de">${esc(de)}</td><td>${translation(en)}</td></tr>`).join('')}</tbody></table></div></div></details><details data-study-examples class="speaking-model" open><summary>Musterpräsentation <span class="topic-title-en" lang="en">— Model presentation</span></summary><div class="exercise-content">${t.mapHtml}<div class="table-wrap"><table><thead><tr><th scope="col">Deutsch · Model presentation</th><th scope="col" lang="en">English translation</th></tr></thead><tbody><tr><td lang="de"><p>${t.deHtml}</p></td><td>${translation(t.en)}</td></tr></tbody></table></div></div></details>${alternatives(t.alternatives)}</div></details>`;
const file = 'pruefung/a2.html';
let html = fs.readFileSync(file, 'utf8').replace(/\s*<!-- speaking-part2-sources:start -->[\s\S]*?<!-- speaking-part2-sources:end -->\s*/g,'');
// Scan details boundaries once instead of searching the whole page per topic.
const ids = new Set(topics.map(t => t.id));
if(ids.size !== topics.length) throw Error('Duplicate Part 2 topic id');
const stack = [], ranges = [];
for(const match of html.matchAll(/<\/?details\b[^>]*>/g)) {
  if(!match[0].startsWith('</')) {
    const id = match[0].match(/\bid="([^"]+)"/)?.[1];
    stack.push({start:match.index,id});
  } else {
    const open=stack.pop();
    if(open && ids.has(open.id)) ranges.push({...open,end:match.index+match[0].length});
  }
}
ranges.sort((a,b)=>a.start-b.start);
if(!ranges.length) throw Error('Missing Part 2 insertion point');
for(let i=1;i<ranges.length;i++) {
  if(html.slice(ranges[i-1].end,ranges[i].start).trim()) throw Error('Unexpected content between Part 2 topics');
}
const first=ranges[0].start,last=ranges.at(-1).end;
html=html.slice(0,first)+topics.map(render).join('')+html.slice(last);
html=html.replace(/<section class="conversation-notes(?: exam-speaking-part)?" id="sprechen-teil2"(?: data-speaking-part)?>/,'<section class="conversation-notes exam-speaking-part" id="sprechen-teil2" data-speaking-part>');
html=html.replace(/(<section class="conversation-notes exam-speaking-part" id="sprechen-teil2" data-speaking-part>)(<h3>[\s\S]*?<\/h3>)/,'$1<header class="speaking-part-heading"><span class="speaking-part-kicker">DEINE KURZPRÄSENTATION</span>$2</header>');
const plan=`<details class="speaking-plan" id="teil2-aufbau"><summary>Aufbau für Teil 2 <span class="topic-title-en" lang="en">— ${esc(guide.title)}</span></summary><div class="speaking-plan-content"><p lang="en">${esc(guide.intro)}</p><div class="speaking-plan-steps">${guide.steps.map(([count,title,text,example])=>`<article><strong class="speaking-plan-count">${count}</strong><h5 lang="en">${esc(title)}</h5><p lang="en">${esc(text)}</p><p lang="de">${esc(example)}</p></article>`).join('')}</div>${guide.memory?`<p class="study-note" lang="en">${esc(guide.memory)}</p>`:""}<p lang="en"><strong>For each prompt: answer + detail or reason.</strong> Choose the wording that fits you, and use the map as a reminder rather than reading every sentence.</p><div class="table-wrap"><table><thead><tr><th>Phrase</th><th lang="en">Purpose and word order</th><th>Example</th></tr></thead><tbody>${guide.links.map(row=>`<tr>${row.map((s,i)=>`<td lang="${i===1?'en':'de'}">${esc(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div></details>`;
html=replaceMarkedBlock(html,'<!-- speaking-part2-guide:start -->','<!-- speaking-part2-guide:end -->',plan,'<p lang="de">Sprich zusammenhängend über das Thema.');
html = html.replace('Wähle eine Variante und passe die Angaben an dein Leben an.', 'Wähle einen Einstieg und passe die Angaben der Musterpräsentation an dein Leben an.');
html = html.replace('Choose one version and adapt its details to your own life.', 'Each topic has one model presentation and several alternative first sentences. Choose one opening and adapt the model to your own life.');
html = html.replace('These linking expressions already appear in the model answers.', 'Use these linking expressions to connect ideas in your presentation.');
// Keep the longer English instructions available without crowding the topic list.
const part2Start=html.indexOf('<section id="sprechen-teil2"');
const sectionStart=part2Start>=0?part2Start:html.indexOf('id="sprechen-teil2"');
if(sectionStart>=0){const head=html.slice(0,sectionStart);let section=html.slice(sectionStart);section=section.replace(/(?:<details class="reading-translation speaking-intro-translation"><summary>English instructions<\/summary>)+(<p lang="en">Give a connected answer about the topic\.[\s\S]*?<\/p>)(?:<\/details>)+/,'$1');section=section.replace(/<p lang="en">(Give a connected answer about the topic\.[\s\S]*?)<\/p>/, '<details class="reading-translation speaking-intro-translation"><summary>English instructions</summary><p lang="en">$1</p></details>');section=section.replace(/<p lang="de">Sprich zusammenhängend über das Thema\.[\s\S]*?<\/p>/,'<p lang="de">Erzähle zum Thema. Beantworte alle Stichpunkte mit Gründen oder Beispielen.</p>');html=head+section;}
html=html.replace(/\d+ Themen · Deine Kurzpräsentation/g,topics.length+' Themen · Deine Kurzpräsentation');
const sources=require('../assets/data/a2-speaking-part2-sources.json');
const sourceNote='<p class="study-note" lang="en">Additional prompt cards: '+sources.map(s=>'<a href="'+esc(s.url)+'">'+esc(s.title)+'</a>').join(', ')+'. Model answers and memory plans written for this website. The health card is covered by the existing Gesundheit model.</p>';
html=replaceMarkedBlock(html,'<!-- speaking-part2-sources:start -->','<!-- speaking-part2-sources:end -->',sourceNote,'<details class="exam-topic conversation-notes" id="teil2-schulzeit">');
writeIfChanged(file, html);
console.log(`Built ${topics.length} Part 2 models and ${topics.reduce((n,t)=>n+t.openings.length,0)} opening choices.`);
