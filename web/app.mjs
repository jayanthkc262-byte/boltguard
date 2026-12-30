import {safetyPage,bindSafety} from './safety.mjs?asset=8846bcd1f9b3'
let closeFilm=null
import {trialPage,bindTrials} from './trials-ui.mjs'
let benchSession=null,stageObserver=null
import {studyMarkup,bindStudy,openStudyLink} from './study.mjs?asset=2b9d5f653a97'
let closeStudy=null
import {quote,quoteCSV} from './budget.mjs'
import {burst as sampleBurst,parseBurst,fft,diagnostics,train,predict,exampleTrials} from './signals.mjs'
import {workbook} from './workbook.mjs'
import {connection,drawConnection} from './connections.mjs'
import {categories,templates,register,fold,position} from './catalogue.mjs'
import {places,localTime,jointName,layoutPoint,diagnostic,parts} from './sites.mjs'
import {mountScene,frameScene,changeView} from './viewer.mjs'
import {nodes,station,scene,movement,animateScene} from './span.mjs'
import {valid,quality,defaults,baseline,detect,drift,distance,stale,synthetic,csv,readCSV} from './core.mjs'
import {icon,time,chart} from './visual.mjs'
const $=id=>document.getElementById(id),html=(id,h)=>$(id).innerHTML=h
const load=(k,f)=>{try{return JSON.parse(localStorage.getItem('bg:'+k))??f}catch{return f}}
const save=(k,v)=>{try{localStorage.setItem('bg:'+k,JSON.stringify(v))}catch{toast('Browser storage unavailable. This session is temporary.')}}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let toastTimer
function toast(s){$('toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',4300)}
const routes=['Study','Safety','Trials','Overview','Operations','Locations','Network','Trends','Lab','History','Alerts','Bench','Components','Calibration','Device','Team','Reports','Guide']
const scenarios=['Normal','Baseline drift','High vibration','Critical drop','Sensor offline']
const tones={Normal:'green',Warning:'warn',Critical:'bad',Offline:'dim',Pending:'dim',Invalid:'bad'}
const chip=s=>'<span class="chip '+tones[s]+'"><i class="dot"></i>'+s+'</span>'
const button=(a,s,c='')=>'<button class="'+c+'" data-action="'+a+'">'+s+'</button>'
const btn=(a,k,s)=>'<button aria-label="'+s+'" title="'+s+'" data-action="'+a+'">'+icon(k)+'</button>'
const pair=(a,b)=>'<div class="flex between"><span>'+a+'</span><b>'+b+'</b></div>'
const control=(k,values,val,name)=>icon(k)+'<span>'+esc(val)+'</span>'+icon('down')+'<select aria-label="'+name+'">'+values.map(x=>'<option '+(x===val?'selected':'')+'>'+x+'</option>').join('')+'</select>'
const modal=document.querySelector('dialog')
function dialog(title,body){html('dialogContent','<div class="stack"><div class="flex between"><h2>'+title+'</h2>'+btn('close','x','Close')+'</div>'+body+'</div>');modal.showModal()}
let mode='DEMO',device='J-01',scenario='Normal',page='Overview',paused=false,angle=0,open=1,range=5
let rows=[],events=[],state={},base=2480,seq=0,cfg,model,reader='',lastId=0,offline='',replay=[],index=0,origin='',timer,trial='Bench-01',condition='Unlabelled',filter='All',epoch=0,loading=false
let exportRows=[]
let notify=load('notify',false),dark=load('dark',false)
const key=()=>keyFor(current,device)
const last=()=>rows.at(-1)
const hardware=()=>mode==='HARDWARE'
const disconnected=()=>offline||(hardware()&&stale(last()?.timeMs)?'Waiting for fresh hardware data':'')
const status=()=>disconnected()?'Offline':!base||state.level===undefined?'Pending':last()?.status||'Pending'

