"""Capture only dated public offer terms. Never query an address or customer account."""
import datetime as dt
import hashlib
import json
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'web/offers'
CONFIG = json.loads((ROOT/'offers.json').read_text())
def cents(value):
    n = Decimal(str(value))*100
    if n != int(n) or not 0 <= n <= 1000000:
        raise ValueError('Invalid price')
    return int(n)

def text(raw):
    soup = BeautifulSoup(raw.decode('utf-8'),'html.parser')
    return ' '.join(' '.join(soup.stripped_strings).split())

def parse(key,src,t):
    rows = []
    def add(name, down, up, price, setup, note, tech=None, promo=None, months=0, area=None, extra=0):
        rows.append(dict(id=key+'-'+name,provider=src['label'],area=area or src['area'],
                         download=float(down),upload=float(up),technology=tech,price=cents(price),
                         intro=cents(promo) if promo is not None else None,months=int(months),
                         setup=cents(setup),optional=cents(extra),equipment=0,typical=None,latency=None,note=note))
    if key=='juce':
        fee = re.search(r'non-refundable \$([\d.]+) plus tax activation fee',t)[1]
        if 'free equipment rental with a refundable equipment deposit' not in t: raise ValueError('Equipment terms changed')
        for name,offer,n,reg,down,up in re.findall(r'Internet (\d+) \$([\d.]+) /month for the first (\d+) months \(\$([\d.]+)/mon(?:th)? thereafter\) (\d+)\s*Mbps ([\d.]+) Mbps Unlimited data No Contract',t):
            if down!=name: raise ValueError('Check plan speed')
            add(name,down,up,reg,fee,'Includes activation. The refundable equipment deposit is excluded. Free equipment rental.',promo=offer,months=n)
    elif key=='purple':
        fee = re.search(r'One-time \$([\d.]+) shipping & provisioning',t)[1]
        if '$0 Install $0 Setup' not in t:raise ValueError('Fibre fees changed')
        for price,down,a,up,b,extra in re.findall(r'\$ (\d+(?:\.\d+)?) /month [^$]{0,160}?✓ (\d+) (Mbps|Gig|Gbps) Download ✓ (\d+) (Mbps|Gbps) Upload ✓ ([^$]{0,80}?)Check availability',t):
            fibre = 'Pure Fibre' in extra
            if 'Router' not in extra: raise ValueError('Review router')
            d=int(down)*(1 if a=='Mbps' else 1000)
            add(str(d),d,int(up)*(1 if b=='Mbps' else 1000),price,0 if fibre else fee,
                'Fibre availability is street specific. Router, setup and installation included.' if fibre else 'Includes router and the one-time shipping and provisioning charge.',
                'Fibre' if fibre else None,area='Nova Scotia · Fairview and Fairmount' if fibre else None)
        if not any(i['technology'] for i in rows):raise ValueError('Check fibre plans')
    elif key=='ebox':
        cards=t.split('Choose your Internet plan',1)[1]
        rental=re.search(r'Prices shown above include the monthly service plan plus an equipment rental of \$([\d.]+)/month',t)
        if not rental or 'offers are available to new residential customers' not in t:
            raise ValueError('Check EBOX eligibility and rental')
        terms_note=f'New residential customers. The price includes ${rental[1]}/mo equipment rental, delivery and installation.'
        for speed,unit,up,terms,price in re.findall(r'(\d+) (Mbps|Gbps) (\d+) Mbps upload (.{0,250}?)Current price \$ ([\d.]+) /month',cards):
            if 'Equipment, delivery and installation included' not in terms: raise ValueError('Check fees')
            d=int(speed)*(1000 if unit=='Gbps' else 1)
            bonus=re.search(r'Get a \$([\d.]+) prepaid card',terms)
            note=terms_note
            if bonus:
                promo=t.partition('Promo : $'+bonus[1]+' prepaid card')[2][:850]
                dates=re.search(r'Valid from (\w+ \d{1,2}, \d{4}) to (\w+ \d{1,2}, \d{4})',promo)
                if not dates or not all(term in promo for term in (
                    'cannot be combined', 'in good standing for 60 days', 'Within 30 days of receipt of the registration email'
                )):
                    raise ValueError('Review EBOX card conditions')
                note+=f' The ${bonus[1]} prepaid card ({dates[1]} to {dates[2]}) is excluded. No other promotions. Keep service in good standing for 60 days and register within 30 days of the email.'
            add(str(d),d,up,price,0,note)
    elif key=='eastlink':
        install=re.search(r'Professional installation fee of \$([\d.]+) may apply',t)[1]
        if not all(term in t for term in (
            'at no additional cost', 'Discount applied to first billing cycle after set-up',
            'New customers must not have subscribed to Internet, TV and home phone service within the past six months'
        )):
            raise ValueError('Check Eastlink payment and eligibility rules')
        for name,price,promo,saving,n,discount,down,up in re.findall(r'(Internet 350|Gig Internet) \$([\d.]+) /mo \$ ([\d.]+) \$ /mo\* Save \$([\d.]+)/mo for (\d+) months Price includes \$([\d.]+)/mo pre-authorized payment discount\*\* .{0,110}?(\d+) Mbps download, (\d+) Mbps upload',t):
            if cents(price)-cents(promo)!=cents(saving):raise ValueError('Promotion does not reconcile')
            note='New customers with no Eastlink internet, TV or home phone in the past six months. Listed prices include a $'+discount+'/mo discount starting the billing cycle after you set up automatic payments. Base rates can rise. Speeds shown are asymmetric.'
            add(str(down),down,up,price,0,note,promo=promo,months=n,extra=install)
            rows[-1]['autopay']=cents(discount)
    else:raise ValueError('Unknown parser')
    validate(rows,src['min'])
    return sorted(rows,key=lambda row:row['download'])

