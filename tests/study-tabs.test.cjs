const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const events={},clicks=[];let prepared=0;
const panel=id=>({id,tagName:'SECTION',attrs:{},setAttribute(k,v){this.attrs[k]=v;},contains(t){return t?.owner===id;}});
const trigger=hash=>({hash,attrs:{},events:{},classList:{toggle(){}},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,v){this.events[k]=v;},click(){this.events.click({preventDefault(){}});},focus(){this.focused=true;}});
const items=['one','two'].map(id=>({trigger:trigger('#'+id),panel:panel(id)}));
const nav={dataset:{},setAttribute(){}};const target={owner:'two'};
const location={hash:'#inside-two'},history={pushState(a,b,hash){location.hash=hash;clicks.push(hash);}};
const document={getElementById:id=>id==='inside-two'?target:null,addEventListener(k,v){events['document:'+k]=v;}};
const window={addEventListener(k,v){events[k]=v;},StudyTables:{prepare(){prepared++;}},StudyNavigation:{init(){}}};
vm.runInNewContext(fs.readFileSync('assets/js/study-tabs.js','utf8'),{window,document,location,history});
window.StudyTabs.create({navigation:nav,items});assert.equal(items[1].panel.hidden,false,'nested hash reveals owning tab');assert.equal(items[0].panel.hidden,true);
items[0].trigger.click();assert.equal(items[0].panel.hidden,false);assert.equal(location.hash,'#one');
items[0].trigger.events.keydown({key:'ArrowRight',preventDefault(){}});assert.equal(items[1].trigger.focused,true);assert.equal(items[1].trigger.attrs['aria-selected'],'true');
location.hash='#inside-two';events.popstate();assert.equal(items[1].panel.hidden,false);
events['document:click']({target:{closest:()=>({hash:'#inside-two'})}});assert.equal(items[1].panel.hidden,false);
assert(prepared>0);const before=prepared;window.StudyTabs.create({navigation:nav,items});assert.equal(prepared,before);
console.log('Shared tabs: hash routing, nested destinations, keyboard navigation, history and idempotency passed.');

// Topic browsers can return to the selected panel without changing other tab users.
let scrolled=0;const topicItems=['alpha','beta'].map(id=>({trigger:trigger('#'+id),panel:{...panel(id),scrollIntoView(options){assert.equal(options.block,'start');scrolled++;}}}));
window.StudyTabs.create({navigation:{dataset:{},setAttribute(){}},items:topicItems,scrollOnSelect:true});
topicItems[1].trigger.click();assert.equal(scrolled,1);assert.equal(topicItems[1].panel.hidden,false);

// Back to a URL without a hash restores the configured default tab.
location.hash='';events.popstate();assert.equal(topicItems[0].panel.hidden,false);
const preparedBefore=prepared;topicItems[0].trigger.click();assert.equal(prepared,preparedBefore,'Reselecting the same tab does not repeat table preparation');
