const fs=require('node:fs'),assert=require('node:assert/strict');
const directory='assets/data/study/';
const titles=new Set();let groups=0,notes=0;
const head=term=>term.split(/[,(·]/)[0].trim().toLocaleLowerCase('de');
for(const file of fs.readdirSync(directory).filter(f=>f.endsWith('.json'))){
  const data=JSON.parse(fs.readFileSync(directory+file,'utf8'));
  for(const group of data.groups){
    assert(!titles.has(group.title),'Repeated topic title: '+group.title);titles.add(group.title);groups++;
    const entries=group.entries||[...new Map(group.rows.map(i=>[data.rows[i].term||data.rows[i].de,{term:data.rows[i].term||data.rows[i].de}])).values()];
    const words=new Set();
    for(const entry of entries){
      const key=head(entry.term);assert(!words.has(key),'Repeated lexical heading: '+group.title+' / '+entry.term);words.add(key);
      const pairs=new Set();
      for(const example of entry.examples||[]){const pair=example.de+'|'+example.en;assert(!pairs.has(pair),'Repeated example: '+entry.term);pairs.add(pair);}
      if(entry.noteEn){assert(entry.noteEn.split(/\s+/).length<=40,'Keep usage notes short: '+entry.term);notes++;}
    }
  }
}
const bank=JSON.parse(fs.readFileSync(directory+'a1-kapitel-7.json')).groups.find(g=>g.id==='bank');
assert(bank.entries.some(e=>e.term==='noch heute'&&e.noteEn.includes('not a compulsory deadline')));
const a2=JSON.parse(fs.readFileSync(directory+'a2-kapitel-4.json'));
assert(a2.groups.find(g=>g.id==='a2-4-unterlagen').entries.some(e=>e.term.startsWith('stehen')&&e.noteEn.includes('liegen')));
assert(a2.groups.find(g=>g.id==='a2-4-verlust-polizei').entries.some(e=>e.term==='man'&&e.noteEn.includes('der Mann')));
const html=fs.readFileSync('themen/verwaltung.html','utf8');
assert(html.includes('class="vocabulary-note"'));
assert(html.includes('Reporting loss and theft'));
assert(notes>=20);
console.log(`Vocabulary curation: ${groups} distinct topic titles, unique lexical headings, no repeated added example pairs and ${notes} concise usage notes.`);
