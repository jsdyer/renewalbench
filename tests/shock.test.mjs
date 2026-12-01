import { readFileSync } from 'node:fs';
import test from 'node:test';import assert from 'node:assert/strict';import {rateScenario} from '../web/shock.mjs';
test('independent Canadian mortgage reference and zero change',()=>{const r=rateScenario(100000,300,5,5);assert.equal(r.before,58160);assert.equal(r.after,58160);assert.equal(r.difference,0);});
test('zero interest and rate rise payments',()=>{const r=rateScenario(120000,120,0,6);assert.equal(r.before,100000);assert.ok(r.after>r.before);assert.equal(r.difference,r.after-r.before);assert.ok(r.rows.every(p=>p.rate>=0));});
test('reject missing rates and fractional amortization rather than treating blank as zero',()=>{for(const values of [[100000,240,'',5],[100000,2.5,4,5],[-10,240,4,5]])assert.throws(()=>rateScenario(...values));});

test('the published renewal example agrees with the editable payment scenario', () => {
  const page = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  const defaults = ['scenarioBalance', 'scenarioMonths', 'scenarioOldRate', 'scenarioNewRate']
    .map(name => page.match(new RegExp('name="' + name + '"[^>]*value="([^"]+)"'))[1]);
  const result = rateScenario(...defaults);
  const intro = page.match(/<p class="intro" data-renewal-intro>(.*?)<\/p>/)[1];
  const money = new Intl.NumberFormat('en-CA', {style: 'currency', currency: 'CAD'});
  for (const cents of [result.before, result.after, result.difference]) {
    assert.ok(intro.includes(money.format(cents / 100)));
  }
});
