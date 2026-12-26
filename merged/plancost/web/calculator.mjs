import {fields,normalize,compare,summary,money,rank,bill,stretches,flatTarget,extras} from './model.mjs';

export function mountCalculator(root, starting, illustrative = false) {
  const $ = id => root.getElementById(id);
  if (root !== document) {
    // Fragment navigation inside a shadow tree must not overwrite the public offer URL.
    for (const link of root.querySelectorAll('a[href^="#"]')) {
      link.onclick = event => {
        event.preventDefault();
        const target = $(link.hash.slice(1));
        if (!target) return;
        target.tabIndex = -1;
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'start'});
      };
    }
  }
  const key='coolcode:plancost:comparison:v1';
  let current, sample = illustrative;
  let alternative;
  const terms = [...$('terms').querySelectorAll('button')];

  // One column represents one pair of bills. Compare the running totals,
  // retaining their signs so a reversal crosses the same zero line.
  function drawSavings(letter) {
    alternative = letter;
    const gaps = current.a.rows.map((row, i) => row.total - current.b.rows[i].total);
    const high = Math.max(0, ...gaps), low = Math.min(0, ...gaps);
    const span = high - low || 1;
    const baseline = high === low ? 50 : 100 * high / span;
    $('bars').style.setProperty('--zero', baseline + '%');
    $('bars').replaceChildren(...gaps.map((gap, i) => {
      const bar = document.createElement('span');
      bar.className = gap > 0 ? 'ahead' : gap < 0 ? 'behind' : 'even';
      bar.style.height = (Math.abs(gap) * 100 / span) + '%';
      bar.style.top = (baseline - Math.max(0, gap) * 100 / span) + '%';
      bar.style.left = ((i + .5) * 100 / gaps.length) + '%';
      bar.style.width = (80 / gaps.length) + '%';
      return bar;
    }));
    $('reader').max = gaps.length;
    $('reader').value = gaps.length;
    $('slider').hidden = gaps.length === 1;
    $('last').textContent = gaps.length;
    $('key').textContent = letter + ' · ' + current.b.name;
    $('base-key').textContent = 'A · ' + current.a.name;
    $('signal').hidden = false;
    readMonth();
  }
  function readMonth() {
    if (!current) return;
    const month = Number($('reader').value);
    const a = current.a.rows[month - 1], b = current.b.rows[month - 1];
    const gap = a.total - b.total;
    const result = gap ? (gap > 0 ? alternative : 'A') + ' ahead by ' + money(Math.abs(gap)) : 'Tied';
    const bills = 'Bills this month · A ' + money(a.charge) + ' / ' + alternative + ' ' + money(b.charge);
    $('marker').style.left = (100 * (month - .5) / current.a.rows.length) + '%';
    $('difference').textContent = 'Month ' + month + ' · ' + result;
    $('charges').textContent = bills;
    $('reader').setAttribute('aria-valuetext', $('difference').textContent + '. ' + bills);
  }
  $('reader').oninput = readMonth;
  $('chart').onclick = event => {
    if (!current) return;
    const box = $('chart').getBoundingClientRect();
    const fraction = (event.clientX - box.left) / box.width;
    $('reader').value = Math.floor(fraction * current.a.rows.length) + 1;
    readMonth();
  };

  function input(parent, id, labelText, value, numeric=false, month=false, key='') {
    const label=document.createElement('label');label.htmlFor=id;label.textContent=labelText;
    const node=document.createElement('input');node.id=id;node.value=value;
    if(numeric){node.type='number';node.inputMode=month?'numeric':'decimal';node.min=key==='creditMonth'?'1':'0';node.max=month?'120':key==='tax'?'100':'100000';node.step=month?'1':key==='tax'?'0.001':'0.01';node.required=true;}
    else {node.maxLength=80;}
    parent.append(label,node);
  }
  function offerLabel(index) {
    return index === 0 ? 'Offer A · baseline' : 'Offer ' + String.fromCharCode(65 + index) + ' · alternative';
  }
  function removeOffer(block) {
    // Keep partially edited inputs and open fee panels on the remaining offers.
    block.remove();
    const blocks = [...$('offers').children];
    blocks.forEach((offer, i) => {
      offer.querySelector('legend').textContent = offerLabel(i);
      for (const field of offer.querySelectorAll('[id]')) field.id = field.id.replace(/\d+$/, String(i));
      for (const label of offer.querySelectorAll('label')) label.htmlFor = label.htmlFor.replace(/\d+$/, String(i));
    });
    $('add').disabled = false;
    calculate('Your comparison');
    $('add').focus();
  }
  function drawForm(example) {
    sample = illustrative && example === starting;
    $('fresh').hidden = !sample;
    $('months').value=example.months;
    $('offers').replaceChildren();
    example.offers.forEach((raw,i)=>{
      const o=normalize(raw), block=document.createElement('fieldset'),legend=document.createElement('legend');
      legend.textContent = offerLabel(i); block.append(legend);
      input(block,'name'+i,'Offer name',o.name);
      const advanced=document.createElement('details'),heading=document.createElement('summary');heading.textContent='Equipment, fees, credits and tax';advanced.append(heading);
      for (const [index,[key,label]] of fields.entries()) input(index<3?block:advanced,key+i,label,o[key],true,['promoMonths','creditMonth','equipmentMonths'].includes(key),key);
      const note=document.createElement('small');note.id='extras'+i;heading.append(note);
      block.append(advanced);
      if(i>=2){
        const remove=document.createElement('button');remove.type='button';remove.textContent='Remove this offer';
        remove.onclick = () => removeOffer(block); block.append(remove);
      }
      $('offers').append(block);
    });
    $('add').disabled=example.offers.length>=10;
  }
  function values() {
    return {months:Number($('months').value),offers:Array.from($('offers').children,(_,i)=>Object.fromEntries(['name',...fields.map(x=>x[0])].map(k=>[k,$(k+i).value])))};
  }
  function timeline(letter){
    $('pair').textContent='A · '+current.a.name+'   /   '+letter+' · '+current.b.name;
    $('other').textContent=letter+' bill';
    $('periods').replaceChildren(...stretches(current).map(({start,end,a,b,gap})=>{
      const tr=document.createElement('tr');
      const lead=gap===0?'Tie':(gap>0?letter:'A')+' by '+money(Math.abs(gap));
      for(const value of [start===end?start:start+'–'+end,money(a),money(b),lead]){
        const td=document.createElement('td');td.textContent=value;tr.append(td);
      }
      return tr;
    }));
    $('target').textContent=flatTarget(current);
    $('changes').hidden=$('jump').hidden=false;
  }
  function calculate(label) {
    for (const button of terms) {
      button.setAttribute('aria-pressed', Number(button.textContent) === Number($('months').value));
    }
    $('csv').disabled = !$('form').checkValidity();
    if (sample) label = 'Illustrative comparison';
    $('kind').textContent = label;
    for(const note of $('offers').querySelectorAll('small'))note.textContent='';
    $('changes').hidden=$('jump').hidden=true;
    if($('csv').disabled){
      $('signal').hidden=true;
      current=null;$('ranking').hidden=true;$('headline').textContent='Check the highlighted inputs';$('totals').textContent='';$('break').textContent='';$('bills').replaceChildren();return false;
    }
    const data=values(), ordered=rank(data.offers,data.months);
    data.offers.forEach((offer,i)=>{$('extras'+i).textContent=extras(offer);});
    const alternate=ordered.find(row=>row.index!==0);
    current=compare([data.offers[0],data.offers[alternate.index]],data.months);
    const letter = String.fromCharCode(65+alternate.index);
    timeline(letter);
    drawSavings(letter);
    $('ranking').hidden=ordered.length<=2;
    $('ranked').replaceChildren(...ordered.map(row=>{
      const li=document.createElement('li');li.textContent=row.name+' · '+money(row.total)+' total, '+money(row.average)+'/month';return li;
    }));
    $('alternate-bill').textContent=current.b.name+' bill';$('alternate-total').textContent=current.b.name+' to date';
    const s=summary(current,data.months);$('headline').textContent=s.headline;$('totals').textContent=s.totals;$('break').textContent=s.crossover;
    $('bills').replaceChildren(...current.a.rows.map((a,i)=>{
      const b=current.b.rows[i],tr=document.createElement('tr');
      for(const item of [a.month,money(a.charge),money(b.charge),money(a.total),money(b.total)]){const td=document.createElement('td');td.textContent=item;tr.append(td);}
      return tr;
    }));
    return true;
  }
  $('terms').hidden=false;
  for(const button of terms){
    button.setAttribute('aria-label','Compare '+button.textContent+' months');
    button.onclick=()=>{$('months').value=button.textContent;calculate('Your comparison');};
  }
  drawForm(starting);calculate('From After the promo');
  $('months').oninput = () => calculate('Your comparison');
  $('offers').addEventListener('input', () => {
    sample = false;
    $('fresh').hidden = true;
    calculate('Your comparison');
  });
  $('fresh').onclick = () => {
    if (!sample) return;
    drawForm({months: $('months').value || starting.months, offers: [{name:'Current plan'}, {name:'New plan'}]});
    calculate('Your comparison');
    $('monthly0').focus();
    $('monthly0').select();
  };
  $('form').addEventListener('submit',e=>{e.preventDefault();calculate('Your comparison');$('headline').scrollIntoView({block:'center'});});
  try{$('saved').hidden=!localStorage.getItem(key);}catch{}
  $('save').onclick=()=>{if(!calculate('Your comparison')) return;try{localStorage.setItem(key,JSON.stringify(values()));$('saved').hidden=false;$('status').textContent='Saved in this browser.';}catch{$('status').textContent='Browser storage unavailable.';}};
  $('load').onclick=()=>{try{const d=JSON.parse(localStorage.getItem(key));rank(d.offers,d.months);drawForm(d);calculate('Saved comparison');$('status').textContent='Loaded.';}catch{$('status').textContent='Could not read the saved comparison.';}};
  $('forget').onclick=()=>{try{localStorage.removeItem(key);$('saved').hidden=true;$('status').textContent='Deleted saved comparison.';}catch{$('status').textContent='Browser storage unavailable.';}};
  $('add').onclick=()=>{
    if(!$('form').reportValidity())return;
    const d=values();d.offers.push({name:'Offer '+String.fromCharCode(65+d.offers.length),monthly:60});drawForm(d);calculate('Your comparison');
    $('name'+(d.offers.length-1)).focus();
  };
  function download(contents,type,filename) {
    const url=URL.createObjectURL(new Blob([contents],{type}));
    const link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  $('export-terms').onclick=()=>{if(calculate('Your comparison'))download(JSON.stringify({version:1,...values()},null,2),'application/json','plan-cost-comparison.json');};
  $('import-terms').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      if(file.size>64000)throw new Error();
      const d=JSON.parse(await file.text());if(d.version!==1)throw new Error();rank(d.offers,d.months);
      drawForm(d);calculate('Imported comparison');$('status').textContent='Loaded comparison from this device.';
    }catch{$('status').textContent='Choose a valid Plan Cost comparison JSON file.';}finally{e.target.value='';}
  };
  $('csv').onclick=()=>{
    if(!current)return;
    const d=values(), bills=d.offers.map(o=>bill(o,d.months));
    const rows=[['month',...bills.flatMap((_,i)=>['offer_'+(i+1)+'_bill_cad','offer_'+(i+1)+'_cumulative_cad'])]];
    for(let m=0;m<d.months;m++)rows.push([m+1,...bills.flatMap(b=>[b.rows[m].charge,b.rows[m].total].map(v=>(v/100).toFixed(2)))]);
    download(rows.map(r=>r.join(',')).join('\r\n'),'text/csv','plan-cost-by-month.csv');
  };
}
