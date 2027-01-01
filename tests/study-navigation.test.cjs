const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const styles = () => ({ values: {}, setProperty(k,v) { this.values[k] = v; } });
const outer = { tagName: 'DETAILS', open: false, parentElement: null };
const target = { id: 'example', tagName: 'DETAILS', open: false, parentElement: outer };
const scope = { style: styles() };
const makeNav = (mode, height) => ({
  dataset: { studyNavigation: mode }, scrollWidth: 1000, clientWidth: 400, scrollLeft: 0,
  style: styles(), events: {}, classList: { add() {} },
  addEventListener(type, fn) { (this.events[type] ||= []).push(fn); },
  getBoundingClientRect() { return { height }; },
  closest(selector) { return selector === '.topic-workshop' ? scope : scope; },
  querySelectorAll() { return []; }, contains() { return true; }
});
const chapter = makeNav('sidebar', 70);
const nav = makeNav('sticky', 60);
let mobile = true;
const ready = [], windowEvents = {};
const window = { addEventListener(type, fn) { windowEvents[type] = fn; } };
const document = { querySelectorAll() { return [chapter, nav]; }, addEventListener(type, fn) { ready.push(fn); }, getElementById(id) { return id === 'example' ? target : null; } };
vm.runInNewContext(fs.readFileSync('assets/js/study-navigation.js','utf8'), { window, document, getComputedStyle: () => ({display: mobile ? 'flex' : 'grid'}) });
ready.forEach(fn => fn());
assert.equal(nav.style.values['--navigation-top'], '84px');
assert.equal(scope.style.values['--navigation-scroll-offset'], '160px');
window.StudyNavigation.init();
assert.equal(nav.events.wheel.length, 1, 'reinitialization must not duplicate handlers');
const event = (dy, extras={}) => ({deltaX:0,deltaY:dy,deltaMode:0,ctrlKey:false,preventDefault(){this.prevented=true;},...extras});
let e=event(100);nav.events.wheel[0](e);assert.equal(nav.scrollLeft,100);assert.equal(e.prevented,true);
e=event(-50);nav.events.wheel[0](e);assert.equal(nav.scrollLeft,50);
e=event(1,{deltaMode:1});nav.events.wheel[0](e);assert.equal(nav.scrollLeft,70);
e=event(100,{ctrlKey:true});nav.events.wheel[0](e);assert.equal(nav.scrollLeft,70);assert.equal(e.prevented,undefined);
nav.scrollLeft=600;e=event(100);nav.events.wheel[0](e);assert.equal(e.prevented,undefined,'page scroll remains available at an edge');
nav.events.click[0]({target:{closest(){return {hash:'#example'};}}});assert.equal(target.open,true);assert.equal(outer.open,true);
assert.doesNotThrow(()=>nav.events.click[0]({target:{closest(){return {hash:'#invalid%'};}}}),'Malformed URL fragments cannot break navigation');
mobile=false;windowEvents.resize();assert.equal(nav.style.values['--navigation-top'],'12px');
console.log('Shared navigation: wheel directions and units, boundary scrolling, zoom, nested disclosures, responsive offsets and idempotent initialization passed.');

// The active shortcut must become visible without scrolling the document.
const callbacks = [];
const sections = [{id:'first',getBoundingClientRect:()=>({top:100})},{id:'last',getBoundingClientRect:()=>({top:200})}];
const links = sections.map((s,i)=>({hash:'#'+s.id, attrs:{}, setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},getBoundingClientRect(){return i ? {left:650,right:850,width:200} : {left:-100,right:100,width:200};}}));
const bar = makeNav('sticky',60);
bar.clientLeft=0;
bar.getBoundingClientRect=()=>({left:0,height:60});
bar.querySelectorAll=()=>links;
const moves=[];bar.scrollTo=options=>{moves.push(options);bar.scrollLeft=options.left;};
let reduced=false;
const win={addEventListener(){},IntersectionObserver:true,matchMedia:()=>({matches:reduced})};
const doc={querySelectorAll:()=>[bar],addEventListener(t,fn){fn();},getElementById:id=>sections.find(s=>s.id===id)};
vm.runInNewContext(fs.readFileSync('assets/js/study-navigation.js','utf8'),{window:win,document:doc,getComputedStyle:()=>({display:'flex'}),IntersectionObserver:class{constructor(fn){callbacks.push(fn);}observe(){}}});
callbacks[0]([{target:sections[1],isIntersecting:true}]);
assert.equal(moves[0].left,450,'offscreen active item is revealed to the right');
assert.equal(moves[0].behavior,'smooth');
callbacks[0]([{target:sections[1],isIntersecting:true}]);
assert.equal(moves.length,1,'unchanged active item must not fight manual bar scrolling');
reduced=true;
callbacks[0]([{target:sections[1],isIntersecting:false},{target:sections[0],isIntersecting:true}]);
assert.equal(moves[1].left,350,'offscreen active item is revealed to the left');
assert.equal(moves[1].behavior,'instant','respect reduced motion');
assert.equal(links[0].attrs['aria-current'],'location');
assert.equal(links[1].attrs['aria-current'],undefined);
console.log('Active shortcuts: horizontal reveal in both directions, stable selection and reduced motion passed.');

// Static and dynamic shortcut bars must follow target document order.
const orderTargets = [0,1,2].map((index)=>({compareDocumentPosition(other){return index < orderTargets.indexOf(other) ? 4 : index > orderTargets.indexOf(other) ? 2 : 0;}}));
const orderBar=makeNav('sticky',60);
const orderedLinks=[2,0,1].map(i=>({hash:'#s'+i,parentElement:orderBar}));
orderBar.querySelectorAll=()=>orderedLinks;
orderBar.appendChild=link=>{orderedLinks.splice(orderedLinks.indexOf(link),1);orderedLinks.push(link);};
const orderDoc={querySelectorAll:()=>[orderBar],addEventListener(t,fn){fn();},getElementById:id=>orderTargets[Number(id.slice(1))]};
const orderWin={addEventListener(){}};
vm.runInNewContext(fs.readFileSync('assets/js/study-navigation.js','utf8'),{window:orderWin,document:orderDoc,getComputedStyle:()=>({display:'grid'})});
assert.deepEqual(orderedLinks.map(l=>l.hash),['#s0','#s1','#s2']);
orderWin.StudyNavigation.init();
assert.deepEqual(orderedLinks.map(l=>l.hash),['#s0','#s1','#s2']);
console.log('Shortcut order follows document sections and stays stable on reinitialization.');

// A direct link into an exam disclosure must open on initial navigation too.
const hashEvents = {}, parent = {tagName:'DETAILS',open:false};
const hashTarget = {tagName:'DETAILS',open:false,parentElement:parent,closest:()=>({}),scrollIntoView(){this.scrolled=true;}};
vm.runInNewContext(fs.readFileSync('assets/js/study-navigation.js','utf8'), {
  window:{location:{hash:'#test-10'},addEventListener(type,fn){hashEvents[type]=fn;}},
  document:{querySelectorAll:()=>[],getElementById:()=>hashTarget,addEventListener(type,fn){fn();}}
});
assert(hashTarget.open && parent.open && hashTarget.scrolled,'Initial hash reveals the target and enclosing disclosures');
hashTarget.open=false; hashEvents.hashchange(); assert(hashTarget.open,'Changed hash reveals the target again');
console.log('Direct hash links reveal nested disclosures on load and navigation.');
