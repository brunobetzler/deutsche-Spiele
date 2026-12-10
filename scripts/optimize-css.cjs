// Remove only declarations superseded by the identical selector in the same context.
// Preserve rule order, media scopes, shorthand interactions and !important precedence.
const fs=require('node:fs');
function segments(text, separator) {
  const result=[];let start=0,quote='',depth=0;
  for(let i=0;i<text.length;i++) {const c=text[i];if(quote){if(c==='\\')i++;else if(c===quote)quote='';continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='('||c==='[')depth++;if(c===')'||c===']')depth--;if(c===separator&&!depth){result.push([start,i,text.slice(start,i)]);start=i+1;}}
  result.push([start,text.length,text.slice(start)]);return result;
}
function optimize(css) {
  const rules=[];
  function walk(start,end,context='') {
    let cursor=start;
    while(cursor<end){let open=-1,quote='';for(let i=cursor;i<end;i++){if(css.slice(i,i+2)==='/*'){i=css.indexOf('*/',i+2)+1;continue;}const c=css[i];if(quote){if(c==='\\')i++;else if(c===quote)quote='';continue;}if(c==='"'||c==="'")quote=c;else if(c==='{'){open=i;break;}}
      if(open<0)break;let depth=1,close=open+1;quote='';for(;close<end;close++){if(css.slice(close,close+2)==='/*'){close=css.indexOf('*/',close+2)+1;continue;}const c=css[close];if(quote){if(c==='\\')close++;else if(c===quote)quote='';continue;}if(c==='"'||c==="'")quote=c;else if(c==='{')depth++;else if(c==='}'&&!--depth)break;}
      const selector=css.slice(cursor,open).replace(/\/\*[\s\S]*?\*\//g,'').trim();
      if(selector.startsWith('@')){if(/^@(media|supports)\b/.test(selector))walk(open+1,close,context+'|'+selector.replace(/\s+/g,' '));}
      else rules.push({selector:selector.replace(/\s+/g,' '),context,open,close});cursor=close+1;
    }
  }
  walk(0,css.length);const seen=new Map(),edits=[];let count=0;
  for(const rule of rules.reverse()){
    const key=rule.context+'|'+rule.selector;const properties=seen.get(key)||new Map();
    const decls=segments(css.slice(rule.open+1,rule.close),';');
    for(const [a,b,raw]of decls.reverse()){
      const clean=raw.replace(/\/\*[\s\S]*?\*\//g,'').trim();const colon=clean.indexOf(':');if(colon<0)continue;const prop=clean.slice(0,colon).trim();const imp=/!important\s*$/.test(clean);
      if(properties.has(prop)&&(!imp||properties.get(prop))){edits.push([rule.open+1+a,rule.open+1+b+(css[rule.open+1+b]===';'?1:0)]);count++;}else properties.set(prop,imp);
    }
    seen.set(key,properties);
  }
  edits.sort((a,b)=>b[0]-a[0]);for(const [a,b]of edits)css=css.slice(0,a)+css.slice(b);
  css=css.replace(/([^{}]+)\{\s*\}/g,'');return {css,count};
}
if(require.main===module){for(const file of process.argv.slice(2)){const original=fs.readFileSync(file,'utf8');const result=optimize(original);fs.writeFileSync(file,result.css);console.log(file+': removed '+result.count+' superseded declarations; saved '+(Buffer.byteLength(original)-Buffer.byteLength(result.css))+' bytes');}}
module.exports=optimize;