def validate(rows,minimum):
    if not rows or len(rows)<minimum or len({r['id'] for r in rows})!=len(rows):raise ValueError('Missing or duplicate offers')
    for r in rows:
        if 'autopay' in r and (type(r['autopay'])!=int or not 0<r['autopay']<=r['price']):
            raise ValueError('Check automatic payment discount')
        if (not 0<r['upload']<=r['download']<=100000 or r['price']<=0
            or not 0<=r['months']<=120 or (r['intro'] is None)!=(r['months']==0)
            or r['months'] and r['intro']>r['price']):raise ValueError('Check offer units')

def fetch(url):
    return subprocess.check_output(['curl','-fsSL','--proto','=https','--max-time','55','--retry','2','--max-filesize','5000000',url])

def capture(key,src):
    raw=fetch(src['url'])
    return parse(key,src,text(raw)),hashlib.sha256(raw).hexdigest()

def retain(old,rows,digest,src,now):
    editions=old.get('editions',[])[:]
    old_ids={r['id'] for r in editions[-1]['rows']} if editions else set()
    if old_ids-set(r['id'] for r in rows) and not src.get('reviewed_removals')==sorted(old_ids-set(r['id'] for r in rows)):
        raise ValueError('Review missing plans before accepting withdrawals')
    if not editions or editions[-1]['rows']!=rows or editions[-1]['url']!=src['url']:
        editions.append(dict(observed=now,sha256=digest,url=src['url'],rows=rows))
    return dict(checked=now,editions=editions)

def refresh():
    f=OUT/'prices.json'
    archive=json.loads(f.read_text()) if f.exists() else {}
    def run(k):
        src=CONFIG['sources'][k]
        try:
            rows,digest=capture(k,src)
            archive[k]=retain(archive.get(k,{}),rows,digest,src,dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'))
        except Exception as e:
            print('::warning::Review',k,type(e).__name__,flush=True)
            if k not in archive: raise
            archive[k]['pending']=True
    with ThreadPoolExecutor(4)as ex:list(ex.map(run,CONFIG['sources']))
    now=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
    flagged=[k for k in archive if archive[k].get('pending')]
    active=[k for k in CONFIG['sources'] if k not in flagged]
    if not active:raise ValueError('No provider confirmed')
    for k in archive:
        for edition in archive[k]['editions']:validate(edition['rows'],1)
    rows=[r for k in CONFIG['sources'] for r in archive[k]['editions'][-1]['rows']]
    status=dict(checked_at=min(archive[k]['checked'] for k in CONFIG['sources']),attempted=now,count=len(rows),
                pending=flagged,defaults=CONFIG['defaults'],sources=list(CONFIG['sources']))
    for dest,obj in [(f,archive),(OUT/'status.json',status)]:
        dest.write_text(json.dumps(obj,ensure_ascii=False,indent=2,sort_keys=True)+'\n')
    print(status)

if __name__=='__main__':refresh()
