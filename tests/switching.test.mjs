import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {analyse, exportCSV, reportLines, openWorkspace} from '../web/switching-model.mjs';
import {compare, SCHEMA} from '../web/model.mjs';

const read=name=>JSON.parse(fs.readFileSync(new URL('../web/data/'+name+'.json',import.meta.url)));
const sample=read('switching');
function trial(settings={},b={},a={}) {
  return analyse({...sample,...settings,offers:[{...sample.offers[0],...a},{...sample.offers[1],...b}]});
}
test('the lower payment loses until the full repayment condition expires',()=>{
  const m=trial();
  assert.equal(m.current.a.payment,249841);
  assert.equal(m.current.b.payment,245648);
  assert.equal(m.current.diff,-122017);
  assert.equal(m.rows[22].diff,-51806);
  assert.equal(m.rows[23].diff,104512);
  assert.equal(m.rows[35].diff,179416);
  assert.equal(m.rows[35].b.breakFee,0);
  assert.deepEqual(m.bands,[{start:1,end:23,winner:'renew'},{start:24,end:36,winner:'switch'}]);
  assert.match(reportLines(m),/Renewing costs \$1,220.17 less/);
  assert.equal(exportCSV(m).trim().split('\r\n').length,37);
});
test('every month reconciles with independent whole-term comparisons, including financed costs',()=>{
  const data=structuredClone(sample);
  Object.assign(data.offers[0],{financed:'250.01',exitFees:'72.49'});
  Object.assign(data.offers[1],{financed:'$1,214.25',exitFees:'345',termMonths:60,rule:'linear'});
  const m=analyse(data);
  for(const row of m.rows){
    for(const [i,r] of [row.a,row.b].entries()){
      const q=data.offers[i];
      const check=compare({schema:SCHEMA,startDate:data.startDate,amortizationMonths:data.amortizationMonths,principal:data.principal,horizonMonths:row.month,lumps:[],
        quotes:[{name:'Test',frequency:'monthly',annualRate:q.annualRate,termMonths:q.termMonths,
          financedFees:i?'1214.25':'250.01',upfrontFees:i?'2345':'72.49',cashback:i?'1500':'0',penalty:((r.breakFee+r.repay)/100).toFixed(2)}]});
      assert.equal(r.interest,check.results[0].interest);
      assert.equal(r.cost,check.results[0].netCost);
      assert.equal(r.cost,r.outlay+r.balance-m.common.principal);
    }
  }
  assert.equal(m.rows.at(-1).a.breakFee,0);
  assert.equal(m.rows.at(-1).b.breakFee,200000);
});
test('partial and prorated bonus returns respect the first free payment, eligibility and cent rounding',()=>{
  assert.equal(trial({},{rule:'fixed',portion:'600'}).current.b.repay,60000);
  assert.equal(trial({month:24},{rule:'fixed',portion:'600'}).current.b.repay,0);
  assert.equal(trial({},{rule:'linear',cash:'1,500.01'}).current.b.repay,75001);
  assert.equal(trial({},{rule:'keep'}).current.b.repay,0);
  assert.equal(trial({},{eligibility:'no'}).current.b.bonus,0);
  assert.equal(trial({},{eligibility:'no'}).current.b.repay,0);
  assert.throws(()=>trial({},{rule:'fixed',portion:'1501'}));
  assert.throws(()=>trial({},{release:'37'}));
});
test('blank components or unknown terms cannot produce a ranked result',()=>{
  for(const patch of [{cash:''},{penalty:'unknown'},{appraisal:''},{charge:''},{rule:'unknown'},
        {eligibility:'unknown'},{exitFees:''},{rule:'fixed',portion:''}]){
    const row=trial({},patch).current;
    assert.equal(row.winner,'unknown');
    assert.equal(row.diff,null);
    assert.ok(row.b.missing.length);
    assert.equal(row.b.cost,null);
  }
  assert.throws(()=>trial({},{financed:''}));
  const m=trial({},{penalty:'unknown',rule:'unknown'});
  assert.equal(m.rows.at(-1).winner,'switch');
  assert.equal(m.rows[34].winner,'unknown');
  assert.match(exportCSV(m),/Cash back to repay/);
  assert.match(reportLines(m),/Comparison incomplete/);
});
test('a one-date quote cannot migrate to another exit month or another start date',()=>{
  const charge={penalty:'quote',charge:'3,000',quoteDate:'2028-01-01'};
  const m=trial({},charge);
  assert.equal(m.current.b.breakFee,300000);
  assert.equal(m.rows[10].winner,'unknown');
  assert.equal(m.rows[12].winner,'unknown');
  assert.equal(trial({startDate:'2027-01-02'},charge).rows[11].winner,'unknown');
  assert.equal(m.rows.at(-1).b.breakFee,0);
  assert.equal(m.bands.length,4);
});
test('true ties, short terms and end-of-month dates',()=>{
  const all={...sample.offers[0],annualRate:'0'};
  const m=trial({startDate:'2028-01-31',amortizationMonths:2},all,all);
  assert.equal(m.current.month,2);
  assert.equal(m.rows[0].date,'2028-02-29');
  assert.equal(m.current.date,'2028-03-31');
  assert.equal(m.current.diff,0);
  assert.equal(m.current.winner,'tie');
  assert.equal(m.current.a.balance,0);
  const wide=trial({month:90},{termMonths:120},{termMonths:120});
  assert.equal(wide.rows.length,120);
  assert.equal(wide.current.month,90);
  assert.equal(trial({month:48},{termMonths:60},{termMonths:30}).current.month,30);
});
test('Canadian price notation works and malformed values fail closed',()=>{
  assert.equal(trial({principal:'$400,000.00'},{annualRate:'4.19 %',legal:'$900'}).current.diff,-122017);
  for(const principal of ['$','-2','40,00','400000.0001','1e4','0','15.000,00']) assert.throws(()=>trial({principal}));
  for(const termMonths of [0,121,1.2,'']) assert.throws(()=>trial({},{termMonths}));
  for(const k of ['rule','eligibility','penalty'])assert.throws(()=>trial({},{[k]:'__proto__'}));
});
test('JSON round trip preserves both offers and refuses incompatible or incomplete inputs',()=>{
  assert.deepEqual(openWorkspace(JSON.parse(JSON.stringify(sample)),sample),sample);
  const malformed=structuredClone(sample);delete malformed.offers[0].termMonths;
  assert.throws(()=>openWorkspace(malformed,sample));
  const legacy=read('example');
  legacy.quotes[1].penalty='99.23';legacy.quotes[1].cashback='500';
  const opened=openWorkspace(legacy,sample);
  assert.equal(opened.offers[1].other,'2599.23');
  assert.equal(opened.offers[1].eligibility,'unknown');
  assert.equal(analyse(opened).current.winner,'unknown');
  for(const patch of [{frequency:'biweekly'},{customPayment:'2500'},{extraPayment:'1'}]){
    const w=structuredClone(legacy); Object.assign(w.quotes[0],patch);
    assert.throws(()=>openWorkspace(w,sample),/standard|monthly/);
  }
});
