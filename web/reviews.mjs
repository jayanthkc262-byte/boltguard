import {solve,defaultsFor,kinds} from './dynamics.mjs?asset=5d32f1925126'
import {members} from './frames.mjs'
import {nodes} from './span.mjs'
import {connection} from './connections.mjs'
import {fold} from './catalogue.mjs'
import {workbook} from './workbook.mjs'

const el=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const joint=i=>nodes[i].id
const fmt=n=>n.toFixed(Math.abs(n)<.1?4:2)
const pct=n=>(n>0?'+':'')+n.toFixed(1)+'%'
const xlsx='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
export const strongest=summary=>summary.reduce((best,x,i)=>x.diff>summary[best].diff?i:best,0)
export function studyCase(place,options){
 const {length,pass,options:settings,summary}=solve(place,options)
 return {place,length,pass,options:settings,summary,most:strongest(summary)}
}
// Use the requested controls only on compatible models. Preserve the loss
// location and amount across road, rail and pedestrian passes.
export function survey(places,active,opts){
 const cache=new Map()
 return places.map(place=>{
  const cfg={...(place.load===active.load?opts:defaultsFor(place)),at:opts.at,loss:opts.loss}
  const key=[place.length,place.shape,place.load].join('/')
  if(!cache.has(key))cache.set(key,studyCase(place,cfg))
  return {...cache.get(key),place}
 })
}
export function filterSurvey(rows,query,kind,order){
 const key=fold(query)
 const filtered=rows.filter(({place:p})=>
  (kind==='all'||kind===p.load||(kind==='short'&&!p.id.startsWith('LAB')&&['local','urban','small','walk'].includes(p.kind))||
   (kind==='lab'&&(p.id==='KAV'||p.id.startsWith('LAB'))))&&
  fold([p.name,p.city,p.country,p.type,p.id].join(' ')).includes(key))
 if(order==='name')filtered.sort((a,b)=>a.place.name.localeCompare(b.place.name))
 if(order==='diff')filtered.sort((a,b)=>b.summary[b.most].diff-a.summary[a.most].diff)
 return filtered
}
export function studySheets(cases){
 const runs=[['Source','Case','Site','Bridge','City','Country','Design','Load type','Model m','Load kN','Speed km/h','Crossing s','Loss at','Loss %','Max gap joint','Max gap mm']]
 const data=[['Source','Case','Site','Bridge','Joint','Position m','Component','Reference peak mm','Trial peak mm','Peak change %','Trial peak s','Max gap mm','Max gap s','At load exit mm']]
 for(const [n,c] of cases.entries()){
  const {place:p,length,pass,summary,most,options:o}=c
  const id=['SIMULATION',n+1,p.id,p.name]
  runs.push([...id,p.city,p.country,p.type,p.load,length,o.load,o.speed,pass,joint(o.at),o.loss,summary[most].diff?joint(most):'None',summary[most].diff])
  summary.forEach((s,i)=>data.push([...id,joint(i),length*i/5,connection(p,nodes[i]).title,s.base,s.peak,s.change,s.time,s.diff,s.diffTime,s.exit]))
 }
 return {Runs:runs,Joints:data,Notes:[['BoltGuard AI','Moving load simulation'],['Purpose','Educational models only. No structural safety assessment.'],['Assumptions','Six vertical masses. Dimensions and stiffness are illustrative.'],['Time convention','Seconds from load entry. Each pass includes two seconds of free decay.'],['Max gap','Maximum absolute difference between trial and reference at the same time.'],['Peak change','100 times the ratio of absolute peaks minus 100. Peaks may occur at different times.'],['Comparison','Cases appear in the selected order. Different load types have independent settings.']]}
}
export function saveStudy(cases,download,title){
 download(workbook(studySheets(cases)),title+'.xlsx',xlsx)
}
function miniature(p){
 const path=members(p.shape).map(([x,y,a,b])=>'M'+x+' '+(-y)+'L'+a+' '+(-b)).join('')
 return '<svg viewBox="-84 -39 168 58" aria-hidden="true"><path d="'+path+'" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'
}
export function reviewLocations(places,site,o,dialog,download,go){
 const all=survey(places,site,o)
 dialog('Compare locations',`<div id="directoryStudy">
 <div class="sweepMeta"><div><small>SIMULATED STIFFNESS LOSS</small><strong>${o.loss}% at ${joint(o.at)}</strong></div>
 ${['road','rail','walk'].map(k=>{const v=all.find(x=>x.place.load===k).options;return '<div><small>'+({road:'ROAD',rail:'RAIL',walk:'PEDESTRIAN'})[k]+'</small><strong>'+v.load+' kN · '+v.speed+' km/h</strong></div>'}).join('')}</div>
 <div class="sweepTools"><input id="studyFind" type="search" aria-label="Find location" placeholder="Search bridge, city or design">
 <select id="studyKind" aria-label="Crossing type"><option value="all">All locations</option><option value="short">Small & local</option><option value="road">Road</option><option value="rail">Rail</option><option value="walk">Pedestrian</option><option value="lab">Virtual labs</option></select>
 <select id="studySort" aria-label="Location order"><option value="original">Directory order</option><option value="name">Name A–Z</option><option value="diff">Largest gap first</option></select></div>
 <div class="sweepNote">The gap is the largest difference between two simulated curves at the same instant. Shared designs can give identical results. Select a row to inspect that instant.</div>
 <div id="studyList"></div><div class="sweepFoot"><span id="surveyTotal"></span><button id="saveSurvey" class="primary">Export selection · Excel</button></div></div>`)
 let filtered
 function draw(){
  filtered=filterSurvey(all,el('studyFind').value,el('studyKind').value,el('studySort').value)
  el('surveyTotal').textContent=filtered.length+' locations · '+filtered.length*6+' joints'
  el('saveSurvey').disabled=!filtered.length
  const list=el('studyList')
  list.innerHTML=filtered.map(({place:p,length,summary,most,options},idx)=>{
   const s=summary[most],i=s.diff?most:options.at
   return '<button class="sweepItem" data-study="'+idx+'">'+miniature(p)+'<span><b>'+esc(p.name)+'</b><small>'+esc(p.city)+' · '+esc(p.country)+'</small></span><span><b>'+esc(p.type)+'</b><small>'+length+' m · '+p.load+'</small></span><span><b>'+joint(i)+' · '+fmt(s.diff)+' mm</b><small>'+(s.diff?'Gap at '+s.diffTime.toFixed(2)+' s':'Matching curves')+'</small></span></button>'
  }).join('')||'<p>No matching locations. Try another name or crossing type.</p>'
  list.scrollTop=0
 }
 for(const id of ['studyKind','studySort','studyFind'])el(id).oninput=draw
 el('saveSurvey').onclick=()=>saveStudy(filtered,download,'location-studies')
 el('studyList').onclick=e=>{
  const b=e.target.closest('[data-study]')
  if(!b)return
  const c=filtered[+b.dataset.study]
  b.closest('dialog').close()
  go(c)
 }
 draw()
}
const keyFor=p=>'bg:study-run:'+p.id+':'+p.name
export function validSettings(p,v){
 const k=kinds[p.load]
 return v&&Number.isInteger(v.at)&&v.at>=0&&v.at<=5&&Number.isInteger(v.loss)&&v.loss>=0&&v.loss<=80&&v.loss%5===0&&
 Number.isInteger(v.speed)&&v.speed>=k.slow&&v.speed<=k.fast&&Number.isFinite(v.load)&&v.load>=k.min&&v.load<=k.max&&Math.abs((v.load-k.min)/k.step-Math.round((v.load-k.min)/k.step))<1e-6
}
export function readPin(p){
 try{
  const o=JSON.parse(localStorage.getItem(keyFor(p)))
  if(validSettings(p,o))return studyCase(p,o)
 }catch{}
 return null
}
export function storePin(p,o){
 if(o)localStorage.setItem(keyFor(p),JSON.stringify(o))
 else localStorage.removeItem(keyFor(p))
}
export function stripPath(series,frames,peak){
 const buckets=Math.min(100,frames+1)
 let path=''
 for(let i=0;i<buckets;i++){
  const a=Math.floor(i*(frames+1)/buckets),b=Math.floor((i+1)*(frames+1)/buckets)
  let k=a
  for(let j=a+1;j<b;j++)if(Math.abs(series[j])>Math.abs(series[k]))k=j
  path+=(i?'L':'M')+(k/frames*150).toFixed(1)+' '+(25-series[k]*22/peak).toFixed(1)
 }
 return path
}
export function responseCards(r,site,selected){
 const max=Math.max(...r.summary.flatMap(s=>[s.peak,s.base]))
 return r.summary.map((s,i)=>{
  const part=connection(site,nodes[i])
  return `<button class="channel" data-channel="${i}" aria-pressed="${selected===i}" title="Inspect ${joint(i)} at the current time">
  <span class="chanTitle"><b>${joint(i)}</b><span>${(i*r.length/5).toFixed(1)} m</span></span>
  <span class="chanName">${part.title}</span>
  <svg viewBox="0 0 150 37" preserveAspectRatio="none" aria-hidden="true"><path stroke="#405f78" d="M0 25H150"/>
   <path stroke="#71e1d7" stroke-width="1.6" stroke-dasharray="3 2" d="${stripPath(r.reference[i],r.frames,max)}"/>
   <path stroke="#ffa465" stroke-width="1.6" d="${stripPath(r.trial[i],r.frames,max)}"/>
   <line id="scan${i}" x1="0" x2="0" y1="1" y2="37" stroke="#ffffff96"/><circle id="now${i}" cx="0" cy="0" r="2.8" fill="#fff"/></svg>
  <span class="chanLevel"><strong id="reading${i}"></strong> <span>mm</span></span></button>`
 }).join('')
}
export function pinTable(site,o,pin,r,j){
 const label=v=>v.load+' kN · '+v.speed+' km/h · '+v.loss+'% at '+joint(v.at)
 return `<div class="sectionTop"><div><span class="caption">RUN COMPARISON · ${esc(site.id)}</span><h2>${pin?'Pinned and current peaks':'Keep a run for comparison'}</h2></div>
 <div class="pinControls">${pin?'<button id="restoreRun">Restore</button><button id="clearRun">Unpin</button>':'<button id="pinRun">Pin current run</button>'}${site.custom?'':'<button id="shareRun">Share run</button>'}<button id="saveRun">Excel report</button></div></div>
 ${pin?`<div class="caseHead"><span>Pinned &nbsp; ${label(pin.options)}</span><span>Current &nbsp; ${label(o)}</span></div>
 <div class="caseDelta">${r.summary.map((v,i)=>{
  const prior=pin.summary[i].peak,d=v.peak-prior
  return '<button data-action="pick'+joint(i)+'" aria-pressed="'+(j===i)+'"><b>'+joint(i)+'</b><span>'+fmt(prior)+' → '+fmt(v.peak)+'</span><strong>'+(d>0?'+':'')+fmt(d)+' mm</strong></button>'
 }).join('')}</div>`:'<p>Pin this simulation, then change the load, speed or stiffness to compare all six peaks. Each location keeps its own pinned run in this browser.</p>'}`
}

export function studyQuery(site,j,o,time,heat){
 return new URLSearchParams({bridge:site.id,joint:joint(j),at:joint(o.at),load:o.load,speed:o.speed,loss:o.loss,t:time.toFixed(6),response:heat?'1':'0'})
}
export function parseStudy(p,q){
 const at=nodes.findIndex(n=>n.id===q.get('at'))
 if(p.custom||q.get('bridge')!==p.id||!['load','speed','loss','t'].every(k=>/^\d{1,5}(\.\d{1,8})?$/.test(q.get(k))))return null
 const opt={at,load:Number(q.get('load')),speed:Number(q.get('speed')),loss:Number(q.get('loss'))}
 const time=Number(q.get('t'))
 if(!validSettings(p,opt)||time>Math.min(180,p.length)*3.6/opt.speed+2.000001)return null
 return {opt,time,heat:q.get('response')==='1'}
}