const config=()=>{cfg=load(key()+'cfg',{...defaults});base=mode==='REPLAY'?replay[0]?.baseline:load(key()+'base',mode==='DEMO'?station(device).base:0);events=mode==='REPLAY'?[]:load(key()+'events',[])}
function alarm(s,why,t,send=true){
 const id=key()+'-'+t+'-'+s
 if(events.some(e=>e.id===id))return
 events.unshift({id,place:demo()?current.index:null,s,why,t,ack:false,source:mode,device,scenario:mode==='DEMO'?scenario:origin})
 events=events.slice(0,200)
 if(mode!=='REPLAY')save(key()+'events',events)
 if(send){toast(mode+' · '+(demo()?current.id+' · ':'')+device+' · '+s+' · '+why)
 if(notify&&window.Notification?.permission==='granted')try{new Notification('BoltGuard AI · '+mode+' · '+s,{body:(demo()?current.id+' · ':'')+device+' · '+why,tag:id})}catch{}}
}
function ingest(x,t,send=true){
 const prev=state.level
 state=detect(state,x,base,cfg)
 const s=quality(x)!=='Good'?'Invalid':!base?'Pending':['Normal','Warning','Critical'][state.level]
 rows.push({...x,time:new Date(t).toISOString(),timeMs:t,source:mode,device,baseline:base||0,status:s,trial:x.trial||trial,condition:x.condition||(mode==='DEMO'&&condition==='Unlabelled'?scenario:condition)})
 const limit=mode==='DEMO'?(current.index&&current!==watching?135:720):5000
 if(rows.length>limit)rows.splice(0,rows.length-limit)
 if((state.level>0||s==='Invalid')&&state.level!==prev&&send)alarm(s,state.why,t)
}
function sample(t=Date.now(),send=true,response=0){ingest(synthetic(++seq,scenario,device,response,current.index),Math.max(t,(last()?.timeMs||0)+1),send)}
function reset(){
 loadedBurst=null;exportRows=[]
 rows=[];trial='Bench-01';condition='Unlabelled';epoch++;loading=false;offline='';state={};index=0;paused=false;lastId=0;seq=0;filter='All';config()
 if(mode==='DEMO'){
  networkInit()
 }else if(mode==='REPLAY'){step();paused=replay.length===1}
 else poll()
 render();schedule()
}
function step(){
 let row=replay[index++];if(row)ingest(row,Date.parse(row.time))
 if(index>=replay.length)paused=true
}
function schedule(){clearInterval(timer);timer=setInterval(()=>{
 if(!paused){
  if(demo())advance()
  else if(mode==='REPLAY')step()
  else if(hardware())poll()
 }
 update()
},mode==='DEMO'?7000:2000)}
async function poll(){
 if(loading||paused||!reader)return
 const token=epoch;loading=true
 try{
 const r=await fetch('/api/v1/windows?device='+encodeURIComponent(device)+'&after='+lastId,{headers:{Authorization:'Bearer '+reader},cache:'no-store',signal:AbortSignal.timeout(4500)})
 if(r.status===401&&token===epoch&&account&&reader===account.token){logoutLocal();render();toast('Session expired. Sign in again.');return}
 if(!r.ok)throw Error(r.status===401?'Reader key rejected':'Local receiver unavailable')
 const batch=await r.json()
 if(!Array.isArray(batch)||batch.some(x=>!valid(x)||x.device!==device||!Number.isInteger(x.id)||!Number.isFinite(x.t)))throw Error('Invalid packet from receiver')
 if(token!==epoch||!hardware())return
 for(const x of batch){
 if(x.id<=lastId)continue
 if(last()?.trace)delete last().trace
 if(last()?.aux?.xyz){delete last().aux.xyz;delete last().aux.hz}
 if(last()&&x.t-last().timeMs>16000)state={}
 ingest(x,x.t,!stale(x.t));lastId=x.id
 }
 offline=stale(last()?.timeMs)?'No fresh windows':''
 }catch(e){if(token===epoch)offline=e.name==='TimeoutError'?'Receiver timeout':e.message}
 finally{if(token===epoch){loading=false;if(offline&&rows.length&&state.level!==-2){alarm('Offline',offline,Date.now());state={level:-2}}update()}}
}
function setTheme(){document.documentElement.classList.toggle('dark',dark);html('theme',icon(dark?'sun':'moon'));save('dark',dark);draw()}
const demo=()=>mode==='DEMO'
const labels={Safety:'Safety film',Trials:'Bench trials',Study:'Load study',Operations:'Command centre',Lab:'Signal lab',Team:'Receiver team',Components:'Components',Locations:'Locations',Overview:'Overview',Network:'Joint network',Trends:'Sensor trends',History:'History',Alerts:'Alert centre',Bench:'Bolt assembly',Calibration:'Calibration',Device:'UNO Q monitor',Reports:'Reports',Guide:'Project guide'}
let fleet={},traffic='Regular traffic',weather='Daylight',clock=0,started=null,peaks=[],results=null,nowTick=0,burst=Array(6).fill(0),large=false
let responseVisible=false,wind=0
const profile=['Light traffic','Regular traffic','Heavy traffic']
const remember=()=>{if(demo())fleet[device]={device,rows,events,state,base,cfg,seq,trial,condition,offline,scenario}}
function focusNode(id){
 const v=fleet[id]
 if(!v)return
 ;({device,rows,events,state,base,cfg,seq,trial,condition,offline,scenario}=v)
}
function changeNode(id,show=false){
 if(!demo()||!fleet[id])return
 remember();focusNode(id);filter='All'
 if(show)location.hash='overview'
 render()
}
function summary(){
 remember()
 return nodes.map(n=>{const q=fleet[n.id],x=q.rows.at(-1),s=q.offline?'Offline':!q.base||q.state.level===undefined?'Pending':x.status
 return {...n,x,s,adc:x.adc,edges:x.edges,delta:drift(x,q.base),baseline:q.base,off:!!q.offline}})
}
function allEvents(){
 if(!demo())return events
 remember()
 return groups.flatMap(g=>Object.values(g.fleet).flatMap(v=>v.events)).sort((a,b)=>b.t-a.t)
}
const savedBridges=[]
const imported=load('custom-bridges',[])
if(Array.isArray(imported))for(const entry of imported.slice(0,100)){
 try{register(places,entry);savedBridges.push(entry)}catch{}
}
const shortcut=new URLSearchParams(location.search).get('group')
let category=new Map([['major','Major bridges'],['local','Small & local'],['karnataka','Karnataka'],['foot','Footbridges'],['rail','Rail'],['lab','Virtual lab']]).get(shortcut)||'All bridges',clusters=[]
let current=places[0], groups=[], selectedPlace=places[1], india=category==='Karnataka', lookup='', country='All countries'
let watching=places[0]
const keyFor=(p,id)=>mode+'-'+(mode==='DEMO'&&p.index?p.id+'-':'')+id
const locKey=(p,id)=>p.id+'-'+id
const nameOf=n=>jointName(current,n)
const inspection=load('component-review',{})
function switchSite(p,id='J-03',jump=true){
 if(!demo()||!p)return
 remember()
 if(p!==current){
   if(started!==null)toast('Crossing stopped when you changed location.')
   started=null;results=null;burst.fill(0);large=false
   groups[current.index].traffic=traffic
   current=p;watching=p;fleet=groups[p.index].fleet;traffic=groups[p.index].traffic
 }
 focusNode(id);filter='All';selectedPlace=p;india=p.country==='India'
 if(jump&&page!=='Overview')location.hash='overview'
 else render()
}
const agent=()=>({rail:'train',walk:'walker',road:'truck'})[current.load]
const runLabel=()=> 'Send '+agent()
const runIcon=()=>icon(current.load==='road'?'truck':'pulse')
function siteBar(){
 const box=$('sitebar')
 box.hidden=!demo()||['Locations','Team'].includes(page)
 if(box.hidden){box.innerHTML='';return}
 if(box.dataset.place!==current.id||!box.children.length){
  box.dataset.place=current.id
  box.innerHTML='<label class="control">'+control('map',places.map(p=>p.name),current.name,'Bridge location')+'</label><span class="where">'+current.city+' · '+current.country+'</span><span class="pulseText" id="placeClock"></span>'+button('atlas',icon('Locations')+places.length+' locations','plain')+'<a id="openStudy"></a>'
  box.onchange=e=>switchSite(places.find(p=>p.name===e.target.value),device,false)
 }
 const link=$('openStudy')
 if(link){
  link.hidden=!['Overview','Study','Network'].includes(page)
  link.href=page==='Study'?'#overview':'#study'
  link.textContent=page==='Study'?'Sensor overview':'Load study'
 }
 tickClocks()
}
function tickClocks(){
 if($('placeClock'))$('placeClock').innerHTML=page==='Study'?'Model · '+localTime(current)+' local':'<i class="dot"></i> '+(paused?'Paused':disconnected()?'Offline':'Simulated')+' · '+localTime(current)+' local'
 if($('previewClock'))$('previewClock').textContent=localTime(selectedPlace)+' local'
 if($('sampleAge'))$('sampleAge').textContent=!last()?'No data':mode==='REPLAY'?'Recorded':Math.max(0,Math.floor((Date.now()-last().timeMs)/1000))+' s ago'
}
function rowsAt(p){
 return nodes.map(n=>{
   const q=groups[p.index].fleet[n.id],x=q.rows.at(-1),d=diagnostic(x,q.rows.at(-2),q.offline)
   return {p,n,x,d,q,s:q.offline?'Offline':!q.base||q.state.level===undefined?'Pending':x.status}
 })
}
function atlasView(){
 if(!demo())return '<div class="card stack"><h2>Location simulator</h2><p>Landmark simulations are isolated from your connected device and replay. Export your session before changing sources.</p>'+button('demo','Start demo')+'</div>'
 const mapped=places.filter(p=>p.lat!==null&&!p.custom).length
 return `<section class="card atlasTools stack">
 <div class="siteTools"><h2>Bridge atlas</h2>
 <input id="siteQuery" type="search" aria-label="Search locations" placeholder="Search bridge, town or state" value="${esc(lookup)}">
 <label class="control">${control('map',['All countries',...new Set(places.map(p=>p.country).sort())],country,'Country')}</label>
 ${button('addBridge','+ Add bridge','primary')}</div>
 <div class="groupFilters">${Object.entries(categories).map(([name,test],i)=>button('kind'+i,name+' <b>'+places.filter(test).length+'</b>',name===category?'chosen':'')).join('')}</div></section>
 <div class="locations"><article class="card mapCard"><div class="mapMeta"><h2 id="matchTotal"></h2><div class="tabs">${['India','World'].map((v,i)=>button('area'+i,v,india===!i?'on':'')).join('')}</div></div><div id="atlasMap"></div><div class="mapMeta"><small>Approximate pins · Select a number to browse</small><small>Natural Earth</small></div></article><article id="locationDetail" class="card siteDetail"></article></div>
 <article class="card stack"><div class="siteTools"><h2>Monitoring directory</h2>${button('clearAtlas','Reset filters','link')}${button('fleetCSV','All joints CSV','link')}</div><small>${mapped} named crossings · ${places.length*6} simulated points including labs and saved models. Updates every seven seconds while running. No operator feeds.</small><div class="scroll"><table><thead><tr>${['Location','City / area','Reporting','Peak edges','Max deviation','Warnings','Critical','Last update'].map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody id="atlasRows"></tbody></table></div></article>`
}
function matching(){
 return places.filter(p=>(!india||p.country==='India')&&(country==='All countries'||country===p.country)&&categories[category](p)&&fold([p.name,p.city,p.country,p.type,p.id,p.load].join(' ')).includes(fold(lookup)))
}
function drawMap(){
 if(!$('atlasMap'))return
 const list=matching(),width=$('atlasMap').clientWidth||540
 if(list.length&&!list.includes(selectedPlace))selectedPlace=list[0]
 clusters=[]
 const pins=list.filter(p=>p.lat!==null)
 const regional=india&&category==='Karnataka'&&pins.every(p=>p.lon>72.1&&p.lon<80.1&&p.lat>10.9&&p.lat<14.9)
 for(const p of pins.sort((a,b)=>Number(b===selectedPlace)-Number(a===selectedPlace))){
  const [x,y]=regional?[(p.lon-72.1)*12.5,(14.9-p.lat)*25]:layoutPoint(p,india)
  if(x<0||x>100||y<0||y>100)continue
  const group=clusters.find(g=>Math.hypot((x-g.x)*width/100,(y-g.y)*Math.max(300,width*.52)/100)<36)
  if(group)group.items.push(p)
  else clusters.push({x,y,items:[p]})
 }
 html('matchTotal',list.length+' '+(list.length===1?'location':'locations'))
 html('atlasMap','<div class="atlas '+(regional?'regional':india?'india':'')+'"><img src="atlas.svg" alt="Approximate bridge locations">'+clusters.map(({x,y,items},i)=>{
 const p=items[0],multi=items.length>1,label=multi?items.length+' bridges near '+p.city:p.name
 return '<button class="mapDot '+(p===selectedPlace?'active':'')+'" aria-label="'+label+'" title="'+label+'" data-action="'+(multi?'cluster'+i:'loc'+p.index)+'" style="left:clamp(16px,'+x+'%,100% - 16px);top:clamp(16px,'+y+'%,100% - 16px)">'+(multi?items.length:'•')+(regional?'<span class="'+(x<50?'west':'east')+'">'+p.city.split(' ')[0]+'</span>':'')+'</button>'
 }).join('')+(clusters.length?'':'<div class="noPin">'+(list.length?'No map pins for this selection':'No matching bridges')+'</div>')+'</div>')
 document.querySelectorAll('.mapMeta .tabs button').forEach((b,i)=>b.classList.toggle('on',india===!i))
}
function addBridge(){
 if(savedBridges.length>=100)return toast('This browser has 100 saved models.')
 dialog('Add a bridge',`<form class="stack" id="newSite"><small>Saved on this browser. Creates six simulated points.</small>
 <label>Bridge name<input name="name" required maxlength="55" placeholder="Village canal crossing"></label>
 <div class="formPair"><label>Town or district<input name="city" maxlength="55" required></label><label>Country<input name="country" value="India" required maxlength="55"></label></div>
 <label>Simulation template<select name="model">${templates.map(([name],idx)=>'<option value="'+idx+'">'+name+'</option>').join('')}</select></label>
 <div class="formPair"><label>Model span (m)<input name="length" type="number" step="0.1" min="1" max="5000" value="12" required></label><label>Time zone<input name="tz" required value="Asia/Kolkata"></label></div>
 <div class="formPair"><label>Latitude (optional)<input type="number" min="-90" max="90" step="any" name="lat"></label><label>Longitude (optional)<input type="number" min="-180" max="180" step="any" name="lon"></label></div>
 <small id="siteError" role="alert"></small><button class="primary" type="submit">Save bridge</button></form>`)
 const form=$('newSite')
 form.elements.model.onchange=e=>form.elements.namedItem('length').value=templates[e.target.value][3]
 form.onsubmit=e=>{
  e.preventDefault()
  const v=Object.fromEntries(new FormData(form))
  for(const key of Object.keys(v))v[key]=v[key].trim()
  for(const key of ['length','model','lat','lon'])v[key]=v[key]===''?null:Number(v[key])
  let p
  try{p=register(places,v)}catch(err){$('siteError').textContent=err.message;return}
  savedBridges.push(v);save('custom-bridges',savedBridges)
  const active=current,id=device,flow=traffic
  remember();initPlace(p,Date.now());current=active;fleet=groups[active.index].fleet;focusNode(id);traffic=flow
  modal.close();selectedPlace=p;category='My bridges';country='All countries';india=false;lookup='';render()
 }
}
function drawLocations(){
 if(!$('atlasRows'))return
 remember()
 const list=matching()
 if(!list.length){
  html('locationDetail','<h2>No matches</h2><p>Try another area or add your own bridge.</p>'+button('clearAtlas','Show all bridges','primary'))
  html('atlasRows','<tr><td colspan="8">No matching bridges</td></tr>');return
 }
 const p=selectedPlace,a=rowsAt(p)
 const outside=p.lat===null?(p.custom?'Saved locally':'Virtual lab'):'<a target="_blank" rel="noopener noreferrer" class="link" href="https://www.openstreetmap.org/?mlat='+p.lat+'&mlon='+p.lon+'#map=14/'+p.lat+'/'+p.lon+'">Street map</a> <a target="_blank" rel="noopener noreferrer" class="link" href="https://www.google.com/maps/@'+p.lat+','+p.lon+',254m/data=!3m1!1e3">Satellite ↗</a>'
 html('locationDetail','<div><small>'+p.city+' · '+p.country+' · <span id="previewClock">'+localTime(p)+' local</span></small><h2>'+p.name+'</h2><small>'+p.type+' · '+p.length+' m model · '+(paused?'Paused':'Simulation')+'</small></div><div class="miniPins">'+a.map(({n,s,d})=>'<button data-action="visit'+n.id+'"><b>'+n.id+'</b>'+chip(s)+'<small>'+(d?d.adc+' ADC<br>'+d.edges+' edges':'No signal')+'</small></button>').join('')+'</div><div class="pair between">'+outside+button('visitJ-03','Open bridge','primary')+'</div>')
 html('atlasRows',list.map(place=>{
 const set=rowsAt(place),online=set.filter(r=>r.d),deviation=online.filter(r=>r.q.base).map(r=>Math.abs(drift(r.x,r.q.base)))
 return '<tr class="'+(place===p?'sel':'')+'"><td>'+button('loc'+place.index,place.name,'pickName')+'</td>'+[place.city,online.length+' / 6',online.length?Math.max(...online.map(r=>r.d.edges)):'—',deviation.length?Math.max(...deviation).toFixed(1)+'%':'—',set.filter(r=>r.s==='Warning').length,set.filter(r=>r.s==='Critical').length,online.length?localTime(place,Math.max(...online.map(r=>r.x.timeMs))):'—'].map(v=>'<td>'+v+'</td>').join('')+'</tr>'
 }).join('')||'<tr><td colspan="8">No matching bridges. Clear the search or choose another country.</td></tr>')
}
function bindAtlas(){
 if(!$('siteQuery'))return
 $('siteQuery').oninput=e=>{lookup=e.target.value;drawMap();drawLocations()}
 document.querySelector('[aria-label="Country"]').onchange=e=>{country=e.target.value;e.target.parentElement.querySelector('span').textContent=country;india=country==='India';drawMap();drawLocations()}
 drawMap();drawLocations()
}
function fleetExport(){
 remember()
 const lines=['source,site,joint,station_model_m,utc,status,adc_min,adc_mean,adc_max,baseline,edges,edges_per_second,window_ms,samples,samples_per_second,cycle_ms,seq,quality,bridge,city,country,model_span_m,load']
 for(const p of places)for(const {n,d,s,q,x} of rowsAt(p))lines.push(['DEMO',p.id,n.id,position(p,n),d?x.time:'',s,d?.min,d?.adc,d?.max,q.base||'',d?.edges,d?.rate,d?.ms,d?.count,d?.hz,d?.cycle,d?x.seq:'',d?quality(x):'Offline',...[p.name,p.city,p.country].map(s=>'"'+s.replaceAll('"','""')+'"'),p.length,p.load].join(','))
 download(lines.join('\r\n'),'BoltGuard-locations.csv')
}
function instruments(){
 const r=last(),d=diagnostic(r,rows.at(-2),disconnected())
 const card=(k,h,list)=>'<article class="card"><h3>'+icon(k)+h+'</h3>'+list.map(([key,v])=>pair(key,v??'—')).join('')+'</article>'
 return '<div class="statsDetail">'+card('sensor','Contact pressure',[['Mean ADC',d?.adc],['Min – max',d?d.min+' – '+d.max:null],['Range',d?.spread],['Baseline',base||'Unset'],['Change',d&&base?pct(drift(r,base)):null],['Warning band','±'+cfg.warn+'%'],['Critical band','±'+cfg.critical+'%'],['ADC input','A0']])+
 card('vib','Vibration switch',[['Transitions',d?.edges],['Edges per second',d?.rate],['Cooldown','100 ms'],['Warning / critical',cfg.vib+' / '+cfg.high],['Window quality',d?quality(r):'Unavailable'],['Input','D2'],['Persistence',cfg.hold+' windows'],['Status',status()]])+
 card('clock','Acquisition timing',[['Duration',d?d.ms+' ms':null],['Samples',d?d.count+' · '+d.hz+'/s':null],['Sample coverage',d?d.coverage+'%':null],['Sequence',d?r.seq:null],['Board uptime',d?(d.uptime/1000).toFixed(1)+' s':null],['Board cycle',d?.cycle?d.cycle+' ms':null],['Missed sequences',d?.gap],['Last window','<span id="sampleAge"></span>']])+'</div>'
}
const shopping=[...parts.map(([n,q,p])=>[n,q.includes('optional')?0:parseInt(q),p]),
 ['ADXL345 breakout',0,'Optional · I²C acceleration sketch'],
 ['Load cell and HX711',0,'Optional · calibrated external force channel'],
 ['Strain gauge and conditioner',0,'Optional · external strain channel'],
 ['Temperature and humidity probe',0,'Optional · external environmental channels'],
 ['GNSS receiver',0,'Optional · external coordinates'],
 ['Radio pair and antennas',0,'Optional · independent gateway'],
 ['RTC and local storage',0,'Optional · independent logger'],
 ['Regulated power system',0,'Optional · size separately for the actual load']]
const costs=Array.from({length:shopping.length},(_,i)=>load('costs',{})?.[i])
const inr=n=>n===null?'—':(n/100).toLocaleString('en-IN',{style:'currency',currency:'INR'})
function budget(){
 return '<section class="card stack"><div class="opHead"><h2>Fixture budget</h2>'+button('quoteCSV','Budget CSV')+'</div><p class="sub">Enter your own INR quotes. Optional parts start at zero quantity. External channels require a compatible gateway. Prices stay in this browser.</p><div id="budget">'+shopping.map(([name,qty,detail],i)=>{
 const v=costs?.[i]||[qty,'']
 return '<div class="bill"><div><b>'+name+'</b><small>'+detail+'</small></div><label>Qty<input aria-label="'+name+' quantity" id="qty'+i+'" type="number" min="0" max="999" step="1" required value="'+esc(v[0])+'"></label><label>Unit ₹<input aria-label="'+name+' price" id="price'+i+'" type="number" min="0" step=".01" placeholder="—" value="'+esc(v[1])+'"></label><strong id="cost'+i+'"></strong></div>'
 }).join('')+'</div><b id="totalCost" role="status"></b></section>'
}
function budgetUpdate(){
 try{
  const qty=shopping.map((_,i)=>$('qty'+i).valueAsNumber)
  const prices=shopping.map((_,i)=>$('price'+i).value)
  if($('budget').querySelector(':invalid'))throw Error('Check quantities and prices. Use up to two decimal places.')
  const q=quote(shopping,qty,prices)
  q.items.forEach(({cost},i)=>$('cost'+i).textContent=inr(cost))
  $('totalCost').textContent='Quoted subtotal '+inr(q.total)+' · '+q.missing+' unpriced lines'
  save('costs',shopping.map((_,i)=>costs[i]=[qty[i],prices[i]]))
  return q
 }catch(e){
  shopping.forEach((_,i)=>$('cost'+i).textContent='—')
  $('totalCost').textContent=e.message
 }
}

