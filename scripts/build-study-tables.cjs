const {writeIfChanged}=require('./lib/static-html.cjs');
/** Rebuild grouped, static vocabulary tables from canonical chapter sources. */
const fs=require('fs'),path=require('path');
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const normalize=s=>s.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/[^\p{L}\p{N}]/gu,'').toLocaleLowerCase('de');
const translations=JSON.parse(fs.readFileSync('assets/data/topic-translations.json','utf8'));
const {classify,labels}=require('./vocabulary-word-classes.cjs');
const {patternsFor}=require('./word-patterns.cjs');
let count=0;
for(const source of fs.readdirSync('assets/data/study').filter(f=>f.endsWith('.json'))){
 const data=JSON.parse(fs.readFileSync('assets/data/study/'+source,'utf8'));let html=fs.readFileSync(data.chapter,'utf8');
 html=html.replace(/<!-- study-table-block:start -->[\s\S]*?<!-- study-table-block:end -->/g,'');
 const newBlocks=[];
 for(const group of data.groups){
  const id='lernwortschatz-'+group.id;
  const byTerm=new Map();
  group.rows.forEach(index=>{const r=data.rows[index],term=r.term||r.de,key=normalize(term);if(!byTerm.has(key))byTerm.set(key,{term,pos:classify(term),rows:[],examples:[]});byTerm.get(key).rows.push(index);});
  const entries=group.entries||[...byTerm.values()];
  const hasMeaning=entries.some(e=>e.meaningEn);
  const sections=Object.entries(labels).map(([pos,[german,english]])=>{
   const members=entries.filter(e=>e.pos===pos);if(!members.length)return '';
   const rows=members.map(entry=>{
    const examples=[...entry.rows.map(index=>({...data.rows[index],index})),...(entry.examples||[])];
    const de=examples.map(r=>{if(r.index!==undefined)count++;
     const notes=r.achtung?`<aside class="vocabulary-achtung"><strong>Achtung</strong><div>${r.achtung}</div></aside>`:'';
     const alternatives=r.acceptedDe?.length?`<div class="vocabulary-alternatives"><strong lang="en">Other expressions</strong><ul lang="de">${r.acceptedDe.map(v=>`<li>${escape(v)}</li>`).join('')}</ul></div>`:'';
     return `<div class="vocabulary-example"${r.index!==undefined?` data-study-row="${r.index}"`:''}>${escape(r.de)}${notes}${alternatives}</div>`;
    }).join('');
    const en=examples.map(r=>`<div class="vocabulary-example"${r.index!==undefined?` data-study-translation="${r.index}"`:''}>${escape(r.en)}</div>`).join('');
    const patterns=patternsFor(entry.term).map(pattern=>`<div class="vocabulary-pattern"><span lang="de">${escape(pattern.de)}</span><span lang="en">${escape(pattern.en)}</span></div>`).join('');
    return `<tr data-study-entry="${escape(normalize(entry.term))}"><th scope="row" lang="de">${escape(entry.term)}${patterns}</th>${hasMeaning?`<td lang="en">${escape(entry.meaningEn||'')}${entry.noteEn?`<small class="vocabulary-note">${escape(entry.noteEn)}</small>`:''}</td>`:''}<td lang="de">${de}</td><td lang="en">${en}</td></tr>`;
   }).join('\n');
   return `<section class="vocabulary-word-class" aria-labelledby="${id}-${pos}"><h4 id="${id}-${pos}">${german} <span lang="en">— ${english}</span></h4><div class="study-table-scroll"><table class="vocabulary-study-table"${hasMeaning?' data-has-meaning':''}><thead><tr><th scope="col">Wort / Ausdruck <span lang="en">· Vocabulary</span></th>${hasMeaning?'<th scope="col" lang="en">English meaning</th>':''}<th scope="col">Deutsches Beispiel <span lang="en">· German example</span></th><th scope="col" lang="en">English translation</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }).join('');
  const table=`<div class="vocabulary-table-block" id="${id}" data-study-source="${source}">${sections}</div>`;
  const blocks=[...html.matchAll(/<details\b[^>]*class="[^"]*reference-details[^"]*"[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>/g)];
  const match=blocks.find(m=>normalize(m[1].replace(/<span class="topic-title-en"[\s\S]*?<\/span>/,''))===normalize(group.title));
  const content='<!-- study-table-block:start -->'+table+'<!-- study-table-block:end -->';
  if(match){
   const position=match.index+match[0].length;
   html=html.slice(0,position)+content+html.slice(position);
  } else {
   translations[group.title]=group.titleEn;
   newBlocks.push(`<!-- study-table-block:start --><details class="grammar-tip reference-details" data-topic-group="wortschatz" id="${id}-group"><summary>${escape(group.title)} <span class="topic-title-en" lang="en">— ${escape(group.titleEn)}</span></summary>${table}</details><!-- study-table-block:end -->`);
  }
 }
 const badge=html.indexOf('<span class="chapter-badge"');
 const closing=/<\/(?:div|header)>/.exec(html.slice(badge));
 const position=closing?badge+closing.index+closing[0].length:-1;
 if(position<6)throw Error(data.chapter);
 html=html.slice(0,position)+'\n'+newBlocks.join('\n')+(newBlocks.length?'\n':'')+html.slice(position).replace(/^\s*/,'');
 writeIfChanged(data.chapter,html);
}
writeIfChanged('assets/data/topic-translations.json',JSON.stringify(translations,null,2)+'\n');
console.log(`Built ${count} grouped examples, including all Achtung notes and alternatives.`);
