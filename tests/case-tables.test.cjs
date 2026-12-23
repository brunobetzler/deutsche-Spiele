const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
const original=[[['e','er','er','er'],['e','e','e','e'],['e','es','es','es'],['en','e','en','e']],[['en','en','en','en'],['e','e','e','e'],['e','es','es','es'],['en','e','en','e']],[['en','en','en','em'],['en','en','en','er'],['en','en','en','em'],['en','en','en','en']],[['en','en','en','en'],['en','en','en','er'],['en','en','en','en'],['en','er','en','er']]];
const legacy=fs.readFileSync('references/komparativ_superlativ.html','utf8');
const legacyTable=legacy.match(/<table class="case-table"[^>]*>([\s\S]*?)<\/table>/)[1];
let r=0;
for(const row of legacyTable.matchAll(/<tr class="row-[^"]+">([\s\S]*?)<\/tr>/g)){
  let c=0;
  for(const cell of row[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)){
    if(!cell[1].includes('line-row'))continue;
    assert.deepEqual([...cell[1].matchAll(/<span class="adj-tag">-([a-z]+)<\/span>/g)].map(m=>m[1]),original[r][c++]);
  }
  assert.equal(c,4);r++;
}
assert.equal(r,4);
const data=require('../assets/data/case-patterns.json'),file='references/kasus_adjektivendungen.html',html=fs.readFileSync(file,'utf8');
const expected=[
 [['e','er','er'],['e','e','e'],['e','es','es'],['en','en','e']],
 [['en','en','en'],['e','e','e'],['e','es','es'],['en','en','e']],
 [['en','en','em'],['en','en','er'],['en','en','em'],['en','en','en']],
 [['en','en','en'],['en','en','er'],['en','en','en'],['en','en','er']]
];
const flat=data.rows.flatMap(row=>row.cells),plain=s=>s.replaceAll('[[','').replaceAll(']]','');
assert.equal(data.rows.length,4);
for(let i=0;i<4;i++){
  assert.equal(data.rows[i].cells.length,4);
  data.rows[i].cells.forEach((cell,j)=>{
    assert.deepEqual(cell.groups.map(g=>g.type),['bestimmt','gemischt','ohne']);
    assert.deepEqual(cell.groups.map(g=>g.ending),expected[i][j]);
    for(const g of cell.groups)assert(g.forms.length>0);
  });
}
const forms=kind=>flat.map(c=>{const f=c.groups.flatMap(g=>g.forms).find(f=>f.kind===kind);return f?plain(f.text):null;});
assert.deepEqual(forms('bestimmt'),['der','die','das','die','den','die','das','die','dem','der','dem','den','des','der','des','der']);
assert.deepEqual(forms('dies'),['dieser','diese','dieses','diese','diesen','diese','dieses','diese','diesem','dieser','diesem','diesen','dieses','dieser','dieses','dieser']);
assert.deepEqual(forms('jen'),['jener','jene','jenes','jene','jenen','jene','jenes','jene','jenem','jener','jenem','jenen','jenes','jener','jenes','jener']);
for(const stem of ['welch','solch'])assert.deepEqual(forms(stem),forms('dies').map(f=>f.replace('dies',stem)));
assert(!html.includes('id="weitere-artikelmuster"'),'Removed supplementary explanation stays absent');
assert.deepEqual(forms('possessiv'),['mein','meine','mein','meine','meinen','meine','mein','meine','meinem','meiner','meinem','meinen','meines','meiner','meines','meiner']);
assert.deepEqual(forms('kein'),['kein','keine','kein','keine','keinen','keine','kein','keine','keinem','keiner','keinem','keinen','keines','keiner','keines','keiner']);
assert.deepEqual(forms('unbestimmt'),['ein','eine','ein',null,'einen','eine','ein',null,'einem','einer','einem',null,'eines','einer','eines',null]);
assert.deepEqual(forms('all'),[null,null,null,'alle',null,null,null,'alle',null,null,null,'allen',null,null,null,'aller']);
for(const stem of ['welch','solch']){assert(forms(stem+'-unflektiert').every(v=>v===stem));assert.deepEqual(forms(stem+'-ein'),forms('unbestimmt').map(v=>v?stem+' '+v:null));}
assert(forms('wessen').every(s=>s==='wessen'));
assert(flat.every(c=>c.groups.find(g=>g.type==='ohne').forms.some(f=>f.kind==='wessen')));
assert(forms('ohne').every(s=>s==='Ø'));
assert.equal(flat[11].nounEnding,'+n');
assert.equal(flat[12].nounEnding,'-(e)s');assert.equal(flat[14].nounEnding,'-(e)s');
const table=html.match(/<table class="case-table"[^>]*>([\s\S]*?)<\/table>/)[1];
assert.equal((table.match(/data-pattern=/g)||[]).length,48);
assert.equal((table.match(/class="case-article-form"/g)||[]).length,216);
assert.deepEqual([...table.matchAll(/<span class="adj-tag">-([a-z]+)<\/span>/g)].map(m=>m[1]),expected.flat(2));
assert.equal((table.match(/class="case-noun-hint"/g)||[]).length,3);
assert(html.includes('study-case-tables.css')&&legacy.includes('study-case-tables.css'));
cp.execFileSync(process.execPath,['scripts/build-case-pattern-table.cjs']);
assert.equal(fs.readFileSync(file,'utf8'),html,'Grouped table generation stays stable');
console.log('Verified all cases, 216 determiner forms, 48 shared adjective endings and noun reminders; comparison table remains unchanged.');
