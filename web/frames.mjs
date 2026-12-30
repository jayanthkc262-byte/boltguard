// Shared normalized bridge profiles in metres for the 2D and 3D renderers.
// These are diagrammatic proportions. The six points are never surveyed locations.
export function members(shape){
 const bars=[]
 const beam=(x,y,u,v,w=.8)=>bars.push([x,y,u,v,w])
 beam(-95,0,95,0,1.55)
 if(['beam','slab','box','walkway'].includes(shape)){
   const d=shape==='box'?13:shape==='beam'?4:2
   beam(-61,-d,61,-d,shape==='box'?2.4:1.5)
   for(const x of supports(shape))beam(x,0,x,-d,shape==='box'?3:1)
   if(shape==='walkway'){
    beam(-64,5,64,5,.6)
    for(let i=-64;i<64;i+=8){beam(i,0,i+4,5,.45);beam(i+4,5,i+8,0,.45)}
   }
 }else if(shape==='rope'){
   const h=x=>6+15*(x/60)**2
   for(const side of [-1,1]){beam(60*side,0,60*side,23,1.45);beam(60*side,21,78*side,0,.6)}
   for(let i=-60;i<60;i+=5){beam(i,h(i),i+5,h(i+5),.55);beam(i,h(i),i,0,.24)}
 }else if(shape==='stone'||shape==='under'){
   const w=shape==='stone'?40:120
   for(let a=-60;a<60;a+=w){
    const y=t=>-12+10*4*t*(1-t)
    for(let j=0;j<16;j++){
     const x=a+w*j/16
     beam(x,y(j/16),x+w/16,y((j+1)/16),1.6)
     if(j%2===0)beam(x,0,x,y(j/16),.6)
    }
   }
 }else if(shape==='truss'||shape==='rail'){
   for(let x=-60;x<60;x+=24){beam(x,0,x+12,21,1.6);beam(x+12,21,x+24,0,1.6)}
   beam(-48,21,48,21,1.9)
   if(shape==='rail'){beam(-60,-5,60,-5);for(let x=-60;x<=60;x+=6)beam(x,-5,x,0,.55)}
 }else if(shape==='cantilever'){
   const h=x=>12+18*Math.exp(-Math.pow((Math.abs(x)-48)/16,2))
   for(let x=-72;x<72;x+=6){
    beam(x,h(x),x+6,h(x+6),1.55);beam(x,0,x,h(x),.56);beam(x,x%12?h(x):0,x+6,x%12?0:h(x+6),.87)
   }
 }else if(shape==='arch'){
   const arc=x=>29*(1-(x/60)**2)
   for(let x=-60;x<60;x+=6){
     const u=arc(x),v=arc(x+6)
     beam(x,u,x+6,v,1.1);beam(x,u+5,x+6,v+5,1.35);beam(x,u,x+6,v+5,.55);beam(x,u+5,x+6,v,.55)
     if(x>-60)beam(x,0,x,u,.26)
   }
   for(let x of [-63,63])beam(x,-4,x,13,5)
 }else if(['suspension','hybrid'].includes(shape)){
   const cord=x=>Math.abs(x)<=48?7+22*(x/48)**2:29-0.73*(Math.abs(x)-48)
   for(let x of [-48,48]){
    beam(x,-1,x,31,shape==='hybrid'?4.8:2.6)
    if(shape==='hybrid')for(let i=-7;i<=7;i++)beam(x,27,x+i*4,0,.17)
   }
   for(let x=-84;x<84;x+=4){beam(x,cord(x),x+4,cord(x+4),.59);beam(x,0,x,cord(x),.19)}
 }else if(shape==='spar'){
   beam(-28,0,-42,34,2.4);beam(-18,0,-32,20,1.5)
   for(let i=0;i<17;i++)beam(-42+i*.55,34-i*1.32,61-i*4.5,0,.19)
   for(let i=0;i<6;i++)beam(-42+i*.55,34-i*1.32,-64+i*3.2,0,.28)
 }else{
   const multi=shape==='multi'
   for(let x of multi?[-48,0,48]:[-36,36]){
    const h=multi?20:30
    beam(x,0,x,h,1.6)
    for(const k of [-1,1])for(let i=1;i<=11;i++)beam(x,h*.5+h*i/23,x+k*i*(multi?2.15:3.15),0,.18)
   }
 }
 return bars
}
export function supports(shape){
 if(['stone','slab'].includes(shape))return [-60,-20,20,60]
 if(['beam','box'].includes(shape))return [-60,0,60]
 if(['suspension','hybrid','cantilever'].includes(shape))return [-48,48]
 if(shape==='multi')return [-48,0,48]
 if(shape==='stay')return [-36,36]
 if(shape==='spar')return [-28,60]
 return [-60,60]
}
