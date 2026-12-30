import {quality,readCSV,drift} from './core.mjs'
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
const rms=a=>Math.sqrt(mean(a.map(x=>x*x)))
const middle=a=>{const b=[...a].sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2}
export function burst(x,site,joint,includeWave=true){
 const t=x.seq*.21+site,j=Number(joint.slice(-1)),f=5+(site*3+j*2)%19
 const A=.008+x.edges*.004
 return {hz:128,xyz:includeWave?Array.from({length:256},(_,i)=>[0,1,2].map(k=>{
  const a=i*2*Math.PI/128
  return +(A*(1-.23*k)*Math.sin(a*f+t+k)+.005*Math.cos(a*(f+5)+t*2)+.001*Math.sin(i*9+t)+(k===2?1:0)).toFixed(6)
 })):undefined,tempC:24+6*Math.sin(t/48),humidity:62+10*Math.cos(t/17),batteryV:3.91+.04*Math.sin(t/4),chargePct:78+1.5*Math.sin(t/4),rssiDbm:-75+3*Math.sin(t),strainUE:54+14*Math.sin(t)+x.edges,tiltDeg:.32+.06*Math.sin(t),displacementMm:.15+A*Math.sin(t)}
}
export function parseBurst(text){
 const lines=text.trim().split(/\r?\n/)
 if(lines.shift()?.trim()!=='time_ms,x_g,y_g,z_g'||![32,64,128,256,512,1024,2048,4096].includes(lines.length))throw Error('Use time_ms,x_g,y_g,z_g with 32–4096 rows in a power of two.')
 const samples=lines.map(r=>{
  const fields=r.split(','),nums=fields.map(Number)
  if(fields.length!==4||fields.some(v=>!v.trim())||nums.some(v=>!Number.isFinite(v))||nums.slice(1).some(v=>Math.abs(v)>200))throw Error('Check timestamp and axis values.')
  return nums
 })
 const dt=(samples.at(-1)[0]-samples[0][0])/(samples.length-1)
 if(!(dt>=.05&&dt<=1000)||samples.some((v,i)=>i&&Math.abs((v[0]-samples[i-1][0])-dt)>dt*.02))throw Error('Use uniform timestamps with less than 2% jitter.')
 return {hz:1000/dt,xyz:samples.map(v=>v.slice(1))}
}
export function fft(a,hz){
 const N=a.length
 if(N<32||N>4096||(N&(N-1))||!Number.isFinite(hz)||hz<=0||a.some(v=>!Number.isFinite(v)))throw Error('Invalid sample block')
 const mu=mean(a),ac=a.map(v=>v-mu)
 const re=ac.map((v,i)=>v*(.5-.5*Math.cos(i*2*Math.PI/(N-1)))),im=Array(N).fill(0)
 for(let i=1,j=0;i<N;i++){
  let b=N>>1
  for(;j&b;b>>=1)j^=b
  j^=b
  if(i<j)[re[i],re[j]]=[re[j],re[i]]
 }
 for(let size=2;size<=N;size*=2)for(let k=0;k<N;k+=size)for(let j=0;j<size/2;j++){
  const i=k+j,l=i+size/2,c=Math.cos(-2*Math.PI*j/size),s=Math.sin(-2*Math.PI*j/size)
  const u=re[l]*c-im[l]*s,v=re[l]*s+im[l]*c
  re[l]=re[i]-u;im[l]=im[i]-v;re[i]+=u;im[i]+=v
 }
 const bins=re.slice(0,N/2+1).map((r,i)=>i?Math.hypot(r,im[i])*(i===N/2?2:4)/(N-1):0)
 const peak=Math.max(...bins)
 return {bins,peak,freq:peak<1e-9?null:bins.indexOf(peak)*hz/N,rms:rms(ac),ac}
}
export function diagnostics(rows){
 const run=rows.slice(-135),ok=run.filter(x=>quality(x)==='Good')
 let lost=0,restarts=0
 run.forEach((x,i)=>{if(i){const q=run[i-1];if(x.seq<=q.seq||x.uptime<=q.uptime)restarts++;else lost+=x.seq-q.seq-1}})
 const out={lost,restarts,count:run.length,good:ok.length,invalid:run.length-ok.length}
 if(ok.length<5)return out
 const x0=ok[0].timeMs,ts=ok.map(x=>(x.timeMs-x0)/60000),tsMean=mean(ts),mu=mean(ok.map(x=>x.adc)),v=ts.reduce((s,t)=>s+(t-tsMean)**2,0)
 out.slope=v>0?ok.reduce((s,x,i)=>s+(ts[i]-tsMean)*(x.adc-mu),0)/v:null
 out.sigma=rms(ok.map(x=>x.adc-mu))
 out.coverage=100*mean(ok.map(x=>x.n/Math.ceil(x.ms/10)))
 return out
}
// Independent labelled trials are the units of training and validation.
const features=xs=>[middle(xs.map(x=>drift(x,x.baseline))),middle(xs.map(x=>x.edges)),middle(xs.map(x=>x.hi-x.lo))]
function fit(groups){
 const vectors=groups.map(g=>g.f)
 const center=vectors[0].map((_,j)=>mean(vectors.map(v=>v[j])))
 const scale=center.map((c,j)=>Math.max([.5,1,2][j],rms(vectors.map(v=>v[j]-c))))
 const centroids=[0,1].map(k=>center.map((_,j)=>mean(groups.filter(g=>g.k===k).map(g=>g.f[j]))))
 return {scale,centroids}
}
function classify(model,v){
 const dist=model.centroids.map(c=>Math.hypot(...c.map((x,i)=>(x-v[i])/model.scale[i])))
 return {predicted:dist[1]<dist[0]?1:0,margin:Math.abs(dist[0]-dist[1])/(dist[0]+dist[1]||1),dist}
}
export function train(files){
 const trials=new Map(),seen=new Set(),devices=new Set(),sources=new Set()
 for(const file of files)for(const x of readCSV(file)){
  if(!['Reference','Adjusted'].includes(x.condition)||!x.trial||!x.baseline||quality(x)!=='Good'||x.source==='REPLAY')throw Error('Use calibrated, valid Reference or Adjusted trials.')
  const t=Date.parse(x.time)
  if(seen.has(t))throw Error('Duplicate windows. Use separate trials without overlap.')
  seen.add(t);devices.add(x.device);sources.add(x.source)
  if(!trials.has(x.trial))trials.set(x.trial,[])
  trials.get(x.trial).push(x)
 }
 if(sources.size!==1||devices.size!==1)throw Error('Use one source and device per model.')
 const groups=[...trials.values()].map(xs=>{
  xs.sort((a,b)=>Date.parse(a.time)-Date.parse(b.time))
  if(xs.length<5||xs.some(x=>x.condition!==xs[0].condition||x.baseline!==xs[0].baseline))throw Error('Each unique trial needs one label, a fixed baseline and at least five windows.')
  return {k:+(xs[0].condition==='Adjusted'),f:features(xs)}
 })
 if(groups.length>200||[0,1].some(k=>groups.filter(g=>g.k===k).length<3))throw Error('Use 3 or more trials per class and up to 200 trials total.')
 const confusion=[[0,0],[0,0]]
 for(const g of groups)confusion[g.k][classify(fit(groups.filter(h=>h!==g)),g.f).predicted]++
 return {...fit(groups),source:[...sources][0],device:[...devices][0],count:groups.length,confusion}
}
export function predict(model,rows){
 const xs=rows.slice(-5)
 if(xs.length<5||xs.some((x,i)=>!x.baseline||x.baseline!==xs[0].baseline||quality(x)!=='Good'||i&&x.seq!==xs[i-1].seq+1))return null
 return classify(model,features(xs))
}
export function exampleTrials(){
 const lines=['source,device,time,trial,condition,v,seq,uptime,ms,n,lo,adc,hi,edges,baseline,status']
 for(let i=0;i<80;i++){
  const adj=i>=40,x=Math.round(2200+Math.sin(i*3.8)*18-(adj?135:0)),k=i+1
  lines.push(['DEMO','KAV-J-03',new Date(Date.UTC(2026,0,1)+i*7000).toISOString(),'Trial-'+Math.floor(i/10),adj?'Adjusted':'Reference',1,k,k*7000,5000,500,x-19,x,x+19,i%4+(adj?5:1),2200,'Normal'].join(','))
 }
 return lines.join('\r\n')
}
