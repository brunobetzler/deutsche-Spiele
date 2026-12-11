/** Rebuild grouped, static vocabulary tables from canonical chapter sources. */
const fs=require('fs'),path=require('path');
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const normalize=s=>s.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/[^\p{L}\p{N}]/gu,'').toLocaleLowerCase('de');
const translations=JSON.parse(fs.readFileSync('assets/data/topic-translations.json','utf8'));
let count=0;
for(const source of fs.readdirSync('assets/data/study').filter(f=>f.endsWith('.json'))){
 const data=JSON.parse(fs.readFileSync('assets/data/study/'+source,'utf8'));let html=fs.readFileSync(data.chapter,'utf8');
 html=html.replace(/<!-- study-table-block:start -->[\s\S]*?<!-- study-table-block:end -->/g,'');
 const newBlocks=[];
 for(const group of data.groups){
  const id='lernwortschatz-'+group.id;
  const rows=group.rows.map(index=>{const r=data.rows[index];count++;
   const notes=r.achtung?`<aside class="vocabulary-achtung"><strong>Achtung</strong><div>${r.achtung}</div></aside>`:'';
   const alternatives=r.acceptedDe?.length?`<div class="vocabulary-alternatives"><strong lang="en">Other expressions</strong><ul lang="de">${r.acceptedDe.map(v=>`<li>${escape(v)}</li>`).join('')}</ul></div>`:'';
   return `<tr data-study-row="${index}"><th scope="row" lang="de">${escape(r.term||'Redemittel')}</th><td lang="de">${escape(r.de)}${notes}${alternatives}</td><td lang="en">${escape(r.en)}</td></tr>`;
  }).join('\n');
  const table=`<div class="vocabulary-table-block" id="${id}" data-study-source="${source}"><div class="study-table-scroll"><table class="vocabulary-study-table"><thead><tr><th scope="col">Wort / Ausdruck <span lang="en">· Vocabulary</span></th><th scope="col">Deutsches Beispiel <span lang="en">· German example</span></th><th scope="col" lang="en">English translation</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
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
 fs.writeFileSync(data.chapter,html);
}
fs.writeFileSync('assets/data/topic-translations.json',JSON.stringify(translations,null,2)+'\n');
console.log(`Built ${count} grouped examples, including all Achtung notes and alternatives.`);
