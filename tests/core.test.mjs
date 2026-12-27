import test from 'node:test'
import assert from 'node:assert/strict'
import {synthetic,detect,valid,quality,stale,baseline,csv,readCSV,distance} from '../web/core.mjs'
import fs from 'node:fs'
const x=synthetic(4,'Normal','J-01')
const win=(adc,edges=1)=>({...x,adc,lo:adc-2,hi:adc+4,edges})
test('missing, invalid, sparse and clipped windows',()=>{
 assert(!valid({...x,n:0}));assert(!valid({}));assert.equal(quality({...x,n:80}),'Sparse samples');assert.equal(quality({...x,lo:x.adc,hi:x.adc}),'Check sensor')
})
test('five stable windows and missing reference',()=>{
 assert.equal(baseline([]),null);assert.equal(baseline(Array(5).fill(x)),x.adc)
 assert.equal(baseline([x,x,x,x,win(1900)]),null)
 assert.equal(detect({},x,0).level,-1)
})
test('boundary, persistence and hysteresis',()=>{
 let prev={};const next=(a,e)=>{prev=detect(prev,win(a,e),1000);return prev.level}
 assert.equal(next(920),0);assert.equal(next(920),1);assert.equal(next(930),1)
 assert.equal(next(940),1);assert.equal(next(940),0)
 assert.equal(next(840),0);assert.equal(next(840),2)
 assert.equal(next(1000),2);assert.equal(next(1000),0)
 assert.equal(next(1000,8),0);assert.equal(next(1000,16),1);assert.equal(next(1000,16),2)
})
test('deterministic patterns',()=>{
 for(const [s,level] of [['Normal',0],['Baseline drift',1],['High vibration',1],['Critical drop',2]]){
 let state={};for(let i=0;i<60;i++){const row=synthetic(i,s,'J-01');assert(valid(row));state=detect(state,row,2480);if(i)assert.equal(state.level,level)}
 }
})
test('freshness',()=>{assert(stale(null));assert(stale(1,16002));assert(!stale(1,16001))})
test('round trip CSV and reject bad inputs',()=>{
 const data=readCSV(fs.readFileSync('web/sample.csv','utf8'));assert.deepEqual(readCSV(csv(data)),data)
 assert.throws(()=>readCSV('x'));assert.throws(()=>readCSV(csv([data[0],data[0]])));assert.throws(()=>csv([{trial:'=SUM(A1)'}]))
})
test('model needs baseline and separates illustrative extremes',()=>{
 const m=JSON.parse(fs.readFileSync('web/model.json'));assert.equal(distance(x,null,m),null)
 assert(distance(win(2480,2),2480,m)<m.threshold);assert(distance(win(1700,20),2480,m)>m.threshold)
})
import {nodes,station,truckX,influence,movement} from '../web/span.mjs'
test('six stations run from the west support to the east support',()=>{
 assert.deepEqual(nodes.map(n=>n.station),[0,24,48,72,96,120])
 assert.equal(station('J-03').name,'West midspan')
 assert.equal(new Set(nodes.map(n=>n.id)).size,6)
 for(const n of nodes){
  assert.equal(influence(n.x,n),1)
  assert(influence(n.x+146,n)<.13)
  assert(Math.abs(synthetic(1,'Normal',n.id).adc-n.base)<50)
 }
})
test('crossing covers the span in order and clamps at endpoints',()=>{
 assert(truckX(-1)===truckX(0)&&truckX(0)<nodes[0].x)
 assert(truckX(22)===truckX(21)&&truckX(21)>nodes.at(-1).x)
 const maxima=nodes.map(()=>({t:0,value:0}))
 for(let j=0;j<=420;j++){
  const t=j/20,m=movement(t,'Light traffic',t)
  assert.equal(m.pos[0],truckX(t))
  m.signal.forEach((value,i)=>{if(value>maxima[i].value)maxima[i]={value,t}})
 }
 maxima.forEach(({value,t},i)=>{
   assert(value>1.4&&value<1.8)
   assert(Math.abs(nodes[i].x-truckX(t))<18)
   if(i)assert(t>maxima[i-1].t)
 })
})
test('traffic controls vehicle count and the relative response',()=>{
 for(let i=0;i<100;i++){
  const modes=['Light','Regular','Heavy'].map(level=>movement(i/3,level+' traffic',null))
  assert.deepEqual(modes.map(m=>m.pos.length),[2,3,6])
  for(let j=0;j<6;j++){
    const [a,b,c]=modes.map(m=>m.signal[j])
    assert(a>=.05&&a<=b&&b<=c&&c<=1.8)
  }
 }
})
test('vehicle influence modifies synthetic readings without inventing a fault',()=>{
 for(const n of nodes)for(let i=0;i<100;i++){
  const x=synthetic(i,'Normal',n.id),loaded=synthetic(i,'Normal',n.id,1.8)
  assert(valid(loaded)&&loaded.edges>=x.edges&&loaded.adc<x.adc)
  assert.equal(detect({},loaded,n.base).target,0)
  assert.equal(detect({},synthetic(i,'High vibration',n.id,1.8),n.base).target,1)
 }
})
import {places,layoutPoint,localTime,parts,diagnostic} from '../web/sites.mjs'
import {members,supports} from '../web/frames.mjs'
import {scene as diagram} from '../web/span.mjs'
import {assemble} from '../web/render.mjs'
test('geographic references, time zones and unmapped fixtures',()=>{
 assert.equal(places.length,113);assert.equal(places[0].lat,null)
 assert.equal(new Set(places.map(p=>p.id)).size,places.length)
 for(const p of places.filter(p=>p.lat!==null)){
  assert(layoutPoint(p).every(x=>x>0&&x<100))
  if(p.country==='India')assert(layoutPoint(p,true).every(x=>x>0&&x<100))
  assert.match(localTime(p,0),/^\d\d:\d\d:\d\d$/)
 }
 assert.equal(places.filter(p=>p.country==='India').length,39)
})
test('all supported profiles and 678 marker positions exist in the lightweight view',()=>{
 for(const p of places){
  const svg=diagram(p)
  assert.equal((svg.match(/class="jointPin"/g)||[]).length,6);assert(!/NaN|undefined/.test(svg))
  assert(supports(p.shape).length>=2)
  for(const bar of members(p.shape))assert(bar.every(Number.isFinite)&&bar[4]>0)
 }
})
test('window rates, gap, interrupted and missing readings',()=>{
 const a=synthetic(12,'Normal','J-05'),b=synthetic(13,'Normal','J-05')
 const d=diagnostic(b,a)
 assert.equal(d.cycle,7000);assert.equal(d.gap,0);assert.equal(+d.rate,b.edges/5)
 assert.equal(+d.hz,b.n/5);assert.equal(d.spread,38);assert.equal(+d.coverage,b.n/5)
 assert.equal(diagnostic(b,a,true),null);assert.equal(diagnostic(),null)
 assert.equal(diagnostic({...b,seq:16},a).gap,3)
 assert.equal(diagnostic({...b,uptime:100},a).cycle,null)
 assert.equal(parts.length,10)
})
test('per-location synthetic streams remain distinct and yield valid exports',()=>{
 const streams=new Map()
 for(const p of places)for(const node of nodes){
   const run=Array.from({length:80},(_,i)=>synthetic(i,'Normal',node.id,0,p.index))
   assert(run.every(valid))
   const id=p.id+'-'+node.id
   streams.set(id,run.map(row=>row.adc).join('/'))
   const record=readCSV(fs.readFileSync('web/sample.csv','utf8'))[0]
   assert.equal(readCSV(csv([{...record,device:id}]))[0].device,id)
 }
 assert.equal(new Set(streams.values()).size,places.length*6)
})
test('Three.js scene graph, HDR lighting, water, fog, particles and camera projection for every model',()=>{
 // The sink checks real scene geometry before rasterization. No GPU or DOM is required.
 const pins=nodes.map(()=>({style:{},classList:{toggle(){}}}))
 const host={isConnected:true,clientWidth:680,clientHeight:326,querySelector(){return {replaceWith(){}}},querySelectorAll(){return pins}}
 let frames=0
 const view=assemble({setSize(){},setPixelRatio(){},render(scene,camera){
  assert(scene.environment.isDataTexture&&scene.environment.image.data.length>1000)
  assert(scene.children.some(c=>c.isWater))
  const rain=scene.children.find(c=>c.isLineSegments),fog=scene.children.find(c=>c.material?.uniforms?.uTime)
  assert.equal(rain.visible,frames%3===2);assert.equal(fog.visible,rain.visible)
  assert(camera.projectionMatrix.elements.every(Number.isFinite))
  let instances=0
  scene.traverse(obj=>{if(obj.isInstancedMesh){instances+=obj.count;assert(obj.instanceMatrix.array.every(Number.isFinite));assert(obj.material.isMeshStandardMaterial)}})
  assert(instances>150)
  for(const pin of pins)for(const v of [pin.style.left,pin.style.top])assert(parseFloat(v)>0&&parseFloat(v)<100)
  frames++
 }},{setAttribute(){}})
 for(const p of places)for(const lighting of ['Daylight','Night','Monsoon']){
   view.mount(host,p,lighting);view.paint(movement(3,'Heavy traffic',null,p.load),3,false,true)
 }
 assert.equal(frames,places.length*3)
})

