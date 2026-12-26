// Keep both original model suites in the existing check and publish workflows.
import '../merged/plancost/tests/model.test.mjs'
import '../merged/plancost/tests/phone.test.mjs'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {bills, observations, paymentTiming, toPlan} from '../web/offers/model.mjs'
import {bill} from '../merged/plancost/web/model.mjs'

test('all offer observations transfer to Plan Cost with identical monthly charges and running totals',()=>{
  const data=JSON.parse(readFileSync(new URL('../web/offers/prices.json',import.meta.url)))
  for(const row of observations(data,Object.keys(data))){
    for(const mode of row.autopay?['included','late','none']:['included']){
      for(const extra of [0,row.optional??0]){
        const selected=paymentTiming({...row,setup:row.setup+extra},mode)
        const plan=toPlan([selected,row])
        const monthly=bill(plan.offers[0],plan.months).rows
        assert.deepEqual(monthly.map(({charge,total})=>({charge,total})),bills(selected))
      }
    }
  }
})
