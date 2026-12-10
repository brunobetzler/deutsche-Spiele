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
mobile=false;windowEvents.resize();assert.equal(nav.style.values['--navigation-top'],'12px');
console.log('Shared navigation: wheel directions and units, boundary scrolling, zoom, nested disclosures, responsive offsets and idempotent initialization passed.');
