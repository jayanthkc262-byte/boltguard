// Separate experiment generator and inverse search. Only downsampled observations
// plus the known loading and design reach rankCandidates.
import {solve} from './dynamics.mjs?asset=5d32f1925126'
const size=90
function sample(row,frames,pass,step){
 const end=Math.min(frames,Math.round((pass+.35)/step))
 return Array.from({length:size},(_,i)=>row[Math.round(end*(i+.5)/size)])
}
export function experimentalData(site,params,noise,ignore,random=Math.random){
 const run=solve(site,params,2)
 const peak=Math.max(...run.summary.map(x=>x.base))
 const observed=run.trial.map((row,i)=>i===ignore?null:sample(row,run.frames,run.pass,run.step)
  .map(x=>x+(random()-.5)*2*peak*noise/100))
 return observed
}
export function* candidateSteps(site,load,speed,observed){
 if(observed.length!==6||observed.filter(Boolean).length<3||
   observed.some(r=>r&&(r.length!==size||r.some(n=>!Number.isFinite(n)))))throw Error('Insufficient displacement data')
 let count=0
 function check(at,loss){
  const r=solve(site,{at,loss,load,speed})
  let err=0,n=0
  observed.forEach((row,i)=>{
   if(!row)return
   const predicted=sample(r.trial[i],r.frames,r.pass,r.step)
   for(let k=0;k<size;k++){err+=(predicted[k]-row[k])**2;n++}
  })
  count++
  return {at,loss,error:Math.sqrt(err/n)}
 }
 const nominal=check(0,0)
 const ordered=[]
 for(let at=0;at<6;at++){
  let best={...nominal,at}
  // Coarse grid, then refine the best interval for each station.
  for(let loss=10;loss<=80;loss+=10){
   yield {at,count}
   const candidate=check(at,loss)
   if(candidate.error<best.error)best=candidate
  }
  const base=best.loss
  for(const loss of [base-5,base+5])if(loss>0&&loss<=80){
   yield {at,count}
   const candidate=check(at,loss)
   if(candidate.error<best.error)best=candidate
  }
  ordered.push(best)
 }
 ordered.sort((a,b)=>a.error-b.error)
 const best=ordered[0]
 const gain=nominal.error?100*(1-best.error/nominal.error):0
 const ambiguous=!best.loss||gain<3||best.error>=.98*ordered[1].error
 return {nominal,ordered,count,ambiguous,gain}
}

export function rankCandidates(...args){
 const search=candidateSteps(...args)
 let step
 do{step=search.next()}while(!step.done)
 return step.value
}
