// All arithmetic is in integer cents. Rates are whole months or percentages.
export const phoneFields = [
  ['retail', 'Phone bought outright', 900],
  ['current', 'Current service per month', 35],
  ['plan', 'Required service per month', 55],
  ['device', 'Phone payment per month', 5],
  ['oneoff', 'Upfront payment and fees', 70],
  ['buyout', 'End payment to keep it', 400],
  ['gift', 'Store card face value', 200],
  ['use', 'Share you would use (%)', 100],
  ['resale', 'Phone value at term end', 340],
  ['months', 'Months in the offer', 24],
  ['later', 'Service after the offer, per month', 50]
];
export const sample = Object.fromEntries(phoneFields.map(([key,,v])=>[key,v]));
export function analyse(quote) {
  const q = {};
  for (const [key,label] of phoneFields) {
    const source = String(quote[key] ?? '').trim();
    const whole = key === 'months' || key === 'use';
    const max = key === 'months' ? 120 : key === 'use' ? 100 : 100000;
    if (!/^\d+(?:\.\d{1,2})?$/.test(source) || Number(source) > max ||
        (whole && !Number.isInteger(Number(source))) || (key==='months' && Number(source)<1)) {
      throw new Error('Check “'+label+'”. '+(whole ? 'Enter a whole number up to '+max+'.' : 'Enter a price from $0 to $100,000, with up to two decimals.'));
    }
    q[key] = whole ? Number(source) : Math.round(Number(source) * 100);
  }
  const {current,retail,device,oneoff,plan,months,buyout,resale,gift,use,later} = q;
  const credit = Math.round(gift * use / 100);
  const premium = (plan-current)*months;
  const instalments = device*months;
  const cashBuy = retail+current*months;
  const cashReturn = months*plan+instalments+oneoff;
  const cashKeep = cashReturn+buyout;
  const keepExtra = cashKeep-current*months-credit;
  const difference = retail-keepExtra;
  const maxPlan = Math.floor((cashBuy-instalments-oneoff-buyout+credit)/months);
  const laterPremium = later-current;
  return {q,credit,premium,instalments,cashBuy,cashKeep,cashReturn,keepExtra,difference,
    returnSaving:cashBuy-resale-(cashReturn-credit),maxPlan,
    cardNeeded:Math.max(0,cashKeep-cashBuy), keepValue:resale-buyout,
    afterYear:difference-12*laterPremium,
    lostLead:difference>0 && laterPremium>0 ? Math.ceil(difference/laterPremium) : null};
}
