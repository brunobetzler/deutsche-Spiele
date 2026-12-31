const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
const {parser}=require('../scripts/lib/topic-migration.cjs'),dom=require('../admin-backend/node_modules/domutils');
const data=require('../assets/data/german-word-order.json'),file='references/satzbau.html';
const before=fs.readFileSync(file,'utf8');
cp.execFileSync(process.execPath,['scripts/build-word-order.cjs']);
assert.equal(fs.readFileSync(file,'utf8'),before,'Word-order generation is stable');
const root=parser.parseDocument(before),plain=s=>{const r=parser.parseDocument(s);for(const n of dom.findAll(n=>n.attribs?.['data-order-label'],r.children))dom.removeElement(n);return dom.textContent(r).replace(/\s+/g,' ').trim();};
const ids=dom.findAll(n=>!!n.attribs?.id,root.children).map(n=>n.attribs.id);
assert.equal(new Set(ids).size,ids.length,'Every anchor stays unique');
for(const s of data.sections){
 assert(ids.includes(s.id));
 for(const p of s.panels)for(const [de,en,note,focus,code]of p.rows){
  assert(data.orderLabels[code],'Explicit order and stress labels for every example');
  assert(plain(before).includes(de));assert(plain(before).includes(en));assert(plain(before).includes(note));
  if(focus)assert(de.includes(focus));
 }
}
for(const old of data.legacy){
 const node=dom.findOne(n=>n.attribs?.id===old.id,root.children,true);
 assert(node&&node.name==='details'&&'data-study-examples'in node.attribs,'Existing deep link opens a solved disclosure: '+old.id);
 assert.equal(plain(dom.getOuterHTML(node)),plain(old.html),'Keep all existing explanations and examples: '+old.id);
}
const panel=dom.findOne(n=>n.attribs?.id==='topic-wortstellung',root.children,true);
for(const a of dom.findAll(n=>n.name==='a'&&n.attribs?.href?.startsWith('#'),[panel]))assert(ids.includes(a.attribs.href.slice(1)),'Working section link');
assert(!dom.findAll(n=>['input','textarea','form'].includes(n.name),[panel]).length,'Solved examples only');
assert.equal((before.match(/src="[^\"]*study-navigation\.js/g)||[]).length,1);
assert.equal((before.match(/href="[^\"]*study-examples\.css/g)||[]).length,1);
for(const id of ['topic-verbindungen','topic-infinitiv','dass-uebungen','wenn-uebungen','verbgruppe','nachfeld'])assert(ids.includes(id),'Preserve related lesson: '+id);
const count=data.sections.flatMap(s=>s.panels).flatMap(p=>p.rows).length;
assert.equal(count,86);
for(const example of ['Ich lege ein Buch auf den Tisch.','Ich lese JEDEN TAG einen Artikel, nicht nur einmal pro Woche.','Jeden Tag lese ich einen ARTIKEL.'])assert(plain(before).includes(example));
console.log('Word order: '+count+' bilingual examples, neutral/stressed distinctions, reflexive/subject cases and seven preserved legacy groups verified.');

const labelled=dom.findAll(n=>!!n.attribs?.['data-order-label'],root.children);
const expected=data.sections.flatMap(s=>s.panels).flatMap(p=>p.rows).length+data.legacy.reduce((n,b)=>n+b.orderLabels.flat(2).length,0);
assert.equal(labelled.length,expected,'Label every new and legacy example, including both halves of contrasts');
for(const node of labelled){const text=dom.textContent(node);assert(text.includes('Order:')&&text.includes('Emphasis:'));}

for(const label of labelled){const target=dom.findOne(n=>n.name==='b'&&n.attribs?.lang==='de',label.children,true);if(target){assert(dom.findAll(n=>n.name==='mark'&&n.attribs?.class==='word-order-stress',[label.parent]).some(n=>dom.textContent(n)===dom.textContent(target)),'Name and highlight the exact emphasis target');}else assert(dom.textContent(label).includes('No specific word prescribed'));}
