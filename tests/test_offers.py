import json,sys,unittest
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
from offers import parse,retain,validate,CONFIG

class Offers(unittest.TestCase):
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