import {categories,position,register} from '../web/catalogue.mjs'
test('geographic coverage, scaled crossings, walking and railway signals',()=>{
 assert.equal(places.filter(p=>p.lat!==null).length,102)
 assert.equal(places.filter(categories.Karnataka).length,10)
 assert.equal(new Set(places.map(p=>p.name)).size,places.length)
 for(const p of places){
   assert.equal(position(p,nodes[5]),p.length)
   assert.equal(position(p,nodes[0]),0)
 }
 const signals=['rail','walk','road'].map(k=>movement(8,'Regular traffic',8,k).signal.join(','))
 assert.equal(new Set(signals).size,3)
})
test('registration rejects bad coordinates and HTML and keeps model settings',()=>{
 const list=places.slice()
 const data={name:'Canal crossing',city:'Karnataka',country:'India',model:1,length:14,lat:13,lon:77,tz:'Asia/Kolkata'}
 for(const patch of [{lat:91},{lon:null},{model:99},{length:-1},{city:'<img>'},{tz:'wrong'}])assert.throws(()=>register(list,{...data,...patch}))
 const p=register(list,data)
 assert.equal(p.load,'walk')
 assert.equal(position(p,nodes[2]),5.6)
 assert.throws(()=>register(list,data))
 assert.equal(list.length,places.length+1)
})
import {connection,labels} from '../web/connections.mjs'
import {probes} from '../web/joints/probes.mjs'
import {templates} from '../web/catalogue.mjs'
test('all station illustrations resolve to available models, locations and sensor positions',()=>{
 const views=new Set()
 for(const p of places){
  const models=new Set()
  for(const n of nodes){
   const c=connection(p,n)
   assert.equal(c.title,labels[c.model]);assert(c.note)
   assert(c.x>20&&c.x<80&&c.y>20&&c.y<80)
   assert(c.tile>=0&&c.tile<16)
   views.add([c.model,c.paint,c.flip,c.scale,c.offset,c.tile].join('/'))
   models.add(c.model)
  }
  assert(models.size>=3)
 }
 assert.equal(views.size,places.length*6)
 for(const name of [...Object.keys(probes),'places']){
  const data=fs.readFileSync('web/joints/'+name+'.webp')
  assert.equal(data.subarray(8,12).toString(),'WEBP')
 }
 assert.equal(Object.keys(probes).length,28)
})
test('station family selection and all custom bridge templates',()=>{
 const sample=id=>connection(places.find(p=>p.id===id),nodes[2]).model
 assert.equal(sample('BWS'),'stay')
 assert.equal(sample('HWH'),'rivet')
 assert.equal(sample('BR102'),'rope')
 assert.equal(sample('BR93'),'timber')
 assert.equal(sample('GGB'),'hanger')
 for(const [model,[name,,kind,length]] of templates.entries()){
  const p=register(places.slice(),{model,name:'Custom '+name,length,city:'Test',country:'India',lat:null,lon:null,tz:'Asia/Kolkata'})
  for(const n of nodes)assert(connection(p,n).title)
 }
})
import {fft,parseBurst,diagnostics,train,predict,exampleTrials} from '../web/signals.mjs'
import {workbook} from '../web/workbook.mjs'
test('FFT recovers the known frequency and RMS after gravity removal',()=>{
 const block=Array.from({length:256},(_,i)=>1+.1*Math.sin(i*2*Math.PI*18/128))
 const out=fft(block,128)
 assert.equal(out.freq,18);assert(Math.abs(out.peak-.1)<.0001);assert(Math.abs(out.rms-.1/Math.sqrt(2))<.000001)
 assert.equal(fft(Array(32).fill(1),100).freq,null)
 assert.throws(()=>fft([1,1],10))
})
test('timestamped bursts reject gaps and invalid values',()=>{
 const lines=['time_ms,x_g,y_g,z_g',...Array.from({length:32},(_,i)=>[i*10,.1,.2,.3].join(','))]
 assert.equal(parseBurst(lines.join('\n')).hz,100)
 lines[7]='64,0,0,0';assert.throws(()=>parseBurst(lines.join('\n')))
 lines[7]='60,0,,0';assert.throws(()=>parseBurst(lines.join('\n')))
})
test('held-out trial fitting rejects leakage and mixed sources',()=>{
 const rows=exampleTrials(),m=train([rows])
 assert.deepEqual(m.confusion,[[4,0],[0,4]])
 assert.equal(predict(m,readCSV(rows)).predicted,1)
 assert.throws(()=>train([rows,rows]))
 assert.throws(()=>train([rows.replace('DEMO','HARDWARE')]))
 assert.throws(()=>train([rows.replaceAll('Adjusted','Reference')]))
})
test('diagnostics count missing sequences, restarts and invalid readings',()=>{
 const r=[1,2,5,1,2].map((n,i)=>({...synthetic(n,'Normal','J-01'),timeMs:1000*i}))
 const d=diagnostics(r);assert.equal(d.lost,2);assert.equal(d.restarts,1)
 assert.equal(diagnostics([{...r[0],adc:-1}]).invalid,1)
})
test('Excel export stores text as inert cells',()=>{
 const bytes=workbook({Signals:[['x','y'],['=1+2',42]]})
 assert.equal(Buffer.from(bytes.slice(0,2)).toString(),'PK')
 assert(Buffer.from(bytes).includes('<t>=1+2</t>'))
})

