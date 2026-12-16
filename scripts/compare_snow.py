"""Count large changes over matched snow / control takes, for manual inspection."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image


def pixels(path):
    return np.array(Image.open(path).convert('RGB'),dtype=np.float32).mean(axis=2)


def compare(baseline, test):
    def records(folder):
        return {k['camera']:k for k in map(json.loads,(folder/'frames.jsonl').read_text().splitlines())}
    ref,act=records(baseline),records(test)
    result={}
    for name,control in ref.items():
        shot=act[name]
        for prop in ('camera','eye','rotation','lens','shift','frame','size','exposure','mist','samples','seed','bounces'):
            if control[prop]!=shot[prop]:raise ValueError(f'Mismatch on {prop}')
        changes=pixels(test/shot['image'])-pixels(baseline/control['image'])
        result[name]={}
        for label,rows in [('top130',slice(0,130)),('lower',slice(130,None))]:
            d=changes[rows]
            result[name][label]=dict(mean_abs=round(float(np.mean(abs(d))),4),darker30=int((d<-30).sum()),
                       brighter30=int((d>30).sum()),minimum=round(float(d.min()),3),maximum=round(float(d.max()),3))
    return result

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('control',type=Path)
    p.add_argument('tests',type=Path,nargs='+')
    args=p.parse_args()
    print(json.dumps({t.name:compare(args.control,t) for t in args.tests},indent=2))
