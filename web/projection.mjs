// A projected frame with two truss planes, a deflected deck, piers and a
// moving equivalent load. Geometry is diagrammatic. No GPU dependency.
import {members,supports} from './frames.mjs'
const pi=Math.PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export function viewport(canvas,site){
 const c=canvas.getContext('2d'),beams=members(site.shape),piers=supports(site.shape)
 const half=site.load==='walk'?3.5:7.5
 const tower=['stay','multi','spar','suspension','hybrid'].includes(site.shape)
 const braced=['rail','truss','cantilever','arch'].includes(site.shape)
 const tone=site.color||0x91abbf
 const rgb=[tone>>16,tone>>8&255,tone&255]
 const metal=(l,glow=0)=>'rgb('+rgb.map((x,i)=>clamp(Math.round((x*.48+[91,138,178][i]*.52)*l+glow),0,255)).join(',')+')'
 let w,h,scale,cs,sn,tilt,ox,oy,zGrid
 let lastProjection=[]
 function pt(x,y,z=0){
  const dx=x*cs-z*sn,depth=x*sn+z*cs
  return [ox+scale*dx,oy+scale*(-y*Math.cos(tilt)+depth*Math.sin(tilt))]
 }
 function line(p,q,t,col){
  c.beginPath();c.moveTo(...p);c.lineTo(...q);c.strokeStyle=col;c.lineWidth=t;c.stroke()
 }
 function poly(arr,color){
  c.fillStyle=color;c.beginPath();c.moveTo(...arr[0]);for(let j=1;j<arr.length;j++)c.lineTo(...arr[j]);c.closePath();c.fill()
 }
 function block(x,y,z,a,b,d,face,top,end){
  const A=pt(x,y,z+d),B=pt(x+a,y,z+d),D=pt(x,y+b,z+d),C=pt(x+a,y+b,z+d),E=pt(x,y+b,z),F=pt(x+a,y+b,z)
  poly([A,B,C,D],face);poly([D,C,F,E],top)
  if(sn>=0)poly([C,F,pt(x+a,y,z),B],end);else poly([A,D,E,pt(x,y,z)],end)
 }
 function post(x,y,z,X,Y,Z,t,col){
  const a=pt(x,y,z),b=pt(X,Y,Z),weight=Math.max(.65,t*scale)
  if(weight>2.6)line(a,b,weight+1,'#061c32')
  line(a,b,weight,col)
  if(weight>2.2){
   const len=Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])),i=(a[1]-b[1])/len*weight*.32,j=(b[0]-a[0])/len*weight*.32
   line([a[0]-i,a[1]-j],[b[0]-i,b[1]-j],weight*.22,'#e4fbff88')
   line([a[0]+i,a[1]+j],[b[0]+i,b[1]+j],weight*.25,'#122e4788')
  }
 }
 function disc(p,r,col){
  c.beginPath();c.arc(...p,r,0,pi*2);c.fillStyle=col;c.fill()
 }
 function draw(r,index,selected,angle,elevation,heat=false){
  const factor=Math.min(2,window.devicePixelRatio||1)
  w=canvas.clientWidth;h=canvas.clientHeight
  if(!w||!h)return []
  if(canvas.width!==Math.round(w*factor)||canvas.height!==Math.round(h*factor)){canvas.width=Math.round(w*factor);canvas.height=Math.round(h*factor)}
  c.setTransform(factor,0,0,factor,0,0);c.clearRect(0,0,w,h)
  cs=Math.cos(angle);sn=Math.sin(angle);tilt=elevation
  const rise=Math.max(...beams.map(b=>Math.max(b[1],b[3])))
  const extent=74*cs+half*Math.abs(sn)
  const dy=(66*Math.abs(sn)+half)*Math.sin(tilt)
  scale=Math.min(w/(2*extent),(h-64)/(Math.max(11,rise)+19+dy*2))
  ox=w/2;oy=h*.51+(Math.max(11,rise)-18)*scale*.41
  const peak=Math.max(...r.summary.map(v=>v.peak))
  const bend=(x,series=r.trial)=>{
    const idx=clamp((x+60)/24,0,5),i=Math.floor(idx),f=idx-i
    return -2.1*((1-f)*series[i][index]+f*series[Math.min(i+1,5)][index])/peak
  }
  c.lineCap='round'
  zGrid=-18
  for(let j=-110;j<=110;j+=5)line(pt(j,zGrid,-110),pt(j,zGrid,110),.65,j%20?'#3e83a331':'#55acd24a')
  for(let j=-110;j<=110;j+=5)line(pt(-110,zGrid,j),pt(110,zGrid,j),.65,j%20?'#3e83a331':'#55acd24a')
  for(const x of piers){
   const y=bend(x)
   block(x-4,-18,-half-2,8,2,half*2+4,'#213c53','#648296','#152c43')
   for(const z of [-half*.72,half*.72])block(x-1.85,-16,z-1.8,3.7,12+y,3.6,'#617f96','#9db7c9','#2b455f')
   block(x-3,-4.2+y,-half-1,6,2,half*2+2,'#6c8fa6','#b5c9d3','#243f54')
  }
  function plane(z,front){
   for(const [x,y,X,Y,t] of beams){
    if(x===-95)continue
    post(x,y+bend(x),z,X,Y+bend(X),z,t,t<.48?(front?'#c3e4ef':'#65889e'):metal(front?1.2:.75))
   }
  }
  plane(-half,false)
  if(braced)for(const [x,y,X,Y,t] of beams)if(y>8&&Y>8&&t>1){
   post(x,y+bend(x),-half,x,y+bend(x),half,.65,metal(.83))
   post(x,y+bend(x),-half,X,Y+bend(X),half,.38,metal(.77))
  }
  if(tower)for(const [x,y,X,Y,t] of beams)if(t>1.4&&Y>16){
   for(const a of [.24,.88])post(x+(X-x)*a,y+(Y-y)*a+bend(x),-half,x+(X-x)*a,y+(Y-y)*a+bend(x),half,1.25,metal(1.03))
  }
  for(let x=-72;x<72;x+=3){
   const y=bend(x),Y=bend(x+3)
   poly([pt(x,y,-half),pt(x+3,Y,-half),pt(x+3,Y,half),pt(x,y,half)],x%6?'#425a70':'#41576a')
   if(site.load==='rail')for(const z of [-2,2])post(x,y+.16,z,x+3,Y+.16,z,.39,'#f5f5dd')
   else if(site.load==='road')post(x,y+.12,0,x+1.5,(y+Y)/2+.12,0,.27,'#ecf1ea')
   for(const z of [-half,half]){
    post(x,y+.1,z,x,y+1.3,z,.16,'#98c5d9')
    post(x,y+1.3,z,x+3,Y+1.3,z,.18,'#d4edfa')
   }
   poly([pt(x,y,half),pt(x+3,Y,half),pt(x+3,Y-2.35,half),pt(x,y-2.35,half)],metal(.67))
   post(x,y-2.35,half,x+3,Y-2.35,half,.35,metal(1.25))
  }
  const t=index*r.step,pos=-60+120*t/r.pass
  if(t<=r.pass){
   const y=bend(pos)+.55
   if(site.load==='walk'){
    disc(pt(pos,y+4),scale*.62,'#ffe592')
    for(const side of [-1,1]){
     post(pos,y+1.6,0,pos+.82*side,y-.3,0,.42,'#ffad59')
     post(pos,y+3,0,pos+.88*side,y+2,0,.4,'#ff9a40')
    }
    post(pos,y+3.3,0,pos,y+1.4,0,.85,'#ffb95e')
   }else{
    const rail=site.load==='rail'
    block(pos-6,y+.5,-2,12,.86,4,'#c45920','#ffd886','#953920')
    block(pos-6,y+1.36,-2,8.5,3.45,4,'#ee843b','#ffce83','#a44620')
    block(pos+3,y+1.36,-2,3,2.7,4,'#ffab51','#ffe3a3','#dc6821')
    block(pos+4,y+2.7,-2.05,2,1.1,4.14,'#163251','#326180','#264458')
    if(rail)for(let i=-5;i<2;i+=2)block(pos+i,y+2.7,2,1.4,1.2,.05,'#203a4c','#658096','#223549')
    for(const x of [-4.6,-3,1,4.5]){disc(pt(pos+x,y+.4,2.1),.85*scale,'#08131c');disc(pt(pos+x,y+.4,2.1),.4*scale,'#d5e1ec')}
   }
   const a=pt(pos,y+6),b=pt(pos,y+12)
   line(b,a,2,'#ff9855');poly([a,[a[0]-5,a[1]-7],[a[0]+5,a[1]-7]],'#ff9855')
  }
  if(heat){
   // Same normalization as the deflection exaggeration. Magnitude only.
   for(let x=-60;x<60;x+=1.5){
    const y=bend(x),Y=bend(x+1.5),f=Math.min(1,Math.abs((y+Y)/4.2))
    const cold=[32,82,124],mid=[59,226,210],hot=[255,144,67]
    const col='rgb('+cold.map((v,k)=>Math.round(f<.5?v+(mid[k]-v)*2*f:mid[k]+(hot[k]-mid[k])*(2*f-1))).join(',')+')'
    const z=half+.1
    poly([pt(x,y,z),pt(x+1.5,Y,z),pt(x+1.5,Y-2.35,z),pt(x,y-2.35,z)],col)
    line(pt(x,y,z),pt(x+1.5,Y,z),2,col)
   }
  }
  plane(half,true)
  const points=[]
  for(let i=0;i<6;i++){
   const x=i*24-60
   points.push(pt(x,bend(x)-.6,half))
  }
  lastProjection=points
  for(let i=0;i<6;i++){
   const p=points[i],active=selected===i,altered=r.options.at===i&&r.options.loss>0
   const col=altered?'#ff984d':'#5eddd3'
   const halo=c.createRadialGradient(...p,0,...p,active?36:20)
   halo.addColorStop(0,col+'aa');halo.addColorStop(1,col+'00')
   disc(p,active?36:20,halo)
   if(active){c.beginPath();c.arc(...p,13,0,2*pi);c.lineWidth=1.7;c.strokeStyle=col;c.stroke()}
   disc(p,active?8:6,'#091926');disc(p,active?5.6:4.1,col)
  }
  return points
 }
 return {draw,get points(){return lastProjection}}
}
