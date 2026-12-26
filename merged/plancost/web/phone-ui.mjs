import {analyse, sample, phoneFields} from './phone.mjs';
import {money} from './model.mjs';
const $=id=>document.getElementById(id);
const say=(id,value)=>{$(id).textContent=value;};
const verdict=(gap,a,b)=> gap===0?'Both cost the same':(gap>0?a:b)+' saves '+money(Math.abs(gap));
function draw(){
  const form=$('quote');
  const entered=Object.fromEntries(new FormData(form));
  say('usage',entered.use+'%');
  const canReturn=$('offer-return').checked;
  for (const element of document.querySelectorAll('.conditional')) element.hidden=!canReturn;
  const initial=canReturn&&phoneFields.every(([key])=>entered[key]!==''&&Number(entered[key])===sample[key]);
  say('badge',initial?'Worked example':'Your figures');
  let r;
  try{
    if(!form.checkValidity())throw new Error('Check the highlighted figures. Use zero for a charge that does not apply.');
    r=analyse(entered);
  }catch(e){
    say('alert',e.message);
    $('outcome').hidden=true;
    return;
  }
  $('outcome').hidden=false;
  say('alert','');
  const {q,cashBuy,cashKeep,cashReturn,credit,instalments,premium,keepExtra,cardNeeded,
    difference,maxPlan,returnSaving,keepValue,lostLead,afterYear}=r;
  const {months,device,gift,resale,current,later,buyout,oneoff}=q;
  say('verdict',verdict(difference,'Financing and keeping','Buying outright')+(credit?' after credit':''));
  say('device-caption',money(device)+'/month × '+months);
  say('effective',money(keepExtra));
  say('duration',months+' months · same phone kept');
  say('detail',keepExtra===0?'The package matches the cost of keeping just your current service.':'Compared with keeping just your current service, this package costs '+money(Math.abs(keepExtra))+(keepExtra<0?' less':' more')+' over the term, including any usable store credit.');
  say('equipment',money(instalments));
  say('premium',money(premium));
  say('setup',money(oneoff));
  say('final',money(buyout));
  say('credit',credit?'−'+money(credit):money(0));
  const rows = [[cashBuy,0,resale],[cashKeep,credit,resale],[cashReturn,credit,0]];
  const scale=Math.max(1,cashBuy,cashKeep,cashReturn);
  for(const [i,[cash,card,retained]] of rows.entries()){
    say('cash'+i,money(cash));
    say('net'+i,money(cash-card-retained));
    $('band'+i).style.width=(cash*100/scale)+'%';
    say('term'+i,i===2?'No phone left':money(retained)+' phone value');
  }
  const delta=cashKeep-cashBuy;
  say('cash-note',delta?'To own the same phone, the carrier route costs '+money(Math.abs(delta))+(delta>0?' more':' less')+' in actual payments.':'Total payments to own the phone are equal.');
  say('card-note',cardNeeded===0?'No card is needed for the carrier to match or beat the outright purchase.':
    cardNeeded>gift?'Even using the entire card leaves the carrier '+money(cardNeeded-gift)+' behind.':
    'The carrier breaks even if the card replaces '+money(cardNeeded)+' of spending. You counted '+money(credit)+'.');
  say('threshold',maxPlan<0?'Even free service would cost more with these phone terms.':
    'Ask for service at '+money(maxPlan)+'/month or less to match or beat buying outright, with the same phone terms and usable credit.');
  say('return-vs-buy',verdict(returnSaving,'Returning','Buying outright')+' after accounting for the remaining phone value and any card.');
  say('end',keepValue ? (keepValue>0?'Keeping':'Returning')+' comes out '+money(Math.abs(keepValue))+
    ' ahead at term end. '+(keepValue>0?'The phone is worth more than the buyout.':'The buyout exceeds the estimated phone value.') :
    'The buyout matches the phone value. Keeping and returning break even.');
  say('after',verdict(afterYear,'Financing and keeping','Buying outright')+' over '+(months+12)+' months.');
  say('lost',(lostLead!==null&&lostLead<=12?'The initial saving disappears after '+lostLead+' more '+(lostLead===1?'month':'months')+'. ':'')+
    'Assumes you keep the phone either way. The old plan stays at '+money(current)+'/month. The replacement costs '+money(later)+'/month after the offer.');
}
$('quote').addEventListener('submit',e=>{e.preventDefault();draw();$('results').focus();});
$('quote').addEventListener('input',draw);
$('quote').addEventListener('reset',()=>setTimeout(draw, 0));
$('ignore').onclick=()=>{$('use').value=0;draw();};
$('full').onclick=()=>{$('use').value=100;draw();};
$('matched').onclick=()=>{$('later').value=$('current').value;draw();};
function updateLink(){
  const data=new URLSearchParams({service:'mobile',level:$('tier').value,region:$('area').value,year:'2025'});
  $('benchmark').href='/internetbills/#'+data;
}
$('tier').onchange=$('area').onchange=updateLink;
updateLink(); draw();
