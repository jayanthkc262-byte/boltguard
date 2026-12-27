import {valid,quality,readCSV} from './core.mjs'

export function transitions(trace,dead=100){
 let previous=trace.initial,last=-Infinity
 const events=[]
 trace.samples.forEach(([t,,level],i)=>{
  if(level!==previous){
   const kept=t-last>=dead
   events.push({i,t,kept,level})
   if(kept)last=t
  }
  previous=level
 })
 return events
}
export function exampleTrace(){
 const times=[440,460,490,620,1310,1340,1360,1460,2010,2050,2060,2270,3000,3030,3060,3150,3970,4030,4060,4160]
 let level=0
 const samples=Array.from({length:500},(_,i)=>{
  const t=i*10
  if(times.includes(t))level=1-level
  let v=2250+7*Math.sin(i*1.44)+5*Math.cos(i*.29)
  for(const p of [440,1310,2010,3000,3970]){
   const d=t-p
   if(d>=0)v+=Math.exp(-d/132)*(172*Math.cos(.082*d)-80)
  }
  return [t,Math.round(v),level]
 })
 return {initial:0,samples}
}
export function checkTrace(trace){
 const a=trace?.samples
 if(![0,1].includes(trace?.initial)||!Array.isArray(a)||!a.length||a.length>500||
 a.some((s,i)=>!Array.isArray(s)||s.length!==3||!s.every(Number.isInteger)||s[0]<(i?a[i-1][0]+10:0)||s[0]>=5000||s[1]<0||s[1]>4095||![0,1].includes(s[2])))throw Error('Check sample order, spacing, ADC range and switch levels.')
 return trace
}
export const rawHeader='origin,initial,offset_ms,adc,d2'
export function traceCSV(trace,origin){
 return [rawHeader,...trace.samples.map(s=>[origin,trace.initial,...s].join(','))].join('\r\n')
}
export function parseTrace(text){
 const lines=text.trim().split(/\r?\n/)
 if(lines.shift()!==rawHeader||!lines.length||lines.length>500)throw Error('Select a BoltGuard sample CSV with up to 500 rows.')
 let origin,initial
 const samples=lines.map((line,i)=>{
  const [source,start,...s]=line.split(',')
  if(i===0){origin=source;initial=Number(start)}
  if(!/^(EXAMPLE|RECEIVER|FILE)$/.test(source)||source!==origin||!/^[01]$/.test(start)||initial!==Number(start)||s.some(x=>!/^\d{1,4}$/.test(x)))throw Error('Invalid sample on line '+(i+2))
  return s.map(Number)
 })
 return {trace:checkTrace({initial,samples}),origin:origin==='EXAMPLE'?'EXAMPLE':'FILE'}
}
const avg=(a,k)=>a.reduce((s,x)=>s+x[k],0)/a.length
export function summaries(text){
 if(text.length>1500000)throw Error('Use a log under 1.5 MB.')
 const src=text.trim()
 if(!src)throw Error('Add both logs to compare.')
 if(src.startsWith('source,device,')){
  const a=readCSV(src)
  return {kind:'CSV · '+a[0].source+' · '+a[0].device,a}
 }
 const lines=src.split(/\r?\n/).map(x=>x.trim().replace(/^\d\d:\d\d:\d\d(?:\.\d+)?\s*->\s*/,'').trim()).filter(Boolean)
 const a=[]
 if(lines[0]?.startsWith('{')){
  for(const line of lines){
   let w
   try{w=JSON.parse(line)}catch{}
   if(!valid(w)||!['ok','sparse','check'].includes(w.quality))throw Error('Invalid monitor JSON in window '+(a.length+1))
   const {v,seq,uptime,ms,n,lo,adc,hi,edges,quality}=w
   a.push({v,seq,uptime,ms,n,lo,adc,hi,edges,quality})
  }
 }else{
  let row=[]
  for(const line of lines){
   if(!row.length&&/^(?:[-=]{3,}|BOLT\s*GUARD AI|JOINT CALIBRATION|Next test in 2 seconds)$/.test(line))continue
   const m=/^(Average Pressure|Vibration Events|Samples):\s*(\d{1,5})$/.exec(line)
   if(!m||m[1]!==['Average Pressure','Vibration Events','Samples'][row.length])throw Error('Expected the original three lines in order at window '+(a.length+1))
   row.push(Number(m[2]))
   if(row.length===3){
    const [adc,edges,n]=row
    if(adc>4095||n<1||n>500||edges>Math.min(n,50))throw Error('Out-of-range summary in window '+(a.length+1))
    a.push({adc,edges,n});row=[]
   }
  }
  if(row.length)throw Error('Incomplete final summary.')
 }
 if(!a.length||a.length>5000)throw Error('Use 1 to 5,000 complete windows.')
 return {kind:a[0].v?'Monitor JSON':'Calibration text',a}
}
function gap(x,prev){
 return prev&&x.v&&(x.seq!==prev.seq+1||((x.uptime-prev.uptime)>>>0)>16000||((x.uptime-prev.uptime)>>>0)<5000)
}
function status(x){
 if(x.v)return x.quality&&x.quality!=='ok'?'Device quality flag':quality(x)
 return x.n<450?'Sparse samples':x.adc<4||x.adc>4091?'Check sensor':'Good'
}
export function compare(ref,run,limit=8,edge=8){
 if(ref.kind!==run.kind)throw Error('Use the same source format and device for both runs.')
 const a=ref.a,b=run.a
 if(a.length<5||a.some((x,i)=>status(x)!=='Good'||gap(x,a[i-1])))throw Error('Reference needs at least five consecutive good windows with 450+ samples each.')
 const mean=avg(a,'adc'),vals=a.map(x=>x.adc)
 if(Math.max(...vals)-Math.min(...vals)>mean*.06)throw Error('Reference spread exceeds 6%. Check the fixture and repeat.')
 if(a[0].time&&b[0].time&&Date.parse(b[0].time)<=Date.parse(a.at(-1).time))throw Error('Capture the trial after the reference. Windows cannot overlap.')
 if(a[0].v&&!a[0].time&&b[0].seq<=a.at(-1).seq)throw Error('Use separate consecutive runs from the same monitor session.')
 let p=0,v=0
 const rows=b.map((x,i)=>{
  const q=status(x),breakBefore=gap(x,b[i-1])
  if(breakBefore||q!=='Good')p=v=0
  if(q!=='Good')return {...x,why:q,excluded:true}
  const drift=(x.adc/mean-1)*100
  p=Math.abs(x.adc-mean)*100>=mean*limit?p+1:0
  v=x.edges>=edge?v+1:0
  const why=[p>=2?'Contact shift':p?'Contact pending':'',v>=2?'Switch activity':v?'Switch pending':''].filter(Boolean).join(' + ')||'Within bands'
  return {...x,drift,why:(breakBefore?'Gap · ':'')+why,flag:p>=2||v>=2}
 })
 const good=rows.filter(x=>!x.excluded)
 if(!good.length)throw Error('No usable trial windows. Check sample count and sensor range.')
 return {rows,mean,delta:avg(good,'drift'),edges:avg(good,'edges'),baseEdges:avg(a,'edges'),flags:rows.filter(x=>x.flag).length,excluded:rows.length-good.length}
}
export function exampleLogs(){
 return [[2252,2253,2248,2249,2248],[2255,2105,1998,1975,1953,2247,2249]].map((values,j)=>values.map((v,i)=>
 'Average Pressure: '+v+'\nVibration Events: '+(j?[1,2,9,12,11,4,1][i]:[1,2,1,1,0][i])+'\nSamples: '+(500-i%3)).join('\n'))
}