function components(){
 return '<section class="card stack"><div class="siteTools"><h2>Bench connections</h2>'+button('bench','Rotate fixture','link')+button('partsCSV','Parts CSV','primary')+'</div><div class="partsTop"><img class="schematic" alt="UNO Q connections to the FSR402 and ten kilohm divider on A0, SW-420 on D2, and optional I2C OLED on D20 and D21" src="circuit.svg"><div class="stack"><h3>Where to deploy</h3><p>Use an unloaded tabletop joint. The FSR sits beside the bolt under a smooth spreader. Mount the insulated vibration board on the plate. Do not modify a bridge or a loaded joint.</p><p>Run the receiver on the UNO Q Linux side. Use the local dashboard for private telemetry. The public map shows simulated readings only.</p><a class="link" href="setup.html">Open setup instructions</a><a class="link" target="_blank" href="https://docs.arduino.cc/resources/pinouts/ABX00162-full-pinout.pdf" rel="noopener">Check the official board pinout</a></div></div><p class="hint">Proposed bench circuit. Disconnect power before wiring. Verify each module and common ground. Keep A0 within 0–3.3 V and never connect 5 V to it.</p></section><section id="instruments">'+instruments()+'</section><section class="card stack"><div class="pair between"><h2>Components and checks</h2><span id="checkCount"></span></div><p class="sub">Only A0, D2 and timing data are sampled. Passive parts, power, indicators and the optional display require manual checks. Expand each part to record a manual review. This checklist is saved on this browser for one bench fixture. It does not validate hardware.</p><div class="partList">'+parts.map(([name,qty,pin,desc,check],i)=>'<details '+(i<2?'open':'')+'><summary>'+name+' <small>× '+qty+'</small></summary><strong>'+pin+'</strong><p>'+desc+'</p><small>'+check+'</small><label class="manual"><input type="checkbox" data-component="'+i+'"><span>Mark manually reviewed</span></label></details>').join('')+'</div></section>'+budget()
}
function bindChecklist(){
 if(!$('checkCount'))return
 const boxes=Array.from(document.querySelectorAll('[data-component]'))
 for(const b of boxes){
  const id=b.dataset.component,t=inspection[id]
  b.checked=!!t
  b.closest('details').classList.toggle('done',!!t)
  b.nextElementSibling.textContent=t?'Reviewed · '+date(t):'Mark manually reviewed'
  b.onchange=()=>{if(b.checked)inspection[id]=Date.now();else delete inspection[id];save('component-review',inspection);bindChecklist()}
 }
 $('checkCount').textContent=boxes.filter(b=>b.checked).length+' / '+boxes.length+' manually reviewed'
}
function locationActions(a){
 if(/^inspectEvent[0-9]+$/.test(a)&&demo()){
 const e=allEvents()[Number(a.slice(12))]
 if(e&&station(e.device))switchSite(places[e.place??0],e.device)
 }
 if(a==='atlas'){category='All bridges';country='All countries';lookup='';india=false;location.hash='locations'}
 if(a==='quoteCSV'){const q=budgetUpdate();if(q)download(quoteCSV(q),'budget.csv')}
 if(a==='partsCSV'){
  const data=[['Component','Quantity','Connection','Role','Check','Manually reviewed UTC'],...parts.map((r,i)=>[...r,inspection[i]?new Date(inspection[i]).toISOString():''])].map(row=>row.map(x=>'"'+x.replaceAll('"','""')+'"').join(',')).join('\r\n')
  download(data,'BoltGuard-components.csv')
 }
 if(!demo())return
 if(a==='fleetCSV')fleetExport()
 if(a==='addBridge')addBridge()
 if(a.startsWith('cluster')){
  const items=clusters[Number(a.slice(7))].items
  dialog('Choose a crossing','<div class="clusterList">'+items.map(p=>button('loc'+p.index,p.name+'<small>'+p.city+' · '+p.country+'</small>')).join('')+'</div>')
 }
 if(a==='clearAtlas'||/^kind[0-9]+$/.test(a)){
  category=a==='clearAtlas'?'All bridges':Object.keys(categories)[+a.slice(4)]
  country='All countries';lookup='';india=category==='Karnataka';render()
 }
 if(/^loc\d+$/.test(a)){
  selectedPlace=places[Number(a.slice(3))]
  if(modal.open)modal.close();drawMap();drawLocations()
  if(innerWidth<921||$('locationDetail').getBoundingClientRect().top<0)$('locationDetail').scrollIntoView({block:'center'})
 }
 if(a==='area0'||a==='area1'){india=a==='area0';country='All countries';if(india&&['Virtual lab','My bridges'].includes(category))category='All bridges';render()}
 if(a.startsWith('visitJ-'))switchSite(selectedPlace,a.slice(5))
}

function networkInit(){
 watching=places[0];groups=[];clock=0;nowTick=performance.now();started=null;results=null;large=false;burst.fill(0)
 const t=Date.now()
 for(const p of places)initPlace(p,t)
 current=places[0];fleet=groups[0].fleet;focusNode('J-03')
}
function initPlace(p,t){

  current=p;fleet={};traffic='Regular traffic'
  groups.push({fleet,traffic})
  for(const [idx,n] of nodes.entries()){
   device=n.id;rows=[];state={};seq=0;config();scenario='Normal';offline='';trial=current.id+'-01';condition='Unlabelled'
   for(let i=p.index?17:129;i>=0;i--){
    if(i<7&&device==='J-03'&&p.index===0)scenario='High vibration'
    sample(t-i*7000,false,movement(21+(130-i)*7+p.index*3,traffic,null,p.load).signal[idx])
   }
   if(state.level>0&&!events.some(e=>e.why===state.why&&e.scenario===scenario))alarm(status(),state.why,t,false)
   remember()
  }
 }
