const fs=require('fs');const expected=[[['e','er','er','er'],['e','e','e','e'],['e','es','es','es'],['en','e','en','e']],[['en','en','en','en'],['e','e','e','e'],['e','es','es','es'],['en','e','en','e']],[['en','en','en','em'],['en','en','en','er'],['en','en','en','em'],['en','en','en','en']],[['en','en','en','en'],['en','en','en','er'],['en','en','en','en'],['en','er','en','er']]];for(const p of ['references/kasus_adjektivendungen.html','references/komparativ_superlativ.html']){const h=fs.readFileSync(p,'utf8'),t=h.match(/<table class="case-table"[^>]*>([\s\S]*?)<\/table>/)[1];let r=0;for(const row of t.matchAll(/<tr class="row-[^"]+">([\s\S]*?)<\/tr>/g)){let c=0;for(const cell of row[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)){if(!cell[1].includes('line-row'))continue;const originalLines=cell[1].replace(/<div class="line-row line-(?:dies|all)">[\s\S]*?<\/div>/g,'');const endings=[...originalLines.matchAll(/<span class="adj-tag">-([a-z]+)<\/span>/g)].map(m=>m[1]);if(JSON.stringify(endings)!==JSON.stringify(expected[r][c]))throw Error(p+' '+r+','+c+' '+endings);c++;}if(c!==4)throw Error('Column count');r++;}if(r!==4)throw Error('Row count');if(!h.includes('study-case-tables.css'))throw Error('Missing shared CSS');console.log(p+': all 64 adjective endings verified.');}

const assert=require('node:assert/strict');
const diesHtml=fs.readFileSync('references/kasus_adjektivendungen.html','utf8');
const diesRows=[...diesHtml.matchAll(/<div class="line-row line-dies"><span class="article-text">dies<u>(.*?)<\/u>(.*?)<\/span><span class="adj-tag">-(e|en)<\/span><\/div>/g)];
assert.deepEqual(diesRows.map(m=>m[1]),['er','e','es','e','en','e','es','e','em','er','em','en','es','er','es','er']);
assert.deepEqual(diesRows.map(m=>m[3]),['e','e','e','en','en','e','e','en','en','en','en','en','en','en','en','en']);
assert(diesRows[11][2].includes('+n'),'Keep the dative plural noun ending');
assert(diesRows[12][2].includes('-(e)s')&&diesRows[14][2].includes('-(e)s'),'Keep masculine and neuter genitive noun endings');
console.log('All 16 dies- forms, weak adjective endings and noun-ending reminders verified.');

const alleRows=[...diesHtml.matchAll(/<div class="line-row line-all"><span class="article-text">all<u>(.*?)<\/u>(.*?)<\/span><span class="adj-tag">-(.*?)<\/span><\/div>/g)];
assert.deepEqual(alleRows.map(m=>m[1]),['e','e','en','er']);
assert.deepEqual(alleRows.map(m=>m[3]),['en','en','en','en']);
assert(alleRows[2][2].includes('+n'),'Allen keeps the dative plural noun reminder');
console.log('Alle, alle, allen, aller: all four plural cases and adjective -en verified.');
