import {experimentalData,candidateSteps} from './inference.mjs?asset=c582a9791a2f'
const byId=id=>document.getElementById(id)
const name=i=>'J-0'+(i+1)
export function challenge(site,settings,dialog,apply){
 const {load,speed}=settings
 const model={id:site.id,length:site.length,shape:site.shape,load:site.load}
 dialog('Blind joint test',`<p class="sub">A separate simulated pass hides one stiffness change. The estimator receives displacement samples and the assumed load model. It has to find the station and estimate the loss.</p>
 <div class="blindChoice"><label>Noise amplitude<select id="noise"><option value="0">None</option><option value="2" selected>2% of peak</option><option value="5">5% of peak</option><option value="15">15% of peak</option></select></label>
 <label>Missing channel<select id="missing"><option value="-1">All available</option>${Array.from({length:6},(_,i)=>'<option value="'+i+'">'+name(i)+' absent</option>').join('')}</select></label></div>
 <button class="primary" id="runBlind">Generate and locate</button>
 <section id="prediction" aria-live="polite"></section>
 <small>Simulated displacement only · ${load} kN · ${speed} km/h. The FSR and switch do not measure displacement. This test does not diagnose a real joint.</small>`)
 let worker=null,timer,token=0
 const stop=()=>{token++;clearTimeout(timer);worker?.terminate();worker=null}
 const target=byId('prediction'),modal=target.closest('dialog')
 function closed(){
  // A close event from a previous dialog can arrive after this one opened.
  if(modal.open&&target.isConnected)return
  stop()
  modal.removeEventListener('close',closed)
 }
 modal.addEventListener('close',closed)
 const generate=()=>{
  stop()
  const truth={at:Math.floor(Math.random()*6),loss:20+5*Math.floor(11*Math.random()),load,speed}
  const missing=+byId('missing').value
  const observed=experimentalData(model,truth,+byId('noise').value,missing)
  const panel=byId('prediction')
  panel.innerHTML='<p>Comparing simulated responses…</p>'
  const attempt=token
  const active=()=>attempt===token&&panel.isConnected&&modal.open
  function result(data){
    if(!active())return
    stop()
    const {ordered,count,gain,ambiguous}=data,fit=ordered[0]
    const max=Math.max(...ordered.map(x=>x.error),1e-12)
    panel.innerHTML=`<section class="fitResult"><small>${count} model runs · ${missing<0?540:450} observations</small>
     <h2>${ambiguous?'Inconclusive result':name(fit.at)+' · '+fit.loss+'% estimated loss'}</h2>
     <p>Best fit reduced RMS error by ${gain.toFixed(1)}% relative to the unchanged model.</p>
     <h3>RMS error by candidate · lower is better</h3>
     ${ordered.map(x=>'<div class="fitRow"><b>'+name(x.at)+'</b><span><i style="width:'+Math.max(1,x.error/max*100)+'%"></i></span>'+x.error.toPrecision(3)+' mm</div>').join('')}
     <button id="showCase">Reveal hidden change</button><div id="truth"></div>
     </section>`
    byId('showCase').onclick=()=>{
     byId('showCase').hidden=true
     byId('truth').innerHTML='<strong>Input · '+name(truth.at)+' at '+truth.loss+'% loss</strong><p>'+(ambiguous?'The fits were too close for a decision.':fit.at===truth.at?'Station matched. Absolute loss error of '+Math.abs(truth.loss-fit.loss)+' percentage points.':'Different station. Compare the residuals and repeat with lower noise.')+'</p><button id="useCase">Inspect this pass</button>'
     byId('useCase').onclick=()=>{modal.close();apply(truth)}
    }
   }
   function localSearch(){
    if(!active())return
    clearTimeout(timer)
    worker?.terminate();worker=null
    const steps=candidateSteps(model,load,speed,observed)
    function advance(){
     if(!active())return
     try{
      const until=performance.now()+13
      let step
      do{
       step=steps.next()
       if(step.done)return result(step.value)
      }while(performance.now()<until)
      panel.textContent='Comparing '+name(step.value.at)+' · '+step.value.count+' model runs'
      timer=setTimeout(advance,0)
     }catch{
      stop()
      panel.textContent='The comparison failed. Generate a new pass to retry.'
     }
    }
    advance()
   }
   try{
    const task=worker=new Worker(new URL('./fit-worker.mjs?asset=21a8af74577d',import.meta.url),{type:'module'})
    worker.onerror=e=>{e.preventDefault();if(task===worker)localSearch()}
    worker.onmessage=({data})=>{if(task===worker){if(data.error)localSearch();else result(data)}}
    timer=setTimeout(localSearch,2500)
    worker.postMessage({model,load,speed,observed})
   }catch{localSearch()}
 }
 byId('noise').onchange=byId('missing').onchange=()=>{stop();byId('prediction').textContent='Settings changed. Generate a new pass.'}
 byId('runBlind').onclick=generate
 generate()
}
