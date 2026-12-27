const paths={
Locations:"M21 10q0 6-9 12Q3 16 3 10a9 9 0 1 1 18 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",Components:"M3 4h8v7H3zM14 4h7v7h-7zM3 14h8v7H3zM14 14h7v7h-7z",
Network:'M9 3h6v5H9zM2 16h6v5H2zM16 16h6v5h-6zM12 8v4M5 16v-4h14v4',
Trends:'M3 3v18h18M6 15l5-6 4 3 6-8',
Guide:'M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 0-5-2-9 0zM12 6v14',
Reports:'M5 2h10l4 4v16H5zM14 2v6h5M8 12h8M8 16h5',
Bench:'M9 3h6M10 3v7l-6 9q0 2 2 2h12q2 0 2-2l-6-9V3M8 15h8',
bridge:'M2 13h20M4 17V6m16 11V6M2 18h5m10 0h5M4 6Q12 18 20 6M8 11v2m8-2v2',
truck:'M2 6h12v11H7M4 17H2V6M14 9h4l4 5v3h-2m-6 0h2M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0M20 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
rain:'M5 15a4 4 0 0 1 1-8 6 6 0 0 1 12 1 4 4 0 1 1 1 7M9 14l-2 5m6-5-2 7m6-7-2 5',
alert:'M11 4q1-2 2 0l9 15q1 2-1 2H3q-2 0-1-2zM12 10v4m0 3v.1',
map:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M9 10a3 3 0 1 1 6 0 3 3 0 1 1-6 0',
list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
menu:'M3 6h18M3 12h18M3 18h18',
Overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
History:'M3 5v5h5M3 10a9 9 0 1 1 1 7M12 7v5l3 2',
Alerts:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',
Calibration:'M3 6h5m4 0h9M3 18h9m4 0h5M8 4h4v4H8zM12 16h4v4h-4z',
Device:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3',
moon:'M20.5 14.1A9 9 0 1 1 10 3.3a7 7 0 0 0 10.5 10.8Z',
sun:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
down:'M6 9l6 6 6-6',out:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',pause:'M7 5v14M16 5v14',play:'M6 3v18l14-9z',
cube:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M8 4l9 5',
full:'M3 9V3h6M15 3h6v6M3 15v6h6m6 0h6v-6',back:'M8 5 3 10l5 5M3 10h12a5 5 0 0 1 0 10h-4',
turn:'M16 5l5 5-5 5m5-5H9a5 5 0 0 0 0 10h4',x:'M6 6l12 12M6 18 18 6',shield:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8 12l3 3 5-6',
pulse:'M2 12h5l3-8 4 16 3-8h5',sensor:'M2 17a10 10 0 1 1 20 0M4 18h16M12 14l4-6M6 12h1m5-6v1m6 5h1',
vib:'M2 11v2m4-6v10m4-14v18m4-15v12m4-10v8m4-5v2',layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
spark:'M10 3Q10 12 2 13q8 0 8 9 0-9 8-9-8-1-8-10ZM19 2v6m-3-3h6',clock:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 6v6l4 2',
demo:'M3 4h18v14H3zM8 21h8M10 8v6l5-3z',joint:'M12 2 21 7v10l-9 5-9-5V7zM8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
drag:'M4 9a10 5 0 1 0 16 0M12 4v16M8 7l4-4 4 4'}
export const icon=k=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
export const time=t=>new Date(t).toTimeString().slice(0,8)
export function chart(canvas,rows,kind,base,warn){
 const box=canvas.getBoundingClientRect(),w=box.width,h=box.height,d=window.devicePixelRatio||1
 if(w<90)return
 canvas.width=w*d;canvas.height=h*d
 const ctx=canvas.getContext('2d');ctx.scale(d,d)
 const color=k=>getComputedStyle(document.documentElement).getPropertyValue('--'+k)
 const adc=kind==='adc',line=adc?'#ff681f':color('blue'),left=adc?43:31,r=w-7,b=h-23
 const vals=rows.map(x=>x[kind]),low=Math.min(...vals),high=Math.max(...vals)
 const step=adc?Math.max(40,Math.ceil((Math.max(high,base||high)-Math.min(low,base||low)+40)/60)*20):Math.max(2,Math.ceil(high/3))
 const min=adc?Math.max(0,Math.round(((Math.min(low,base||low)+Math.max(high,base||high))/2-1.5*step)/10)*10):0
 const dy=v=>b-(v-min)*(b-9)/(3*step)
 const dx=i=>left+(r-left)*(i+.5)/Math.max(1,vals.length)
 function horizontal(v,c,dashes=[]){ctx.beginPath();ctx.strokeStyle=c;ctx.setLineDash(dashes);ctx.moveTo(left,dy(v));ctx.lineTo(r,dy(v));ctx.stroke();ctx.setLineDash([])}
 ctx.font='12px Arial';ctx.fillStyle=color('muted')
 if(!vals.length){ctx.fillText('Waiting for valid readings',12,46);return}
 if(adc&&base){const upper=Math.max(9,dy(base*(1+warn/100))),bottom=Math.min(b,dy(base*(1-warn/100)));ctx.fillStyle='#20b8820b';ctx.fillRect(left,upper,r-left,bottom-upper);ctx.fillStyle=color('muted')}
 for(let i=0;i<=3;i++){let v=min+i*step;ctx.fillText(v,0,dy(v)+4);horizontal(v,color('edge'),[3,4])}
 const count=Math.min(vals.length,w<420?3:5)
 for(let i=0;i<count;i++){let j=Math.round((vals.length-1)*i/Math.max(1,count-1));ctx.fillText(time(rows[j].time),Math.max(left-7,Math.min(r-47,dx(j)-24)),h-2)}
 if(adc){
  if(base)horizontal(base,'#8c99a8',[6,5])
  ctx.beginPath();vals.forEach((v,i)=>ctx.lineTo(dx(i),dy(v)))
  ctx.strokeStyle=line;ctx.lineWidth=2.25;ctx.lineJoin='round';ctx.stroke()
  let grad=ctx.createLinearGradient(0,9,0,b);grad.addColorStop(0,'#ff782b49');grad.addColorStop(1,'#ff782b04')
  ctx.lineTo(dx(vals.length-1),b);ctx.lineTo(dx(0),b);ctx.fillStyle=grad;ctx.fill()
  ctx.beginPath();ctx.arc(dx(vals.length-1),dy(vals.at(-1)),4,0,Math.PI*2);ctx.fillStyle=line;ctx.fill()
 }else{
  let size=Math.max(1,Math.min(15,(r-left)/vals.length*.57));ctx.fillStyle=line
  vals.forEach((v,i)=>{if(!v)return;ctx.beginPath();ctx.roundRect(dx(i)-size/2,dy(v),size,b-dy(v),[3,3,0,0]);ctx.fill()})
 }
 const tip=canvas.nextElementSibling
 canvas.onpointermove=e=>{const i=Math.max(0,Math.min(rows.length-1,Math.floor((e.clientX-canvas.getBoundingClientRect().left-left)/(r-left)*vals.length)))
 tip.hidden=false;tip.style.left=Math.max(0,Math.min(w-145,dx(i)-55))+'px';tip.textContent=time(rows[i].time)+' · '+vals[i]+(adc?' ADC':' edges')}
 canvas.onpointerleave=()=>tip.hidden=true
}
