/** Render modal-particle cases as aligned static example rows. */
const fs=require('node:fs');
const groups=JSON.parse(fs.readFileSync('assets/data/modal-particles.json','utf8'));
const file='references/modalpartikeln.html';let html=fs.readFileSync(file,'utf8');
const caption=html.indexOf('<caption id="partikeln">'),start=html.indexOf('<tbody>',caption)+7,end=html.indexOf('</tbody>',start);
if(caption<0||start<7||end<0)throw Error('Particle overview missing');
const idFor = group => 'particle-' + group.particle.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '');
const rows=groups.flatMap(group=>{
 const size=group.cases.reduce((n,c)=>n+c.examples.length,0);let first=true;
 return group.cases.flatMap(use=>use.examples.map((example,index)=>{
  const anchor=first?` id="${idFor(group)}"`:'';
  const label=first?`<th scope="rowgroup" rowspan="${size}" class="particle-label">${group.particle}</th>`:'';first=false;
  return `<tr${anchor}>${label}${index===0?`<td rowspan="${use.examples.length}">${use.effect}</td>`:''}<td lang="de">${example.de}</td><td>${example.meaning}${example.note || ''}</td></tr>`;
 }));
}).join('\n');
html=html.slice(0,start)+'\n'+rows+'\n'+html.slice(end);
const nav='<!-- particle-navigation:start --><nav data-study-navigation="sticky" class="particle-shortcuts" aria-label="Modal particle topics"><a href="#grundidee">Grundidee</a>'+groups.map(group=>`<a href="#${idFor(group)}">${group.particle}</a>`).join('')+'<a href="#ja-doch">ja oder doch?</a><a href="#unterschiede">Nicht verwechseln</a></nav><!-- particle-navigation:end -->';
if(html.includes('<!-- particle-navigation:start -->'))html=html.replace(/<!-- particle-navigation:start -->[\s\S]*?<!-- particle-navigation:end -->/,nav);
else html=html.replace('<h1>Modalpartikeln</h1>','<h1>Modalpartikeln</h1>'+nav);
fs.writeFileSync(file,html);
console.log(`Built ${groups.length} particle groups and ${rows.split('\n').length} aligned example rows.`);
