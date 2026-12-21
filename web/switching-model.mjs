// Offer prices are dollars on input. All calculated amounts are integer cents.
// Reuse the main calculator's dated payment schedule, including its rounding.
import {SCHEMA, addMonths, iso, dateValue, money, validateWorkspace, simulate, currency, csvCell} from './model.mjs';

export const VERSION='coolcode.renewalbench.switching.v1';
export const fees={
  legal:'Legal or notary fees', appraisal:'Appraisal', transfer:'Transfer, registration and discharge',
  other:'Other upfront costs', financed:'Fees added to the loan', exitFees:'Exit fees at sale'
};
export const eligibility={yes:'Eligible',no:'Not eligible',unknown:'Unconfirmed'};
export const rules={
  keep:'Keep all',full:'Repay all',fixed:'Repay fixed',
  linear:'Prorate',unknown:'Unconfirmed'
};
export const penalties={
  unknown:'Need a quote',quote:'One date',scenario:'Flat test',none:'No charge'
};
const sides=['Renew','Switch'];

// Recognize ordinary Canadian dollar notation without stripping malformed separators.
function dollars(v,label,blank=false) {
  const value=String(v??'').trim().replace(/^\$\s*/,'');
  const grouped=/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(value);
  return money(grouped?value.replaceAll(',',''):value,label,blank);
}

function option(value, options, label) {
  if (!Object.hasOwn(options,value)) throw Error('Choose a valid '+label+'.');
  return value;
}
function whole(v,limit,label) {
  if(!/^\d+$/.test(String(v))||Number(v)<1||Number(v)>limit)
    throw Error(label+' must be a whole number from 1 to '+limit+'.');
  return Number(v);
}
function readOffer(input,i){
  if (!input || typeof input!=='object') throw Error('Enter two fixed-rate offers.');
  const label=sides[i]+' · ';
  const term=whole(input.termMonths,120,label+'term');
  const issues=[];
  const read=(key,text)=>{
    const cents=dollars(input[key],label+text,true);
    if(cents===null) issues.push(text);
    return cents;
  };
  const amounts={};
  for(const [key,text] of Object.entries(fees)){
    amounts[key]=read(key,text);
  }
  // A missing financed fee changes the loan itself, so a partial schedule would mislead.
  if(amounts.financed===null)throw Error(label+'enter fees added to the loan. Enter zero if none.');
  const upfront=amounts.legal+amounts.appraisal+amounts.transfer+amounts.other;
  const eligible=option(input.eligibility,eligibility,'bonus eligibility');
  const cash=eligible==='no'?0:read('cash','Cash back');
  const rule=option(input.rule,rules,'cash back condition');
  if(eligible==='unknown' && cash>0) issues.push('Cash back eligibility');
  const bonus=eligible==='yes'?cash??0:0;
  const release=bonus>0 && ['full','fixed','linear'].includes(rule) ?
    whole(input.release,term,label+'release month') : term;
  const portion=bonus>0 && rule==='fixed'?dollars(input.portion,label+'amount to repay',true):null;
  if(portion>bonus)throw Error(label+'repayment cannot exceed the bonus.');
  const penalty=option(input.penalty,penalties,'break charge');
  const charge=['quote','scenario'].includes(penalty)?dollars(input.charge,label+'break charge',true):null;
  if(penalty==='quote' && input.quoteDate)dateValue(input.quoteDate);
  return {term,upfront,amounts,issues,bonus,rule,release,portion,eligible,penalty,charge,quoteDate:input.quoteDate};
}

