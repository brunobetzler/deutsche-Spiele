const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const baseline=JSON.parse(fs.readFileSync('tests/content-integrity.json','utf8'));
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const text=html=>html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
for(const [file,expected]of Object.entries(baseline.annotations||{})){const h=fs.readFileSync(file,'utf8');const parts=[...h.matchAll(/<mark\b[^>]*>[\s\S]*?<\/mark>|<(?:audio|source|img)\b[^>]*>/g)].map(m=>m[0]);assert.equal(hash(JSON.stringify(parts)),expected,'Highlights or media changed: '+file);}
for(const [file,expected]of Object.entries(baseline.pages))assert.equal(hash(text(fs.readFileSync(file,'utf8'))),expected,'Learning text changed: '+file);
let count=0;for(const [file,expected]of Object.entries(baseline.studyTables||{})){const data=JSON.parse(fs.readFileSync('assets/data/study/'+expected.source,'utf8'));assert.equal(hash(JSON.stringify(data)),expected.hash,'Study source changed: '+file);assert.equal(data.rows.length,expected.count);count+=expected.count;}
console.log('Content preserved: '+Object.keys(baseline.pages).length+' HTML pages and '+count+' study examples, including Achtung and alternate expressions.');
