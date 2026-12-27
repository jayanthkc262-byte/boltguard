import {checkTrace,transitions,exampleTrace,parseTrace,traceCSV,summaries,compare,exampleLogs} from './bench.mjs'
import {workbook} from './workbook.mjs'
import {csv} from './core.mjs'
const $=id=>document.getElementById(id)
const fmt=v=>v.toFixed(1)
export function trialPage(stage){
 return `<div class="trials">
 <div class="benchTop"><span>01 &nbsp; / &nbsp; Instrumented joint</span><a href="#components">Wiring & parts ↗</a><a href="#device">UNO Q monitor ↗</a></div>
 <div class="benchGrid">${stage}
 <section class="scope">
 <div class="btRow"><h2>Signal inspector</h2><strong id="traceSource"></strong></div>
 <div class="btRow"><span id="atTime"></span><span id="atADC"></span><span id="atLevel"></span></div>
 <div id="scopePlot"></div>
 <input type="range" id="cursorAt" min="0" max="499" value="201" aria-label="Sample cursor">
 <div class="btRow"><span id="eventCount"></span><span id="fixedCount"></span></div>
 <div class="btRow"><label for="dead">Cooldown <b id="delayValue">100 ms</b></label><input id="dead" type="range" min="0" max="250" step="10" value="100"><button id="resetDead">Reset</button></div>
 <div class="btRow"><button id="holdTrace">Freeze</button><button id="saveTrace">Samples CSV ↓</button><button id="loadTrace">Open CSV</button><input type="file" id="traceFile" accept=".csv" hidden></div>
 <small id="traceNote"></small>
 </section></div>
 <div class="benchTop"><span>02 &nbsp; / &nbsp; Compare bench runs</span><strong id="logContext"></strong></div>
 <section class="card compareBench">
 <div class="btRow"><div class="btRow"><button id="exLogs">Example</button><button id="ownLogs">Import logs</button><button id="rxLogs">Receiver</button></div><span id="captureStatus"></span></div>
 <p id="logHelp"></p>
 <div class="logGrid">${['Reference','Trial'].map((title,i)=>`<div><div class="btRow"><label for="log${i}">${title}</label>
 <button id="read${i}">Open file</button><input type="file" accept=".txt,.log,.csv,.jsonl" hidden id="file${i}"></div>
 <textarea id="log${i}" spellcheck="false" placeholder="Paste ${title.toLowerCase()} windows here"></textarea></div>`).join('')}</div>
 <div class="btRow adjustBench"><label>Contact change <output id="lValue"></output><input id="adcLimit" type="range" min="2" max="25" value="8"></label><label>Switch edges <output id="eValue"></output><input id="edgeLimit" type="range" min="1" max="30" value="8"></label><button id="defaultsBench">Reset limits</button></div>
 <div id="comparison" role="status"></div>
 <p>Each signal must cross its limit in two consecutive good windows. Missing or rejected windows reset the count. These are trial settings only. Contact readings are ADC counts, not calibrated force. Switch edges do not give vibration amplitude or frequency.</p>
 </section></div>`
}
export function bindTrials(context,download,toast){
 let trace,origin='',tag='',frozen=false,source=context().hardware?'rx':'ex',tables,prevKey,held,example=exampleTrace()
 function exportState(){
  const rawOnly=!tables&&!!trace
  $('export').disabled=!tables&&!trace
  $('export').title=rawOnly?'Samples only. Complete the comparison to include trial sheets.':'Export the trial comparison'
  if($('export').lastChild?.nodeType===3)$('export').lastChild.textContent=rawOnly?'Sample workbook':'Trial workbook'
 }
 const cooldown=()=>+$('dead').value
 const warn=err=>toast(err.message)
 function show(){
  const active=!!trace
  for(const k of ['cursorAt','dead','saveTrace','resetDead'])$(k).disabled=!active
  $('holdTrace').disabled=!active&&!frozen
  $('holdTrace').textContent=frozen?'Return to source':context().hardware?'Freeze':'Example'
  $('holdTrace').hidden=!frozen&&!context().hardware
  $('traceSource').textContent=tag
  exportState()
  $('delayValue').textContent=cooldown()+' ms'
  if(!active){
   for(const id of ['atTime','atADC','atLevel','eventCount','fixedCount'])$(id).textContent='—'
   $('scopePlot').textContent='Waiting for a verified raw sample window.'
   $('traceNote').textContent='Use the monitoring firmware and start the local collector with BG_TRACE=1. Summary logs still work below.'
   return
  }
  const a=trace.samples,events=transitions(trace,cooldown()),kept=events.filter(e=>e.kept).length
  $('cursorAt').max=a.length-1
  const i=+$('cursorAt').value,[t,adc,level]=a[i]
  $('atTime').textContent=t+' ms'
  $('atADC').textContent='A0   '+adc+' ADC'
  $('atLevel').textContent='D2   '+(level?'HIGH':'LOW')
  $('eventCount').innerHTML='<b>'+kept+' counted</b> · <em>'+(events.length-kept)+' suppressed</em>'
  $('fixedCount').textContent='100 ms rule · '+transitions(trace).filter(e=>e.kept).length
  const vals=a.map(x=>x[1]),low=Math.max(0,Math.min(...vals)-15),hi=Math.min(4095,Math.max(...vals)+15)
  const X=v=>48+v*.108,Y=v=>Math.round(18+95*(hi-v)/(hi-low)),D=v=>v?142:175
  const wave=a.map(([t,v])=>X(t)+','+Y(v)).join(' ')
  const steps='M48 '+D(trace.initial)+a.map(([t,,l])=>'H'+X(t)+'V'+D(l)).join('')
  $('scopePlot').innerHTML=`<svg viewBox="0 0 606 209" role="img" aria-label="Sampled A0 contact voltage and D2 switch state over five seconds">
  ${[18,49,81,113,142,175].map(y=>'<path d="M48 '+y+'h540" stroke="#274158"/>').join('')}
  ${[0,1,2,3,4,5].map(n=>'<path d="M'+X(n*1000)+' 10v174" stroke="#274158"/><text text-anchor="middle" x="'+X(n*1000)+'" y="202">'+n+' s</text>').join('')}
  <text x="1" y="23">${hi}</text><text x="1" y="116">${low}</text><text x="1" y="146">1</text><text x="1" y="179">0</text>
  <polyline points="${wave}" stroke="#ff955c"/><path d="${steps}" stroke="#77b8ff"/>
  ${events.map(e=>'<circle cx="'+X(e.t)+'" cy="'+D(e.level)+'" r="4" fill="'+(e.kept?'#55edc4':'#ff9c5a')+'"/>').join('')}
  <path d="M${X(t)} 6v179" stroke="#e7f6ff" stroke-dasharray="4 3"/><circle cx="${X(t)}" cy="${Y(adc)}" r="4" fill="white"/></svg>`
  $('traceNote').textContent=a.length+' samples · '+(origin==='EXAMPLE'?'Synthetic waveform, independent of both logs below.':origin==='FILE'?'Local file. Source unverified.':'Receiver snapshot. Both switch directions count.')+' Drag the cursor to inspect a sample.'
 }
 $('scopePlot').onclick=e=>{
  if(!trace)return
  const r=$('scopePlot').querySelector('svg').getBoundingClientRect(),t=((e.clientX-r.left)*606/r.width-48)/.108
  $('cursorAt').value=trace.samples.reduce((best,s,i,a)=>Math.abs(s[0]-t)<Math.abs(a[best][0]-t)?i:best,0);show()
 }
 $('cursorAt').oninput=$('dead').oninput=show
 $('resetDead').onclick=()=>{$('dead').value=100;show()}
 $('holdTrace').onclick=()=>{frozen=!frozen;if(frozen){tag='Held · '+tag;show()}else sync(true)}
 $('saveTrace').onclick=()=>download(traceCSV(trace,origin),'samples.csv')
 $('loadTrace').onclick=()=>$('traceFile').click()
 function loadFile(input,apply){
  input.onchange=async()=>{
   const file=input.files[0];input.value=''
   if(!file)return
   try{
    if(file.size>1500000)throw Error('File exceeds 1.5 MB.')
    const txt=await file.text()
    if(input.isConnected)apply(txt)
   }catch(e){warn(e)}
  }
 }
 loadFile($('traceFile'),s=>{
  const f=parseTrace(s)
  trace=f.trace;origin=f.origin;tag=origin==='EXAMPLE'?'Synthetic · CSV':'Imported · CSV';frozen=true;show()
 })
 function evaluate(){
  tables=null
  const result=$('comparison'),limit=+$('adcLimit').value,edge=+$('edgeLimit').value
  $('lValue').textContent=limit+'%';$('eValue').textContent=edge+' / window'
  try{
   const [a,b]=[0,1].map(i=>summaries($('log'+i).value))
   const c=compare(a,b,limit,edge)
   result.innerHTML=`<div class="statTrial">${[['Reference',fmt(c.mean)+' ADC'],['Mean shift',fmt(c.delta)+'%'],['Edges / window',fmt(c.baseEdges)+' → '+fmt(c.edges)],['Flagged',c.flags+' / '+(b.a.length-c.excluded)]].map(([l,v])=>'<div>'+l+'<strong>'+v+'</strong></div>').join('')}</div>
   <div class="btRow"><b>${a.kind} · ${a.a.length} + ${b.a.length} windows</b><span>${c.excluded} excluded</span></div>
   <div class="benchTable"><table><thead><tr><th>Trial</th><th>ADC</th><th>Shift</th><th>Edges</th><th>Samples</th><th>Evidence</th></tr></thead><tbody>
   ${c.rows.map((x,i)=>'<tr class="'+(x.flag?'hit':'')+'"><td>'+(i+1)+'</td><td>'+x.adc+'</td><td>'+(x.excluded?'—':fmt(x.drift)+'%')+'</td><td>'+x.edges+'</td><td>'+x.n+'</td><td>'+x.why+'</td></tr>').join('')}</tbody></table></div>`
   const points=c.rows.map((x,i)=>({i,...x})).filter(x=>!x.excluded)
   const maxShift=Math.max(limit*1.3,...points.map(x=>Math.abs(x.drift)))*1.12
   const maxEdge=Math.max(edge,...points.map(x=>x.edges))*1.15
   const xx=i=>52+624*(i+.5)/c.rows.length
   const yy=v=>71-50*v/maxShift
   const ey=v=>194-54*v/maxEdge
   const dots=points.map(x=>'<circle cx="'+xx(x.i)+'" cy="'+yy(x.drift)+'" r="3.8" fill="'+(x.flag?'var(--orange)':'var(--good)')+'"/>').join('')
   const bars=points.map(x=>'<path d="M'+xx(x.i)+' 194V'+ey(x.edges)+'" stroke="'+(x.edges>=edge?'var(--orange)':'var(--blue)')+'" stroke-width="'+Math.min(20,384/c.rows.length)+'"/>').join('')
   const chart=document.createElement('div')
   chart.className='runPlot'
   if(c.rows.length<=150){
    chart.innerHTML=`<div class="btRow"><b>Contact change and switch counts</b><span>Select a window to see the evidence</span></div>
    <svg viewBox="0 0 700 223" role="img" aria-label="Contact change in percent and switch edges by trial window">
    <path d="M52 71H676 M52 194H676" stroke="var(--muted)" opacity=".62"/>
    <path d="M52 ${yy(limit)}H676 M52 ${yy(-limit)}H676 M52 ${ey(edge)}H676" stroke="var(--orange)" stroke-dasharray="5 5"/>
    <text x="4" y="${yy(limit)+4}">+${limit}%</text><text x="4" y="${yy(-limit)+4}">−${limit}%</text><text x="4" y="75">0%</text><text x="4" y="${ey(edge)+4}">${edge}</text><text x="4" y="198">0</text>
    ${bars}${dots}
    ${c.rows.map((x,i)=>'<path d="M'+xx(i)+' 8V200" stroke="var(--muted)" opacity=".12"/>'+(i%Math.ceil(c.rows.length/12)===0?'<text text-anchor="middle" x="'+xx(i)+'" y="216">'+(i+1)+'</text>':'')).join('')}
    <path id="trialRule" d="M0 8V200" stroke="var(--ink)" opacity=".6" stroke-dasharray="2 3"/></svg>
    <input type="range" min="1" max="${c.rows.length}" value="1" aria-label="Inspect trial window"><div id="selectedTrial"></div>`
    result.querySelector('.benchTable').before(chart)
    const cursor=chart.querySelector('input'),svg=chart.querySelector('svg')
    function selectTrial(i){
     const x=c.rows[i];cursor.value=i+1
     $('trialRule').setAttribute('transform','translate('+xx(i)+' 0)')
     $('selectedTrial').textContent='Window '+(i+1)+' · '+(x.excluded?'Excluded':fmt(x.drift)+'% · '+x.edges+' edges')+' · '+x.why
    }
    cursor.oninput=()=>selectTrial(+cursor.value-1)
    svg.onclick=e=>{
     const r=svg.getBoundingClientRect()
     selectTrial(Math.max(0,Math.min(c.rows.length-1,Math.floor(((e.clientX-r.left)*700/r.width-52)*c.rows.length/624))))
    }
    selectTrial(Math.max(0,c.rows.findIndex(x=>x.flag)))
   }
   const columns=['Index','Timestamp if known','Seq','Mean ADC','Edges','Samples','Min','Max','Duration ms','Shift %','Evidence']
   const data=(w,i)=>[i+1,w.time??'',w.seq??'',w.adc,w.edges,w.n,w.lo??'',w.hi??'',w.ms??'',w.drift??'',w.why??'']
   tables={Summary:[['Bench runs',$('logContext').textContent],['Input',a.kind],['Reference ADC',c.mean],['Mean shift %',c.delta],['Contact threshold %',limit],['Edge threshold',edge],['Consecutive windows',2],['Flagged windows',c.flags],['Excluded',c.excluded],['Use','Experimental comparison only']],Reference:[columns,...a.a.map(data)],Trial:[columns,...c.rows.map(data)]}
  }catch(e){result.textContent=e.message}
  exportState()
 }
 function setMode(mode){
  source=mode
  const ex=mode==='ex',rx=mode==='rx'
  $('logContext').textContent=ex?'Synthetic example':rx?'Receiver snapshots':'Local logs · unverified'
  $('logHelp').textContent=ex?'Five stable reference windows and seven trial windows. Change either limit to see which readings trigger a flag.':rx?'Save five good reference windows, then collect five new windows for the trial. Snapshots stay fixed while the stream advances.':'Paste the three-line blocks from BoltGuard_Calibration.ino, monitor JSON lines or dashboard CSV. Use the same fixture and ADC settings. Original summaries lack timestamps and extrema. Keep this tab open until export.'
  for(const id of ['ex','own','rx'])$(id+'Logs').classList.toggle('primary',mode===id)
  for(const i of [0,1]){
   const area=$('log'+i),read=$('read'+i)
   area.value=ex?exampleLogs()[i]:held?.[mode]?.[i]||''
   area.readOnly=mode!=='own'
   read.hidden=ex;read.textContent=rx?'Capture last 5':'Open file'
   read.onclick=()=>{
    if(!rx)return $('file'+i).click()
    const ctx=context()
    if(!ctx.fresh||ctx.rows.length<5)return toast('Wait for five fresh receiver windows.')
    try{area.value=csv(ctx.rows.slice(-5));edit()}catch(e){warn(e)}
   }
  }
  sync();evaluate()
 }
 function edit(){
  held??={};held[source]=[$('log0').value,$('log1').value];evaluate()
 }
 for(const i of [0,1]){
  $('log'+i).oninput=edit
  loadFile($('file'+i),s=>{if(source==='own'){$('log'+i).value=s;edit()}})
 }
 for(const mode of ['ex','own','rx'])$(mode+'Logs').onclick=()=>setMode(mode)
 $('edgeLimit').oninput=$('adcLimit').oninput=evaluate
 $('defaultsBench').onclick=()=>{$('edgeLimit').value=8;$('adcLimit').value=8;evaluate()}
 function sync(force=false){
  const ctx=context(),x=ctx.rows.at(-1),key=ctx.hardware?(ctx.fresh?x.id:'offline'):'example'
  $('captureStatus').textContent=source==='rx'?(ctx.fresh?ctx.rows.length+' windows · '+x.device:'Connect through UNO Q monitor'):''
  exportState()
  if(frozen||(!force&&prevKey===key))return
  prevKey=key
  origin=ctx.hardware?'RECEIVER':'EXAMPLE'
  trace=ctx.hardware?null:example
  tag=ctx.hardware?'No raw data':'Synthetic · 5 s'
  if(ctx.hardware&&ctx.fresh&&x.trace){
   try{trace=checkTrace(x.trace);tag=x.device+' · #'+x.seq}catch{tag='Invalid buffer'}
  }
  show()
 }
 function save(){
  const out={...tables}
  if(trace&&(!tables||(origin==='EXAMPLE')===(source==='ex'))){
   const events=new Map(transitions(trace,cooldown()).map(e=>[e.i,e.kept?'Counted':'Suppressed']))
   out.Samples=[['Independent trace',tag],['Initial D2',trace.initial],['Cooldown ms',cooldown()],['Offset ms','ADC','D2','Transition'],...trace.samples.map((s,i)=>[...s,events.get(i)||''])]
  }
  if(Object.keys(out).length)download(workbook(out),'bench.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
 }
 setMode(source)
 return {sync,save}
}