function atMonth(offer, result, event, month, interest, totalPayments) {
  const {term,bonus,release,rule,portion,penalty,charge,quoteDate,issues}=offer;
  let repay=0;
  if(bonus && month<release){
    if(rule==='full')repay=bonus;
    if(rule==='fixed')repay=portion;
    if(rule==='linear')repay=Math.round(bonus*(release-month)/release);
    if(rule==='unknown')repay=null;
  }
  let breakFee=0;
  if(month<term && penalty!=='none') {
    breakFee=penalty==='unknown'||(penalty==='quote' && event.date!==quoteDate)?null:charge;
  }
  const missing=[...issues];
  if(repay===null)missing.push('Cash back to repay');
  if(breakFee===null)missing.push('Prepayment charge on '+event.date);
  const {exitFees,financed}=offer.amounts;
  // Unknown components appear as blanks, with a partial subtotal and no overall ranking.
  const adjustments=offer.upfront+(exitFees??0)-bonus+(repay??0)+(breakFee??0);
  const subtotal=interest+financed+adjustments;
  return {interest,payment:result.basePayment,totalPayments,balance:event.balance,financed,
    upfront:offer.upfront,bonus,repay,breakFee,exitFees,missing,subtotal,
    cost:missing.length?null:subtotal,outlay:totalPayments+adjustments};
}

export function analyse(input) {
  if(!input||input.schema!==VERSION||!Array.isArray(input.offers)||input.offers.length!==2)
    throw Error('Choose a Renewal Bench switching comparison file.');
  const offers=input.offers.map(readOffer);
  const amortization=whole(input.amortizationMonths,480,'Remaining amortization');
  const horizon=Math.min(amortization,...offers.map(o=>o.term));
  const common=validateWorkspace({schema:SCHEMA,principal:(dollars(input.principal,'Starting mortgage balance')/100).toFixed(2),startDate:input.startDate,
    amortizationMonths:amortization,horizonMonths:horizon,lumps:[],
    quotes:offers.map((o,i)=>({name:sides[i],annualRate:String(input.offers[i].annualRate).trim().replace(/\s*%$/,''),
      frequency:'monthly',termMonths:o.term,financedFees:(o.amounts.financed/100).toFixed(2)}))});
  const series=common.quotes.map((q,i)=>{
    const schedule=simulate(common,q);
    let interest=0,total=0;
    return schedule.rows.map((event,n)=>{
      interest+=event.interest; total+=event.payment;
      return atMonth(offers[i],schedule,event,n+1,interest,total);
    });
  });
  const count=Math.min(...series.map(rows=>rows.length));
  const rows=Array.from({length:count},(_,n)=>{
    const [a,b]=series.map(s=>s[n]);
    const diff=a.cost===null||b.cost===null?null:a.cost-b.cost;
    const winner=diff===null?'unknown':diff===0?'tie':diff>0?'switch':'renew';
    return {month:n+1,date:iso(addMonths(common.start,n+1)),a,b,diff,winner};
  });
  const bands=[];
  for(const row of rows){
    const prev=bands.at(-1);
    if(prev?.winner===row.winner)prev.end=row.month;
    else bands.push({start:row.month,end:row.month,winner:row.winner});
  }
  const month=whole(input.month,120,'Exit month');
  const current=rows[Math.min(month,count)-1];
  return {offers,common,rows,bands,current,count,shortened:count<horizon};
}
export function exportCSV(model) {
  const rows=[['Exit month','Exit date','Renew cost CAD','Switch cost CAD','Saving by switching CAD',
    ...sides.flatMap(side=>['Interest','Amount owing','Cash back','Repaid','Prepayment charge','Unconfirmed'].map(k=>side+' '+k))]];
  const amount=n=>n===null?'':(n/100).toFixed(2);
  for(const {date,month,a,b,diff} of model.rows){
    rows.push([month,date,...[a.cost,b.cost,diff].map(amount),
      ...[a,b].flatMap(r=>[...[r.interest,r.balance,r.bonus,r.repay,r.breakFee].map(amount),r.missing.join(' / ')])]);
  }
  return rows.map(row=>row.map(v=>typeof v==='string'&&/^-?\d+(\.\d+)?$/.test(v)?v:csvCell(v)).join(',')).join('\r\n')+'\r\n';
}

