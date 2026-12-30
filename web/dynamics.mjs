// SI units. A teaching model of a deck with six vertical DOFs, elastic
// restraints and nearest-neighbour shear springs. No as-built parameters.
import {supports} from './frames.mjs'
export const kinds={
 road:{name:'Truck',load:120,speed:48,min:20,max:300,step:5,slow:10,fast:100},
 rail:{name:'Rail load',load:220,speed:75,min:50,max:400,step:10,slow:20,fast:140},
 walk:{name:'Walker',load:.8,speed:5,min:.3,max:1.5,step:.1,slow:2,fast:8}
}
export function design(site){
 const walk=site.load==='walk',rail=site.load==='rail'
 // A local segment only. The numerical experiment stays bounded even on long viaducts.
 const length=Math.min(site.length,180)
 const m=length/6*(walk?600:rail?14000:8500)
 const family=['suspension','rope','hybrid'].includes(site.shape)?.76:
  ['arch','stone','under','slab','box'].includes(site.shape)?1.32:
  ['stay','multi','spar'].includes(site.shape)?.94:1
 const f=family*(walk?2.15:1.7)*Math.sqrt(120/Math.max(20,length))
 const k=m*(Math.PI*2*f)**2
 const piers=supports(site.shape)
 const ground=Array.from({length:6},(_,i)=>{
  const d=Math.min(...piers.map(x=>Math.abs(x-(-60+24*i))))
  return k*(1+1.7*Math.exp(-d*d/190))
 })
 return {length,m,k,ground,link:1.15*k,damping:.04}
}
export function defaultsFor(site){
 const {speed,load}=kinds[site.load]
 return {speed,load,loss:35,at:2}
}
// Positive displacement down. No load outside the modelled section.
// Smooth entry/exit avoids a step force at the boundary.
export function forcing(s,P){
 const b=[0,0,0,0,0,0]
 if(s<=0||s>=1)return b
 const f=P*Math.sin(Math.PI*.5*Math.min(1,s/.06,(1-s)/.06))**2
 const i=Math.min(4,Math.floor(5*s)),a=5*s-i
 b[i]=f*(1-a);b[i+1]=f*a
 return b
}
export function solve(site,opt,refine=1){
 const {length,m,k,ground,link,damping}=design(site)
 const {speed,load,loss,at}=opt
 if(!Number.isInteger(at)||at<0||at>5||![length,speed,load,loss,refine].every(Number.isFinite)||
  speed<2||speed>140||length<1||load<=0||load>400||loss<0||loss>80||![1,2].includes(refine))throw Error('Invalid study parameters')
 const pass=length*3.6/speed,end=pass+2
 const frames=Math.ceil(end*60),step=end/frames
 // Central difference with mass-proportional damping. Fixed time step within a run.
 const sub=Math.ceil(Math.max(10,step*300/pass))*refine,dt=step/sub
 const d=2*damping*Math.sqrt(k/m),q=dt*dt/m,h=d*dt/2
 function run(drop){
  const springs=ground.map((v,i)=>v*(i===at?1-drop/100:1))
  let prev=new Float64Array(6),x=prev.slice(),next=prev.slice()
  const series=Array.from({length:6},()=>new Float64Array(frames+1))
  for(let j=0;j<frames*sub;j++){
   const force=forcing(j*dt/pass,load*1000)
   for(let i=0;i<6;i++){
    const coupled=(i?x[i-1]-x[i]:0)+(i<5?x[i+1]-x[i]:0)
    next[i]=(2*x[i]-(1-h)*prev[i]+q*(force[i]-springs[i]*x[i]+link*coupled))/(1+h)
   }
   const swap=prev;prev=x;x=next;next=swap
   if((j+1)%sub===0)for(let i=0;i<6;i++)series[i][(j+1)/sub]=x[i]*1000
  }
  return series
 }
 const reference=run(0),trial=loss===0?reference:run(loss)
 const summary=trial.map((s,i)=>{
  let base=0,peak=0,time=0,diff=0,diffTime=0
  for(let j=0;j<s.length;j++){
   base=Math.max(base,Math.abs(reference[i][j]))
   if(Math.abs(s[j])>peak){peak=Math.abs(s[j]);time=j*step}
   const gap=Math.abs(s[j]-reference[i][j])
   if(gap>diff){diff=gap;diffTime=j*step}
  }
  return {base,peak,time,diff,diffTime,exit:s[Math.round(pass/step)],change:100*(peak/base-1)}
 })
 return {reference,trial,step,dt,frames,end,pass,length,summary,options:{...opt},site:site.id}
}
export function formatStudy(r){
 const {loss,at,speed,load}=r.options
 const fields=['source','site','segment_m','load_kN','speed_kmh','loss_pct','modified_station','time_s','position_m','force_kN']
 for(let i=1;i<=6;i++)fields.push('J0'+i+'_reference_mm','J0'+i+'_trial_mm')
 const lines=[fields.join(',')]
 for(let j=0;j<=r.frames;j++){
  const t=j*r.step,f=t/r.pass
  const row=['SIMULATION',r.site,r.length,load,speed,loss,'J-0'+(at+1),t.toFixed(6),f<=1?(f*r.length).toFixed(5):'',forcing(f,load).reduce((a,b)=>a+b,0).toFixed(6)]
  for(let i=0;i<6;i++)row.push(r.reference[i][j].toFixed(8),r.trial[i][j].toFixed(8))
  lines.push(row.join(','))
 }
 return lines.join('\r\n')
}
