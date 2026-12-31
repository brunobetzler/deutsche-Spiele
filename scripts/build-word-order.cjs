/** Static word-order reference. Preserve the connector/infinitive panels and owner metadata. */
const fs=require('node:fs');
const {writeIfChanged}=require('./lib/static-html.cjs');
const data=require('../assets/data/german-word-order.json');
const {parser}=require('./lib/topic-migration.cjs'),dom=require('../admin-backend/node_modules/domutils');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const heading=(de,en)=>esc(de)+' <span class="topic-title-en" lang="en">— '+esc(en)+'</span>';
function label(code,target){
 const value=data.orderLabels[code];if(!value)throw Error('Missing order label: '+code);
 return '<small class="word-order-label" data-order-label="'+code+'" lang="en"><span><b>Order:</b> '+esc(value.order)+'</span><span><b>Emphasis:</b> '+(target?'<b lang="de">'+esc(target)+'</b> — ': 'No specific word prescribed — ')+esc(value.stress)+'</span></small>';
}
function stressWord(html,target){return target?html.replace(esc(target),'<mark class="word-order-stress">'+esc(target)+'</mark>'):html;}
function example([de,en,note,focus,code,target]){
 let german=esc(de);
 if(focus){if(!de.includes(focus))throw Error('Missing focus: '+focus);german=german.replace(esc(focus),'<strong>'+esc(focus)+'</strong>');}
 if(target&&!de.includes(target))throw Error('Missing emphasis target: '+target);
 return '<tr><td lang="de">'+label(code,target)+stressWord(german,target)+'</td><td lang="en">'+esc(en)+'</td><td lang="en">'+esc(note)+'</td></tr>';
}
function panel(p){return '<details data-study-examples><summary>'+heading(p.title,p.titleEn)+'</summary><div class="exercise-content"><p lang="en">'+esc(p.note)+'</p><div class="table-wrap"><table><thead><tr><th scope="col">Deutsch</th><th scope="col" lang="en">English translation</th><th scope="col" lang="en">Why this order / focus?</th></tr></thead><tbody>'+p.rows.map(example).join('\n')+'</tbody></table></div></div></details>';}
function legacy(id){
 const block=data.legacy.find(b=>b.id===id);if(!block)throw Error('Missing legacy block: '+id);
 const h=block.html.match(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/);if(!h)throw Error('Missing heading: '+id);
 const headingId=h[1].match(/id="([^"]+)"/)?.[1];
 let body=block.html.slice(block.html.indexOf(h[0])+h[0].length).replace(/<\/section>\s*$/,'');
 const root=parser.parseDocument(body);
 dom.findAll(n=>n.name==='tbody',root.children).forEach((tbody,ti)=>{
  tbody.children.filter(n=>n.name==='tr').forEach((row,ri)=>{
   const codes=block.orderLabels[ti][ri];
   const spans=dom.findAll(n=>n.name==='span'&&n.attribs?.lang==='de',[row]);
   if(spans.length===1){
    const span=spans[0],parts=dom.getInnerHTML(span,{encodeEntities:'utf8'}).split(/<br\s*\/?\s*>/i);
    if(parts.length!==codes.length)throw Error('Legacy label mismatch: '+id+' '+ri);
    span.children=parser.parseDocument(parts.map((s,i)=>{const target=block.emphasisTargets[ti][ri][i];if(target&&!dom.textContent(parser.parseDocument(s)).includes(target))throw Error('Missing legacy emphasis target');return label(codes[i],target)+stressWord(s,target);}).join('<br><br>')).children;
    span.children.forEach(n=>n.parent=span);
   }else{
    const cell=row.children.find(n=>['th','td'].includes(n.name));
    const node=parser.parseDocument(label(codes[0])).children[0];node.parent=cell;cell.children.unshift(node);
   }
  });
 });
 body=dom.getInnerHTML(root,{encodeEntities:'utf8'});
 return '<details data-study-examples id="'+id+'"><summary'+(headingId?' id="'+headingId+'"':'')+'>'+h[2]+'</summary><div class="exercise-content">'+body+'</div></details>';
}
const byId=new Map(data.sections.map(s=>[s.id,s]));
function section(id,extra=''){const s=byId.get(id);return '<section class="sheet-card conversation-notes" id="'+s.id+'"><h2>'+heading(s.title,s.titleEn)+'</h2><p lang="en">'+esc(s.intro)+'</p>'+s.panels.map(panel).join('')+extra+'</section>';}
const links=[['satzklammer','Satzgerüst','Verb positions'],['normalfolge','Normalfolge','Objects & adverbials'],['sich-subjekt','Sich und Subjekt','Reflexive pronouns'],['betonung','Betonung','Create focus'],['negation-grenzen','Negation','Scope matters'],['wortstellung-vertiefung','Vertiefung','Advanced patterns'],['satzbau-werkstatt','Sätze bauen','Solved examples']];
const navigation='<nav data-study-navigation="sticky" aria-label="Wortstellung: Abschnitte">'+links.map(([id,de,en])=>'<a href="#'+id+'">'+de+'<small lang="en">'+en+'</small></a>').join('')+'</nav>';
const intro='<section class="sheet-card conversation-notes" id="schwierige-wortstellung"><h2>'+heading(data.title,data.titleEn)+'</h2><p lang="en">'+esc(data.intro)+'</p><p class="study-note" lang="en"><strong>Read the labels above every example:</strong> Order tells you whether it is a default, a neutral alternative or a focus-driven shift. Emphasis tells you whether the voice adds contrast without changing the order. A fronted topic can be neutral; questions, subordinate clauses and scope changes are not automatically stress shifts. Bold can highlight grammar; CAPITALS specifically indicate spoken stress.</p><p lang="en">Start with sections 1–3 for everyday writing. Use 4–5 to control emphasis and meaning. Open 6 for advanced constructions and 7 for the building checklist. Each example table is a separate dropdown.</p></section>';
const negative='<section class="sheet-card conversation-notes" id="negation-grenzen"><h2>'+heading('5 · Negation und Bedeutung','Negation changes what is claimed')+'</h2><p lang="en">Stress alone cannot replace a change in grammatical scope. Decide whether you are denying a person, a time, an action or a whole subordinate claim. The explicit contrast with sondern helps make the intended reading clear.</p>'+legacy('fokus')+'</section>';
const advanced='<section class="sheet-card conversation-notes" id="wortstellung-vertiefung"><h2>'+heading('6 · Fortgeschrittene Satzmuster','Advanced clause patterns')+'</h2><p lang="en">Keep each clause’s own frame. These constructions explain important limits of the beginner shortcuts; the modal-perfect verb cluster is beyond the everyday A2 core.</p>'+['konnektoren','nachfeld','verbgruppe'].map(legacy).join('')+'</section>';
const sources='<details data-study-examples id="wortstellung-quellen"><summary>'+heading('Quellen und Hinweise','Sources and scope')+'</summary><div class="exercise-content"><p lang="en">Original learning examples; explanations checked against the sources below. This guide covers common difficult patterns and useful defaults, not every construction in German. Context and spoken prosody can license further orders.</p><ul>'+data.sources.map(([title,url])=>'<li><a href="'+esc(url)+'">'+esc(title)+'</a></li>').join('')+'</ul></div></details>';
const content=navigation+intro+section('satzklammer')+section('normalfolge',['ganz-allein','objekte','tekamolo'].map(legacy).join(''))+section('sich-subjekt')+section('betonung')+negative+advanced+section('satzbau-werkstatt')+sources;
const file='references/satzbau.html';let html=fs.readFileSync(file,'utf8');
const start=html.indexOf('<section id="topic-wortstellung"'),end=html.indexOf('<section id="topic-verbindungen"');
if(start<0||end<start)throw Error('Missing word-order panel boundaries');
html=html.slice(0,start)+'<section id="topic-wortstellung" data-topic-panel data-navigation-scope data-navigation-stacked><!-- word-order:start -->'+content+'<!-- word-order:end --></section>'+html.slice(end);
html=html.replace('Hard and advanced word order','Defaults, reflexive pronouns and focus').replace('Fokus · Pronomen · Verbgruppen','Satzgerüst · Normalfolge · Betonung');
html=html.replace('Choose one of three topics below. Each topic has its own shortcuts; solved exercises stay in dropdowns. All explanations and translations remain available in this one reference.','Choose Word order, Linking clauses or Infinitives. Word order now runs from the basic verb frame through neutral defaults and reflexive pronouns to focus and advanced cases. Open only the example group you need.');
const examplesVersion=require('node:crypto').createHash('sha256').update(fs.readFileSync('assets/css/study-examples.css')).digest('hex').slice(0,10);
html=html.replace(/study-examples\.css(?:\?[^" ]*)?(?=")/g,'study-examples.css?v='+examplesVersion);
writeIfChanged(file,html);
console.log('Built organised word-order guide: '+data.sections.reduce((n,s)=>n+s.panels.reduce((m,p)=>m+p.rows.length,0),0)+' bilingual examples; all seven existing advanced groups retained.');
