const assert = require('node:assert/strict');
const fs = require('node:fs');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const vm = require('node:vm');
const data = require('../assets/data/arena-a2.json');
assert.equal(data.tests.length, 10);
const sections = [data.documents.introduction, ...data.tests.map(test => test.book), data.documents.appendix];
assert.deepEqual(sections.flatMap(section => Array.from({length: section.end - section.start + 1}, (_, i) => section.start + i)), Array.from({length:256}, (_, i) => i + 1), 'Keep every original book page once and in order');
const tracks = [data.introTrack, ...data.tests.flatMap(test => test.tracks)];
assert.deepEqual(tracks.map(track => track.number), Array.from({length:131}, (_, i) => i));
for (const test of data.tests) {
  assert.deepEqual(test.skills.map(skill => skill.key), ['lesen','hoeren','schreiben','sprechen']);
  assert.equal(test.skills.at(-1).end,test.book.end);
  for (let index=0;index<test.skills.length;index++) {
    const skill=test.skills[index];
    assert(skill.start>=test.book.start && skill.end>=skill.start && skill.end<=test.book.end);
    if(index) assert.equal(skill.start,test.skills[index-1].end+1,'Skill PDFs keep adjacent source pages');
  }
  assert.equal(test.tracks.length, 13);
  assert(test.tracks.every(track => track.test === test.number));
  assert.deepEqual(test.tracks.map(track => track.part), [...Array(5).fill('1'), '2', ...Array(5).fill('3'), '4a', '4b']);
  assert(test.solutionsPage >= 2 && test.solutionsPage <= 16);
  assert(test.transcriptsPage >= 2 && test.transcriptsPage <= 30);
}
const assets = [...Object.values(data.documents), ...data.tests.map(test => test.book), ...data.tests.flatMap(test=>test.skills), ...tracks];
assert.equal(new Set(assets.map(asset => asset.file)).size, assets.length);
for (const asset of assets) {
  assert.equal(fs.statSync(asset.file).size, asset.bytes, asset.file);
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(asset.file)).digest('hex'), asset.sha256, 'Imported asset unchanged: ' + asset.file);
  assert(asset.bytes < 100 * 1024 * 1024);
}
const page = fs.readFileSync('pruefung/a2.html', 'utf8');
const html = page.match(/<!-- arena-tests:start -->([\s\S]*?)<!-- arena-tests:end -->/)[1];
assert(!html.includes('<iframe'), 'PDF frames are created only on request');
assert.equal((html.match(/<audio controls preload="none"/g) || []).length, 11);
assert(!/<audio[^>]+src=/.test(html), 'Audio source is assigned on user action');
assert.equal((html.match(/data-arena-track=/g) || []).length, 131);
assert.equal((html.match(/class="arena-test"/g) || []).length, 11);
assert.equal((html.match(/data-arena-skill=/g) || []).length,40,'Four separate skill choices per test');
assert(!html.includes('Aufgaben · Tasks'),'No combined tasks button');
for(const test of data.tests) for(const skill of test.skills) assert(html.includes('../'+skill.file));
assert(page.includes('data-study-navigation="sticky"') && html.includes('data-study-navigation="scroll"'));
assert(page.includes('href="#modelltests"'), 'Full tests share the main A2 skill navigation');
assert(page.includes('id="sprechen-teil1"') && page.includes('id="sprechen-teil2"') && page.includes('id="schreiben"'), 'Keep existing training in the same page');
for (const entry of ['index.html', 'pruefung/index.html']) assert(!fs.readFileSync(entry,'utf8').includes('href="arena-a2.html"'), 'No separate Arena destination');
assert(fs.readFileSync('pruefung/arena-a2.html','utf8').includes('url=a2.html#modelltests'), 'Old bookmarks redirect to the merged page');
for (const link of html.matchAll(/(?:href|data-arena-track|data-arena-preview)="(\.\.\/[^"#?]+)[^" ]*"/g)) assert(fs.existsSync(require('node:path').resolve('pruefung', link[1])), link[1]);
cp.execFileSync(process.execPath, ['scripts/build-arena-a2.cjs']);
assert.equal(fs.readFileSync('pruefung/a2.html', 'utf8'), page, 'Merged builder is stable');

// Verify lazy player behavior without requesting or playing actual media.
let click;
const buttons = [];
const extraTest={}, resources={before(node){assert.equal(node,extraTest);this.moved=true;}};
const root = {querySelector(selector){return selector==='#zusatztest-11'?extraTest:selector==='#arena-materialien'?resources:null;},addEventListener(type, fn){ click = fn; }, querySelectorAll(selector){ return selector === 'details.arena-test' ? [] : buttons; }};
const makePanel = () => {
  const audio = {dataset:{}, paused:0, played:0, pause(){this.paused++;}, play(){this.played++; return Promise.resolve();}};
  const now = {}, link = {};
  return {audio, now, link, querySelector(selector){return selector==='audio' ? audio : selector==='[data-arena-now]' ? now : link;}};
};
const a = makePanel(), b = makePanel();
const button = (panel, file) => ({dataset:{arenaTrack:file, title:file}, closest(){return panel;}, setAttribute(){}});
buttons.push(button(a, 'first.mp3'), button(a, 'second.mp3'), button(b, 'other.mp3'));
vm.runInNewContext(fs.readFileSync('assets/js/arena-a2.js','utf8'), {document:{querySelector(){return root;}}});
assert(resources.moved,'Test 11 appears before resources without changing saved editor source IDs');
assert(page.includes('<h2>11 Modelltests</h2>'));
assert.equal(a.audio.src, undefined);
function select(track){click({target:{closest(selector){return selector==='[data-arena-track]' ? track : null;}}});}
select(buttons[0]); assert.equal(a.audio.src,'first.mp3'); assert.equal(a.audio.played,1); assert.equal(a.link.href,'first.mp3');
select(buttons[1]); assert.equal(a.audio.src,'second.mp3'); assert.equal(a.now.textContent,'second.mp3');
select(buttons[2]); assert.equal(a.audio.paused,1,'Stop the previous test before playing another'); assert.equal(b.audio.played,1);
console.log('Arena A2: 256 book pages, 131 unchanged tracks, ten matched tests, valid links, stable build and lazy audio passed.');

// Wider previews preserve companion page anchors and hide the thumbnail sidebar.
let previewClick, frame;
const viewer = {replaceChildren(value){frame=value;},requestFullscreen(){return Promise.resolve();}};
const fullscreen = {hidden:true};
let skillPaused=0;
const skillAudio={hidden:true,querySelector(){return {pause(){skillPaused++;}};}};
const preview = {dataset:{arenaPreview:'../answers.pdf#page=2',title:'Answers'},closest(){return panel;},setAttribute(){}};
const panel = {querySelector(selector){return selector==='[data-arena-viewer]' ? viewer : selector==='.arena-audio' ? skillAudio : fullscreen;},querySelectorAll(){return [preview];},contains(){return true;}};
const previewRoot = {addEventListener(type,fn){previewClick=fn;},querySelectorAll(selector){return selector==='details.arena-test' ? [] : [preview];}};
vm.runInNewContext(fs.readFileSync('assets/js/arena-a2.js','utf8'),{document:{querySelector(){return previewRoot;},createElement(){return {remove(){}};}}});
previewClick({target:{closest(selector){return selector==='[data-arena-preview]' ? preview : null;}}});
assert.equal(frame.src,'../answers.pdf#page=2&view=FitH&navpanes=0');
assert.equal(fullscreen.hidden,false);
preview.dataset.arenaSkill='hoeren';
previewClick({target:{closest(selector){return selector==='[data-arena-preview]' ? preview : null;}}});
assert.equal(skillAudio.hidden,false,'Hören reveals matching audio');
preview.dataset.arenaSkill='sprechen';
previewClick({target:{closest(selector){return selector==='[data-arena-preview]' ? preview : null;}}});
assert.equal(skillAudio.hidden,true,'Other skills hide the listening panel');
assert.equal(skillPaused,1,'Switching skills stops listening audio');
const css=fs.readFileSync('assets/css/arena-a2.css','utf8');
assert(css.includes('.arena-workspace,.study-page.exam-workspace .arena-extras-grid{grid-template-columns:minmax(0,1fr)}'));
assert(css.includes('.arena-viewer:fullscreen iframe'));
console.log('PDF reading: full-width layout, fit-width view, hidden thumbnails, preserved page anchors and fullscreen control passed.');