function advance(){
 const selected=device,active=current,t=Date.now();remember()
 groups[current.index].traffic=traffic
 for(const p of places){
  current=p;fleet=groups[p.index].fleet
  const simulated=p===active?burst:movement(clock+p.index*3,groups[p.index].traffic,null,p.load).signal
  for(const [i,n] of nodes.entries()){
   focusNode(n.id);if(!offline)sample(t,true,simulated[i]);remember()
  }
 }
 current=active;fleet=groups[active.index].fleet;burst.fill(0);focusNode(selected)
}
function applyScenario(name){
 scenario=name
 if(name==='Sensor offline'){if(started!==null)peaks[nodes.indexOf(station(device))]=null;offline='Simulated disconnect';state={};alarm('Offline',offline,Date.now())}
 else{offline='';for(let j=0;j<cfg.hold;j++)sample()}
 remember();render()
}
function renderSide(){
 const count=allEvents().filter(e=>!e.ack).length
 const link=p=>'<a href="#'+p.toLowerCase()+'" class="'+(page===p?'active':'')+'">'+icon(({Safety:'play',Trials:'Bench',Study:'pulse',Operations:'bridge',Lab:'pulse',Team:'sensor'})[p]||p)+labels[p]+(p==='Alerts'&&count?'<b aria-hidden="true">'+count+'</b>':'')+'</a>'
 document.querySelector('nav').innerHTML='<small>Monitoring</small>'+routes.slice(0,11).map(link).join('')+'<small>Tools</small>'+routes.slice(11).map(link).join('')
 html('rig',icon('Device')+'<span>Arduino UNO Q<small><i class="dot"></i> '+(hardware()&&!disconnected()?'Receiving data':'Not connected')+'</small></span>')
 html('ask',icon('spark')+(demo()&&page==='Study'?'Explain model':'Ask AI'));html('menu',icon('menu'))
}
function bridgeMetrics(){
 const list=summary(),validNodes=list.filter(n=>!n.off),critical=list.filter(n=>n.s==='Critical'),warnings=list.filter(n=>n.s==='Warning')
 const peak=validNodes.sort((a,b)=>b.edges-a.edges)[0]
 return [['Network','blue','Monitored joints',list.length,validNodes.length+' online'],['vib','purple','Peak vibration',peak?.edges??'—',peak?'edges / 5 s':'Offline'],['alert','warn','Joint warnings',warnings.length,''],['Alerts','red','Critical joints',critical.length,'']].map(([k,c,title,v,sub])=>'<article class="card stat"><span class="symbol '+c+'">'+icon(k)+'</span><div><small>'+title+'</small><div><b>'+v+'</b> <small>'+sub+'</small></div></div></article>').join('')
}
function spanPanel(){
 return `<section class="card spanPanel ${large?'zoomed':''}" id="spanPanel">
 <div class="panelTop flex between"><div><h2>${current.name}</h2><small>${current.type} · Simulation</small></div>
 <div class="flex"><label class="control" id="weather">${control(weather==='Daylight'?'sun':weather==='Night'?'moon':'rain',['Daylight','Monsoon','Night'],weather,'Scene lighting')}</label>${btn('zoom','full',large?'Exit expanded view':'Expand bridge')}</div></div>
 <div id="world" class="${weather}">${scene(current)}</div>
 <div class="motionTools"><button class="plain" data-action="response" aria-pressed="${responseVisible}">Response map</button>
 <label>Wind scenario <input id="wind" type="range" min="0" max="18" step="1" value="${wind}"><output id="windSpeed">${wind} m/s</output></label>
 <a href="#lab" class="opLink">Signal lab ↗</a></div>
 <div class="responseBar" id="responseBar" ${responseVisible?'':'hidden'}></div>
 <div class="legend flex between"><div class="flex">${['Normal','Warning','Critical','Offline'].map(s=>'<small><i class="dot '+tones[s]+'"></i>'+s+'</small>').join('')}</div>${button('cross',runIcon()+runLabel(),'run')}</div></section>`
}
function jointArt(mode='compact'){
 const c=connection(current,station(device)),card=mode==='compact'
 return `<div class="detailImg jointArt ${weather} ${mode}" data-view="${current.id}-${device}" data-model="${c.model}">
 <div class="jointFrame"><canvas class="jointRender" width="960" height="576" role="img" aria-label="${current.name}, ${device}, ${c.title} simulation"></canvas>
 <${card?'button':'span'} class="beacon ${tones[status()]}" style="left:${c.x}%;top:${c.y}%"${card?' aria-label="Inspect sensor" data-action="probe"':' aria-hidden="true"'}></${card?'button':'span'}></div>
 ${card?btn('photo','full','Enlarge joint illustration')+'<button class="detailTag" data-action="photo">'+icon('joint')+c.title+'</button>':''}
 <span class="simTag">Simulation</span></div>`
}
function paintArt(){
 if(!demo())return
 for(const canvas of document.querySelectorAll('canvas.jointRender:not([data-start])')){
  canvas.dataset.start='1'
  drawConnection(canvas,connection(current,station(device))).catch(()=>{
   if(canvas.isConnected)canvas.closest('.jointFrame').textContent='Illustration unavailable. Reload to retry.'
  })
 }
}
function inspectJoint(){
 const n=station(device),c=connection(current,n)
 dialog(device+' · '+c.title,`<div class="jointLocation"><b>${current.name}</b><small>${current.city} · ${current.country} · ${nameOf(n)} · ${position(current,n)} m on model</small></div>
 ${jointArt('expanded')}
 <div class="jointTabs">${nodes.map(other=>button('inspectNode'+other.id,other.id,other===n?'primary':'')).join('')}</div>
 <p class="jointExplanation">${c.note} The scene illustrates a possible arrangement. Actual site hardware and sensor positions are unverified.</p>
 ${page!=='Study'?button('examine','Study this joint under load','primary'):''}${button('openbench','Explore bench assembly')}`)
 paintArt()
}
function detailsPanel(){
 const n=station(device)
 return `<article class="card detailCard"><div class="panelTop flex between"><div><h2 class="flex">${device} · ${nameOf(n)}</h2><small>Model position · ${position(current,n)} m</small></div><div id="stateBadge">${chip(status())}</div></div>
 ${jointArt()}
 <div id="detailValues" class="values"></div>
 <div class="jointActions flex between"><label class="control" id="jointScenario">${control('pulse',scenarios,scenario,'Demo scenario')}</label>${button('bench',icon('cube')+'Bolt assembly','plain')}</div></article>`
}
function readings(){
 const x=last(),ok=!disconnected()&&quality(x)==='Good',d=ok?drift(x,base):null
 return [['Pressure',ok?x.adc:'—','ADC'],['Vibration',ok?x.edges:'—','edges'],['Deviation',d===null?'—':pct(d),'']].map(([t,v,u])=>'<div><small>'+t+'</small><div><b>'+v+'</b> <small>'+u+'</small></div></div>').join('')
}
function network(){
 const list=summary()
 return '<section class="card stack"><div class="flex between"><h2>Connection directory</h2>'+button('snapshot','Download CSV','link')+'</div><div class="scroll"><table><thead><tr>'+['Joint','Position','Station','Status','FSR (ADC)','Edges / 5 s','Deviation','Duration','Samples','Last window',''].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+list.map(n=>'<tr><td>'+n.id+'</td><td>'+nameOf(n)+'</td><td>'+position(current,n)+' m</td><td>'+chip(n.s)+'</td><td>'+(n.off?'—':n.adc)+'</td><td>'+(n.off?'—':n.edges)+'</td><td>'+(n.off||n.delta===null?'—':pct(n.delta))+'</td><td>'+(n.off?'—':n.x.ms+' ms')+'</td><td>'+(n.off?'—':n.x.n)+'</td><td>'+time(n.x.time)+'</td><td>'+button('go'+n.id,'Inspect')+'</td></tr>').join('')+'</tbody></table></div></section>'
}
function overview(){
 return '<div class="metrics" id="metrics">'+bridgeMetrics()+'</div><div class="bridgeGrid">'+spanPanel()+detailsPanel()+'</div><section id="instruments">'+instruments()+'</section>'+(page==='Network'?'<section id="directory">'+network()+'</section>':'<div class="bridgeGrid lower">'+trends()+'<div class="stack"><article class="card" id="analysis">'+analysis()+'</article><article class="card" id="recent">'+recent()+'</article></div></div>')
}
function fillSpan(){
 if(!$('land'))return
 for(const n of summary()){
  const pin=$('pin'+n.id);pin.className='jointPin '+tones[n.s]+(n.id===device?' chosen':'')
  pin.title=nameOf(n)+' · '+n.s
  pin.setAttribute('aria-pressed',String(n.id===device))
 }
 document.querySelectorAll('.jointFrame .beacon').forEach(b=>b.className='beacon '+tones[status()]);html('stateBadge',chip(status()));html('detailValues',readings())
 $('wind').oninput=e=>{wind=Number(e.target.value);$('windSpeed').textContent=wind+' m/s'}
 if(responseVisible)html('responseBar',nodes.map(n=>'<span><i id="intensity'+n.id+'"></i><small>'+n.id+'</small></span>').join('')+'<small>Relative simulation</small>')
 $('weather').onchange=e=>{weather=e.target.value;render()}
 $('jointScenario').onchange=e=>applyScenario(e.target.value)
 const run=$('spanPanel').querySelector('.run')
 run.innerHTML=runIcon()+(started!==null?'Stop test':results?'Test results':runLabel())
 $('bridgeInfo').innerHTML=started===null?'': '<div class="progress"><span id="truckLabel"></span><progress max="21" value="0"></progress></div>'
}
function toggleTest(){
 if(started!==null){started=null;results=null;fillSpan();return}
 if(results){showTest();return}
 if(paused)$('pause').click()
 nowTick=performance.now();started=clock;peaks=nodes.map(n=>fleet[n.id].offline?null:0);fillSpan()
}
function showTest(){
 if(!results)return
 dialog(agent()+' crossing · 21 seconds','<p class="sub">Peak simulated response at each joint on a relative scale. These values do not measure acceleration or damage.</p><div class="list">'+nodes.map((n,i)=>'<div class="flex between"><b>'+n.id+'</b><progress max="3" value="'+(results[i]||0)+'"></progress><span>'+(results[i]===null?'Offline':results[i].toFixed(2))+'</span></div>').join('')+'</div><small>Traffic, distance and the selected demo fault affect this exercise. A disconnected joint has no result.</small>'+button('passCSV','Download crossing CSV')+button('again','Run another crossing','primary'))
}
document.addEventListener('visibilitychange',()=>{nowTick=performance.now()})
function windResponse(m,t){
 m.wind=wind
 if(wind)m.signal=m.signal.map((x,i)=>Math.min(1.8,x+wind/90*(1+Math.sin(t*3-i*.7))*Math.sin((i+1)*Math.PI/7)))
 return m
}
function animate(t){
 requestAnimationFrame(animate)
 if(!demo()||document.hidden)return
 const dt=Math.max(0,(t-nowTick)/1000)
 if(dt<.04)return
 nowTick=t
 if(!paused)clock+=dt
 const elapsed=started===null?null:Math.min(clock-started,21)
 const m=windResponse(movement(clock+current.index*3,traffic,elapsed,current.load),clock)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 if(!paused){
  // Include intermediate positions on slow displays so a pass cannot skip a joint.
  const span=Math.min(21,dt,elapsed??dt)
  for(let j=Math.max(0,Math.ceil(span*20)-1);j>=0;j--){
  const frame=j===0?m:windResponse(movement(clock+current.index*3-j/20,traffic,elapsed===null?null:elapsed-j/20,current.load),clock-j/20)
  const signals=nodes.map((n,i)=>{
   const q=fleet[n.id],v=frame.signal[i]
   burst[i]=Math.max(burst[i],v)
   if(q.offline)return null
   return v*(q.scenario==='High vibration'?1.65:1)
  })
  if(started!==null)signals.forEach((v,i)=>{peaks[i]=v===null||peaks[i]===null?null:Math.max(peaks[i],v)})
  }
  if(elapsed!==null&&elapsed>=21){
   results=peaks.slice();started=null;fillSpan()
   if(!modal.open&&$('land'))showTest();else toast('Crossing complete. Open Test results in Overview.')
  }
 }
 if(!$('land'))return
 if(!paused||!$('deck').dataset.drawn||($('truckLabel')&&!$('truckLabel').textContent)){
  animateScene(m,clock,reduced);frameScene(m,clock,reduced);$('deck').dataset.drawn='yes'
  if(responseVisible)nodes.forEach((n,i)=>{
   const el=$('intensity'+n.id),q=fleet[n.id]
   if(!el)return
   const level=Math.min(1,m.signal[i]*(q.scenario==='High vibration'?1.65:1)/1.8)
   el.style.background=q.offline?'#95a0ae':'hsl('+(165-158*level)+' 77% 43%)'
   el.style.transform='scaleX('+(q.offline?1:Math.max(.06,level))+')'
   el.parentElement.title=q.offline?'Offline':'Relative response '+level.toFixed(2)
  })
  const idx=nodes.findIndex(n=>n.id===device)
  const amp=offline?0:m.signal[idx]*(scenario==='High vibration'?1.65:1)
  const img=document.querySelector('.detailCard .jointFrame')
  if(img)img.style.transform=reduced?'translate(-50%,-50%)':'translate(-50%,-50%) scale(1.025) translate('+Math.sin(clock*28)*amp*1.25+'px,'+Math.sin(clock*35)*amp*1.8+'px)'
  if($('truckLabel')){$('truckLabel').textContent=agent()+' test · '+Math.floor(elapsed)+' / 21 s';$('bridgeInfo').querySelector('progress').value=elapsed}
 }
}
const localReceiver=['localhost','127.0.0.1'].includes(location.hostname)
let compareId='BWS',scope='All',findSite='',axis=0,loadedBurst=null,trained=null,reportPeriod='Session',account=null,teamData=null
const ticketBook=load('tickets',{})
const navButton=(loc,label)=>'<a class="opLink" href="#'+loc+'">'+label+' ↗</a>'
const selectList=(id,list,v,label)=>'<select aria-label="'+label+'" id="'+id+'">'+list.map(x=>'<option '+(v===x?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select>'
const marker=(label,val,sub)=>'<div class="indicator"><small>'+label+'</small><strong>'+val+'</strong><small>'+sub+'</small></div>'
const fmt=(x,k=1)=>Number.isFinite(x)?x.toFixed(k):'—'
const card=(title,body,extra='')=>'<article class="card opPanel"><div class="opHead"><h2>'+title+'</h2>'+extra+'</div>'+body+'</article>'
const intro=(tag,title,info,links)=>'<article class="opHero"><div><small>'+tag+'</small><h2>'+title+'</h2><p>'+info+'</p></div><div class="opActions">'+links+'</div></article>'
function operations(){
 if(!demo())return '<section class="op">'+intro('PRIVATE DATA SOURCE',esc(device),'Bridge comparisons use simulated data. Your current stream stays separate.',navButton('lab','Analyse device')+navButton('team','Equipment'))+'</section>'
 return `<section class="op">${intro('SIMULATED NETWORK · '+places.length+' SITES','Network operations','Six monitoring points per bridge. Choose a cell to inspect the signal and connection.',button('fullscreen','Full screen')+button('fleetCSV','All joints CSV'))}
 <div id="opKpi" class="indicators"></div>
 ${card('Joint heatmap','<div class="opScroll" id="heatGrid"></div>','<input type="search" aria-label="Find bridge" placeholder="Find bridge or city" id="findSite" value="'+esc(findSite)+'">'+selectList('heatFilter',['All','Warning','Critical','Offline','Normal'],scope,'Filter by status'))}
 ${card('Compare bridges','<div id="compared" class="duo"></div>',selectList('compSite',places.filter(p=>p!==current).map(p=>p.name),comparedSite().name,'Comparison site'))}
 </section>`
}
const comparedSite=()=>places.find(p=>p.id===compareId&&p!==current)||places.find(p=>p!==current)
function sparkline(arr,color='var(--orange)',height=90){
 if(!arr.length)return '<div class="sub">No samples in this selection.</div>'
 const lo=Math.min(...arr),hi=Math.max(...arr),span=hi-lo||1
 const xy=arr.map((v,i)=>[(i*600/Math.max(1,arr.length-1)).toFixed(1),(height-6-(v-lo)/span*(height-12)).toFixed(1)].join(',')).join(' ')
 return '<svg class="trace" preserveAspectRatio="none" viewBox="0 0 600 '+height+'" style="height:'+height+'px;color:'+color+'" aria-label="Range '+fmt(lo,4)+' to '+fmt(hi,4)+'"><polygon fill="currentColor" opacity=".09" points="0,'+height+' '+xy+' 600,'+height+'"/><polyline points="'+xy+'" fill="none" stroke="currentColor" stroke-width="1.65" vector-effect="non-scaling-stroke"/></svg>'
}
function syncOperations(){
 if(!$('heatGrid'))return
 remember()
 const all=places.map(p=>({p,list:rowsAt(p)})),points=all.flatMap(v=>v.list)
 const online=points.filter(r=>r.d).length
 html('opKpi',marker('Reporting',online+' / '+points.length,'Simulated joints')+['Warning','Critical','Offline'].map(s=>marker(s,points.filter(r=>r.s===s).length,'Current state')).join(''))
 const matches=all.filter(({p,list})=>fold([p.id,p.name,p.country,p.city].join(' ')).includes(fold(findSite))&&(scope==='All'||list.some(r=>r.s===scope)))
 const heat=$('heatGrid'),top=heat.scrollTop,left=heat.scrollLeft
 const rank={Critical:4,Warning:3,Offline:2,Pending:1,Normal:0}
 const severity=site=>Math.max(...site.list.map(r=>rank[r.s]??1))
 heat.innerHTML='<div class="heatRow heatHead"><b>'+matches.length+' bridges</b>'+nodes.map(n=>'<b>'+n.id+'</b>').join('')+'</div>'+matches.sort((a,b)=>severity(b)-severity(a)).map(({p,list})=>'<div class="heatRow"><div><b>'+p.name+'</b><small>'+p.city+'</small></div>'+list.map(({s,d,n})=>'<button class="heat '+tones[s]+'" aria-label="'+p.name+' '+n.id+' '+s+'" data-action="heat-'+p.index+'-'+n.id+'">'+s+'<small>'+(d?d.edges+' edges':'No data')+'</small></button>').join('')+'</div>').join('')
 heat.scrollTo(left,top)
 html('compared',[current,comparedSite()].map(p=>{
  const q=groups[p.index].fleet[device],r=q.rows.at(-1)
  const ok=!q.offline&&quality(r)==='Good'
  return '<div class="opInset"><h3>'+p.name+'</h3><small>'+device+' · '+(ok?'last '+Math.min(30,q.rows.length)+' vibration windows, auto scale':'unavailable')+'</small>'+(ok?sparkline(q.rows.slice(-30).map(x=>x.edges)):'')+pair('Latest edges',ok?r.edges:'—')+pair('Contact deviation',ok&&q.base?fmt(drift(r,q.base))+'%':'—')+pair('Local time',localTime(p))+'</div>'
 }).join(''))
}
const channels={tempC:['Temperature','°C'],humidity:['Humidity','%'],strainUE:['Strain','µε'],tiltDeg:['Inclination','°'],displacementMm:['Displacement','mm'],forceN:['Load cell','N'],batteryV:['Battery','V'],chargePct:['Charge','%'],rssiDbm:['Radio link','dBm']}
function liveExtras(){
 if(!last()||disconnected())return {}
 return demo()?sampleBurst(last(),current.index,device):last().aux||{}
}
function sourceLine(){return esc(mode==='DEMO'?'DEMO · '+current.name+' · '+device:mode+' · '+(mode==='REPLAY'?origin+' · ':'')+device)}
function lab(){
 if(loadedBurst&&loadedBurst.id!==key())loadedBurst=null
 return `<section class="op">
 ${intro('SIGNAL LAB',sourceLine(),'FFT uses uniformly sampled acceleration. The vibration switch supplies transition counts only.',button('burstSample','Example CSV')+button('burstFile','Import acceleration'))}
 <input hidden type="file" accept=".csv" id="burstInput">
 <div id="signalStats" class="indicators"></div>
 <div class="opLayout">
 ${card('Acceleration spectrum','<div id="spectrum"></div>',selectList('axis',['X axis','Y axis','Z axis'],['X axis','Y axis','Z axis'][axis],'Axis')+(loadedBurst?button('removeBurst','Clear import'):''))}
 ${card('Sensor channels','<div class="pairs" id="channels"></div>')}
 </div><div class="duo">
 ${card('Window quality','<div class="pairs" id="qualityBox"></div>')}
 ${card('Anomaly evidence','<div id="evidence"></div>',navButton('calibration','Baseline'))}
 </div>
 ${card('Trial classifier','<p>Upload calibrated, single-device readings CSVs labelled Reference or Adjusted. Use three independent trials per label with five or more windows in each. The model stays in this tab.</p><input id="trainFiles" hidden type="file" multiple accept=".csv"><div class="opActions">'+button('trialExample','Run example')+button('trialCSV','Training sample')+(mode==='REPLAY'?'':button('labelled','Labelled trials CSV'))+button('train','Train from files','primary')+'</div><div id="training"></div>')}
 </section>`
}
function syncLab(){
 if(!$('spectrum'))return
 const x=last(),a=liveExtras(),data=loadedBurst||a,diag=diagnostics(rows),r=data.xyz&&fft(data.xyz.map(t=>t[axis]),data.hz)
 const source=loadedBurst?'Imported CSV · '+esc(loadedBurst.name):demo()?'Synthetic burst':hardware()?'Receiver burst':'Unavailable'
 html('signalStats',marker('Dominant bin',r?.freq?fmt(r.freq,2)+' Hz':'—','DC removed')+marker('AC RMS',r?fmt(r.rms*1000,2)+' mg':'—','Selected axis')+marker('Sample rate',r?fmt(data.hz,1)+' Hz':'—','Acceleration only')+marker('Resolution',r?fmt(data.hz/data.xyz.length,3)+' Hz':'—','FFT bin spacing'))
 html('spectrum',r?'<p>'+source+' · '+data.xyz.length+' samples · Hann window</p>'+sparkline(r.bins,'var(--orange)',148)+'<div class="opHead"><small>0 Hz</small><small>Peak '+fmt(r.peak*1000,2)+' mg</small><small>'+fmt(data.hz/2)+' Hz</small></div><h3>Waveform · '+['X','Y','Z'][axis]+' axis</h3>'+sparkline(r.ac,'#159b9b',86)+'<small>'+fmt(1000*data.xyz.length/data.hz,0)+' ms · Mean removed. A spectral peak alone cannot identify loosening.</small>':'<p class="hint">No acceleration burst available. Import a timestamped file or connect a gateway that reports xyz and hz.</p>')
 html('channels','<p>'+ (demo()?'Simulated channels':hardware()?'Receiver values only':'Replay of standard windows')+'</p>'+Object.entries(channels).map(([k,[title,unit]])=>pair(title,a[k]==null?'—':fmt(a[k],2)+' '+unit)).join('')+(a.lat!=null?pair('GPS',fmt(a.lat,5)+', '+fmt(a.lon,5)):'')+'<small>Unavailable inputs are shown as —. CSV bursts affect the spectrum only.</small>')
 html('qualityBox',pair('Usable windows',diag.good+' / '+diag.count)+pair('Sequence gaps',diag.lost)+pair('Counter resets',diag.restarts)+pair('Mean sample coverage',fmt(diag.coverage)+'%')+pair('Signal variation',fmt(diag.sigma,2)+' ADC σ')+pair('Recent slope',fmt(diag.slope,2)+' ADC/min')+pair('Acquisition cycle',x&&rows.length>1&&x.seq===rows.at(-2).seq+1&&x.uptime>rows.at(-2).uptime?(x.uptime-rows.at(-2).uptime)+' ms':'—')+'<small>Last 135 windows or fewer. Slope describes recorded history.</small>')
 html('evidence',analysis().replace(/<div class="flex between">.*?<\/button><\/div>/,'')+'<small>Model distance is relative to synthetic training data. A sensor flag requires independent verification.</small>')
 html('training',trainedView())
}
function trainedView(){
 if(!trained)return ''
 const m=trained,[[tn,fp],[fn,tp]]=m.confusion
 const match=m.source===mode&&m.device===(demo()?locKey(current,device):device)
 const z=match&&!disconnected()?predict(m,rows):null
 return `<div class="opInset"><h3>${m.source==='DEMO'?'Synthetic example':'File-labelled hardware'} · ${esc(m.device)} · ${m.count} trials</h3>
 <p>Leave-one-trial-out validation · nearest centroid using relative pressure, switch edges and ADC spread.</p>
 <div class="indicators">${marker('Accuracy',fmt(100*(tn+tp)/m.count)+'%',(tn+tp)+' correct')+marker('False flags',fp,tn+fp+' reference trials')+marker('Missed changes',fn,tp+fn+' adjusted trials')+marker('Sensitivity',fmt(100*tp/(tp+fn))+'%','Adjusted trials')}</div>
 <p>${z?'Last five windows resemble '+(z.predicted?'Adjusted':'Reference')+' · distance margin '+fmt(z.margin*100)+'%. This margin is not a probability.':'Select the same source and device with five valid consecutive windows for comparison.'}</p>
 <small>These scores describe the submitted labels. They do not establish structural condition or future failure.</small>
 <div class="opActions">${button('modelExport','Save model & evaluation')}${button('modelClear','Clear')}</div></div>`
}
function syncReports(){
 const period=reportPeriod==='Day'?86400000:reportPeriod==='30 days'?2592000000:Infinity
 const series=rows.filter(x=>last().timeMs-x.timeMs<period),diag=diagnostics(series)
 const validRows=series.filter(x=>quality(x)==='Good'),avg=k=>validRows.length?validRows.reduce((s,x)=>s+x[k],0)/validRows.length:null
 const info=[['BoltGuard AI','Inspection summary'],['Source',sourceLine()],['Retained range',reportPeriod],['First UTC',series[0]?.time],['Last UTC',series.at(-1)?.time],['Recorded windows',series.length],['Usable windows',validRows.length],['Mean ADC',avg('adc')],['Mean edges',avg('edges')],['Recent ADC/min',diag.slope],['Scope','Experimental signals only. No structural safety rating.']]
 const columns=['time','seq','status','adc','lo','hi','baseline','edges','ms','n','trial','condition',...Object.keys(channels)]
 const body=series.map(x=>{const extras=demo()?sampleBurst(x,current.index,device,false):x.aux||{};return columns.map(k=>x[k]??extras[k]??'')})
 return {Summary:info,Readings:[columns,...body],Alerts:[['UTC','State','Reason','Acknowledged'],...events.filter(e=>series.length&&e.t>=series[0].timeMs&&e.t<=series.at(-1).timeMs).map(e=>[new Date(e.t).toISOString(),e.s,e.why,e.ack?'Yes':'No'])]}
}
function printPage(){
 const {Summary,Readings,Alerts}=syncReports()
 return '<section class="op" id="printReport">'+card('Inspection report', '<div class="pairs">'+Summary.slice(1,-1).map(([k,v])=>pair(k,Number.isFinite(v)?fmt(v,Number.isInteger(v)?0:2):esc(v??'—'))).join('')+'</div><h3>Contact pressure · ADC</h3>'+sparkline(Readings.slice(1).map(r=>r[3]))+'<h3>Vibration · edges per window</h3>'+sparkline(Readings.slice(1).map(r=>r[7]),'#149b99')+'<p>'+ (Alerts.length-1)+' alerts in selected interval. Reports use retained readings only. The period ends at the most recent reading.</p><small>Experimental measurements and simulations. No assessment of bridge safety.</small>',selectList('reportRange',['Session','Day','30 days'],reportPeriod,'Reporting period')+button('sheet','Excel workbook')+button('print','Print / PDF','primary'))+'</section>'
}
function caseState(e){
 const ticket=ticketBook[e.id]
 if(!ticket)return e.ack?'Acknowledged':'Open'
 if(ticket.state!=='Resolved'&&ticket.due&&ticket.due<new Date().toISOString().slice(0,10))return 'Overdue'
 return ticket.state
}
function editCase(e){
 const ticket=ticketBook[e.id]||{}
 dialog('Manage incident','<small>'+esc(e.why)+' · '+esc(e.device)+' · '+date(e.t)+'</small><form class="opForm" id="editCase"><label>Owner<input name="owner" required maxlength="60" value="'+esc(ticket.owner||'')+'"></label><label>Due date<input type="date" required name="due" value="'+esc(ticket.due||'')+'"></label><label>Status'+selectList('caseState',['Assigned','In review','Escalated','Resolved'],ticket.state||'Assigned','Status')+'</label><label>Work note<input name="note" maxlength="160" required value="'+esc(ticket.note||'')+'"></label><button class="primary">Save incident</button></form><small>Stored in this browser. Resolution leaves sensor values unchanged.</small>')
 $('editCase').onsubmit=ev=>{
  ev.preventDefault()
  const item={...Object.fromEntries(new FormData(ev.target)),state:$('caseState').value,time:Date.now()}
  ticketBook[e.id]=item
  save('tickets',ticketBook);e.ack=true
  if(mode!=='REPLAY')save(keyFor(places[e.place??0],e.device)+'events',demo()?groups[e.place??0].fleet[e.device].events:events)
  modal.close();render()
 }
}
const formField=(label,key,type='text',value='',attrs='')=>'<label>'+label+'<input name="'+key+'" type="'+type+'" required value="'+esc(value)+'" '+attrs+'></label>'
const form=(id,body,submit)=>'<form class="opForm" id="'+id+'">'+body+'<button class="primary">'+submit+'</button></form>'
const roleLabel={viewer:'Viewer',engineer:'Engineer',admin:'Administrator'}
function team(){
 const copy='The public dashboard is a simulation. Run Start-Windows.bat and open Team on the private receiver to sign in. Use python -m backend.operations there to create the first administrator.'
 const permissions=card('Receiver roles','<div class="pairs">'+pair('Viewer','Read equipment and signals')+pair('Engineer','Register devices and manage incidents')+pair('Administrator','Create accounts and review the audit log')+'</div>')
 if(!localReceiver)return '<section class="op">'+intro('LOCAL ACCESS','Private bench operations',copy,navButton('device','UNO Q setup'))+permissions+'</section>'
 if(!account)return '<section class="op"><div class="duo">'+card('Receiver sign-in',form('login',formField('Username','name','text','','autocomplete="username"')+formField('Password','password','password','','autocomplete="current-password"'),'Sign in')+'<p>Initial setup on the receiver computer</p><code>python -m backend.operations</code>')+permissions+'</div></section>'
 const {assets=[],incidents=[],journal=[],users=[]}=teamData||{}
 const edit=account.role!=='viewer'
 return '<section class="op">'+intro(roleLabel[account.role],esc(account.name),'Private receiver · equipment and incidents are shared through local SQLite.',button('teamSync','Refresh')+button('logout','Sign out'))+
 card('Registered devices',assets.map((a,i)=>'<div class="assetLine"><div><b>'+esc(a.device)+' · '+esc(a.bridge)+' · '+esc(a.joint)+'</b><small>'+esc(a.gateway)+' · '+esc(a.owner)+' · next inspection '+esc(a.inspection)+'</small></div><span>'+(!a.last?'No data':stale(a.last)?'Offline':'Recent window')+'</span>'+button('watch'+i,'Monitor')+(edit?button('registry'+i,'Edit'):'')+'</div>').join('')||'<p>No equipment registered.</p>',edit?button('registry','Register device','primary'):'')+
 card('Receiver incidents',incidents.map((r,i)=>'<div class="assetLine"><div><b>#'+r.id+' · '+esc(r.device)+' · '+esc(r.kind)+'</b><small>'+date(r.opened)+' · '+esc(r.owner)+' · '+esc(r.note)+'</small></div>'+esc(r.state)+(edit&&r.state!=='Resolved'?button('handle'+i,'Update'):'')+'</div>').join('')||'<p>No receiver incidents.</p>')+
 (account.role==='admin'?'<div class="duo">'+card('Accounts',users.map(u=>pair(esc(u.name),roleLabel[u.role])).join(''),button('newUser','Create account'))+card('Recent actions','<div class="opScroll">'+journal.map(a=>'<p>'+esc(a.actor)+' · '+esc(a.action)+'<br><small>'+date(a.t)+'</small></p>').join('')+'</div>')+'</div>':'')+'</section>'
}
async function teamCall(action,data={}){
 if(!localReceiver)throw Error('Open the private receiver.')
 const r=await fetch('/api/team/'+action,{method:'POST',headers:{'Content-Type':'application/json',...(account?{Authorization:'Bearer '+account.token}:{})},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)})
 if(r.status===404||!r.headers.get('Content-Type')?.includes('json'))throw Error('Start the private Python receiver first.')
 const v=await r.json()
 if(!r.ok){
  if(r.status===401&&account){logoutLocal();modal.close();render()}
  throw Error(v.error||'Receiver unavailable')
 }
 return v
}
function logoutLocal(){
 benchSession=null
 account=null;teamData=null;trained=null;loadedBurst=null;exportRows=[]
 if(modal.open)modal.close()
 if(hardware()){reader='';mode='DEMO';device='J-03';location.hash='team';reset()}
}
async function refreshTeam(){
 const who=account
 const result=await teamCall('team')
 if(who!==account)return
 teamData=result
 if(page==='Team')render()
}
function teamForm(id){
 $(id).onsubmit=async ev=>{
  ev.preventDefault()
  try{
   const v=await teamCall(id,Object.fromEntries(new FormData(ev.target)))
   if(id==='login'){
    account=v
    setTimeout(()=>{if(account===v){logoutLocal();render();toast('Session ended. Sign in again.')}},3600000)
   }
   modal.close();await refreshTeam()
  }catch(err){if(modal.open&&$('opError'))$('opError').textContent=err.message;else toast(err.message)}
 }
}
async function handleOps(a){
 try{
  if(a==='response'){responseVisible=!responseVisible;render()}
  if(a==='fullscreen'){
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
  }
  if(/^heat-/.test(a)){const [,i,j]=a.match(/^heat-(\d+)-(J-0[1-6])$/);switchSite(places[+i],j)}
  if(a==='burstFile')$('burstInput').click()
  if(a==='removeBurst'){loadedBurst=null;render()}
  if(a==='burstSample'){
   const d=sampleBurst({seq:1,edges:4},0,'J-03')
   download(['time_ms,x_g,y_g,z_g',...d.xyz.map((v,i)=>[1000*i/d.hz,...v].join(','))].join('\r\n'),'synthetic-acceleration.csv')
  }
  if(a==='trialExample'){trained=train([exampleTrials()]);syncLab()}
  if(a==='labelled'){
   const out=rows.filter(r=>['Reference','Adjusted'].includes(r.condition)&&quality(r)==='Good'&&r.baseline)
   if(!out.length)return toast('Use History to label upcoming windows after calibration.')
   const ready=demo()?out.map(r=>({...r,device:locKey(current,r.device)})):out
   download(csv(ready),'labelled-trials.csv')
  }
  if(a==='trialCSV')download(exampleTrials(),'synthetic-trials.csv')
  if(a==='train')$('trainFiles').click()
  if(a==='modelClear'){trained=null;syncLab()}
  if(a==='modelExport')download(JSON.stringify(trained,null,2),'trial-model.json','application/json')
  if(a==='sheet')download(workbook(syncReports()),'inspection.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  if(a==='print')window.print()
  if(/^ticket\d+$/.test(a))editCase(allEvents()[+a.slice(6)])
  if(a==='logout'){try{await teamCall('logout')}finally{logoutLocal();render()}}
  if(a==='teamSync')await refreshTeam()
  if(a==='newUser'){
   dialog('Create account',form('users',formField('Username','name','text','','maxlength="32"')+formField('Password','password','password','','minlength="12" autocomplete="new-password"')+'<label>Role<select name="role"><option>viewer</option><option>engineer</option><option>admin</option></select></label>','Save account')+'<small id="opError"></small>')
   teamForm('users')
  }
  if(/^registry\d*$/.test(a)){
   const asset=teamData.assets[a.slice(8)]||{}
   const fields=[['Device ID','device','text','uno-q-01'],['Bridge or fixture','bridge','text','Bench'],['Joint','joint','text','J-03'],['Gateway','gateway','text','UNO Q'],['Assigned engineer','owner','text',account.name],['Installation','installed','date'],['Next inspection','inspection','date'],['Baseline ADC (0 disables deviation)','baseline','number',0],['Deviation %','deviation','number',8],['Switch threshold','edges','number',8]]
   dialog('Equipment record',form('asset',fields.map(([l,k,t,v])=>formField(l,k,t,asset[k]??v,t==='number'?'step="any"':k==='device'&&asset.device?'readonly':'')).join(''),'Save equipment')+'<small id="opError"></small><small>Saving an existing ID updates its settings. Receiver thresholds are independent of this browser.</small>');teamForm('asset')
  }
  if(/^handle\d+$/.test(a)){
   const item=teamData.incidents[+a.slice(6)]
   dialog('Incident #'+item.id,form('incident',formField('Assigned engineer','owner','text',item.owner)+formField('Work note','note')+'<input type="hidden" name="id" value="'+item.id+'"><label>Status<select name="state"><option>Assigned</option><option>In review</option><option>Escalated</option><option>Resolved</option></select></label>','Update incident')+'<small id="opError"></small>');teamForm('incident')
  }
  if(/^watch\d+$/.test(a)){
   const rec=teamData.assets[+a.slice(5)]
   reader=account.token;mode='HARDWARE';device=rec.device
   if(rec.baseline)save(key()+'base',rec.baseline)
   location.hash='lab';reset()
  }
 }catch(err){toast(err.message)}
}
function bindOps(){
 if($('heatGrid')){
  $('heatFilter').onchange=e=>{scope=e.target.value;syncOperations()}
  $('findSite').oninput=e=>{findSite=e.target.value;syncOperations()}
  $('compSite').onchange=e=>{compareId=places.find(p=>p.name===e.target.value).id;syncOperations()}
  syncOperations()
 }
 if($('spectrum')){
  $('axis').onchange=e=>{axis=e.target.selectedIndex;syncLab()}
  $('burstInput').onchange=async e=>{
   const f=e.target.files[0];if(!f)return
   try{if(f.size>700000)throw Error('File too large');const id=key(),v=parseBurst(await f.text());if(page==='Lab'&&id===key()){loadedBurst={...v,id,name:f.name};render()}}catch(err){toast(err.message)}
  }
  $('trainFiles').onchange=async e=>{
   const list=[...e.target.files];if(!list.length)return
   try{if(list.reduce((s,f)=>s+f.size,0)>5000000)throw Error('Choose up to 5 MB in total.');trained=train(await Promise.all(list.map(f=>f.text())));syncLab()}catch(err){toast(err.message)}
  }
  syncLab()
 }
 if($('reportRange'))$('reportRange').onchange=e=>{reportPeriod=e.target.value;render()}
 if($('login'))teamForm('login')
}

function reportPage(){return '<section class="card stack"><h2>Reports · '+esc(device)+'</h2><p class="sub">Export a snapshot of this session. Times in the readings file are in UTC. Data stays in your browser.</p>'+pair('Source',mode)+pair('Windows',rows.length)+pair('Alerts at this joint',events.length)+'<div class="pair">'+button('exportData','Readings and summary','primary')+(demo()?button('snapshot','All joints CSV'):'')+button('replay','Replay CSV')+'</div></section>'}
function guide(){return `<div class="op"><div class="opHero"><div><small>PROJECT BRIEF</small><h2>From a signal to an inspection</h2></div><a class="opLink" href="presentation.html">Open presentation →</a></div></div><div class="bottom"><div class="card stack guide"><h2>From a bridge span to a bolt</h2>${demo()?jointArt('guideArt'):'<img src="connection.webp" alt="Example lab gusset">'}<p>Use Locations to explore major bridges, local crossings and virtual labs. Each scene uses six simulated observation points on a normalized model. Choose a joint to see its modelled connection. Dimensions, materials and surroundings are illustrative.</p><p>Start a crossing test. Rings show proximity to the moving load. The selected connection moves on an exaggerated scale. The illustration does not measure displacement or stress.</p>${button('overview','Open overview')}</div>
 <div class="card stack guide"><h2>What the prototype measures</h2><p>Arduino UNO Q samples an FSR402 divider and an SW-420 switch on an unloaded laboratory fixture. A five-second window records the mean ADC count and qualified switch transitions.</p><p>The alert rules compare each window with its own reference. The separate nearest-neighbor model uses synthetic training examples. Neither method can diagnose a loose bolt, rate a bridge or confirm safety.</p><p>Daylight, monsoon and night change the view only. The pictured sensor and steelwork are concept illustrations. There are no live bridge installations in this demo.</p><a class="link" href="setup.html" target="_blank">UNO Q setup guide</a><a class="link" href="https://www.fhwa.dot.gov/publications/research/infrastructure/structures/bridge/14063/index.cfm" target="_blank" rel="noopener">FHWA gusset plate background</a></div></div>`}
function ask(){
 const x=last(),v=model&&x&&base&&!disconnected()?distance(x,base,model):null
 let worst=demo()?summary().filter(n=>!n.off).sort((a,b)=>b.edges-a.edges)[0]:null
 dialog('Ask AI · '+(demo()?current.id+' · ':'')+esc(device),'<small>'+mode+' · Local analysis with a synthetic k-NN model and fixed explanations</small><div class="hint" id="answer"></div><div class="stack">'+['Explain this joint','Where is vibration highest?','What does the model see?','How do I test the span?'].map((s,i)=>button('answer'+i,s)).join('')+'</div><small>For demonstration only. No real bridge or structural diagnosis.</small>')
 const responses=[!x||disconnected()?'No current sample. Restore the connection before comparing readings.':quality(x)!=='Good'?'Review the signal quality before comparing readings.':!base?'Capture a baseline from five stable windows first.':device+' · '+(state.why||'Pending')+'. Pressure is '+pct(drift(x,base))+' from baseline and the switch counted '+x.edges+' edges in '+(x.ms/1000).toFixed(1)+' s. '+(x.edges>=cfg.vib?'Compare with a quiet window after the simulated load passes.':'The warning threshold is '+cfg.vib+' edges.'),
 worst?worst.id+' at '+position(current,worst)+' m has the highest recent count, '+worst.edges+' edges. A switch count does not measure acceleration.':'A comparison requires the demo network with active stations.',
 v==null?'The model requires a reference and a valid current reading.':'Mean distance to five synthetic neighbors is '+v.toFixed(2)+'. The illustrative cutoff is '+model.threshold.toFixed(2)+'. This pattern looks '+(v>model.threshold?'unusual':'typical')+' relative to the training examples.',
 'In Demo mode, select a bridge marker, choose the traffic level and start a crossing test. Follow the rings along the lower chord for 21 seconds. Compare the resulting relative response bars.']
 $('answer').textContent=responses[0]
 modal.querySelectorAll('[data-action^=answer]').forEach((b,i)=>b.onclick=()=>$('answer').textContent=responses[i])
}
function bridgeAction(a){
 if(a.startsWith('pick'))changeNode(a.slice(4))
 if(a.startsWith('goJ-'))changeNode(a.slice(2),true)
 if(a==='overview'||a==='bench')location.hash=a
 if(a==='ask'&&demo()&&page==='Study'){dialog('How this model works',$('valuesStudy').innerHTML);return}
 if(a==='ask'){if(page==='Locations'&&demo())switchSite(selectedPlace,'J-03',false);ask()}
 if(a==='viewMode')changeView(current,weather)
 locationActions(a)
 if(a==='zoom'){large=!large;$('spanPanel').classList.toggle('zoomed',large);const b=$('spanPanel').querySelector('[data-action=zoom]');b.title=large?'Exit expanded view':'Expand bridge';b.setAttribute('aria-label',b.title)}
 if(a==='cross')toggleTest()
 if(a==='passCSV'){
  download(['source,location,station,position_m,relative_peak,status',...nodes.map((n,i)=>['DEMO',current.id,n.id,position(current,n),results[i]?.toFixed(3)??'',results[i]===null?'Offline':'Recorded'].join(','))].join('\r\n'),'BoltGuard-crossing.csv')
 }
 if(a==='again'){results=null;modal.close();toggleTest()}
 if(demo()&&(a==='photo'||a==='probe'))inspectJoint()
 if(demo()&&a.startsWith('inspectNode')){
  changeNode(a.slice(11))
  inspectJoint()
  modal.querySelector('.jointTabs .primary').focus({preventScroll:true})
 }
 if(a==='examine'){modal.close();location.hash='study'}
 if(a==='openbench'){modal.close();location.hash='bench'}
 if(a==='exportData'&&rows.length)$('export').click()
 if(a==='snapshot'){
  const data=summary()
  download(['source,location,device,position_m,time,status,adc,edges,reference,scenario',...data.map(n=>['DEMO',current.id,n.id,position(current,n),fleet[n.id].rows.at(-1).time,n.s,n.off?'':n.adc,n.off?'':n.edges,n.baseline||'',fleet[n.id].scenario].join(','))].join('\r\n'),'network.csv')
 }
}

function header(){
 document.body.classList.toggle('onSafety',page==='Safety')
 $('filmLaunch').hidden=page!=='Study'||!demo()
 document.body.classList.toggle('onTrials',page==='Trials')
 document.body.classList.toggle('onStudy',page==='Study'&&demo())
 $('blind').hidden=page!=='Study'||!demo()
 siteBar()
 renderSide()
 document.querySelector('h1').textContent=page==='Overview'?(demo()?'Bridge overview':'Joint overview'):labels[page]
 html('source',icon('demo')+(mode==='DEMO'?'Demo mode':hardware()?(disconnected()?'Hardware offline':'Live hardware'):'Replay')+icon('down'))
 const d=$('deviceWrap'),s=$('scenarioWrap')
 d.className=s.className='control'
 const span=demo()&&['Overview','Locations','Network'].includes(page)
 d.innerHTML=demo()?control('joint',nodes.map(n=>n.id),device,'Joint'):icon('joint')+esc(device)
 d.onchange=e=>changeNode(e.target.value)
 d.hidden=span||['Locations','Operations','Team'].includes(page)
 s.hidden=!demo()||['Locations','Operations','Team'].includes(page)
 s.innerHTML=!demo()?'':span?control(current.load==='road'?'truck':'pulse',profile,traffic,'Traffic level'):control('pulse',scenarios,scenario,'Demo scenario')
 s.onchange=e=>{if(span){traffic=e.target.value;header()}else applyScenario(e.target.value)}
 $('fresh').hidden=span
  $('pause').hidden=hardware();$('pause').disabled=false
 html('pause',icon(paused?'play':'pause'));$('pause').title=paused?'Resume stream':'Pause stream';$('pause').setAttribute('aria-label',$('pause').title)
 $('export').disabled=!rows.length&&page!=='Locations';html('export',icon('out')+(page==='Study'&&demo()?'Study CSV':page==='Locations'&&demo()?'Export sites':'Export report'))
 if(page==='Trials')html('export',icon('out')+'Trial workbook')
 html('bell',icon('Alerts'));$('bell').classList.toggle('mark',allEvents().some(x=>!x.ack))
 fresh()
}
function fresh(){
 tickClocks()
 const today=new Date()
 html('date',today.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'Asia/Kolkata'})+'<br><b>'+today.toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata'})+' IST</b>')

 const t=last()?.timeMs,age=t?Math.max(0,Math.floor((Date.now()-t)/1000)):0
 let note=offline||disconnected()||(paused?(mode==='REPLAY'&&index===replay.length?'Replay complete':'Paused'):mode==='DEMO'?'Simulated stream':hardware()?'Live hardware':'Replay · '+origin)
 html('fresh','<i class="dot '+(!paused&&!disconnected()?'running':'')+'"></i>'+esc(note)+' &nbsp;·&nbsp; '+(mode==='REPLAY'?index+' / '+replay.length+' windows':t?'Updated '+(age?age+'s ago':'just now'):'No readings'))
}
function metric(label,k,cls,value,detail,color=''){return '<article class="card metric"><div class="flex label"><span class="symbol '+cls+'">'+icon(k)+'</span>'+label+'</div><div class="value" style="color:'+color+'">'+value+'</div><small>'+detail+'</small></article>'}
const pct=v=>(v>0?'+':'')+v.toFixed(1)+'%'
function metrics(){
 const x=last(),s=status(),ok=x&&!disconnected()&&quality(x)==='Good',v=ok?drift(x,base):null
 return metric('Joint status','shield',tones[s],s,disconnected()?'Signal unavailable':state.why||(base?'Waiting for data':'Baseline required'),({Normal:'var(--good)',Critical:'#e23e47',Warning:'var(--orange)'})[s])+
 metric('FSR pressure','sensor','orange',ok?x.adc+' <small>ADC</small>':'—',v===null?'No comparison':pct(v)+' vs baseline')+
 metric('Vibration','vib','blue',ok?x.edges+' <small>edges</small>':'—',ok?(x.edges*1000/x.ms).toFixed(2)+' transitions/s':'No current rate')+
 metric('Sample window','clock','',x&&!disconnected()?(x.ms/1000).toFixed(1)+' <small>sec</small>':'—',x&&!disconnected()?x.n+' samples · '+quality(x):'No current window')
}
function stage(){return `<article class="card stage" id="stage"><div class="head flex between"><h2 class="flex">${icon('cube')}Joint assembly</h2>${btn('expand','full','Expand assembly')}</div>
<div class="turn" id="turn" tabindex="0" aria-label="Rotate joint with arrow keys or drag"><img id="metal" alt="Exploded steel joint, SW-420 module and offset FSR402 contact disk">
<button class="pin" id="sw" style="--p:#5194ff" data-action="sw"><span>SW-420</span><i></i></button>
<button class="pin r" id="fsr" style="--p:#ff681f" data-action="fsr"><span>FSR402</span><i></i></button></div>
<div class="flex between stageFoot"><div class="flex">${button('assembled','Assembled')}${button('exploded','Exploded')}</div><small>${icon('drag')}Drag to rotate</small><div class="flex">${btn('left','back','Rotate left')}${btn('right','turn','Rotate right')}</div></div></article>`}
function rotate(){
 if(!$('metal'))return
 angle=(angle%12+12)%12
 $('metal').src='parts/'+open+'-'+angle+'.webp'
 $('metal').alt=(open?'Exploded':'Assembled')+' steel joint, SW-420 module and offset FSR402 contact disk'
 for(const a of ['assembled','exploded'])document.querySelector('[data-action='+a+']').classList.toggle('on',a===(open?'exploded':'assembled'))
 const {width:w,height:h}=$('turn').getBoundingClientRect(),u=Math.min(w*.99,h*1.05)/6.55,A=(29+angle*30)*Math.PI/180
 for(const [id,x,z] of [['sw',-1.16,.83+open*.36],['fsr',1.58,.03]]){
 const t=$(id),right=x*Math.cos(A)>0
 t.classList.toggle('r',right)
 const a=w/2+u*x*Math.cos(A),b=h/2-u*((z+.105)*.909-x*Math.sin(A)*.418)
 const wid=Math.min(84,Math.max(10,(right?w-a:a)-t.firstChild.offsetWidth-8))
 t.lastChild.style.width=wid+'px'
 t.style.left=Math.max(6,Math.min(w-t.offsetWidth-6,right?a:a-t.offsetWidth))+'px'
 t.style.top=(b-t.offsetHeight/2)+'px'
 }}
function bindStage(){
 const t=$('turn');let start
 stageObserver=new ResizeObserver(()=>rotate());stageObserver.observe(t)
 t.onpointerdown=e=>{if(e.target.closest('button'))return;start={x:e.clientX,i:angle};t.setPointerCapture(e.pointerId)}
 t.onpointermove=e=>{if(start){angle=start.i+Math.round((e.clientX-start.x)/28);rotate()}}
 t.onpointerup=t.onpointercancel=()=>start=null
 t.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){angle+=e.key==='ArrowLeft'?-1:1;rotate()}}
 rotate()
}
const trace=(k,title,other,color)=>`<div class="trace"><div class="flex between"><h3 class="flex"><i class="dot" style="color:${color}"></i>${title}</h3><small>${other}</small></div><div class="chart"><canvas id="${k}" aria-label="${title}"></canvas><span class="tip" hidden></span></div></div>`
function trends(){return `<article class="card trends"><div class="flex between"><h2>Sensor trends <small>· ${esc(device)}</small></h2><div class="tabs">${[1,5,15].map(n=>button('range'+n,n+' min',range===n?'on':'')).join('')}</div></div>${trace('adc','Pressure (ADC)',base?'<span class="dash"></span>Baseline '+base:'No baseline','#ff681f')}${trace('edges','Vibration (edges)','Per window','var(--blue)')}</article>`}
function draw(){
 if(!$('adc'))return
 const data=rows.filter(x=>x.timeMs>=last().timeMs-range*60000&&quality(x)==='Good')
 for(const k of ['adc','edges'])chart($(k),data,k,base,cfg.warn)
}
function analysis(){
 const s=status(),x=last(),score=s!=='Pending'&&x&&model&&!disconnected()?distance(x,base,model):null
 let text=s==='Offline'?'No fresh readings. Check the connection before interpreting the graph.':s==='Pending'?(base?'Waiting for a new window under the current settings.':'Capture a reference from five stable windows in Calibration.'):s==='Invalid'?'Check the analog input and sampling cadence. This window is excluded.':
 'Pressure is '+Math.abs(drift(x,base)).toFixed(1)+'% '+(x.adc>=base?'above':'below')+' baseline with '+x.edges+' vibration transitions. '+(state.pending?'Waiting for '+cfg.hold+' consecutive windows.':s==='Normal'?'Neither signal has a sustained excursion.':'Review the sensor mount and trial conditions.')
 return `<div class="flex between"><h2 class="flex">${icon('spark')}Anomaly analysis</h2>${button('analysis','Details','link')}</div><div class="analysis"><b>${esc(disconnected()?'Monitoring interrupted':state.why||'Data insufficient')}</b><p>${text}</p><small>${score==null?'Model unavailable':'Synthetic k-NN · '+(score>model.threshold?'Unusual pattern':'Typical pattern')+' · Distance '+score.toFixed(2)}</small></div>`
}
const date=t=>new Date(t).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})
function recent(){return '<div class="flex between"><h2>Recent windows</h2><a class="link" href="#history">View history</a></div><div class="list">'+(rows.slice(-3).reverse().map(x=>'<div class="flex between"><small>'+time(x.time)+'</small><b>'+x.adc+' ADC</b><span>'+x.edges+' edges</span>'+chip(x.status)+'</div>').join('')||'<p>Waiting for the first window.</p>')+'</div>'}
function history(){
 const data=rows.filter(x=>filter==='All'||x.status===filter).reverse()
 return '<section class="card stack"><div class="pair between"><h2>Recorded windows · '+data.length+'</h2><div class="pair">'+button('trial','Label next trial')+filterControl(['All','Normal','Warning','Critical','Invalid','Pending'])+'</div></div><p class="sub">The selected demo joint retains up to 720 windows. Background sites retain at least the latest 135 once collected. Other modes retain up to 5,000. Export to keep a copy. Times use this browser’s time zone.</p><div class="scroll"><table><thead><tr>'+['Time','Device','Source','Trial','Condition','ADC','Min–max','Edges','Edges/s','ms','Samples','Reference','Status'].map(k=>'<th>'+k+'</th>').join('')+'</tr></thead><tbody>'+data.slice(0,500).map(x=>'<tr>'+[date(x.time),device,mode,x.trial,x.condition,x.adc,x.lo+'–'+x.hi,x.edges,(x.edges*1000/x.ms).toFixed(2),x.ms,x.n,x.baseline||'—'].map(k=>'<td>'+esc(k)+'</td>').join('')+'<td>'+chip(x.status)+'</td></tr>').join('')+'</tbody></table>'+(data.length?'':'<p>No matching windows</p>')+'</div><small>Table capped at 500 rows. CSV includes all matching records.</small></section>'
}
const filterControl=xs=>'<label class="control">'+control('Calibration',xs,filter,'Filter')+'</label>'
function alerts(){
 const feed=allEvents();const list=feed.filter(x=>filter==='All'||(x.ack?'Acknowledged':'Open')===filter)
 return '<section class="card stack"><div class="pair between"><h2>Alert log · '+list.length+'</h2><div class="pair">'+button('notify',notify?'Disable notifications':'Enable notifications')+filterControl(['All','Open','Acknowledged'])+'</div></div><p class="sub">In-app alerts stay available here. Browser notifications require permission and an open dashboard. Acknowledging a record leaves the sensor state unchanged.</p><div class="list">'+(list.map(x=>'<div class="flex between alertItem">'+chip(x.s)+' <b>'+esc(x.why)+'</b><small>'+esc(x.source)+' · '+(demo()?places[x.place??0].name+' · ':'')+esc(x.device)+' · '+date(x.t)+'</small>'+(demo()?button('inspectEvent'+feed.indexOf(x),'Inspect','link'):'')+(x.ack?'<small>Acknowledged</small>':button('ack'+feed.indexOf(x),'Acknowledge'))+button('ticket'+feed.indexOf(x),ticketBook[x.id]?caseState(x):'Assign','link')+(ticketBook[x.id]?'<small>'+esc(ticketBook[x.id].owner)+' · '+esc(ticketBook[x.id].due)+'</small>':'')+'</div>').join('')||'<p class="hint">No matching alerts. In demo mode choose Baseline drift to generate a warning.</p>')+'</div></section>'
}
function calibration(){
 return `<div class="bottom"><article class="card stack"><h2>Reference capture · ${esc(device)}</h2><p>Use a stable bench condition. The last five valid windows must span no more than 6% of their mean.</p>
 <div id="capture" class="list">${capture()}</div><div class="pair">${button('set','Capture baseline','primary')}${button('clear','Clear baseline')}</div><p class="sub">Saved per source and device in this browser. Changes apply to the next reading. For replay, settings apply to this session only.</p></article>
 <form id="limits" class="card stack"><h2>Pattern alert settings</h2><p class="sub">Illustrative thresholds only. Choose thresholds for your bench trials. Recovery requires readings below 80% of the entry threshold.</p>${Object.entries({warn:'Warning deviation (%)',critical:'Critical deviation (%)',vib:'Warning transitions / window',high:'Critical transitions / window',hold:'Consecutive windows'}).map(([k,v])=>'<label>'+v+'<input required type="number" min="1" max="'+(k==='hold'?8:k==='vib'||k==='high'?50:100)+'" name="'+k+'" value="'+cfg[k]+'"></label>').join('')}<div class="pair"><button class="primary">Save settings</button><button type="button" data-action="defaults">Use defaults</button></div><p id="limitError" class="error"></p></form></div>`
}
function reference(){
 const a=rows.slice(-5)
 if(hardware()&&a.some((x,i)=>i>0&&(x.timeMs-a[i-1].timeMs>16000||x.seq!==a[i-1].seq+1)))return null
 return baseline(a)
}
function capture(){return pair('Current baseline',base?base+' ADC':'Data insufficient')+pair('Five-window mean',reference()&&!disconnected()?reference()+' ADC':'Unavailable')+pair('Reference band',base?Math.round(base*(1-cfg.warn/100))+' – '+Math.round(base*(1+cfg.warn/100))+' ADC':'—')}
function devicePage(){
 const local=['localhost','127.0.0.1'].includes(location.hostname)
 return `<div class="bottom"><article class="card stack"><h2>Data source</h2><a href="#trials" class="link">Inspect signals and compare bench trials ↗</a><div class="list" id="health">${health()}</div>
 <div class="pair">${button('demo','Start demo')}${button('replay','Load replay')}${hardware()?button('disconnect','Disconnect'):''}</div>
 <p class="sub">The public demo runs locally in your browser. Your imported files stay on this device.</p></article>
 <article class="card stack"><h2 class="flex">${icon('Device')}Arduino UNO Q</h2><p>Run the receiver and bridge on the board’s Linux side. Open its dashboard through a localhost tunnel and enter your reader key there.</p>
 ${local?`<form id="connect" class="stack"><label>Device ID<input name="device" value="uno-q-01" required pattern="[a-zA-Z0-9][a-zA-Z0-9_]{0,20}(-[a-zA-Z0-9_]+)*" maxlength="32"></label><label>Reader key<input name="reader" type="password" required minlength="32" autocomplete="off"></label><button class="primary">Connect receiver</button></form>`:'<div class="hint">Hardware streaming is available in the local edition only. This public site cannot receive private device telemetry.</div>'}
 <p class="sub"><a href="setup.html" target="_blank" class="link">Open setup instructions</a></p></article></div>`
}
function health(){return pair('Source',mode==='REPLAY'?'REPLAY · '+esc(origin):mode)+pair('Joint / device',esc(device))+pair('Connection',esc(disconnected()|| (paused?'Paused':hardware()?'Receiving':'Browser only')))+pair('Last sample',last()?date(last().time):'—')+pair('Window quality',last()&&!disconnected()?quality(last()):'Unavailable')+pair('Session windows',rows.length)}
function single(){return '<section id="metrics" class="metrics">'+metrics()+'</section><section id="instruments">'+instruments()+'</section><section class="grid">'+stage()+trends()+'</section><div class="bottom"><article id="analysis" class="card">'+analysis()+'</article><article class="card" id="recent">'+recent()+'</article></div>'}
function generic(){return {Safety:safetyPage,Trials:()=>trialPage(stage()),Study:()=>demo()?studyMarkup(current,device,jointArt()):'<section class="card stack"><h2>Load study</h2><p>The numerical experiment runs in demo mode. Export your readings before switching sources.</p>'+button('demo','Start demo')+'</section>',Operations:operations,Lab:lab,Team:team,Locations:atlasView,Components:components,Alerts:alerts,Calibration:calibration,Device:devicePage,History:history,Reports:()=>printPage()+reportPage(),Guide:guide,Bench:single,Overview:single,Trends:()=>'<div class="metrics" id="metrics">'+metrics()+'</div><div class="trendPage">'+trends()+'</div><article class="card" id="analysis">'+analysis()+'</article>',Network:()=>'<section class="card stack"><h2>Demo network</h2><p>Bridge comparisons use synthetic data only. Export current readings before switching to the six-joint network.</p>'+button('demo','Start demo')+'</section>'}[page]()}
function render(){
 if(closeFilm){closeFilm();closeFilm=null}
 stageObserver?.disconnect();stageObserver=null
 benchSession=null
 if(closeStudy){closeStudy();closeStudy=null}
 header()
 html('page',demo()&&['Overview','Network'].includes(page)?overview():generic())
 if(page==='Safety')closeFilm=bindSafety()
 if($('frameView'))closeStudy=bindStudy(current,device,download,dialog,changeNode,places,switchSite,toast)
 if($('stage'))bindStage()
 if(page==='Trials')benchSession=bindTrials(()=>({hardware:hardware(),fresh:hardware()&&!disconnected()&&!!last(),rows}),download,toast)
 if($('land')){
  fillSpan()
  if(current.index>0&&!['GGB','BWS','NYC','SYD'].includes(current.id)){
   const tile=connection(current,station(device)).tile
   const valley=$('land').querySelector('.valley')
   valley.style.backgroundImage='url(joints/places.webp)'
   valley.style.backgroundSize='420% 420%'
   valley.style.backgroundPosition=[tile%4,Math.floor(tile/4)].map(i=>(i*105+2.5)/3.2+'%').join(' ')
  }
  mountScene(current,weather)
 }
 paintArt()
 if(page==='Locations')bindAtlas()
 if(page==='Components'){bindChecklist();$('budget').oninput=budgetUpdate;budgetUpdate()}
 bindOps()
 tickClocks()
 draw()
 if($('limits'))$('limits').onsubmit=e=>{e.preventDefault()
 const v=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,Number(v)]))
 if(v.warn>=v.critical||v.vib>=v.high){$('limitError').textContent='Critical values must be higher than warning values.';return}
 apply(base,v)}
 if($('connect'))$('connect').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);reader=f.get('reader');device=f.get('device');mode='HARDWARE';reset()}
 const sel=$('page').querySelector('select[aria-label=Filter]');if(sel)sel.onchange=e=>{filter=e.target.value;render()}
}
function update(){
 if(page==='Trials'){header();benchSession?.sync();return}
 if(page==='Study'||page==='Safety'){header();return}
 if(['Operations','Lab','Team'].includes(page)){
  header();syncLab();syncOperations();return
 }
 if($('instruments')){html('instruments',instruments());tickClocks()}
 if(page==='Locations'&&demo()){header();drawLocations();return}
 if(page==='Network'&&demo()&&$('land')){
  header();html('metrics',bridgeMetrics());fillSpan()
  const table=$('directory'),left=table.querySelector('.scroll').scrollLeft
  table.innerHTML=network();table.querySelector('.scroll').scrollLeft=left
  return
 }
 if(page==='Components'){header();return}
 if($('land')&&page==='Overview'){header();html('metrics',bridgeMetrics());fillSpan();html('recent',recent());html('analysis',analysis());draw()}
 else if($('metrics')&&!$('land')){header();html('metrics',metrics());if($('recent'))html('recent',recent());html('analysis',analysis());draw()}
 else if(page==='Calibration'||page==='Device'){header();if($('capture'))html('capture',capture());if($('health'))html('health',health())}
 else if(page==='Guide'||(page==='Reports'&&document.activeElement===$('reportRange'))){header()}
 else{const t=document.querySelector('.scroll'),scroll=[t?.scrollTop,t?.scrollLeft];render();document.querySelector('.scroll')?.scrollTo(scroll[1],scroll[0])}
}
function apply(b,c){
 base=b;cfg=c
 if(mode!=='REPLAY'){save(key()+'base',base);save(key()+'cfg',cfg)}
 state={};render();toast('Settings saved. New readings use this configuration.')
}
function download(data,name,type='text/csv'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name.startsWith('BoltGuard-')?name:'BoltGuard-'+name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function selected(){return rows.filter(x=>page!=='History'||filter==='All'||x.status===filter)}
function doAction(a){
 handleOps(a)
 bridgeAction(a)
 if(a==='close'){modal.close();return}
 if(a==='expand'){$('stage').classList.toggle('big');rotate();return}
 if(['left','right','assembled','exploded'].includes(a)){
 if(a==='left'||a==='right')angle+=a==='left'?-1:1
 else open=Number(a==='exploded')
 rotate();return}
 if(a.startsWith('range')){range=Number(a.slice(5));document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.action===a));draw();return}
 if(a==='sw'||a==='fsr')dialog(a==='sw'?'SW-420 · Vibration':'FSR402 · Pressure',a==='sw'?'<p>The switch sits on the upper plate. Both rising and falling transitions count, separated by a 100 ms cooldown. Counts do not measure vibration frequency or amplitude.</p>':'<p>The solid FSR402 disk sits beside the bolt hole between the plates. The bolt does not pass through it. A0 measures the 10 kΩ divider voltage. Compare ADC counts only with the same fixture and reference.</p>')
 if(a==='analysis')dialog('How patterns are flagged','<p>Warnings start at '+cfg.warn+'% absolute change or '+cfg.vib+' edges. Critical readings start at '+cfg.critical+'% or '+cfg.high+' edges. A change needs '+cfg.hold+' consecutive windows.</p><p>The separate k-nearest neighbors model measures distance from five similar synthetic examples. A distance above '+(model?.threshold.toFixed(2)||'—')+' is unusual for those examples. No field accuracy has been established.</p><p class="hint">Neither check determines torque, tightness or structural safety.</p>')
 if(a==='set'){if(!reference()||disconnected())return toast('Five fresh, stable windows are required.');apply(reference(),cfg)}
 if(a==='clear')apply(0,cfg)
 if(a==='defaults')apply(base,{...defaults})
 if(/^ack\d+$/.test(a)){const e=allEvents()[Number(a.slice(3))];if(!e)return;e.ack=true;if(mode!=='REPLAY')save(keyFor(places[e.place??0],e.device)+'events',demo()?groups[e.place??0].fleet[e.device].events:events);render()}
 if(a==='notify')notifications()
 if(a==='disconnect'){reader='';epoch++;offline='Disconnected';loading=false;paused=true;loadedBurst=null;render()}
 if(a==='demo'){modal.close();reader='';mode='DEMO';device='J-01';if(page!=='Study')location.hash='overview';reset()}
 if(a==='connection'){modal.close();location.hash='device'}
 if(a==='trial'){
 if(mode==='REPLAY')return toast('Replay preserves the original trial labels.')
 dialog('Label future windows','<form class="stack" id="tag"><label>Trial ID<input required maxlength="30" pattern="[a-zA-Z0-9][a-zA-Z0-9_ .\\-]*" value="'+esc(trial)+'"></label><label>Condition<select><option>Reference</option><option>Adjusted</option><option>Disturbed</option><option>Unlabelled</option></select></label><button class="primary">Apply label</button></form>')
 $('tag').onsubmit=e=>{e.preventDefault();trial=e.target[0].value;condition=e.target[1].value;modal.close();toast('Future windows marked '+trial)}}
 if(a==='replay'){
 dialog('Replay a recording','<p>Select a BoltGuard CSV export. Replay uses one window every two seconds and preserves the recorded timestamps.</p><input type="file" aria-label="Choose CSV" id="file" accept=".csv"><p class="error" id="err"></p>'+button('example','Try synthetic sample'))
 $('file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>1500000)throw Error('File exceeds 1.5 MB');startReplay(await f.text())}catch(e){$('err').textContent=e.message}}}
 if(a==='example')fetch('sample.csv').then(r=>r.text()).then(startReplay).catch(()=>toast('Sample unavailable'))
 if(a==='csv'){download(csv(demo()?exportRows.map(r=>({...r,device:locKey(current,r.device)})):exportRows),mode+'-'+(demo()?current.id+'-':'')+device+'.csv');modal.close()}
 if(a==='report'){
 const data=exportRows,xs=data.filter(x=>quality(x)==='Good'),sum=k=>xs.reduce((n,x)=>n+x[k],0)
 download(['BoltGuard AI – joint report',mode+' · '+(demo()?current.name+' · ':'')+device,mode==='REPLAY'?'Recorded source '+origin:'',data[0].time+' to '+data.at(-1).time,'Valid windows '+xs.length+' / '+data.length,'Mean ADC '+(xs.length?(sum('adc')/xs.length).toFixed(1):'—'),'Total qualified transitions '+sum('edges'),'Current baseline '+(base||'unset'),'Current settings '+JSON.stringify(cfg),'Unvalidated relative signal patterns only.','Alert log for this source and device (independent of window filter)',...events.map(e=>[new Date(e.t).toISOString(),e.s,e.why,e.ack?'Acknowledged':'Open'].join(' | '))].join('\n'),mode+'-report.txt','text/plain');modal.close()}
}
function startReplay(text){
 const data=readCSV(text);replay=data;device=data[0].device;origin=data[0].source;mode='REPLAY';reader='';modal.close();location.hash='overview';reset()
}
async function notifications(){
 if(notify)notify=false
 else try{notify=(await Notification.requestPermission())==='granted'}catch{notify=false}
 save('notify',notify);toast(notify?'Browser notifications enabled':'In-app alerts remain active');render()
}
$('export').onclick=()=>{if(page==='Trials')return benchSession?.save();if(page==='Study'&&demo())return;if(page==='Locations'&&demo())return fleetExport();exportRows=selected().slice();if(!exportRows.length)return toast('No matching windows')
 dialog('Export report','<p>'+exportRows.length+' windows · '+mode+' · '+esc(device)+'</p>'+button('csv','Download readings CSV','primary')+button('report','Download summary and alerts (.txt)'))}
$('source').onclick=()=>dialog('Choose data source','<p class="sub">Changing sources starts a new session. Export any readings you want to keep first.</p>'+button('demo','Demo · synthetic signals')+button('replay','Replay · recorded CSV')+button('connection','Hardware · connection setup'))
$('pause').onclick=()=>{if(mode==='REPLAY'&&index===replay.length){reset();return}paused=!paused;nowTick=performance.now();header();schedule()}
$('bell').onclick=()=>location.hash='alerts'
$('theme').onclick=()=>{dark=!dark;setTheme()}
document.onclick=e=>{const a=e.target.closest('[data-action]');if(a)doAction(a.dataset.action)}
window.onkeydown=e=>{if(e.key==='Escape'){closeNav();if(large&&$('spanPanel'))doAction('zoom')}if(e.key==='Escape'&&!modal.open&&$('stage')?.classList.contains('big'))doAction('expand')}
window.onresize=()=>{rotate();draw();drawMap()}
function closeNav(){document.body.classList.remove('openNav')}
$('menu').onclick=()=>document.body.classList.toggle('openNav')
$('shade').onclick=closeNav
$('rail').onclick=closeNav
function route(){if(modal.open)modal.close();large=false;closeNav();page=routes.find(p=>p.toLowerCase()===location.hash.slice(1))||(location.hash||new URLSearchParams(location.search).has('bridge')?'Overview':'Study');filter='All';render();window.scrollTo(0,0)}
window.onhashchange=route
setInterval(()=>{if(page==='Team'&&account&&!modal.open)refreshTeam().catch(e=>toast(e.message))},15000)
setTheme();reset()
const requested=new URLSearchParams(location.search)
const initialSite=places.find(p=>!p.custom&&p.id===(requested.get('bridge')||(!location.search&&(!location.hash||location.hash==='#study')?'BWS':null)))
if(initialSite) {
 const joint=nodes.find(n=>n.id===requested.get('joint'))||nodes[2]
 if(location.hash==='#study')openStudyLink(initialSite,nodes.indexOf(joint),requested)
 switchSite(initialSite,joint.id,false)
}
route()
if(initialSite&&requested.get('inspect')==='1'&&page==='Overview')inspectJoint()
requestAnimationFrame(animate)
fetch('model.json').then(r=>r.json()).then(m=>{model=m;update()}).catch(()=>toast('Model unavailable. Threshold rules still active.'))
setInterval(()=>{fresh();if(hardware()&&disconnected()&&$('instruments')){html('instruments',instruments());tickClocks()}if(hardware()&&!paused&&disconnected()&&$('metrics'))html('metrics',metrics())},1000)
