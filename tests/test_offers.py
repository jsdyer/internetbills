import json,sys,unittest
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
from offers import parse,retain,validate,CONFIG

class Offers(unittest.TestCase):
    def test_provider_conditions(self):
        raw=json.loads((root/'web/offers/prices.json').read_text())
        for key in ('eastlink','ebox'):
            first,clarified=raw[key]['editions'][:2]
            self.assertLess(first['observed'],clarified['observed'])
            for old,new in zip(first['rows'],clarified['rows'],strict=True):
                self.assertEqual({k:v for k,v in old.items() if k!='note'},
                                 {k:v for k,v in new.items() if k not in ('note','autopay')})
                if key=='eastlink':
                    self.assertNotIn('autopay',old)
                    self.assertEqual(new['autopay'],500)
                    self.assertIn('past six months',new['note'])
                    with self.assertRaises(ValueError):validate([{**new,'autopay':-1}],1)
                else:
                    self.assertIn('$5.95/mo equipment rental',new['note'])
                    self.assertEqual(new['equipment'],0)
                    self.assertEqual('January 4, 2027' in new['note'],new['download']>=500)

    def test_changed_payment_rules_require_review(self):
        text=('Internet 350 $115 /mo $ 85 $ /mo* Save $30/mo for 12 months Price includes '
              '$5/mo pre-authorized payment discount** 350 Mbps download, 10 Mbps upload '
              'Professional installation fee of $150 may apply at no additional cost '
              'Discount applied to first billing cycle after set-up '
              'New customers must not have subscribed to Internet, TV and home phone service within the past six months')
        src={**CONFIG['sources']['eastlink'],'min':1}
        self.assertEqual(parse('eastlink',src,text)[0]['autopay'],500)
        with self.assertRaises(ValueError):parse('eastlink',src,text.replace('six','nine'))
        with self.assertRaises(ValueError):parse('eastlink',src,text.replace('first','third'))

    def test_capture(self):
        raw=json.loads((root/'web/offers/prices.json').read_text())
        status=json.loads((root/'web/offers/status.json').read_text())
        self.assertEqual(status['count'],sum(len(raw[k]['editions'][-1]['rows']) for k in status['sources']))
        for record in raw.values():
            for e in record['editions']:
                validate(e['rows'],1)
                self.assertEqual(len(e['sha256']),64)
        for k,src in CONFIG['sources'].items():
            with self.assertRaises((IndexError,ValueError,TypeError)):
                parse(k,src,'Maintenance page')
    def test_removal_and_unchanged(self):
        src=dict(url='https://example.org')
        sample=[dict(id='abc'),dict(id='def')]
        first=retain({},sample,'a',src,'1')
        same=retain(first,sample,'b',src,'2')
        self.assertEqual(len(same['editions']),1)
        with self.assertRaises(ValueError):retain(same,sample[:1],'c',src,'3')
        amended=retain(same,sample[:1],'c',{**src,'reviewed_removals':['def']},'4')
        self.assertEqual(len(amended['editions']),2)
        self.assertEqual(amended['editions'][0]['rows'],sample)
