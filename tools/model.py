"""Fit a synthetic nominal novelty detector and check it on held-out trials."""
import json, random, math, statistics as st
from pathlib import Path
def trial(seed, shift=0, vibration=0):
    rng=random.Random(seed)
    bias=rng.uniform(-1.1,1.1)
    return [[round(rng.gauss(bias+shift,.85),3),max(0,round(rng.gauss(2.5+vibration,1.6)))] for _ in range(14)]
def run():
    train=sum([trial(i) for i in range(12)],[])
    scale=[st.stdev(c) for c in zip(*train)]
    def score(p):
        return st.mean(sorted(math.hypot(*[(a-b)/s for a,b,s in zip(p,q,scale)]) for q in train)[:5])
    calibration=[score(p) for i in range(12,18) for p in trial(i)]
    threshold=sorted(calibration)[int(.95*len(calibration))]
    for group,(name,params) in enumerate([('nominal',(0,0)),('shift',(-9,0)),('activity',(0,9))]):
        start=20+group*6
        tests=[score(p) for i in range(start,start+6) for p in trial(i,*params)]
        print('Synthetic',name,'flagged',sum(v>threshold for v in tests),'of',len(tests))
    output=Path(__file__).resolve().parents[1]/'web'/'model.json'
    output.write_text(json.dumps(dict(points=train,scale=scale,threshold=threshold)),encoding='utf8')
if __name__=='__main__':run()
