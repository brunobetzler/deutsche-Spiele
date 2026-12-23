const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
const topics=require('../assets/data/a2-speaking-part2.json'),guide=require('../assets/data/a2-speaking-part2-guide.json');
const file='pruefung/a2.html',before=fs.readFileSync(file,'utf8');
cp.execFileSync(process.execPath,['scripts/build-a2-speaking-part2.cjs']);
assert.equal(fs.readFileSync(file,'utf8'),before,'Part 2 generation stays stable');
assert.equal(topics.length,9);
for(const t of topics){assert(before.includes(t.deHtml));assert(before.includes(t.mapHtml));assert(t.openings.length>=3);}
assert.deepEqual(guide.steps.map(s=>s[0]),['1','8','1']);
assert(before.indexOf('id="teil2-aufbau"')>before.indexOf('id="sprechen-teil2"'));
assert(before.indexOf('id="teil2-aufbau"')<before.indexOf('id="teil2-verbindungen"'));
const music=topics.find(t=>t.id==='teil2-musik');
assert(music.deHtml.includes('Ich höre gern Rap.'));
assert.equal(music.deHtml.replace(/<[^>]+>/g,' ').split(/[.!?]+/).filter(s=>s.trim()).length,10);
for(const phrase of ['Welche Musik?','Wann hören Sie Musik?','Lieblingslied?','Konzerte?','beim Kochen','im Bus sitze','ab und zu','recht günstig','entspannen','Auf uns'])assert((music.mapHtml+JSON.stringify(music.alternatives)).includes(phrase),phrase);
console.log('Part 2: English structure guide, all nine models, ten-sentence rap presentation and worksheet alternatives verified.');

assert.equal(music.alternatives.branches.length,4);
assert.equal(music.alternatives.frames.length,5);
assert(before.includes('class="speaking-alternatives-grid"'));
