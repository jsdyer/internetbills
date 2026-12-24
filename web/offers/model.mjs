// Entered rates already include the discount. A missed first month is a
// taxable month-one cost, just like setup in the Plan Cost format.
export function paymentTiming(row,mode='included'){
  const adjustment=row.autopay
  if(mode==='included')return {...row}
  if(!Number.isSafeInteger(adjustment)||adjustment<=0)throw Error('Unknown payment discount.')
  if(mode==='late')return {...row,setup:row.setup+adjustment}
  if(mode==='none')return {...row,price:row.price+adjustment,intro:row.months?row.intro+adjustment:row.intro}
  throw Error('Choose when the discount starts.')
}
export function bills(row) {
  const {price,intro,months,setup,equipment}=row
  if(![price,months,setup,equipment,...(months?[intro]:[])].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000)||months>120)throw Error('Enter non-negative prices and a whole number of months up to 120.')
  let sum=0
  return Array.from({length:24},(_,i)=>{
    const charge=(i<months?intro:price)+equipment+(i?0:setup)
    return {charge,total:sum+=charge}
  })
}
export function toPlan(rows){
  return {version:1,months:24,offers:rows.map(r=>({
    name:r.name,monthly:r.price/100,promo:r.months?r.intro/100:0,promoMonths:r.months,
    setup:r.setup/100,equipment:r.equipment/100,equipmentMonths:r.equipment?24:0
  }))}
}
export function observations(data,keys){
  const rows=[],last=new Map()
  for(const k of keys){
    const source=data[k]
    for(const [n,edition] of source.editions.entries()){
      for(const item of edition.rows){
        const terms=[item.price,item.intro,item.months,item.setup,item.equipment,item.optional]
        const prev=last.get(item.id)
        const delta=prev?bills(item)[23].total-bills(prev)[23].total:null
        const changed=!!prev&&terms.some((v,i)=>v!==prev.terms[i])
        const r={...item,terms,delta,changed,key:k,token:item.id+'@'+edition.observed,date:edition.observed,url:edition.url,
          name:item.provider+' '+item.download+' Mbps',latest:n===source.editions.length-1}
        rows.push(r)
        last.set(item.id,r)
      }
    }
  }
  return rows.reverse()
}