export function reportLines(model) {
  const {common,offers,current:{a,b,month,date,diff}}=model;
  const val=n=>n===null?'Unconfirmed':currency(n);
  const lines=['RENEWAL BENCH · MONTHLY FIXED-RATE SWITCH', 'Comparison prepared from your inputs · CAD',
    'Starting '+iso(common.start)+' · '+currency(common.principal)+' · '+common.amortizationMonths+' months remaining',
    'Assumed sale after month '+month+' · '+date];
  for(const [i,r] of [a,b].entries()){
    const o=offers[i];
    lines.push('',sides[i]+' · '+common.quotes[i].annualRate+'% · '+o.term+' months','Monthly payment '+val(r.payment));
    for(const [k,l] of Object.entries(fees))lines.push(l+' · '+val(o.amounts[k]));
    lines.push('Cash back counted · '+val(o.issues.some(k=>k.startsWith('Cash back'))?null:o.bonus)+' · '+eligibility[o.eligible]);
    if(o.bonus)lines.push('Repayment · '+rules[o.rule]+(['full','fixed','linear'].includes(o.rule)?' · release month '+o.release:''));
    if(o.rule==='fixed' && o.bonus)lines.push('Repayment before release · '+val(o.portion));
    if(o.penalty==='quote')lines.push('Charge quoted for '+(o.quoteDate||'unconfirmed date')+' · '+val(o.charge));
    if(o.penalty==='scenario')lines.push('Assumed early break charge · '+val(o.charge));
    lines.push('Cash back repayable · '+val(r.repay),'Break charge · '+val(r.breakFee)+' · '+penalties[o.penalty],
      'Mortgage payments · '+val(r.totalPayments),'Balance owing · '+val(r.balance),'Interest · '+val(r.interest),
      'Borrowing cost · '+val(r.cost),...r.missing.map(s=>'Check · '+s));
  }
  lines.push('',diff===null?'Comparison incomplete':diff===0?'Same cost':(diff>0?'Switching':'Renewing')+' costs '+currency(Math.abs(diff))+' less.',
    'Fixed annual rates compounded twice yearly, monthly anniversary payments. Sale after the scheduled payment.',
    'Cost includes interest, upfront and financed fees, exit fees and break charge, less eligible cash kept.',
    'A one-date quote applies only on the selected payout date. A flat test assumes the same amount on every early exit date. At maturity the early break charge is zero.',
    'Illustrative estimate. Confirm all fees, penalties and eligibility with the lender. Excludes tax, insurance, time value and portability.',
    'https://coolcode.ca/renewalbench/switching-costs.html');
  return lines.join('\n');
}

// Explicit file exchange only. The original workspace keeps its own, wider scope.
export function openWorkspace(input,example) {
  if(input?.schema===VERSION){
    if(!Array.isArray(input.offers)||input.offers.length!==2)throw Error('Expected two offers.');
    const copy=(template,source)=>Object.fromEntries(Object.keys(template).map(key=>{
      const value=source?.[key];
      if(typeof value!=='string'||value.length>160)throw Error('Invalid switching file field '+key+'.');
      return [key,value];
    }));
    const {offers,...basis}=example;
    const data={...copy(basis,input),offers:input.offers.map(q=>copy(offers[0],q))};
    analyse(data);
    return data;
  }
  const c=validateWorkspace(input);
  if(c.quotes.length!==2||c.lumps.length||c.quotes.some(q=>q.frequency!=='monthly'||q.customPayment!==null||q.extraPayment))
    throw Error('Use two monthly offers without overridden payments, recurring extras or lump sums. Other schedules stay in the full workspace.');
  const dollars=n=>(n/100).toFixed(2);
  const data={schema:VERSION,principal:dollars(c.principal),startDate:iso(c.start),
    amortizationMonths:String(c.amortizationMonths),month:String(c.horizonMonths),offers:c.quotes.map(q=>({
      annualRate:String(q.annualRate),termMonths:String(q.termMonths),legal:'0',appraisal:'0',transfer:'0',
      other:dollars(q.upfrontFees+q.penalty),financed:dollars(q.financedFees),cash:dollars(q.cashback),
      eligibility:q.cashback?'unknown':'yes',rule:'unknown',release:String(q.termMonths),portion:'',
      penalty:'unknown',charge:'',quoteDate:'',exitFees:''}))};
  analyse(data);
  return data;
}
