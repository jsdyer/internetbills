import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyse, sample} from '../web/phone.mjs';
const trial = (options={})=>analyse({...sample, ...options});
test('same phone and term, premium charged once and a gift is not cash',()=>{
  const a=trial();
  assert.equal(a.instalments,12000);
  assert.equal(a.premium,48000);
  assert.equal(a.cashKeep,191000);
  assert.equal(a.cashBuy,174000);
  assert.equal(a.cardNeeded,17000);
  assert.equal(a.keepExtra,87000);
  assert.equal(a.difference,3000);
  assert.equal(a.returnSaving,9000);
  assert.equal(a.lostLead,2);
  assert.equal(a.afterYear,-15000);
  assert.equal(trial({use:85}).difference,0);
  assert.equal(trial({use:0}).difference,-17000);
  assert.equal(trial({use:0}).cashKeep,a.cashKeep);
});
test('a returned phone and a retained phone have different residuals',()=>{
  const a=trial({resale:550});
  assert.equal(a.keepValue,15000);
  assert.equal(a.returnSaving,-12000);
  assert.equal(a.difference,3000);
  assert.equal(trial({buyout:0}).returnSaving,a.returnSaving+21000);
});
test('maximum service quote is conservative to the cent over any term',()=>{
  for(const months of [1,23,24,36,51,120]){
    const a=trial({months,device:0.49,gift:70.01,use:50,later:35});
    assert.equal(a.credit,3501);
    assert.equal(a.lostLead,null);
    assert.ok(trial({months,device:0.49,gift:70.01,use:50,plan:a.maxPlan/100}).difference>=0);
    assert.ok(trial({months,device:0.49,gift:70.01,use:50,plan:(a.maxPlan+1)/100}).difference<0);
  }
  assert.ok(trial({retail:0,gift:0,oneoff:5000}).maxPlan<0);
});
test('invalid or missing inputs cannot produce an apparent saving',()=>{
  for(const change of [{current:''},{plan:-1},{months:0},{months:121},{months:1.5},{use:101},{buyout:2.501},{retail:'2e5'},{use:NaN}]){
    assert.throws(()=>trial(change));
  }
});
