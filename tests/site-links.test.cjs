/** Validate every tracked HTML page, including the offline chapter redirects. */
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const {parser}=require('../scripts/lib/topic-migration.cjs'),dom=require('../admin-backend/node_modules/domutils');
const files=cp.execFileSync('git',['ls-files','-z','*.html'],{encoding:'utf8'}).split('\0').filter(Boolean).filter(f=>!f.includes('node_modules'));
const documents=new Map(files.map(file=>[file,parser.parseDocument(fs.readFileSync(file,'utf8'))]));
const anchors=new Map();
for(const [file,doc]of documents){
 const ids=dom.findAll(n=>!!n.attribs?.id,doc.children).map(n=>n.attribs.id);
 assert.equal(ids.length,new Set(ids).size,'Duplicate IDs: '+file);anchors.set(file,new Set(ids));
}
for(const [file,doc]of documents)for(const node of dom.findAll(n=>n.attribs?.href||n.attribs?.src,doc.children)){
 for(const attr of ['href','src']){
  const raw=node.attribs[attr];if(!raw||/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw))continue;
  const url=new URL(raw,'https://study.invalid/'+file),destination=decodeURIComponent(url.pathname.slice(1));
  assert(fs.existsSync(destination),'Missing local file: '+file+' → '+raw);
  if(url.hash&&anchors.has(destination))assert(anchors.get(destination).has(decodeURIComponent(url.hash.slice(1))),'Missing anchor: '+file+' → '+raw);
 }
}
console.log('Site links: '+files.length+' HTML pages, all local files and anchors resolve, no duplicate IDs.');