import {quote,quoteCSV} from '../web/budget.mjs'
test('INR budget distinguishes unknown prices and totals exact paise',()=>{
 const parts=[['Plate, steel'],['Spacer'],['Optional']]
 const q=quote(parts,[3,2,0],['0.10','',''])
 assert.equal(q.missing,1)
 assert.equal(q.total,30)
 assert.match(quoteCSV(q),/"Plate, steel",3,0.10,0.30/)
 for(const bad of ['1.111','-1','1e3'])assert.throws(()=>quote(parts,[1,2,3],[bad,'','']))
 assert.throws(()=>quote(parts,[1.2,2,3],['','','']))
})

import {solve,defaultsFor,formatStudy,forcing} from '../web/dynamics.mjs'
import {experimentalData,rankCandidates,candidateSteps} from '../web/inference.mjs'
test('moving load conserves applied force and moment inside the ramp limits',()=>{
 for(let k=6;k<=94;k++){
  const v=forcing(k/100,11000)
  assert(Math.abs(v.reduce((a,b)=>a+b)-11000)<1e-7)
  assert(Math.abs(v.reduce((a,b,i)=>a+b*i/5,0)-11000*k/100)<1e-7)
 }
 assert.equal(forcing(1.5,4000).reduce((x,y)=>x+y),0)
})
test('no loss gives coincident curves, doubling force doubles the response',()=>{
 const p=places[1],s=defaultsFor(p)
 const nominal=solve(p,{...s,loss:0}),trial=solve(p,s),twice=solve(p,{...s,load:s.load*2})
 assert(nominal.summary.every(x=>x.change===0))
 assert(trial.summary[2].peak>trial.summary[2].base)
 assert(trial.summary.every((x,i)=>Math.abs(x.peak*2-twice.summary[i].peak)<1e-10))
 assert.throws(()=>solve(p,{...s,speed:0}))
 assert.throws(()=>solve(p,{...s,at:6}))
 assert.throws(()=>solve(p,{...s,loss:101}))
})
test('all built-in models produce finite peaks within 0.3 percent when time steps are halved',()=>{
 for(const p of places){
  const opt=defaultsFor(p),r=solve(p,opt),f=solve(p,opt,2)
  r.summary.forEach((v,i)=>assert(Number.isFinite(v.peak)&&Math.abs(v.peak/f.summary[i].peak-1)<.003,p.id))
 }
})
test('blind solver isolates all six changed stations with fixed simulated noise',()=>{
 const p=places[1]
 let seed=17
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let at=0;at<6;at++){
  const opt={...defaultsFor(p),at,loss:25+at*5}
  const obs=experimentalData(p,opt,2,-1,rand)
  const fit=rankCandidates(p,opt.load,opt.speed,obs)
  assert.equal(fit.ambiguous,false);assert.equal(fit.ordered[0].at,at)
  assert(Math.abs(fit.ordered[0].loss-opt.loss)<=5)
 }
})
test('missing channel ignored and indistinguishable solutions withheld',()=>{
 const p=places[2],opt=defaultsFor(p),obs=experimentalData(p,opt,0,0)
 assert.equal(obs[0],null)
 assert.equal(rankCandidates(p,opt.load,opt.speed,obs).ordered[0].at,2)
 assert(rankCandidates(p,opt.load,opt.speed,experimentalData(p,{...opt,loss:0},0,-1)).ambiguous)
 assert.throws(()=>rankCandidates(p,opt.load,opt.speed,Array(6).fill(null)))
})
test('study CSV covers all channels and remains separate from measured windows',()=>{
 const r=solve(places[1],defaultsFor(places[1]))
 const csv=formatStudy(r).split('\r\n')
 assert.equal(csv.length,r.frames+2)
 assert(csv.every(line=>line.split(',').length===22))
 assert(csv.at(-1).startsWith('SIMULATION,BWS,'))
 assert.throws(()=>readCSV(csv.join('\n')))
})

