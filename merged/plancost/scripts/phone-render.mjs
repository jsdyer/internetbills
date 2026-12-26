import {sample,analyse,phoneFields} from '../web/phone.mjs';
import {money} from '../web/model.mjs';
const result=analyse(sample);
console.log(JSON.stringify({
  phoneFields,
  example: 'In the '+result.q.months+'-month example, the device payments total '+money(result.instalments)+'. The required plan adds '+money(result.premium)+' in service costs. With fees, buyout and '+money(result.credit)+' of usable store credit, the phone costs an extra '+money(result.keepExtra)+' over keeping your old service.'
}));
