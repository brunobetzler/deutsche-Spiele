const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
const source=require('../assets/data/study/a2-kapitel-3.json'),d=source.politeRequests;
assert.equal(d.exercises.length,6);assert.equal(d.roleplays.length,4);assert.equal(d.reactions.length,3);
assert(d.exercises[1].sourceStarter.includes('Könnt ihr'));
assert(d.exercises[1].request.startsWith('Könntet ihr'));
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const file='references/german_verb_conjugation_reference.html',grammar=fs.readFileSync(file,'utf8'),chapter=fs.readFileSync(source.chapter,'utf8');
assert(grammar.includes('id="konjunktiv-ii-uebungen"'));
for(const item of d.exercises)for(const key of ['scenario','request','en','group'])assert(grammar.includes(esc(item[key])));
for(const role of d.roleplays){
  assert(chapter.includes(esc(role.roleA)));assert(chapter.includes(esc(role.roleB)));
  for(const speaker of ['A','B'])assert(role.turns.filter(([who,de])=>who===speaker&&/\bKönnt(?:e|est|et|en)\b/iu.test(de)).length>=2,'Two polite requests per person: '+role.id+' / '+speaker);
  for(const [,de,en]of role.turns){assert(chapter.includes(esc(de)));assert(chapter.includes(esc(en)));}
}
const route=require('../assets/data/topic-migration.json').sections.find(s=>s.source.endsWith('#hoeflich-um-hilfe-bitten'));
assert(route.target.startsWith('themen/sprache.html#'));assert.equal(route.kind,'expressions');
assert(grammar.includes('../'+route.target));
const page=fs.readFileSync('themen/sprache.html','utf8');assert(page.includes('german_verb_conjugation_reference.html#konjunktiv-ii-uebungen'));
cp.execFileSync(process.execPath,['scripts/build-polite-roleplays.cjs']);assert.equal(fs.readFileSync(source.chapter,'utf8'),chapter);
cp.execFileSync(process.execPath,['scripts/build-konjunktiv-ii.cjs']);assert.equal(fs.readFileSync(file,'utf8'),grammar);
console.log('Polite requests: six solved Konjunktiv II situations, four bilingual roleplays, two requests per person, reaction phrases, correct placement and stable builds verified.');