import {transitions,exampleTrace,checkTrace,parseTrace,traceCSV,exampleLogs,summaries,compare} from '../web/bench.mjs'
test('dead time depends on previous accepted transition and counts both directions',()=>{
 const t=checkTrace({initial:0,samples:[[20,1800,1],[60,1800,0],[100,1800,1],[120,1800,0]]})
 assert.deepEqual(transitions(t).map(e=>e.kept),[true,false,false,true])
 assert.equal(transitions(t,0).filter(e=>e.kept).length,4)
 assert.equal(transitions(exampleTrace()).filter(e=>e.kept).length,10)
})
test('trace CSV preserves synthetic provenance and rejects mixed samples',()=>{
 const t=exampleTrace(),s=traceCSV(t,'EXAMPLE')
 assert.deepEqual(parseTrace(s),{trace:t,origin:'EXAMPLE'})
 assert.throws(()=>parseTrace(s.replace('EXAMPLE','RECEIVER')))
 assert.throws(()=>parseTrace(s.replace(',10,',',1,')))
 assert.throws(()=>checkTrace({initial:0,samples:[[5000,1,0]]}))
 assert.throws(()=>checkTrace({initial:1,samples:[[0,4096,0]]}))
})
test('original calibration console, timestamps and strict ordering',()=>{
 const s='====\n BOLTGUARD AI\n JOINT CALIBRATION\n----\n10:00:00.110 -> Average Pressure: 825\nVibration Events: 2\nSamples: 498\n----\nNext test in 2 seconds'
 assert.deepEqual(summaries(s).a,[{adc:825,edges:2,n:498}])
 for(const v of [s.replace('Samples: 498',''),s.replace('825','5000'),s.replace('Vibration Events','Samples'),s+'\nunknown','{}',''])assert.throws(()=>summaries(v))
})
test('independent contact and vibration persistence, limit adjustment and exclusions',()=>{
 const [a,b]=exampleLogs().map(summaries)
 const c=compare(a,b)
 assert.equal(c.mean,2250);assert.equal(c.flags,2);assert.equal(c.rows[3].why,'Contact shift + Switch activity')
 assert.equal(compare(a,b,25,20).flags,0)
 b.a[3].n=100
 assert.equal(compare(a,b).flags,0);assert.equal(compare(a,b).excluded,1)
 a.a[1].adc=3100;assert.throws(()=>compare(a,b))
})
test('JSON sequence gaps reset evidence and overlapping runs fail',()=>{
 const pack=(start,n,v)=>summaries(Array.from({length:n},(_,k)=>JSON.stringify({...win(v,10),seq:start+k,uptime:(start+k)*7000,quality:'ok'})).join('\n'))
 const a=pack(1,5,2200),b=pack(6,2,1800)
 assert.equal(compare(a,b).flags,1);b.a[1].seq++
 assert.equal(compare(a,b).flags,0)
 assert.throws(()=>compare(a,pack(5,2,1700)))
 assert.throws(()=>compare(a,summaries(exampleLogs()[1])))
})
import {survey,filterSurvey,studySheets,validSettings,stripPath,studyQuery,parseStudy} from '../web/reviews.mjs'
test('location sweep agrees with every independent solve and all station peak times',()=>{
 const opts={load:135,speed:39,at:4,loss:60}
 const rows=survey(places,places[1],opts)
 assert.equal(rows.length,113)
 for(const row of rows){
  const p=row.place,o=row.options
  assert.equal(o.loss,60);assert.equal(o.at,4)
  assert.equal(o.load,p.load==='road'?135:defaultsFor(p).load)
  assert(validSettings(p,o))
  const result=solve(p,o)
  assert.deepEqual(row.summary,result.summary)
  for(const [i,s] of row.summary.entries()){
   const f=Math.round(s.diffTime/result.step)
   assert.equal(Math.abs(result.trial[i][f]-result.reference[i][f]),s.diff)
   assert(s.diff<=row.summary[row.most].diff)
   assert(Number.isFinite(s.exit))
   const path=stripPath(result.trial[i],result.frames,s.peak)
   assert(!/NaN|Infinity/.test(path))
  }
 }
 const sheets=studySheets(rows)
 assert.equal(sheets.Runs.length,114)
 assert.equal(sheets.Joints.length,679)
 assert.equal(new Set(sheets.Joints.slice(1).map(a=>a[2]+a[4])).size,678)
 assert(sheets.Joints.slice(1).every(a=>a[0]==='SIMULATION'&&a.slice(7).every(Number.isFinite)))
})
test('location filters, zero-loss curves and type-specific settings',()=>{
 const rows=survey(places,places[1],{...defaultsFor(places[1]),loss:0})
 assert.equal(filterSurvey(rows,'','lab').length,11)
 assert.equal(filterSurvey(rows,'Howrah','all')[0].place.id,'HWH')
 assert.equal(filterSurvey(rows,'','short').filter(x=>!x.place.id.startsWith('LAB')).length,34)
 assert(filterSurvey(rows,'','rail').every(x=>x.place.load==='rail'))
 assert(rows.every(c=>c.summary.every(s=>s.diff===0&&s.diffTime===0)))
 const p=rows.find(x=>x.place.load==='walk').place
 for(const patch of [{at:6},{load:120},{loss:-5},{speed:83}])assert(!validSettings(p,{...defaultsFor(p),...patch}))
})
test('batch sort uses maximum absolute gap, including custom short bridges',()=>{
 const list=places.slice()
 register(list,{model:0,name:'Review fixture',city:'Test',country:'India',length:6,lat:null,lon:null,tz:'Asia/Kolkata'})
 const rows=survey(list,list[1],defaultsFor(list[1]))
 const sorted=filterSurvey(rows,'','all','diff')
 assert.equal(sorted.length,114)
 assert.equal(filterSurvey(rows,'review fixture','all')[0].length,6)
 assert(sorted.every((x,i)=>!i||x.summary[x.most].diff<=sorted[i-1].summary[sorted[i-1].most].diff))
})

