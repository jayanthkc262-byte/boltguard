// Reproducible sensitivity test. Self-generated data and the same model
// family on both sides. These are software diagnostics only.
import {places} from '../web/sites.mjs'
import {solve,defaultsFor} from '../web/dynamics.mjs'
import {experimentalData,rankCandidates} from '../web/inference.mjs'
let seed=91307
const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
let maxError=0
for(const p of places){
 const opt=defaultsFor(p)
 const a=solve(p,opt),b=solve(p,opt,2)
 a.summary.forEach((v,i)=>maxError=Math.max(maxError,Math.abs(v.peak/b.summary[i].peak-1)))
}
console.log('# BoltGuard AI moving load checks\n')
console.log('All '+places.length+' built-in defaults were rerun with half the integration step and identical output times. The largest relative change in any sampled peak was '+(100*maxError).toFixed(4)+'%.\n')
console.log('## Location estimate on synthetic cases\n')
console.log('Each row includes the six target stations on the Bandra–Worli, Howrah and Golden Gate models, with input losses of 20%, 35% and 60% at each station. These are 54 controlled experiments per row. The reference load is 120 kN at 48 km/h. The observation generator uses half the integration step. The estimator sees only the assumed model, speed, load and sampled displacement channels.\n')
console.log('| Test condition | Matched station | Different station | Inconclusive | Mean absolute loss error on matched stations |')
console.log('|---|---:|---:|---:|---:|')
for(const [title,noise,drop,mismatch] of [['2% noise',2,false,false],['15% noise',15,false,false],['2% noise and target channel absent',2,true,false],['2% noise and actual load 10% higher than assumed',2,false,true]]){
 let ok=0,miss=0,unclear=0,totalError=0
 for(const p of places.filter(p=>['BWS','HWH','GGB'].includes(p.id))){
  for(let at=0;at<6;at++)for(const loss of [20,35,60]){
   const params={...defaultsFor(p),at,loss}
   const obs=experimentalData(p,{...params,load:mismatch?132:120},noise,drop?at:-1,random)
   const fit=rankCandidates(p,120,48,obs),v=fit.ordered[0]
   if(fit.ambiguous)unclear++
   else if(v.at===at){ok++;totalError+=Math.abs(loss-v.loss)}
   else miss++
  }
 }
 console.log('| '+[title,ok,miss,unclear,ok?(totalError/ok).toFixed(2)+' percentage points':'—'].join(' | ')+' |')
}
console.log('\nNoise is uniform and independent, with the stated half-width as a fraction of the maximum reference response across all six stations. Results use seed 91307. The fourth case intentionally violates the known-load assumption. A good station match can still give a biased loss estimate.\n')
console.log('These tests reuse the same six-mass equations for generation and fitting. They do not establish accuracy on a different structure, independently measured vibration, real sensor data or any named bridge. Reproduce with `node tools/load_study.mjs` from the project directory.')
