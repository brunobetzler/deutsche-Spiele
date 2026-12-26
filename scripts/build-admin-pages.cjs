const fs=require('node:fs'),cp=require('node:child_process');
const pages=cp.execFileSync('rg',['--files'],{encoding:'utf8'}).trim().split(/\r?\n/)
  .filter(file=>file.endsWith('.html')&&!file.startsWith('.')).map(file=>file.replaceAll('\\','/'))
  .filter(file=>{const html=fs.readFileSync(file,'utf8');return html.includes('study-editor-loader.js')&&!html.includes('http-equiv="refresh"');}).sort();
const file='admin-backend/pages.json',json=JSON.stringify(pages,null,2)+'\n';
if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==json)fs.writeFileSync(file,json);
console.log('Admin publishing allowlist: '+pages.length+' content pages.');