test('chunked fallback and background search yield identical numerical evidence',()=>{
 const p=places[2],o=defaultsFor(p),data=experimentalData(p,o,2,0,()=>.25)
 const stream=candidateSteps(p,o.load,o.speed,data)
 let seen=new Set(),v=stream.next()
 while(!v.done){seen.add(v.value.at);v=stream.next()}
 assert.equal(seen.size,6)
 assert.deepEqual(v.value,rankCandidates(p,o.load,o.speed,data))
})

test('share links round-trip every model and reject invalid options and times',()=>{
 for(const site of places){
  const o={...defaultsFor(site),loss:50,at:5},q=studyQuery(site,0,o,.2,true)
  assert.deepEqual(parseStudy(site,q),{opt:o,time:.2,heat:true})
  for(const [key,bad] of [['at','J-07'],['loss','90'],['load','NaN'],['t','9999'],['speed','0']]){
   const patch=new URLSearchParams(q)
   patch.set(key,bad)
   assert.equal(parseStudy(site,patch),null)
  }
 }
})
import {chapterAt,chapters} from '../web/safety.mjs'
test('safety chapters cover the whole film with distinct emergency and prevention cues',()=>{
 assert.equal(chapters.length,7)
 assert.deepEqual([0,4,10.45,14,17,21,25,33].map(chapterAt),[0,1,2,3,4,5,6,6])
 assert.equal(chapterAt(8),1)
 assert.equal(chapterAt(24.99),5)
 assert(chapters.every((c,i)=>i===0||chapters[i-1][0]<c[0]))
})

