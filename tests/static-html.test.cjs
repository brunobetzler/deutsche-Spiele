const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const {replaceMarkedBlock,writeIfChanged}=require('../scripts/lib/static-html.cjs');
assert.equal(replaceMarkedBlock('before<!--s-->old<!--e-->after','<!--s-->','<!--e-->','new','</main>'),'before<!--s-->new<!--e-->after');
assert.equal(replaceMarkedBlock('<main></main>','<!--s-->','<!--e-->','new','</main>'),'<main><!--s-->new<!--e-->\n</main>');
for(const html of ['<!--s-->missing end','<!--e-->missing start','<!--e--><!--s-->','<!--s--><!--s--><!--e-->']) {
  assert.throws(()=>replaceMarkedBlock(html,'<!--s-->','<!--e-->','new','</main>'));
}
assert.throws(()=>replaceMarkedBlock('no insertion point','<!--s-->','<!--e-->','new','</main>'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'study-static-'));
try {
  const file=path.join(dir,'page.html');fs.writeFileSync(file,'same');
  fs.utimesSync(file,new Date(0),new Date(0));
  const before=fs.statSync(file).mtimeMs;
  assert.equal(writeIfChanged(file,'same'),false);
  assert.equal(fs.statSync(file).mtimeMs,before,'Unchanged builds do not touch the file');
  assert.equal(writeIfChanged(file,'new'),true);
  assert.equal(fs.readFileSync(file,'utf8'),'new');
} finally {fs.rmSync(dir,{recursive:true});}
for(const [script,file] of [
  ['build-a2-speaking-part2.cjs','pruefung/a2.html'],
  ['build-city-workshop.cjs','chapters/A2/A2_KAPITEL_3.html'],
  ['build-case-pattern-table.cjs','references/kasus_adjektivendungen.html'],
  ['build-adjective-ending-exercises.cjs','references/kasus_adjektivendungen.html']
]) {
  const before=fs.readFileSync(file,'utf8'),mtime=fs.statSync(file).mtimeMs;
  cp.execFileSync(process.execPath,['scripts/'+script]);
  assert.equal(fs.readFileSync(file,'utf8'),before,script+' preserves generated content');
  assert.equal(fs.statSync(file).mtimeMs,mtime,script+' skips unchanged output');
}
console.log('Static builders preserve output, skip unchanged writes and reject malformed generated blocks.');

const chapters=fs.readdirSync('assets/data/study').filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync('assets/data/study/'+f,'utf8')).chapter);
const files=[...chapters,'index.html','assets/data/topic-translations.json','assets/data/chapter-topics.js'];
const snapshots=files.map(file=>({file,text:fs.readFileSync(file,'utf8'),mtime:fs.statSync(file).mtimeMs}));
for(const script of ['scripts/build-study-tables.cjs','sync-topics.cjs'])cp.execFileSync(process.execPath,[script]);
for(const {file,text,mtime} of snapshots){assert.equal(fs.readFileSync(file,'utf8'),text);assert.equal(fs.statSync(file).mtimeMs,mtime,'Global builds leave unchanged files untouched: '+file);}
console.log('Global vocabulary and topic builds skip all unchanged chapter, homepage and index writes.');
