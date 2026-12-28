const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const pages=cp.execFileSync('rg',['--files'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(f=>f.endsWith('.html')&&!f.startsWith('.'));let contentPages=0;
for(const file of pages){const html=fs.readFileSync(file,'utf8');if(/http-equiv="refresh"/.test(html))continue;contentPages++;assert(!/fonts\.(googleapis|gstatic)\.com/.test(html),'External font request: '+file);for(const audio of html.matchAll(/<audio\b[^>]*>/g))assert(audio[0].includes('preload="none"'),'Audio preloads before play: '+file);
 if(/^(?:chapters|themen|grammatik)[\\/]/.test(file)){let initialJS=0;for(const m of html.matchAll(/<script\b[^>]*?\ssrc="([^"]+)"[^>]*>/g)){assert(!/quiz-engine|quiz-loader|topic-tests|data\/quizzes/.test(m[1]),'Removed quiz runtime returned: '+file);if(!/^[a-z]+:/.test(m[1]))initialJS+=fs.statSync(path.resolve(path.dirname(file),m[1].split(/[?#]/)[0])).size;}assert(initialJS<=40*1024,'Initial JS budget exceeded: '+file+' ('+initialJS+' bytes)');}
}
assert(fs.statSync('assets/data/chapter-topics.js').size<=32*1024,'Homepage topic index exceeds 32 KiB');
console.log('Lightweight budgets passed: '+contentPages+' pages; no external fonts or eager audio; chapter startup JS ≤40 KiB; topic index ≤32 KiB.');
