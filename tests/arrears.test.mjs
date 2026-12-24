import {test} from 'node:test';
import assert from 'node:assert/strict';
import {label,fmt,value,rank,same,references} from '../web/arrears-model.mjs';
const d={areas:{A:{group:'Provinces',per10000:[19,25,30,34,38]},B:{group:'Provinces',per10000:[45,40,39,38,35]}},dates:['2019Q2','2021Q2','2025Q2','2026Q1','2026Q2'],baselines:[2019,2025,2021]};
test('per-ten-thousand unit conversion',()=>{
 assert.equal(fmt(34),'0.34%');
 assert.equal(fmt(0),'0.00%');
 assert.equal(label('2026Q2'),'Q2 2026');
 assert.equal(value(d,'A','2026Q2'),38);
 assert.equal(value(d,'A','2010Q1'),null);
});
test('compare same quarter only, including a new baseline',()=>{
 assert.deepEqual(same(d.dates,'2026Q2'),['2019Q2','2021Q2','2025Q2','2026Q2']);
 assert.deepEqual(references(d,'2026Q2','2019Q2'),['2025Q2','2021Q2','2019Q2']);
 assert.equal(rank(d,'Provinces','2026Q2','2025Q2')[0].change,8);
});
