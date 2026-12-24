import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bills,toPlan,observations,paymentTiming} from '../web/offers/model.mjs'
const plan={id:'new',name:'Other',price:8000,months:12,intro:4500,setup:3600,equipment:350}
test('upfront, discount transition and equipment in cents',()=>{
  const b=bills(plan)
  assert.deepEqual([b[0].charge,b[11].charge,b[12].charge,b.at(-1).total],[8450,4850,8350,162000])
  for(const months of [-1,0.5,121])assert.throws(()=>bills({...plan,months}))
  assert.equal(toPlan([plan,plan]).offers[1].equipment,3.5)
})
test('each edited rate sheet has an independent comparison',()=>{
 const x={sample:{editions:[plan,{...plan,months:6},{...plan,months:6}].map((r,i)=>({rows:[r],observed:String(i)}))}}
 const rows=observations(x,['sample'])
 assert.deepEqual(rows.map(r=>r.delta),[0,21000,null])
 assert.deepEqual(rows.map(r=>r.changed),[false,true,false])
 assert.equal(rows[2].months,12)
})
test('archived launch quotes and 24 month totals remain reproducible',()=>{
 const data=JSON.parse(readFileSync(new URL('../web/offers/prices.json',import.meta.url)))
 const rows=observations(data,Object.keys(data))
 const juce=rows.filter(r=>r.id==='juce-110').at(-1)
 assert.equal(bills(juce).at(-1).total,172875)
 for(const r of rows)assert.ok(bills(r).at(-1).total>0)
})
test('late or missing autopay stacks with setup and survives Plan Cost export',()=>{
 const p=Object.freeze({...plan,equipment:0,autopay:500,setup:15000,price:11500,intro:8500})
 const late=paymentTiming(p,'late'),none=paymentTiming(p,'none')
 assert.deepEqual([p,late,none].map(r=>bills(r).at(-1).total),[255000,255500,267000])
 assert.equal(bills(late)[1].charge,8500)
 assert.equal(bills(none)[12].charge,12000)
 const [a,b]=toPlan([late,none]).offers
 assert.deepEqual([a.setup,a.promo,a.monthly,b.setup,b.promo,b.monthly],[155,85,115,150,90,120])
 assert.throws(()=>paymentTiming(plan,'late'))
 assert.throws(()=>paymentTiming(p,'unknown'))
})
