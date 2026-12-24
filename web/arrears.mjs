import {dom,txt,init,el,fill,shortcut,pretty} from './arrears-common.mjs';
import {label,fmt,signed,same,value,references,rank} from './arrears-model.mjs';
init((d,p,q,link,previous)=>{
 const areas=Object.keys(d.areas).sort((a,b)=>a.localeCompare(b,'en-CA'));
 fill('area',['Canada',...areas.filter(k=>k!=='Canada')].map(k=>[k,k+' · '+d.areas[k].group.replace('Selected Metropolitan Areas','Metro area')]),q.get('area'));
 fill('end',d.dates.slice(4).reverse().map(t=>[t,label(t)]),q.get('quarter'));
 function resetBase(preferred){
  const prior=same(d.dates,el('end').value).slice(0,-1).reverse();
  fill('base',prior.map(t=>[t,t.slice(0,4)]),preferred);
 }
 resetBase(q.get('base'));
 txt('notice',d.attribution);
 function setGroup(){
  const g=d.areas[el('area').value].group;
  if(g!=='National')el('group').value=g;
 }
 setGroup();
 if([...el('group').options].some(o=>o.value===q.get('group')))el('group').value=q.get('group');
 function choose(k,jump=false){
  el('area').value=k;setGroup();render();
  if(jump)el('name').scrollIntoView({block:'center'});
 }
 function render(){
  const k=el('area').value,b=el('base').value,t=el('end').value,g=el('group').value;
  const n=value(d,k,t),prev=value(d,k,b),canada=value(d,'Canada',t);
  shortcut(d.shortcuts,k,choose);
  txt('period',label(t)+' · mortgages 90+ days past due');
  txt('name',k);txt('rate',n+' per 10,000 · '+fmt(n));
  txt('national',k==='Canada'?'National mortgage delinquency rate':'Canada '+fmt(canada)+' · local difference '+signed(n-canada)+' basis points');
  txt('change',signed(n-prev)+' basis points from '+label(b));
  const heading=dom('p');heading.append(dom('span','Earlier'),dom('span','Rate'),dom('span','Change (bp)'));
  el('references').replaceChildren(heading,...references(d,t,b).map(day=>{
   const v=value(d,k,day),row=dom('p');
   row.append(dom('span',label(day)),dom('span',fmt(v)),dom('b',signed(n-v)));return row;
  }));
  txt('scope','Published '+pretty(d.published)+' · observed through '+label(d.asof)+'. One basis point (bp) equals one additional past-due loan per 10,000. '+(b<'2019Q1'?'The earlier data precede the 2019 reporting revisions.':''));
  const dates=same(d.dates,t);
  const high=Math.max(1,...dates.flatMap(day=>[value(d,k,day),value(d,'Canada',day)]));
  txt('trendCaption',k+' · Q'+t.at(-1)+' of each year · scale 0 to '+fmt(high));
  el('bars').replaceChildren(...dates.map(day=>{
   const v=value(d,k,day),btn=dom('button',null,'year'),track=dom('i'),bar=dom('em'),mark=dom('u');
   bar.style.width=v/high*100+'%';mark.style.left=value(d,'Canada',day)/high*100+'%';
   track.append(bar,mark);btn.append(dom('span',day.slice(0,4)),track,dom('b',fmt(v)));
   btn.setAttribute('aria-pressed',String(day===b));btn.disabled=day===t;
   btn.title=label(day)+' · '+k+' '+fmt(v)+' · Canada '+fmt(value(d,'Canada',day));
   btn.setAttribute('aria-label',btn.title);
   btn.onclick=()=>{el('base').value=day;render();el('name').scrollIntoView({block:'center'})};
   return btn;
  }));
  txt('context',label(t)+' · observed share and change in basis points from '+label(b)+'. Select any area for its history.');
  el('ranking').replaceChildren(...rank(d,g,t,b).map(r=>{
   const btn=dom('button',null,'item');
   btn.setAttribute('aria-pressed',String(r.k===k));
   btn.append(dom('span',r.k),dom('span',fmt(r.n)),dom('b',signed(r.change)+' bp'));
   btn.onclick=()=>choose(r.k,true);return btn;
  }));
  const old=value(p,k,t);
  txt('revision',old==null?'No earlier edition covers this area and quarter.':label(t)+' for '+k+' changed by '+signed(n-old)+' basis points from the edition saved '+pretty(previous.checked_at.slice(0,10))+'.');
  link({area:k,quarter:t,base:b,group:g});
 }
 el('area').onchange=()=>choose(el('area').value);
 el('end').onchange=()=>{resetBase();render()};
 el('base').onchange=el('group').onchange=render;
 render();
});
