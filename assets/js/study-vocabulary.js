/** Count unique German examples, excluding Achtung notes and repeated keyword copies. */
const countVocabularyExamples = root => new Set([...root.querySelectorAll('.vocabulary-table-block td[lang="de"] > .vocabulary-example')].map(example => [...example.childNodes].filter(node => node.nodeType === 3).map(node => node.textContent).join('').replace(/\s+/g, ' ').trim()).filter(Boolean)).size;

/** Search static examples without loading data or initializing closed tables. */
document.addEventListener('DOMContentLoaded', () => {
  const panel=document.getElementById('themen-wortschatz');
  if(!panel)return;
  const groups=[...panel.querySelectorAll(':scope > details')].filter(d=>d.querySelector('.vocabulary-table-block'));
  if(!groups.length)return;
  groups.forEach(group => {
    const summary = group.querySelector(':scope > summary');
    if (!summary || summary.querySelector('.study-example-count')) return;
    const count = countVocabularyExamples(group);
    const badge = document.createElement('span');
    badge.className = 'study-example-count';
    badge.textContent = count + ' Beispiele';
    badge.title = count + ' unique solved examples';
    summary.append(badge);
  });
  const normalize=s=>s.toLocaleLowerCase('de').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const tools=document.createElement('div');tools.className='vocabulary-group-tools';
  tools.innerHTML='<label for="vocabulary-search">Wörter und Beispiele finden <span lang="en">— Find vocabulary and examples</span></label><input id="vocabulary-search" type="search" placeholder="Deutsch oder Englisch …" autocomplete="off"><p role="status" aria-live="polite"></p>';
  const heading=panel.querySelector('h3');heading.after(tools);
  const input=tools.querySelector('input'),status=tools.querySelector('[role="status"]');
  const initial=new Map(groups.map(g=>[g,g.open]));
  const supplemental=groups.flatMap(group=>[...group.children].filter(node=>node.tagName!=='SUMMARY'&&!node.classList.contains('vocabulary-table-block')).map(node=>({node,hidden:node.hidden})));
  const entries=groups.map(group=>({group,rows:[...group.querySelectorAll('[data-study-entry]')].map(row=>({row,text:normalize(row.textContent)}))}));
  const total=entries.reduce((n,e)=>n+e.rows.length,0);
  const update=()=>{
    const words=normalize(input.value).trim().split(/\s+/).filter(Boolean);let count=0;
    entries.forEach(({group,rows})=>{let hits=0;rows.forEach(({row,text})=>{const match=words.every(w=>text.includes(w));row.hidden=!match;if(match)hits++;});count+=hits;group.hidden=words.length>0&&!hits;group.open=words.length>0?hits>0:initial.get(group);});
    supplemental.forEach(({node,hidden})=>{node.hidden=words.length>0||hidden;});
    panel.querySelectorAll('.vocabulary-word-class').forEach(section=>{section.hidden=![...section.querySelectorAll('[data-study-entry]')].some(row=>!row.hidden);});
    status.textContent=`${count} / ${total} Einträge · entries`;
    // Native toggle events prepare only the groups that search opens.
  };
  input.addEventListener('input',update);status.textContent=`${total} Einträge · entries`;
  panel.querySelector('.chapter-theme-links')?.addEventListener('click',()=>{if(input.value){input.value='';update();}});
});
