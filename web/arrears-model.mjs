export const label=q=>q?'Q'+q.slice(-1)+' '+q.slice(0,4):'—';
export const fmt=n=>Number.isFinite(n)?(n/100).toFixed(2)+'%':'—';
export const signed=n=>Number.isFinite(n)?(n>0?'+':'')+n:'—';
export const same=(dates,t)=>dates.filter(q=>q.slice(-1)===t.slice(-1)&&q<=t);
export const value=(d,k,t)=>d?.areas[k]?.per10000[d.dates.indexOf(t)]??null;
export function references(d,t,b){
 const compare=same(d.dates,t).filter(q=>q<t);
 const list=[b,compare.at(-1),...d.baselines.map(y=>y+t.slice(-2))];
 return [...new Set(list.filter(q=>compare.includes(q)))].sort().reverse();
}
export function rank(d,g,t,b){
 return Object.keys(d.areas).filter(k=>d.areas[k].group===g).map(k=>{
  const n=value(d,k,t),prior=value(d,k,b);
  return {k,n,change:n-prior};
 }).sort((a,b)=>b.n-a.n||a.k.localeCompare(b.k));
}
