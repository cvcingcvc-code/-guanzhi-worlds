#!/usr/bin/env python3
"""Sanity checks for one-based edit points, inclusive slices and the title mask."""
import unittest
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
sys.path.insert(0,str(ROOT/'scripts'))
from PIL import Image,ImageChops

from coordination.protocol import MURAL
from coordination.relay import guard,load
from dunhuang_edit import AUDIO,PROOF,EDL,RES,LENGTH,sha,window,engravings
from dunhuang_titles import emblem,letter


class CutTest(unittest.TestCase):
    def test_seconds(self):
        self.assertEqual(LENGTH,1488)
        self.assertEqual(list(load(EDL)),list(MURAL))
        self.assertEqual([v for k,v,a,b in window(MURAL,1,LENGTH)],
                         [0,216,360,576,744,1032,1320])
        self.assertEqual(sha(AUDIO),load(PROOF/'score/Mix02.json')['flac'])

    def test_first_frame(self):
        self.assertEqual(list(window(MURAL,1,1)),[('river',0,1,1)])

    def test_last_frame(self):
        self.assertEqual(list(window(MURAL,1488,1488)),[('dusk',1320,168,168)])

    def test_adjacent(self):
        self.assertEqual(list(window(MURAL,576,577)),[('pond',360,216,216),('procession',576,1,1)])
        self.assertEqual(list(window(MURAL,1031,1034)),[('revel',744,287,288),('flight',1032,1,2)])

    def test_fragments(self):
        for a in range(1,LENGTH,7):
            b=min(a+291,LENGTH)
            numbers=[offset+i for name,offset,j,k in window(MURAL,a,b) for i in range(j,k+1)]
            self.assertEqual(numbers,list(range(a,b+1)))

    def test_invalid(self):
        for a,b in [(2,1),(0,1),(1,1489),(False,1),(1,1.0)]:
            with self.assertRaises(ValueError):
                list(window(MURAL,a,b))

    def test_credits(self):
        self.assertEqual(len(engravings()),64)
        self.assertEqual([n for n in range(1,LENGTH+1) if emblem(n)],
                         [*range(11,94),*range(1432,1489)])
        base=Image.new('RGB',RES,'#307273')
        for n in (10,94,1431):
            self.assertFalse(ImageChops.difference(base,letter(base,n)).getbbox())
        for n in (28,56,86,1488):
            image=letter(base,n)
            self.assertEqual(image.size,RES)
            x,y,r,b=ImageChops.difference(base,image).getbbox()
            self.assertTrue(x>RES[0]*.68 and y>0 and r<RES[0] and b<RES[1])


if __name__=='__main__':
    guard()
    unittest.main()
