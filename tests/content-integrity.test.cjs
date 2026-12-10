const fs=require('node:fs'),crypto=require('node:crypto'),vm=require('node:vm'),assert=require('node:assert/strict');
const baseline=JSON.parse(fs.readFileSync('tests/content-integrity.json','utf8'));
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const text=html=>html.replace(/<section class="quiz-launcher"[\s\S]*?<\/section>/g,'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
for(const [file,expected]of Object.entries(baseline.annotations||{})){const h=fs.readFileSync(file,'utf8');const parts=[...h.matchAll(/<mark\b[^>]*>[\s\S]*?<\/mark>|<(?:audio|source|img)\b[^>]*>/g)].map(m=>m[0]);assert.equal(hash(JSON.stringify(parts)),expected,'Highlights or media changed: '+file);}
let questions=0;for(const [file,expected] of Object.entries(baseline.pages)){assert.equal(hash(text(fs.readFileSync(file,'utf8'))),expected,'Learning text changed: '+file);}
for(const [file,expected]of Object.entries(baseline.quizzes)){
 const html=fs.readFileSync(file,'utf8');assert(html.includes('src="../../assets/js/quiz-loader.js"'),'Missing shared quiz loader: '+file); const source=html.match(/data-quiz-src="([^"]+)"/)[1];const payload=require('node:path').resolve(require('node:path').dirname(file),source);const ctx={window:{}};vm.runInNewContext(fs.readFileSync(payload,'utf8'),ctx);assert.equal(ctx.window.quizData.length,expected.count,file);assert.equal(hash(JSON.stringify(ctx.window.quizData)),expected.hash,'Quiz changed: '+file);questions+=expected.count;
 const definitions=ctx.window.QUIZ_TOPIC_GROUPS[file.split('/').pop()]||[];assert.equal(hash(JSON.stringify(definitions)),expected.groupsHash,'Topic groups changed: '+file);
}
console.log('Content preserved: '+Object.keys(baseline.pages).length+' HTML pages and '+questions+' quiz questions, including translations, accepted answers and hints.');
