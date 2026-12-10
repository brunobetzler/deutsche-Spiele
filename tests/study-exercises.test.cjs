const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const classes=new Set(),content={prepend(button){this.button=button;}};
const section={id:'',classList:{contains:k=>classes.has(k),toggle(k,v){v?classes.add(k):classes.delete(k);}},querySelector:q=>q==='.answer-toggle'?content.button:content};
const document={querySelectorAll:()=>[section],createElement:()=>({attrs:{},events:{},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,v){this.events[k]=v;}}),addEventListener(t,fn){fn();}};
const window={};vm.runInNewContext(fs.readFileSync('assets/js/study-exercises.js','utf8'),{document,window});
assert(classes.has('answers-hidden'));assert.equal(content.button.attrs['aria-pressed'],'true');
content.button.events.click();assert(!classes.has('answers-hidden'));assert.equal(content.button.attrs['aria-pressed'],'false');
const original=content.button;window.StudyExercises.init();assert.equal(content.button,original,'initialization is idempotent');
for(const [p,count] of [['references/komparativ_superlativ.html',8],['references/praepositionen.html',8]]){
 const html=fs.readFileSync(p,'utf8');assert.equal((html.match(/data-study-exercise(?:\s|>)/g)||[]).length,count);
 assert.equal((html.match(/src="[^\"]*study-exercises.js"/g)||[]).length,1);
 assert.equal((html.match(/href="[^\"]*study-exercises.css"/g)||[]).length,1);
}
console.log('Shared static exercises: both pages use the same component; masking, reveal and repeat initialization passed.');
