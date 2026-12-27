export const defaults={warn:8,critical:16,vib:8,high:16,hold:2}
export function valid(x){
 return x && ['adc','lo','hi','edges','n','ms','seq','uptime'].every(k=>Number.isInteger(x[k])&&x[k]>=0&&x[k]<=4294967295)
 && x.v===1 && x.lo<=x.adc&&x.adc<=x.hi&&x.hi<=4095&&x.ms>=5000&&x.ms<=5500
 && x.n>0&&x.n<=Math.ceil(x.ms/10)&&x.edges<=Math.min(x.n,Math.ceil(x.ms/100))
}
export function quality(x){
 if(!valid(x))return 'Invalid window'
 if(x.n<450)return 'Sparse samples'
 if(x.lo===x.hi||x.adc<4||x.adc>4091)return 'Check sensor'
 return 'Good'
}
export const stale=(t,now=Date.now())=>!t||now-t>16000||t>now+2000
export const drift=(x,b)=>b?100*(x.adc-b)/b:null
export function baseline(rows){
 const a=rows.slice(-5)
 if(a.length!==5||a.some(x=>quality(x)!=='Good'))return null
 const vals=a.map(x=>x.adc),mean=vals.reduce((a,b)=>a+b)/5
 return Math.max(...vals)-Math.min(...vals)>mean*.06?null:Math.round(mean)
}
export function detect(prev,x,b,c=defaults){
 if(quality(x)!=='Good'||!b)return {level:-1,why:!b?'Baseline required':quality(x)}
 const d=Math.abs(x.adc-b)*100/b,e=x.edges
 let prior=Math.max(0,prev?.level||0)
 let target=0,reason=''
 for(const [l,ad,v] of [[2,c.critical,c.high],[1,c.warn,c.vib]]){
  const h=prior>=l ? 0.8 : 1
  const causes=[d>=ad*h?'Pressure deviation':'',e>=v*h?'Vibration':''].filter(Boolean)
  if(causes.length){target=l;reason=causes.join(' + ');break}
 }
 const elevated=target>0?(prev?.elevated||0)+1:0, count=prev?.target===target?prev.count+1:1
 const level=count>=c.hold?target:(elevated>=c.hold?Math.max(1,prior):prior)
 return {level,elevated,count,target,pending:target!==level,why:target!==level?(reason||'Recovery')+' pending':reason||'Within reference bands'}
}
export function synthetic(i,scenario,joint,response=0,site=0){
 const base=({ 'J-01':2480,'J-02':2110,'J-03':2360,'J-04':2570,'J-05':2240,'J-06':2420 })[joint]||2480,k=i+base+site*37+(site>=11?site*.173:0)
 const noise=n=>Math.sin(n*1.38)*7+Math.sin(n*.33)*12+Math.sin(n*.13)*16+Math.cos(n*7.728)*9
 const adc=Math.round(base+noise(k)-Math.round(response*26)+(scenario==='Baseline drift'?-base*.113:scenario==='Critical drop'?-base*.235:0))
 const edges=Math.min(7,Math.round(response*3)+Math.floor(2.5+Math.sin(k*2.85)*1.65+Math.sin(k*.43)*.8)+(i%13===0?2:0))+(scenario==='High vibration'?12:0)
 return {v:1,adc,edges:scenario==='High vibration'?Math.min(15,edges):edges,n:500-i%3,lo:adc-18,hi:adc+20,ms:5000,seq:i,uptime:i*7000}
}
// Mean distance to five neighbors in an illustrative reference set. No safety label.
export function distance(x,b,model){
 if(!b||quality(x)!=='Good')return null
 const ds=model.points.map(([p,e])=>Math.hypot((drift(x,b)-p)/model.scale[0],(x.edges-e)/model.scale[1])).sort((a,b)=>a-b)
 return ds.slice(0,5).reduce((a,b)=>a+b)/5
}
export const fields=['source','device','time','trial','condition','v','seq','uptime','ms','n','lo','adc','hi','edges','baseline','status']
export function csv(rows){return [fields.join(','),...rows.map(x=>fields.map(k=>{
 const v=String(x[k]??'')
 if(!/^[a-zA-Z0-9 ._:+-]*$/.test(v)||/^[=+\-@]/.test(v))throw Error('Unsafe field')
 return v
}).join(','))].join('\r\n')}
export function readCSV(text){
 if(text.length>1500000)throw Error('File exceeds 1.5 MB')
 const lines=text.trim().split(/\r?\n/)
 if(lines.shift()!==fields.join(',')||!lines.length||lines.length>5000)throw Error('Choose a BoltGuard export with 1–5,000 windows.')
 let last=0,device,src
 return lines.map((l,i)=>{
 const vals=l.split(','),r={}
 fields.forEach((k,j)=>r[k]=j>=5&&j<=14?Number(vals[j]):vals[j])
 const t=Date.parse(r.time)
 if(vals.length!==fields.length||!valid(r)||!Number.isFinite(t)||t<=last||vals.slice(5,14).some(x=>!/^\d+$/.test(x))||
 !/^(DEMO|REPLAY|HARDWARE)$/.test(r.source)||!/^[A-Za-z0-9][\w.-]{0,31}$/.test(r.device)||vals.some(v=>!/^[a-zA-Z0-9 ._:+-]{0,60}$/.test(v)||/^[=+\-@]/.test(v))||
 (i&&(device!==r.device||src!==r.source))||!(r.baseline>=0&&r.baseline<=4095))throw Error('Invalid, mixed or unordered record on line '+(i+2))
 last=t;src=r.source;device=r.device
 return r
 })
}
