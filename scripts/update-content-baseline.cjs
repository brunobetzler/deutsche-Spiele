const fs=require('node:fs'),cp=require('node:child_process'),crypto=require('node:crypto');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const text=h=>h.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const manifest={pages:{},studyTables:{},annotations:{}};
for(const f of cp.execFileSync('rg',['--files'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(f=>f.endsWith('.html')&&!f.startsWith('.'))){
 const h=fs.readFileSync(f,'utf8'),file=f.replaceAll('\\','/');manifest.pages[file]=hash(text(h));
 manifest.annotations[file]=hash(JSON.stringify([...h.matchAll(/<mark\b[^>]*>[\s\S]*?<\/mark>|<(?:audio|source|img)\b[^>]*>/g)].map(m=>m[0])));
}
for(const file of fs.readdirSync('assets/data/study').filter(f=>f.endsWith('.json'))){const data=JSON.parse(fs.readFileSync('assets/data/study/'+file,'utf8'));manifest.studyTables[data.chapter]={source:file,count:data.rows.length,hash:hash(JSON.stringify(data))};}
fs.writeFileSync('tests/content-integrity.json',JSON.stringify(manifest,null,2)+'\n');console.log('Updated study-content baseline; review intentional content changes.');
