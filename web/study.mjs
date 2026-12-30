import {studyQuery,parseStudy,reviewLocations,responseCards,pinTable,readPin,storePin,saveStudy,studyCase} from './reviews.mjs?asset=94e4ec19e71a'
import {challenge} from './challenge.mjs?asset=e3ae1aa16a12'
import {design,solve,defaultsFor,formatStudy,kinds,forcing} from './dynamics.mjs?asset=5d32f1925126'
import {viewport} from './projection.mjs?asset=c1169a1cc519'
import {connection} from './connections.mjs'
import {nodes} from './span.mjs'
const el=id=>document.getElementById(id)
const name=i=>nodes[i].id
const mm=n=>n.toFixed(Math.abs(n)<.1?4:2)
const delta=n=>(n>0?'+':'')+n.toFixed(1)+'%'
const control=(id,title,val,unit,min,max,step=1)=>'<label class="adjust"><span>'+title+'<output id="'+id+'Value">'+val+' '+unit+'</output></span><input id="'+id+'" type="range" aria-label="'+title+'" value="'+val+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>'
let saved=null
const stateFor=(site,j)=>({id:site.id,opt:{...defaultsFor(site),at:j},time:null,angle:.36,elev:.33,rate:1,heat:false,wide:false,resume:false})
export function openStudyLink(site,j,query){
 const v=parseStudy(site,query)
 if(v)saved={...stateFor(site,j),...v}
}
export function studyMarkup(site,device,art){
 const j=nodes.findIndex(n=>n.id===device),group=kinds[site.load],part=connection(site,nodes[j])
 if(saved?.id!==site.id)saved=stateFor(site,j)
 const o=saved.opt
 return `<div class="study${saved.wide?' wideStudy':''}">
 <div class="studyMain">
 <section class="structure">
 <div class="sectionTop"><div><span class="caption">MOVING LOAD · SIMULATION</span><h2>${site.type} <span> / ${design(site).length} m model</span></h2></div>
 <div class="viewTools"><div class="projectionChoice"><button id="orbit">3D</button><button id="elevation">Elevation</button></div>
 <button id="wideMode" title="Expand study" aria-label="Expand study"><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 7V2H7 M13 2H18V7 M18 13V18H13 M7 18H2V13"/></svg></button></div></div>
 <div class="plot3"><canvas id="frameView" aria-label="Bridge model. Drag to rotate or select a labelled joint."></canvas>
 ${nodes.map((n,i)=>'<button data-action="pick'+n.id+'" aria-pressed="'+(j===i)+'" class="stationLabel" id="station'+i+'">'+n.id+'</button>').join('')}
 <div class="loadRead"><span id="applied"></span><span id="pace"></span></div>
 <button id="heatOverlay" title="Colour the deck by absolute trial displacement">Response</button>
 <div id="heatKey" hidden></div><span class="tip3">Drag to rotate · motion exaggerated</span><span id="travel"></span></div>
 <div class="timeRail"><button id="runStudy">Play</button><input type="range" aria-label="Simulation time" min="0" id="scrub" step="1"><output id="studyTime"></output>
 <button id="rate" aria-label="Playback speed">${saved.rate}×</button></div>
 </section>
 <section class="inspector">
 <div class="sectionTop"><div><span class="caption">JOINT INSPECTION</span><h2>${device} · ${part.title}</h2></div><button id="peak">Go to peak</button></div>
 ${art}
 <div class="jointData"><div>Reference<b id="basePeak"></b></div><div>Trial peak<b id="trialPeak"></b></div><div>Change<b id="peakChange"></b></div></div>
 <button id="gapTime" title="Inspect the maximum difference at a shared instant"><span>Largest gap</span><b id="gapLabel"></b><span>↗</span></button>
 <div class="modify"><span id="focusLabel"></span><button id="target">Move loss here</button><a href="#trials">Bench trials ↗</a></div></section>
 </div>
 <section class="channelPanel">
 <div class="sectionTop"><div><span class="caption">SYNCHRONIZED RESPONSE</span><h2>Six joints <span id="scanClock"></span></h2></div>
 <div class="viewTools"><div class="keyStudy"><span>Reference</span><span>Trial</span></div><button id="allStudies">Compare locations</button></div></div>
 <div id="channels"></div></section>
 <section class="parameters">
 ${control('force',group.name+' load',o.load,'kN',group.min,group.max,group.step)}
 ${control('speed','Speed',o.speed,'km/h',group.slow,group.fast)}
 ${control('loss','Stiffness loss at '+name(o.at),o.loss,'%',0,80,5)}
 <button id="defaults">Reset</button>
 </section>
 <div class="studyMain">
 <section class="timeplot"><div class="sectionTop"><h2>${device} displacement <span> / mm</span></h2>
 <div class="keyStudy"><span>Reference</span><span>Trial</span></div></div>
 <div class="timeGraph"><canvas id="lines" aria-label="Vertical displacement versus time in seconds. Use the time slider to compare both curves."></canvas></div>
 <div id="instant"></div></section>
 <section class="comparison"><div class="sectionTop"><h2>Peak displacement</h2><span>mm</span></div>
 <div id="stations"></div></section>
 </div>
 <section id="casePanel"></section>
 <details class="assume"><summary>Model assumptions and limitations</summary><div id="valuesStudy"></div></details>
 </div>`
}
export function bindStudy(site,device,download,dialog,select,places,switchSite,toast){
 const root=el('frameView')
 if(!root)return
 const projection=viewport(root,site),s=saved,o=s.opt,j=nodes.findIndex(n=>n.id===device)
 let pinned=readPin(site),scaleMax=1
 const graph=el('lines'),run=el('runStudy'),slider=el('scrub')
 let r,frame,moving=false,raf,then,drag=null,chartCache=null,screenWidth
 const buttons=()=>{el('orbit').setAttribute('aria-pressed',s.elev>0);el('elevation').setAttribute('aria-pressed',!s.elev)}
 function chart(){
  const w=graph.clientWidth,h=graph.clientHeight,p=Math.min(2,devicePixelRatio||1)
  if(!w||!h)return
  const left=50,right=w-12,top=14,bottom=h-26
  if(!chartCache||screenWidth!==w||graph.height!==Math.round(h*p)){
   screenWidth=w
   const a=chartCache=document.createElement('canvas')
   graph.width=a.width=Math.round(w*p);graph.height=a.height=Math.round(h*p)
   const ctx=a.getContext('2d');ctx.scale(p,p)
   const max=Math.max(r.summary[j].base,r.summary[j].peak)*1.07
   const low=Math.min(0,...r.reference[j],...r.trial[j])
   a.low=low
   const Y=v=>bottom-(v-low)/(max-low)*(bottom-top)
   ctx.strokeStyle='#2a4155';ctx.fillStyle='#aac1d3';ctx.font='12px monospace'
   for(let k=0;k<=4;k++){
    const v=low+(max-low)*k/4,y=Y(v)
    ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke()
    ctx.textAlign='right';ctx.fillText(v.toFixed(max<.1?3:2),left-6,y+4)
   }
   for(let k=0;k<=4;k++){
    const x=left+(right-left)*k/4
    ctx.textAlign=k===4?'right':k===0?'left':'center'
    ctx.fillText((r.end*k/4).toFixed(1)+'s',x,bottom+19)
   }
   for(const [rows,color,dash] of [[r.trial,'#ff9854',[]],[r.reference,'#63e1dc',[5,4]]]){
    ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash(dash);ctx.beginPath()
    rows[j].forEach((v,i)=>ctx.lineTo(left+(right-left)*i/r.frames,Y(v)))
    ctx.stroke()
   }
  }
  const ctx=graph.getContext('2d')
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,graph.width,graph.height);ctx.drawImage(chartCache,0,0)
  ctx.scale(p,p);ctx.strokeStyle='#eaf8ffb0'
  const x=left+(right-left)*frame/r.frames
  ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke()
  const high=Math.max(r.summary[j].base,r.summary[j].peak)*1.07
  const low=chartCache.low
  for(const [series,col] of [[r.reference,'#65e1d6'],[r.trial,'#ff995b']]){
   const y=bottom-(series[j][frame]-low)/(high-low)*(bottom-top)
   ctx.beginPath();ctx.arc(x,y,4,0,2*Math.PI);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#102135';ctx.lineWidth=1.5;ctx.stroke()
  }
  el('instant').textContent=(frame*r.step).toFixed(2)+' s   ·   Reference '+mm(r.reference[j][frame])+' mm   ·   Trial '+mm(r.trial[j][frame])+' mm'
 }
 function paint(){
  frame=Math.max(0,Math.min(r.frames,Math.round(s.time/r.step)))
  const points=projection.draw(r,frame,j,s.angle,s.elev,s.heat)
  points.forEach(([x,y],i)=>{
   const b=el('station'+i)
   b.style.left=x+'px';b.style.top=(y+19)+'px'
   b.classList.toggle('modified',o.at===i&&o.loss>0)
   b.title=name(i)+' · '+mm(r.trial[i][frame])+' mm'
  })
  const seconds=frame*r.step
  const force=forcing(seconds/r.pass,o.load).reduce((a,b)=>a+b,0)
  el('applied').textContent=force.toFixed(site.load==='walk'?2:1)+' kN'
  el('pace').textContent=seconds<=r.pass?o.speed+' km/h':'Load off deck'
  el('scanClock').textContent=' / '+seconds.toFixed(2)+' s'
  for(let i=0;i<6;i++){
   const y=r.trial[i][frame],x=150*frame/r.frames
   el('reading'+i).textContent=mm(y)
   const line=el('scan'+i),dot=el('now'+i)
   line.setAttribute('x1',x);line.setAttribute('x2',x)
   dot.setAttribute('cx',x);dot.setAttribute('cy',25-22*y/scaleMax)
  }
  slider.value=frame
  el('studyTime').textContent=(r.step*frame).toFixed(2)+' / '+r.end.toFixed(1)+' s'
  el('travel').textContent=seconds>r.pass?'Free decay':(seconds/r.pass*r.length).toFixed(1)+' m'
  chart()
 }
 function stop(){
  moving=false;cancelAnimationFrame(raf)
  run.textContent=s.time>=r.end?'Replay':'Play'
 }
 function tick(now){
  if(!moving||!root.isConnected)return
  s.time=Math.min(r.end,s.time+Math.min(.12,(now-then)/1000)*s.rate);then=now
  paint()
  if(s.time>=r.end)stop();else raf=requestAnimationFrame(tick)
 }
 function compute(jump=false){
  r=solve(site,o);chartCache=null;slider.max=r.frames
  const v=r.summary[j]
  if(s.time===null||jump)s.time=v.time
  scaleMax=Math.max(...r.summary.flatMap(x=>[x.peak,x.base]))
  el('channels').innerHTML=responseCards(r,site,j)
  el('gapTime').disabled=!v.diff
  el('allStudies').textContent='Compare '+places.length+' locations'
  el('gapLabel').textContent=v.diff?mm(v.diff)+' mm · '+v.diffTime.toFixed(2)+' s':'Matching curves'
  el('heatKey').innerHTML='0 <i></i> '+mm(Math.max(...r.summary.map(x=>x.peak)))+' mm'
  renderPin()
  s.time=Math.min(r.end,s.time)
  el('basePeak').textContent=mm(v.base)+' mm'
  el('trialPeak').textContent=mm(v.peak)+' mm'
  el('peakChange').textContent=delta(v.change)
  el('stations').innerHTML=r.summary.map((a,i)=>'<button class="stationRow" data-action="pick'+name(i)+'" aria-pressed="'+(j===i)+'"><b>'+name(i)+'</b><i style="width:'+Math.max(1,100*a.peak/Math.max(...r.summary.map(x=>x.peak)))+'%"></i><span>'+mm(a.peak)+'</span><span>'+delta(a.change)+'</span></button>').join('')
  el('focusLabel').textContent=o.loss?'Stiffness reduced at '+name(o.at):'Reference stiffness at all joints'
  el('target').hidden=j===o.at
  const spec=design(site)
  el('valuesStudy').innerHTML='<p>Six vertical masses are linked by springs. A moving point load is shared between adjacent stations. Both runs use identical forces. The trial reduces one vertical spring by the chosen percentage. Select a joint to inspect it without moving the change.</p><p>Each mass is '+Math.round(spec.m).toLocaleString('en-IN')+' kg. The coupling stiffness is '+(spec.link/1e6).toFixed(2)+' MN/m. The reference spring at '+name(o.at)+' is '+(spec.ground[o.at]/1e6).toFixed(2)+' MN/m. Integration step '+(r.dt*1000).toFixed(3)+' ms. Sample interval '+(r.step*1000).toFixed(2)+' ms. Downward motion is positive. Peak is the largest absolute displacement over the full run.</p><p>These assumed values illustrate sensitivity. The geometry and motion are simplified. Stiffness loss is a user input. This model cannot measure bolt tightness or assess bridge safety. The separate Overview uses simulated sensor readings.</p>'
  stop();paint()
 }
 for(const [key,id,unit] of [['load','force','kN'],['speed','speed','km/h'],['loss','loss','%']]){
  const input=el(id)
  input.oninput=()=>{
   o[key]=+input.value;el(id+'Value').textContent=o[key]+' '+unit
   compute(true)
  }
 }
 el('target').onclick=()=>{
  o.at=j
  el('loss').parentElement.firstElementChild.firstChild.textContent='Stiffness loss at '+device
  el('loss').setAttribute('aria-label','Stiffness loss at '+device)
  compute(true)
 }
 el('defaults').onclick=()=>{
  Object.assign(o,defaultsFor(site),{at:j})
  for(const [id,key,unit] of [['force','load','kN'],['speed','speed','km/h'],['loss','loss','%']]){
   el(id).value=o[key];el(id+'Value').textContent=o[key]+' '+unit
  }
  s.rate=1;el('rate').textContent='1×';s.angle=.36;s.elev=.33;buttons()
  el('target').click()
 }
 function renderPin(){
  el('casePanel').innerHTML=pinTable(site,o,pinned,r,j)
  if(el('pinRun'))el('pinRun').onclick=()=>{
   try{storePin(site,o)}catch{toast('Browser storage unavailable. This pin lasts until you leave the view.')}
   pinned=studyCase(site,o);renderPin()
  }
  if(el('clearRun'))el('clearRun').onclick=()=>{
   try{storePin(site,null)}catch{toast('Browser storage unavailable.')}
   pinned=null;renderPin()
  }
  if(el('restoreRun'))el('restoreRun').onclick=()=>{
   Object.assign(o,pinned.options);s.time=null;select(device)
  }
  if(el('shareRun'))el('shareRun').onclick=()=>{
   stop()
   const url=new URL(location.pathname,location.origin)
   url.search=studyQuery(site,j,o,frame*r.step,s.heat).toString()
   url.hash='study'
   dialog('Share simulation','<p>Reopen this location, selected joint, load settings and playback time. Pinned runs and receiver data stay in this browser.</p><input id="sharedStudy" aria-label="Simulation link" readonly><button class="primary" id="copyStudy">Copy link</button>')
   const field=el('sharedStudy');field.value=url.href
   el('copyStudy').onclick=async()=>{
    try{await navigator.clipboard.writeText(field.value);toast('Simulation link copied')}
    catch{field.select();toast('Link selected. Use your browser’s copy command.')}
   }
  }
  el('saveRun').onclick=()=>{
   const active=studyCase(site,o)
   saveStudy(pinned?[pinned,active]:[active],download,'joint-study-'+site.id)
  }
 }
 el('channels').onclick=e=>{
  const b=e.target.closest('[data-channel]')
  if(!b)return
  const i=+b.dataset.channel
  if(i!==j){s.resume=moving;select(name(i))}
 }
 el('heatOverlay').onclick=()=>{
  s.heat=!s.heat;heat();paint()
 }
 function heat(){
  el('heatOverlay').setAttribute('aria-pressed',s.heat)
  el('heatKey').hidden=!s.heat
 }
 function widen(value){
  s.wide=value;root.closest('.study').classList.toggle('wideStudy',value)
  document.body.classList.toggle('lockStudy',value)
  el('wideMode').setAttribute('aria-pressed',value)
  el('wideMode').title=value?'Exit expanded study':'Expand study'
  el('wideMode').setAttribute('aria-label',el('wideMode').title)
 }
 const escape=e=>{if(s.wide&&e.key==='Escape'&&!document.querySelector('dialog[open]'))widen(false)}
 document.addEventListener('keydown',escape)
 el('wideMode').onclick=()=>widen(!s.wide)
 el('allStudies').onclick=()=>{
  stop()
  reviewLocations(places,site,o,dialog,download,c=>{
   const v=c.summary[c.most],i=v.diff?c.most:c.options.at
   saved={...stateFor(c.place,i),opt:{...c.options},time:v.diff?v.diffTime:c.summary[i].time,heat:s.heat}
   switchSite(c.place,name(i),false)
  })
 }
 el('gapTime').onclick=()=>{s.time=r.summary[j].diffTime;stop();paint()}
 el('peak').onclick=()=>{s.time=r.summary[j].time;stop();paint()}
 el('orbit').onclick=()=>{s.angle=.36;s.elev=.33;buttons();paint()}
 el('elevation').onclick=()=>{s.angle=0;s.elev=0;buttons();paint()}
 root.onpointerdown=e=>{drag=[e.clientX,e.clientY,s.angle,s.elev];root.setPointerCapture(e.pointerId)}
 root.onpointermove=e=>{
  if(!drag)return
  s.angle=Math.max(-.85,Math.min(.85,drag[2]+(e.clientX-drag[0])*.006))
  s.elev=Math.max(.04,Math.min(.65,drag[3]-(e.clientY-drag[1])*.005))
  buttons();paint()
 }
 root.onlostpointercapture=root.onpointercancel=()=>{drag=null}
 root.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5){
   const b=root.getBoundingClientRect()
   const i=projection.points.findIndex(([x,y])=>Math.hypot(e.clientX-b.left-x,e.clientY-b.top-y)<=17)
   if(i>=0)el('station'+i).click()
  }
  drag=null
 }
 run.onclick=()=>{
  if(moving)return stop()
  if(s.time>=r.end||run.textContent==='Play pass')s.time=0
  moving=true;then=performance.now();run.textContent='Pause';raf=requestAnimationFrame(tick)
 }
 el('rate').onclick=()=>{s.rate=({1:2,2:4,4:.25,.25:.5,.5:1})[s.rate];el('rate').textContent=s.rate+'×'}
 function seek(i){s.time=i*r.step;stop();paint()}
 slider.oninput=()=>seek(+slider.value)
 graph.onpointerdown=e=>{
  graph.setPointerCapture(e.pointerId)
  graph.onpointermove=m=>seek(Math.max(0,Math.min(r.frames,Math.round((m.clientX-graph.getBoundingClientRect().left-50)/(graph.clientWidth-62)*r.frames))))
  graph.onpointermove(e)
 }
 graph.onlostpointercapture=()=>graph.onpointermove=null
 el('blind').onclick=()=>{
  stop()
  challenge(site,o,dialog,truth=>{
   Object.assign(o,truth);s.time=null;select(name(truth.at))
  })
 }
 const exportStudy=()=>download(formatStudy(r),'study-'+site.id+'.csv')
 el('export').addEventListener('click',exportStudy,{capture:true})
 const observer=new ResizeObserver(()=>{if(root.isConnected)paint()})
 const fresh=s.time===null
 buttons();heat();widen(s.wide);compute()
 if(s.resume){s.resume=false;run.click()}
 else if(fresh)run.textContent='Play pass'
 observer.observe(root);observer.observe(graph)
 return ()=>{document.removeEventListener('keydown',escape);document.body.classList.remove('lockStudy');observer.disconnect();stop();el('blind').onclick=null;el('export').removeEventListener('click',exportStudy,{capture:true})}
}
