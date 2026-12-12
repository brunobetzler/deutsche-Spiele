/** Render modal-particle cases as aligned static example rows. */
const fs=require('node:fs');
const groups=JSON.parse(fs.readFileSync('assets/data/modal-particles.json','utf8'));
const file='references/modalpartikeln.html';let html=fs.readFileSync(file,'utf8');
const caption=html.indexOf('<caption id="partikeln">'),start=html.indexOf('<tbody>',caption)+7,end=html.indexOf('</tbody>',start);
if(caption<0||start<7||end<0)throw Error('Particle overview missing');
const rows=groups.flatMap(group=>{
 const size=group.cases.reduce((n,c)=>n+c.examples.length,0);let first=true;
 return group.cases.flatMap(use=>use.examples.map((example,index)=>{
  const label=first?`<th scope="rowgroup" rowspan="${size}" class="particle-label">${group.particle}</th>`:'';first=false;
  return `<tr>${label}${index===0?`<td rowspan="${use.examples.length}">${use.effect}</td>`:''}<td lang="de">${example.de}</td><td>${example.meaning}</td></tr>`;
 }));
}).join('\n');
html=html.slice(0,start)+'\n'+rows+'\n'+html.slice(end);fs.writeFileSync(file,html);
console.log(`Built ${groups.length} particle groups and ${rows.split('\n').length} aligned example rows.`);
