"""Overlay film captions with FFmpeg. Generate original non-musical sound effects."""
from pathlib import Path
import numpy as np
import sys,wave,subprocess
out=Path(sys.argv[1] if len(sys.argv)>1 else 'film-build')
root=Path(__file__).resolve().parents[2]
web=root/'web'
clips=[
(0,4,'River crossing','Two vehicles approach a steel bridge. This fictional scene is shown in slow motion.'),
(4,8,'The nut rotates','Watch the yellow marks separate as the nut backs off the threaded bolt.'),
(8,11,'Warning signs','The sensor light changes in this example. A warning alone cannot predict collapse.'),
(11,14,'Further damage','The story assumes more fasteners fail and the plates separate.'),
(14,17,'The deck breaks','In this severe scenario the road loses support. Traffic is still approaching.'),
(17,21,'Vehicles fall','Two vehicles pass the broken edge and fall into the river.'),
(21,25,'Call for help','Stay clear of the edge and water. Give emergency services the location.'),
(25,29,'Alternate outcome','Earlier reporting allows the bridge authority to close the crossing in this example.'),
(29,33,'Respect the closure','Use the official diversion. Wait for the authority to reopen the bridge.')]
sr=48000
audio=np.zeros((sr*33,2))
rng=np.random.default_rng(14)
def add(t,y,vol,pan=0):
 start=round(t*sr)
 audio[start:start+len(y)]+=y[:,None]*vol*np.array([1-pan,1+pan])[None,:]
def wash(start,dur,amp,cut,attack,release,pan=0):
 t=np.arange(int(sr*dur))/sr
 y=rng.normal(size=len(t))
 if cut:
  c=np.cumsum(np.r_[0.,y,np.zeros(cut)])
  y=(c[cut:]-c[:-cut])[:len(t)]/np.sqrt(cut)
 add(start,y*np.minimum(1,t/attack)*np.minimum(1,(dur-t)/release),amp,pan)
def clank(t,a,p):
 x=np.arange(int(sr*.57))/sr
 for f,k in [(1330,1),(3781,.4),(2455,.34),(628,.5)]:
  add(t,np.sin(x*2*np.pi*f)*np.exp(-x*(15+f/440)),a*k,p)
 wash(t,.105,a*.5,3,.002,.08,p)
wash(0,33,.017,160,.65,1.5)
wash(0,33,.006,10,.5,1.2)
for t in [0,25]:
 x=np.arange(sr*4)/sr
 hz=62+15*np.sin(x*.8)
 phase=2*np.pi*np.cumsum(hz)/sr
 add(t,(np.sin(phase)+.35*np.sin(2*phase))*(np.sin(x*np.pi/4)**2),.043,-.18)
for i in range(13):
 clank(5+i*.29,.022+i*.002,.14)
for t in [9.41,10.56,11.21,12.02,13.16,14.62,15.38]:
 clank(t,.11,-.2)
 wash(t,1.1,.105,280,.022,.99)
 wash(t,.47,.049,9,.01,.41)
wash(14.58,3.6,.12,340,.58,2.5)
for i,t in enumerate([17.1,17.38,19.78,20.76]):
 p=.26 if i%2 else -.26
 wash(t,2.45,.079,30,.115,2.26,p)
 wash(t,2.72,.025,3,.31,2.31,p)
 wash(t,1.13,.124,280,.06,1,p)
wash(21,4,.034,20,.15,1)
wash(25,4.55,.050,56,1.2,1.3)
with wave.open(str(out/'effects.wav'),'wb') as w:
 w.setparams((2,2,sr,0,'NONE',''))
 w.writeframes((np.tanh(1.23*audio)*27300).astype('<i2').tobytes())
def clock(t):return f'0:00:{t:02d}.00'
ass="""[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
WrapStyle: 2
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Head,Inter,29,&H00FFFFFF,&H0,&H0,&H0,-1,0,0,0,100,100,0,0,1,0,0,4,0,0,0,1
Style: Body,Inter,26,&H00F4E6DA,&H0,&H0,&H0,0,0,0,0,100,100,0,0,1,0,0,4,0,0,0,1
Style: Tag,Inter,20,&H00D7E96C,&H0,&H0,&H0,-1,0,0,0,100,100,1.5,0,1,0,0,4,0,0,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""
def line(a,b,style,x,y,text,extra=''):
 global ass
 ass+=f'Dialogue: 0,{clock(a)},{clock(b)},{style},,0,0,0,,{{\\pos({x},{y}){extra}}}{text}\n'
line(0,33,'Head',27,23,'BoltGuard {\\c&H62A1FF&}AI')
line(0,33,'Tag',1252,23,'FICTIONAL SIMULATION    /    SAFETY FILM',r'\an6')
for i,(a,b,title,desc) in enumerate(clips):
 color=r'\c&H659CFF&' if 1<i<7 else ''
 line(a,b,'Head',26,651,f'{i+1:02d}    '+title,color)
 line(a,b,'Body',26,689,desc)
 line(a,b,'Tag',1250,651,f'{a:02d} – {b:02d} s',r'\an6'+color)
(out/'titles.ass').write_text(ass)
def run(*args):subprocess.run(['ffmpeg','-loglevel','error','-y',*args],check=True,cwd=out)
run('-i','scene.mp4','-i','effects.wav','-vf',"pad=1280:720:0:48:color=0x0b2033,drawbox=y=624:h=3:w=1280:c=0x64e2d3:t=fill,ass=titles.ass",'-c:v','libx264','-crf','19','-preset','fast','-threads','6','-pix_fmt','yuv420p','-g','48','-force_key_frames',','.join(str(v[0]) for v in clips),'-maxrate','3900k','-bufsize','5400k','-c:a','aac','-b:a','112k','-movflags','+faststart',str(web/'BoltGuard-Safety.mp4'))
run('-ss','1.8','-i','scene.mp4','-frames:v','1','-quality','90',str(web/'safety-poster.webp'))
