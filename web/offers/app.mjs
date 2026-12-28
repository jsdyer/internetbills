import {issueFilters,offerIssues} from '../complaints.mjs'
import {bills,toPlan,observations,paymentTiming} from './model.mjs'
const $=id=>document.getElementById(id)
const money=v=>(v/100).toLocaleString('en-CA',{style:'currency',currency:'CAD'})
const node=(tag,label='',cls='')=>{const n=document.createElement(tag);n.textContent=label;if(cls)n.className=cls;return n}
const anchor=(url,label)=>{const a=node('a',label);a.href=url;return a}
const action=(label,fn)=>{const b=node('button',label);b.onclick=fn;return b}
const get=async url=>{const r=await fetch(url);if(!r.ok)throw Error(url);return r.json()}
function save(name,type,body){
  const url=URL.createObjectURL(new Blob([body],{type}))
  const a=anchor(url,'Save');a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),4000)
}
const fields=[['price','Regular rate ($)'],['intro','Promo rate ($)'],['months','Months on promo'],['equipment','Equipment / mo ($)'],['setup','One-time fees ($)']]
async function start(){
 const [status,data]=await Promise.all(['status.json','prices.json'].map(get))
 const rows=observations(data,Object.keys(data)),all=rows.filter(r=>r.latest&&status.sources.includes(r.key))
 const observed=r=>r.date.slice(0,16).replace('T',' ')+' UTC'
 const params=new URLSearchParams(location.hash.slice(1))
 const filters=issueFilters(params)
 const letters=['A','B']
 // A public plan ID may outlive its current listing. Fall back to its
 // newest archived observation before considering an unrelated default.
 const find=arg=>rows.find(r=>r.token===arg)||all.find(r=>r.id===arg)||rows.find(r=>r.id===arg)
 const pair=letters.map((k,i)=>find(params.get(k))||find(status.defaults[i])||all[i]||all[0])
 let mode='charge',plans,series
 // Mount only on demand. A snapshot keeps changes to either comparison separate.
 let snapshot,mountCalculator
 const panel=$('plan-panel'),openPlan=$('open-plan')
 const draftKey=()=>JSON.stringify([pair.map(r=>r.token),toPlan(plans)])
 function syncPlan(){
   openPlan.disabled=$('replace-plan').disabled=!series
   $('plan-stale').hidden=!snapshot||!series||draftKey()===snapshot
 }
 async function showPlan(replace=false){
   if(!series)return
   $('plan-error').textContent=''
   try{
     if(!snapshot||replace){
       mountCalculator??=(await import('../plancost/calculator.mjs')).mountCalculator
       if(!series)return
       const fragment=document.createElement('div')
       fragment.id='calculator'
       const scope=fragment.attachShadow({mode:'open'})
       scope.append($('plan-template').content.cloneNode(true))
       mountCalculator(scope,toPlan(plans))
       $('calculator').replaceWith(fragment)
       snapshot=draftKey()
       syncPlan()
     }
     panel.hidden=false
     openPlan.setAttribute('aria-expanded','true')
     openPlan.textContent='Return to Plan Cost'
     $('plan-title').focus({preventScroll:true})
     panel.scrollIntoView({block:'start'})
   }catch{
     $('plan-error').textContent='Could not open the calculator. Save the Plan Cost file and import it on the separate Plan Cost page.'
   }
 }
 openPlan.onclick=()=>showPlan()
 $('replace-plan').onclick=()=>showPlan(true)
 $('back-to-offers').onclick=()=>{
   panel.hidden=true
   openPlan.setAttribute('aria-expanded','false')
   $('pickA').focus()
 }
 function choose(i,r){
   pair[i]=r
   const k=letters[i],box=node('div','','choice'),sel=node('select')
   box.id='card'+k;sel.id='pick'+k
   const label=node('label','Offer '+k+' · '+r.area)
   const list=[...all];if(!list.includes(r))list.unshift(r)
   for(const item of list)sel.add(new Option(item.name+' · '+money(item.intro??item.price)+(item.latest?'':' · earlier'),item.token))
   sel.value=r.token;sel.onchange=()=>choose(i,find(sel.value))
   label.append(sel);box.append(label)
   const versions=rows.filter(x=>x.id===r.id)
   const info=node('p','Observed '+r.date.slice(0,10)+' · '+r.download+' ↓ / '+r.upload+' ↑ Mbps'+(r.technology?' · '+r.technology:''),'small')
   if(versions.length>1){
     const dates=node('select');dates.setAttribute('aria-label','Offer '+k+' observation')
     for(const v of versions)dates.add(new Option(observed(v),v.token))
     dates.value=r.token;dates.onchange=()=>choose(i,find(dates.value));box.append(dates)
   }
   const sum=node('strong');sum.id='sum'+k
   const terms=node('p');terms.id='terms'+k
   const source=node('p',r.note+' ','small');source.append(anchor(r.url,'Provider page'))
   if(data[r.key].pending)source.prepend('Latest check incomplete. Showing an earlier observation. ')
   box.append(info,sum,terms,source)
   if(r.autopay){
     const lab=node('label','Automatic payment discount'),timing=node('select')
     timing.id=k+'timing'
     timing.add(new Option('From month 1 · listed rates','included'))
     timing.add(new Option('From month 2 · +'+money(r.autopay)+' once','late'))
     timing.add(new Option('No autopay · +'+money(r.autopay)+'/mo','none'))
     timing.onchange=render;lab.append(timing);box.append(lab)
   }
   const edit=node('details'),grid=node('div','','fields')
   edit.append(node('summary','Try your own quote'))
   if(r.autopay)edit.append(node('p','Enter rates with the discount included. Your selection above adjusts them.','small'))
   edit.append(grid)
   for(const [key,name] of fields){
     const lab=node('label',name),field=node('input')
     field.id=k+key;field.type='number';field.min=0;field.max=key==='months'?120:100000
     field.step=key==='months'?1:.01;field.required=true
     field.value=key==='months'?r.months:(r[key]??0)/100
     field.oninput=render;lab.append(field);grid.append(lab)
   }
   grid.append(action('Reset offer',()=>choose(i,r)))
   box.append(edit)
   if(r.optional){
     const lab=node('label',' Add possible '+money(r.optional)+' installation')
     const opt=node('input');opt.type='checkbox';opt.id=k+'optional';opt.onchange=render;lab.prepend(opt);box.append(lab)
   }
   if($('card'+k))$('card'+k).replaceWith(box)
   else $('compare').append(box)
   if($('cardB'))render()
 }
 function read(k,i){
   const r=pair[i],p={...r}
   for(const [key]of fields){
     const f=$(k+key)
     if(!f.checkValidity())throw Error('Check the fields for offer '+k+'. Use cents for prices and whole months for the promotion.')
     p[key]=Math.round(f.valueAsNumber*(key==='months'?1:100))
   }
   if($(k+'optional')?.checked)p.setup+=r.optional
   p.custom=fields.some(([key])=>p[key]!== (r[key]??0))||!!r.autopay&&$(k+'timing').value!=='included'
   if(p.custom)p.name='Custom '+k+' · '+p.name
   return paymentTiming(p,$(k+'timing')?.value)
 }
 function inspect(){
   const m=Number($('month').value)
   if(!series)return
   const [a,b]=series.map(s=>s[m-1])
   $('inspect').textContent='Month '+m+' · A '+money(a.charge)+' and B '+money(b.charge)+' this month. Running totals '+money(a.total)+' and '+money(b.total)+'.'
   for(const [i,bar] of Array.from($('bars').children).entries())bar.setAttribute('aria-pressed',String(m===i+1))
 }
 function render(){
   const hash=new URLSearchParams({A:pair[0].token,B:pair[1].token})
   $('permalink').href='#'+hash
   for(const [key,value] of Object.entries(filters))hash.set(key,value)
   history.replaceState(null,'','#'+hash)
   const issues=offerIssues(pair,filters)
   $('issueLink').href=issues.href
   $('issueLink').textContent=issues.label
   $('unmatched').textContent=issues.missing.length?'No CCTS match for '+issues.missing.join(' or ')+'. ':''
   $('cross').hidden=pair[0].area===pair[1].area
   try{plans=letters.map(read);series=plans.map(bills)}
   catch(err){
     $('jump').firstElementChild.textContent='Compare 24 months';series=null;$('gap').textContent=err.message
     for(const id of ['legend','changes','bars','inspect','sumA','sumB','termsA','termsB'])$(id).replaceChildren()
     $('csv').disabled=$('export').disabled=true;syncPlan();return
   }
   $('csv').disabled=$('export').disabled=false;syncPlan()
   $('legend').replaceChildren()
   for(const [i,k] of letters.entries()){
     const p=plans[i],total=series[i][23].total
     $('sum'+k).textContent=money(total)+' over two years'
     $('terms'+k).textContent=(p.months?money(p.intro)+' for '+p.months+' mo, then ':'')+money(p.price)+'/mo + '+money(p.setup)+' upfront'+(p.equipment?' + '+money(p.equipment)+'/mo equipment':'')+'.'
     $('legend').append(node('b',k+' · '+p.name))
   }
   const delta=series[0][23].total-series[1][23].total
   $('gap').textContent=delta?'Offer '+(delta<0?'A':'B')+' costs '+money(Math.abs(delta))+' less':'Same total over two years'
   $('jump').firstElementChild.textContent=$('gap').textContent+' · See 24 months ↓'
   $('changes').textContent=plans.map((p,i)=>letters[i]+' · '+money(series[i][23].total/24)+'/mo on average'+(p.months&&p.months<24?', promo ends after month '+p.months:'')).join('  /  ')
   const high=Math.max(1,...series.flat().map(b=>b[mode]))
   $('bars').replaceChildren()
   for(let i=0;i<24;i++){
     const b=action('',()=>{$('month').value=i+1;inspect()})
     const amounts=series.map(s=>s[i][mode])
     b.title='Month '+(i+1)+(mode==='total'?' to date':'')+' · A '+money(amounts[0])+' · B '+money(amounts[1]);b.setAttribute('aria-label',b.title)
     for(const amount of amounts){const bar=node('i');bar.style.height=100*amount/high+'%';b.append(bar)}
     $('bars').append(b)
   }
   $('monthly').setAttribute('aria-pressed',String(mode==='charge'));$('total').setAttribute('aria-pressed',String(mode==='total'));inspect()
 }
 function archive(){
   const set=rows.filter(r=>(!$('provider').value||r.key===$('provider').value)&&r.download>=Number($('speed').value)&&(!$('changed').checked||r.changed))
   $('records').replaceChildren()
   $('matches').textContent=set.length+' observations · '+new Set(set.map(r=>r.id)).size+' plans'
   for(const r of set){
     const item=node('article','','record row'),text=node('div'),btns=node('div','','actions')
     text.append(node('h3',r.name),node('small',r.area+' · '+observed(r)+' · '+r.upload+' Mbps upload'))
     text.append(node('p',(r.months?money(r.intro)+' × '+r.months+' mo → ':'')+money(r.price)+'/mo · '+money(r.setup)+' setup'))
     const detail=r.delta===null?'First observation':r.changed?'Two-year change '+money(r.delta):'Same recorded prices'
     text.append(node('small',detail+' · '+(r.latest&&status.sources.includes(r.key)?'latest checked '+data[r.key].checked.slice(0,10):'earlier offer')+(data[r.key].pending?' · review pending':'')))
     for(const [i,k] of letters.entries()){
       const b=action('Use as '+k,()=>{choose(i,r);$('pick'+k).focus()})
       b.setAttribute('aria-label','Use '+r.name+' '+observed(r)+' as '+k);btns.append(b)
     }
     item.append(text,btns);$('records').append(item)
   }
 }
 $('monthly').onclick=()=>{mode='charge';render()};$('total').onclick=()=>{mode='total';render()}
 $('month').oninput=inspect
 $('export').onclick=()=>save('internet-plan-cost.json','application/json',JSON.stringify(toPlan(plans),null,2))
 $('csv').onclick=()=>save('internet-months.csv','text/csv',['month,A_bill_CAD,B_bill_CAD,A_running_CAD,B_running_CAD',...series[0].map((a,i)=>[i+1,...[a.charge,series[1][i].charge,a.total,series[1][i].total].map(v=>(v/100).toFixed(2))].join(','))].join('\r\n'))
 $('provider').add(new Option('All providers',''))
 for(const [key,value] of Object.entries(data))$('provider').add(new Option(value.editions.at(-1).rows[0].provider,key))
 for(const id of ['provider','speed','changed'])$(id).oninput=archive
 $('status').textContent=status.count+' listed offers · '+status.sources.length+' providers · checked through '+status.checked_at.slice(0,10)+(status.pending.length?' · pending review for '+status.pending.join(', '):'')
 $('editions').textContent='Each new edition preserves the previous price sheet. The filter compares recorded price terms against the preceding observation of the same plan. The first observation sets the baseline.'
 pair.forEach((r,i)=>choose(i,r));archive();$('app').hidden=false
}
start().catch(()=>{$('status').textContent='Could not open the saved offers. Reload the page or use the archive data link below.'})
