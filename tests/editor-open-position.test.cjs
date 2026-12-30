const assert=require('node:assert/strict'),{holdView}=require('../assets/js/study-editor.js');
const win={scrollX:12,scrollY:700,innerWidth:1200,innerHeight:800,scrollTo({left,top,behavior}){assert.equal(behavior,'instant');this.scrollX=left;this.scrollY=top}};
let documentTop=900;
const target={isConnected:true,getBoundingClientRect(){return{top:documentTop-win.scrollY}},getClientRects(){return[{}]}};
const disclosure={open:true},panel={scrollTop:140,scrollLeft:80};
const doc={documentElement:{style:{overflowAnchor:'auto',scrollBehavior:'smooth'}},body:{style:{overflowAnchor:'',scrollBehavior:''}},elementFromPoint(){return{closest(){return target}}},querySelectorAll(selector){return selector==='details'?[disclosure]:[panel]}};
const view=holdView(doc,win);assert.equal(doc.documentElement.style.overflowAnchor,'none');
// Toolbar/filter updates insert content above the current paragraph and reset a panel.
documentTop+=320;win.scrollY=100;disclosure.open=false;panel.scrollTop=0;panel.scrollLeft=0;
view.restore();assert.equal(win.scrollY,1020);assert.equal(target.getBoundingClientRect().top,200);assert(disclosure.open);assert.equal(panel.scrollTop,140);assert.equal(panel.scrollLeft,80);
documentTop+=40;view.finish();assert.equal(target.getBoundingClientRect().top,200);assert.equal(doc.documentElement.style.scrollBehavior,'smooth');assert.equal(doc.documentElement.style.overflowAnchor,'auto');
// If the visible element is removed, preserve the original numeric scroll position.
const fallback=holdView(doc,win),original=win.scrollY;target.isConnected=false;win.scrollY=0;fallback.finish();assert.equal(win.scrollY,original);assert.equal(win.scrollX,12);
// Closing the toolbar reduces page height. Keep the same paragraph on screen.
target.isConnected=true;documentTop=1200;win.scrollY=800;
const closing=holdView(doc,win);documentTop-=180;panel.scrollTop=0;closing.finish();
assert.equal(target.getBoundingClientRect().top,400);assert.equal(panel.scrollTop,140);
console.log('Opening and closing Edit preserve visible content, disclosures, nested scroll positions and fallback coordinates without smooth scrolling.');
