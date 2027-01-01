/** Refresh shared asset URLs without changing lesson text or published edits. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const {writeIfChanged}=require('./lib/static-html.cjs');
const assets=new Set(['study-readability.css','study-vocabulary.css','study-tables.js','study-table-tools.js','topic-document.js','study-tabs.js','study-navigation.js']);
function sync(){
  const hashes=new Map();let changed=0;
  for(const file of cp.execFileSync('rg',['--files'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(file=>file.endsWith('.html')&&!file.startsWith('.'))){
    const before=fs.readFileSync(file,'utf8');
    const after=before.replace(/((?:href|src)=")([^"?#]+)(?:\?[^"#]*)?(")/g,(match,start,url,end)=>{
      if(!assets.has(path.posix.basename(url))||/^[a-z]+:/i.test(url))return match;
      const asset=path.resolve(path.dirname(file),url);
      if(!hashes.has(asset))hashes.set(asset,crypto.createHash('sha256').update(fs.readFileSync(asset)).digest('hex').slice(0,10));
      return start+url+'?v='+hashes.get(asset)+end;
    });
    if(after!==before){writeIfChanged(file,after);changed++;}
  }
  console.log('Refreshed shared study asset versions on '+changed+' pages.');
}
module.exports=sync;
if(require.main===module)sync();
