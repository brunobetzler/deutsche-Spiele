const crypto=require('node:crypto');
const sectionId=key=>'lesson-'+crypto.createHash('sha256').update(key).digest('hex').slice(0,12);
const pageFor=entry=>entry.kind==='grammar'?'grammatik/'+entry.grammarGroup+'.html':'themen/'+entry.topics[0]+'.html';
const destination=entry=>pageFor(entry)+'#'+sectionId(entry.key);
module.exports={sectionId,pageFor,destination};
