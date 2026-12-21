import {analyse, fees, eligibility, rules, penalties, exportCSV, reportLines, openWorkspace, VERSION} from './switching-model.mjs';
import {currency, addMonths, iso} from './model.mjs';

const $=id=>document.getElementById(id);
const say=(id,s)=>{$(id).textContent=s;};
const el=(tag,content)=>{const e=document.createElement(tag);if(content!==undefined)e.textContent=content;return e;};
const labels=['Renew','Switch'], names={renew:'Renewing costs less',switch:'Switching costs less',tie:'Same cost',unknown:'Check missing amounts'};
const formatDate=d=>new Date(d+'T00:00Z').toLocaleDateString('en-CA',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const fmt=n=>n===null?'Check':currency(n);
const asText=(n,word)=>n===1?word:word+'s';
let example,model,original,month;
const fields=[];
const field=(i,key)=>$(key+i);

function pair(group,label,key,options) {
  const host=$(group);
  if(!host.children.length){
    const head=el('div');head.className='pair';
    head.append(...labels.map(label=>el('span',label)));host.append(head);
  }
  fields.push(key);
  const row=el('div');row.className='pair';row.id=key+'-row';
  const name=el('div',label);name.className='rowname';name.id=key+'-label';
  for(let i=0;i<2;i++){
    const menu=typeof options==='object';
    const entry=el(menu?'select':'input');
    entry.id=key+i;
    entry.setAttribute('aria-label',labels[i]+' · '+label);
    if(menu){
      for(const [value,title] of Object.entries(options))entry.add(new Option(title,value));
    }else if(options==='date')entry.type='date';
    else entry.inputMode=options==='months'?'numeric':'decimal';
    const cell=el('div'),na=el('div','—');na.className='na';na.hidden=true;
    cell.append(entry,na);row.append(cell);
  }
  host.append(name,row);
}
pair('rates','Fixed annual rate (%)','annualRate');
pair('rates','Quoted term (months)','termMonths','months');
for(const [key,title] of Object.entries(fees))if(key!=='exitFees')pair('costs',title,key);
pair('cash','Eligible for this bonus?','eligibility',eligibility);
pair('cash','Cash back at funding','cash');
pair('cash','If you sell early','rule',rules);
pair('cash','Release month','release','months');
pair('cash','Fixed repayment','portion');
pair('charges','Prepayment charge','penalty',penalties);
pair('charges','Payout date on quote','quoteDate','date');
pair('charges','Break charge, excluding bonus','charge');
pair('charges','Exit fees at sale','exitFees');
const common=['principal','amortizationMonths','startDate'];
function fill(data,notice) {
  for(const k of common)$(k).value=data[k];
  data.offers.forEach((o,i)=>{for(const key of fields)field(i,key).value=o[key];});
  month=Number(data.month);
  original=notice;
  say('origin',notice);
  say('file-status','');
  redraw();
}
function read(){
  return {schema:VERSION,...Object.fromEntries(common.map(k=>[k,$(k).value])),
    month:String(month),offers:labels.map((_,i)=>Object.fromEntries(fields.map(k=>[k,field(i,k).value])))};
}
function conditional(data){
  function toggle(key,show){
    let any=false;
    data.offers.forEach((q,i)=>{
      const on=show(q);any ||= on;
      const input=field(i,key);input.hidden=!on;input.nextElementSibling.hidden=on;
    });
    $(key+'-row').hidden=$(key+'-label').hidden=!any;
  }
  const can=q=>q.eligibility==='yes' && /[1-9]/.test(q.cash);
  toggle('cash',q=>q.eligibility!=='no');
  toggle('rule',can);
  toggle('release',q=>can(q)&&['full','fixed','linear'].includes(q.rule));
  toggle('portion',q=>can(q)&&q.rule==='fixed');
  toggle('quoteDate',q=>q.penalty==='quote');
  toggle('charge',q=>['quote','scenario'].includes(q.penalty));
}
function redraw(){
  const data=read();conditional(data);
  try{
    model=analyse(data);
    month=model.current.month;
    $('valid').hidden=true;
    $('exit').max=model.count;
    $('exit').value=month;
    $('error').hidden=true;
    say('form-error','');
    chart();show();$('valid').hidden=false;
  }catch(e){
    model=null;
    $('valid').hidden=true;$('error').hidden=false;
    say('error',e.message);say('form-error',e.message);say('printed','');
  }
  for(const id of ['csv','save','report','print'])$(id).disabled=!model;
}
function svg(tag,attrs={},text){
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
  if(text)node.textContent=text;
  return node;
}
function jump(n){
  if(!model)return;
  month=Math.max(1,Math.min(n,model.count));
  $('exit').value=month;model.current=model.rows[month-1];show();
}
function chart(){
  const {rows,bands,count,offers,common}=model;
  const width=568/count;
  const max=Math.max(1,...rows.map(r=>Math.abs(r.diff??0)));
  const chart=$('chart');
  const words=bands.map(b=>(b.start===b.end?'Month '+b.start:'Months '+b.start+'–'+b.end)+' · '+names[b.winner]);
  chart.replaceChildren(svg('title',{id:'chart-title'},'Lower borrowing cost by sale month'),
    svg('desc',{id:'chart-desc'},words.join('. ')),svg('line',{x1:0,y1:84,x2:568,y2:84,stroke:'#6c7c88'}));
  for(const r of rows){
    const h=r.diff===null?10:Math.max(1,Math.abs(r.diff)/max*53);
    const up=r.diff<0;
    const bar=svg('rect',{x:(r.month-1)*width+width*.09,width:width*.82,
      y:r.diff===null?79:up?84-h:84,height:h,fill:r.diff===null?'#9e7331':up?'#144e82':'#007767'});
    bar.append(svg('title',{},'Month '+r.month+' · '+names[r.winner]+(r.diff?' by '+fmt(Math.abs(r.diff)):'')));
    chart.append(bar);
  }
  chart.append(svg('rect',{id:'probe',width:width-1,height:125,y:21,rx:2,'stroke-width':2.5,stroke:'#102c47',fill:'none'}));
  say('last','Month '+count);
  $('bands').replaceChildren(...bands.map((b,i)=>{
    const node=el('div',words[i]);node.className=b.winner==='switch'?'lower':b.winner==='unknown'?'uncertain':'';
    return node;
  }));
  const unknown=rows.some(r=>r.diff===null);
  const flip=bands.find((b,i)=>i&&b.winner!=='unknown'&&bands[i-1].winner!=='unknown');
  say('range-note',unknown?'Amber marks a missing amount. No winner is shown for that month.':
    flip?'The first change is at payment '+flip.start+' on '+formatDate(iso(addMonths(common.start,flip.start)))+'.':
    'The result stays the same across the months shown.');
  const steps=new Set([1,...[12,24,36].filter(n=>n<=count),count]);
  for (const b of bands.slice(1,4))steps.add(b.start);
  for(const o of offers)if(o.bonus&&o.release<=count)steps.add(o.release);
  $('jumps').replaceChildren(...[...steps].sort((a,b)=>a-b).map(n=>{
    const btn=el('button',n+' mo');btn.type='button';btn.dataset.month=n;
    btn.onclick=()=>jump(n);return btn;
  }));
  $('series').replaceChildren(...rows.map(r=>{
    const row=el('tr'),head=el('th'),btn=el('button',String(r.month));btn.type='button';
    btn.setAttribute('aria-label','Inspect month '+r.month);
    btn.onclick=()=>{jump(r.month);$('result').focus();};
    head.append(btn);row.append(head,el('td',fmt(r.a.cost)),el('td',fmt(r.b.cost)),el('td',r.diff===null?'Check':r.diff===0?'Tie':r.diff>0?'Switch':'Renew'));return row;
  }));
}
function show(){
  const {current:r,common,count,offers}=model;
  const {a,b,diff}=r;
  $('probe').setAttribute('x',(month-1)*568/count+.5);
  say('month',month+' mo');say('date',formatDate(r.date));
  $('exit').setAttribute('aria-valuetext','Month '+month+', '+formatDate(r.date));
  $('earlier').disabled=month===1;$('later').disabled=month===count;
  for(const btn of $('jumps').children)btn.setAttribute('aria-pressed',String(Number(btn.dataset.month)===month));
  for(const row of $('series').children)row.removeAttribute('aria-current');
  $('series').children[month-1].setAttribute('aria-current','true');
  const notesAtSale=[];
  for(const [i,o] of offers.entries())if(o.bonus && o.rule!=='keep'){
    const cost=[a,b][i].repay;
    if(cost!==null)notesAtSale.push(labels[i]+(cost?' · Repay '+currency(cost)+' of cash back.':' · Keep '+currency(o.bonus)+' of cash back.'));
  }
  say('cash-note',notesAtSale.join(' '));
  const headline=$('verdict').parentElement;headline.dataset.side=r.winner;
  say('verdict',diff===null?'More details needed':diff===0?'Both cost the same':(diff>0?'Switching':'Renewing')+' costs '+currency(Math.abs(diff))+' less');
  const delta=a.interest-b.interest;
  const terms=offers.some(o=>o.penalty==='scenario'&&month<o.term);
  say('why', (delta===0?'Interest is the same':('Switching costs '+currency(Math.abs(delta))+(delta>0?' less':' more')+' in interest'))+
    ' by month '+month+'. '+(terms?'Break charges are illustrative assumptions.':''));
  say('headroom',diff===null?'No zero assumed for missing costs.':diff>0?
    'Another '+currency(diff)+' in cash switching expenses would make this a tie.':diff<0?
    'Switching needs '+currency(-diff)+' more in net savings to break even.':
    'The fees and interest differences cancel out.');
  $('missing').replaceChildren();
  for(const [i,s] of [a,b].entries())if(s.missing.length){
    $('missing').append(el('div',labels[i]+' · '+s.missing.join(' · ')));
  }
  $('missing').hidden=diff!==null;
  const bounds=['The comparison stops at '+count+' '+asText(count,'payment')+'.'];
  if(offers.some(o=>o.term>count))bounds.push('At least one term continues beyond this comparison.');
  if(offers.some(o=>o.penalty==='quote'&&!model.rows.some(m=>m.date===o.quoteDate&&m.month<o.term)))
    bounds.push('A break quote falls outside the early monthly payment dates shown. Check its date.');
  say('boundaries',bounds.join(' '));
  say('asof',formatDate(r.date)+' · after payment '+month+'. Compare borrowing costs separately from the balance owing.');
  const values=[
    ['Base payment','payment'],['Total payments','totalPayments'],['Balance owing','balance'],['Interest paid','interest'],
    ['Upfront fees','upfront'],['Financed fees','financed'],['Break charge','breakFee'],['Exit fees','exitFees'],
    ['Cash received','bonus'],['Cash repaid','repay'],['Borrowing cost','cost']];
  $('amounts').replaceChildren(...values.map(([name,key])=>{
    const line=el('tr');
    if(key==='cost')line.className='bold';
    line.append(el('th',name));
    for(const s of [a,b]){
      let value=fmt(s[key]);
      if(key==='upfront'&&s.missing.some(k=>Object.values(fees).slice(0,4).includes(k)))value='Check';
      if(key==='bonus')value=s.missing.some(x=>x.startsWith('Cash back')&&x!=='Cash back to repay')?'Check':fmt(s.bonus?-s.bonus:0);
      line.append(el('td',value));
    }
    return line;
  }));
  const notes=[];
  for(const [i,o] of offers.entries()){
    const side=labels[i],s=[a,b][i];
    if(o.eligible==='no')notes.push(side+' · Ineligible bonus excluded.');
    if(o.bonus)notes.push(side+' · '+(s.repay===null?'Confirm how much of the bonus must be returned.':
       currency(s.bonus-s.repay)+' of cash back kept.')+
       (['full','fixed','linear'].includes(o.rule)?' Release after payment '+o.release+' on '+formatDate(iso(addMonths(common.start,o.release)))+'.':''));
  }
  say('credit-check',notes.join(' '));
  say('printed',$('origin').textContent+'\n'+reportLines(model));
}
$('chart').addEventListener('click',event=>{
  const box=$('chart').getBoundingClientRect();
  jump(Math.floor((event.clientX-box.left)*model.count/box.width)+1);
});
$('exit').oninput=()=>jump(Number($('exit').value));
$('earlier').onclick=()=>jump(month-1);
$('later').onclick=()=>jump(month+1);
$('offers').addEventListener('input',()=>{
  say('origin',original.startsWith('Fictional')?'Edited example · Check every remaining assumption.':'Your figures · Check the offer terms before deciding.');
  say('file-status','');
  redraw();
});
$('offers').onsubmit=e=>{
  e.preventDefault();redraw();
  if(model)$('result').focus();
};
function download(filename,type,body){
  const a=el('a');a.href=URL.createObjectURL(new Blob([body],{type}));a.download=filename;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  say('file-status','Downloaded a private file. Store it somewhere safe.');
}
$('save').onclick=()=>download('renewal-switch.json','application/json',JSON.stringify(read(),null,2));
$('report').onclick=()=>download('renewal-switch.txt','text/plain',$('printed').textContent);
$('csv').onclick=()=>download('renewal-switch.csv','text/csv',exportCSV(model));
$('print').onclick=()=>window.print();
$('load').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>=1000000)throw Error('Choose a JSON file smaller than 1 MB.');
    const input=JSON.parse(await file.text());
    const loaded=openWorkspace(input,example);
    fill(loaded,input.schema===VERSION?'Loaded switching file · Verify all assumptions.':
      'Loaded offers 1 and 2 as Renew and Switch. Initial fees and penalties are under Other. Recheck bonus rules and exit charges.');
    say('file-status','Loaded in this tab only.');
    $('origin').scrollIntoView({block:'center'});
  }catch(error){say('file-status','Could not load file. '+(error instanceof SyntaxError?'Check the JSON format.':error.message));}
  e.target.value='';
};
const reset=()=>fill(example,'Fictional offers · Replace the fees, bonus rules and early break charges.');
$('reset').onclick=reset;
$('clear').onclick=()=>{
  const data=structuredClone(example);
  data.principal='';data.amortizationMonths='';data.startDate='';data.month='1';
  for(const o of data.offers){
    for(const k of fields)o[k]='';
    Object.assign(o,{eligibility:'unknown',rule:'unknown',penalty:'unknown'});
  }
  $('costs-open').open=true;
  fill(data,'Your written quotes · Use 0 for a charge confirmed as zero.');
  $('principal').focus();
};
try{
  const result=await fetch('./data/switching.json');
  if(!result.ok)throw Error();
  example=await result.json();reset();$('desk').hidden=false;
}catch{say('origin','The comparison could not load. Reload the page to try again.');$('clear').disabled=$('reset').disabled=true;}
