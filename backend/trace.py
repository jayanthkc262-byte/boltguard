"""Opt-in acquisition of the completed MCU sample buffer. No synthetic data."""
import re
import time

def valid_trace(p):
    trace=p['trace']
    if not isinstance(trace,dict) or set(trace)!={'initial','samples'}:return False
    samples=trace['samples']
    previous=trace['initial']
    if type(previous)!=int or previous not in (0,1):return False
    if not isinstance(samples,list) or len(samples)!=p['n'] or not 1<=len(samples)<=500:return False
    total=edges=0
    lo,hi,prior,edge=4095,0,-10,-100
    for sample in samples:
        if not isinstance(sample,list) or len(sample)!=3 or any(type(v)!=int for v in sample):return False
        t,adc,level=sample
        if not prior+10<=t<5000 or not 0<=adc<=4095 or level not in (0,1):return False
        prior=t
        lo=min(lo,adc);hi=max(hi,adc);total+=adc
        if previous!=level and t-edge>=100:
            edge=t;edges+=1
        previous=level
    return (total//len(samples),edges,lo,hi)==(p['adc'],p['edges'],p['lo'],p['hi'])

def retrieve(rpc,p):
    samples=[]
    initial=None
    until=time.monotonic()+2.5
    if not 1<=p['n']<=500:raise ValueError('bad trace size')
    for block in range((p['n']+24)//25):
        remaining=until-time.monotonic()
        if remaining<=0:raise TimeoutError('trace deadline')
        reply=rpc.call('boltguard_trace',block,timeout=min(.5,remaining))
        if not isinstance(reply,str) or len(reply)>219:raise ValueError('bad trace block')
        parts=reply.split(':')
        if len(parts)!=5 or parts[:3]!=[str(p['seq']),str(p['uptime']),str(block)] or parts[3] not in ('0','1'):
            raise ValueError('stale trace block')
        if initial is None:initial=int(parts[3])
        if initial!=int(parts[3]):raise ValueError('inconsistent trace')
        raw=parts[4]
        if len(raw)!=min(25,p['n']-len(samples))*7 or not re.fullmatch('[0-9a-f]+',raw):raise ValueError('invalid encoding')
        for i in range(0,len(raw),7):
            v=int(raw[i:i+4],16)
            samples.append([v//2,int(raw[i+4:i+7],16),v%2])
    trace=dict(initial=initial,samples=samples)
    if not valid_trace(dict(p,trace=trace)):raise ValueError('summary mismatch')
    return trace
