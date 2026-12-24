import contextlib
import io
import json
from pathlib import Path
import tempfile
import unittest
from scripts import refresh_arrears as a

class Arrears(unittest.TestCase):
    def test_basis_points(self):
        self.assertEqual(a.per_ten_thousand('0.34'),34)
        self.assertEqual(a.per_ten_thousand('0'),0)
        for value in ('2.151','-1','101'):
            with self.assertRaises(ValueError):a.per_ten_thousand(value)
        with self.assertRaises(ValueError):a.quarter('2025Q9')

    def test_editions(self):
        index=json.loads((a.OUT/'status.json').read_bytes())
        blob=(a.OUT/index['editions'][-1]['file']).read_bytes()
        self.assertEqual(a.digest(blob),index['sha256'])
        d=json.loads(blob)
        self.assertIn('Canada Mortgage and Housing Corporation',d['attribution'])
        self.assertEqual(len(d['areas']),index['areas'])
        self.assertEqual(len(d['dates']),a.quarter(d['asof'])-a.quarter('2012Q3')+1)
        for area in d['areas'].values():
            series=area['per10000']
            self.assertEqual(len(series),len(d['dates']))
            self.assertEqual(area['yearly'][4:],[v-u for u,v in zip(series,series[4:])])
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            folder=Path(t)
            a.publish(d,'test',folder)
            a.publish(d,'test',folder)
            added=next(k for k in d['areas'] if k not in d['shortcuts'])
            a.publish(dict(d,shortcuts=d['shortcuts']+[added]),'test',folder)
            self.assertEqual(len(json.loads((folder/'status.json').read_bytes())['editions']),2)
            with self.assertRaises(ValueError):a.publish(dict(d,asof='2016Q1'),'test',folder)
