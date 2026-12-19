/** Keep the launcher, lazy runtime and toolbar CSS on the same cache version. */
const fs=require('node:fs'),cp=require('node:child_process'),crypto=require('node:crypto');
const assets=['assets/js/study-editor-loader.js','assets/js/study-editor.js','assets/css/study-editor.css'];
const version=()=>crypto.createHash('sha256').update(assets.map(p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')).join('\n')).digest('hex').slice(0,12);
function sync(){const v=version();let count=0;for(const file of cp.execFileSync('rg',['--files'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(p=>p.endsWith('.html')&&!p.startsWith('.'))){const before=fs.readFileSync(file,'utf8');if(!before.includes('study-editor-loader.js'))continue;const after=before.replace(/((?:src|href)="[^"?]*study-editor(?:-loader)?\.(?:js|css))(?:\?[^" ]*)?("\s*)/g,'$1?v='+v+'$2');if(after!==before)fs.writeFileSync(file,after);count++;}console.log('Editor cache version '+v+' synchronized on '+count+' pages.');}
module.exports={version};if(require.main===module)sync();