import {bindSafety} from '../web/safety.mjs'
test('static hosting buffers once, keeps the queued seek and releases media on exit',async t=>{
 const ids={},get=id=>ids[id]??={focus(){}}
 const media=Object.assign(get('film'),{
  currentTime:0,paused:true,hasAttribute(k){return !!this[k]},
  removeAttribute(k){delete this[k]},pause(){this.paused=true},
  async play(){this.paused=false},load(){}
 })
 const original=Object.fromEntries(['document','location','fetch'].map(k=>[k,globalThis[k]]))
 t.after(()=>{for(const [key,value] of Object.entries(original)){
  if(value===undefined)delete globalThis[key];else globalThis[key]=value
 }})
 globalThis.document={getElementById:get,querySelectorAll:()=>[],querySelector:()=>({href:'https://example.test/film.mp4'})}
 globalThis.location={protocol:'https:'}
 let requests=0
 globalThis.fetch=async()=>{requests++;return new Response('test data')}
 const leave=bindSafety()
 get('early').onclick()
 await new Promise(r=>setImmediate(r))
 assert.match(media.src,/^blob:/)
 assert.equal(media.currentTime,25)
 get('decisionMode').onclick()
 media.currentTime=8.1
 media.ontimeupdate()
 assert.equal(media.paused,true)
 assert.equal(get('turnChoice').hidden,false)
 get('breakCut').onclick()
 assert.equal(media.currentTime,8)
 assert.equal(media.paused,false)
 assert.equal(requests,1)
 const blobURL=media.src
 leave()
 assert.equal(media.src,undefined)
 await assert.rejects(original.fetch(blobURL))
})
