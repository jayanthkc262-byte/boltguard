"""Optional engineering channels. Explicit units and bounded uniform bursts."""
import math
BOUNDS={'tempC':(-80,150),'humidity':(0,100),'strainUE':(-1e6,1e6),'tiltDeg':(-180,180),
        'displacementMm':(-1e5,1e5),'batteryV':(0,100),'chargePct':(0,100),'rssiDbm':(-200,0),
        'forceN':(-1e7,1e7),'lat':(-90,90),'lon':(-180,180)}
def number(x,low,high):return type(x) in (int,float) and low<=x<=high and math.isfinite(x)
def valid_aux(a):
    if not isinstance(a,dict) or not a or set(a)-set(BOUNDS)-{'hz','xyz'}:return False
    if ('lat' in a)!=('lon' in a) or ('hz' in a)!=('xyz' in a):return False
    if any(not number(a[k],*bounds) for k,bounds in BOUNDS.items() if k in a):return False
    if 'xyz' not in a:return True
    samples=a['xyz']
    return (number(a['hz'],1,20000) and isinstance(samples,list) and len(samples) in (32,64,128,256,512)
            and len(samples)<=a['hz']*5 and all(isinstance(v,list) and len(v)==3 and all(number(x,-200,200) for x in v) for v in samples))
