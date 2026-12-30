import * as T from './vendor/three.mjs'
import {Water} from './vendor/Water.mjs'
import {members,supports} from './frames.mjs'
const V=T.Vector3
// Linear radiance, including a high-intensity sun disk. No downloaded panorama.
function atmosphere(night,wet){
 const w=512,h=256,data=new Uint16Array(w*h*4), sun=new V(-.58,.39,-.72).normalize()
 const a=new T.Color(night?0x526489:wet?0xb1c8d0:0xffdbb7),b=new T.Color(night?0x07122c:wet?0x485a70:0x2571bc)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const elev=((y+.5)/h-.5)*Math.PI,az=((x+.5)/w-.5)*Math.PI*2
  const s=Math.sin(elev),c=Math.cos(elev),d=Math.max(0,sun.dot(new V(c*Math.cos(az),s,c*Math.sin(az))))
  const glow=(Math.pow(d,18)*.38+Math.pow(d,750)*2+Math.pow(d,5200)*26)*(night?.035:wet?.04:1)
  const col=a.clone().lerp(b,Math.pow(Math.abs(s),.49))
  const cloud=Math.sin(az*15+elev*7)+.46*Math.cos(az*45-elev*53)+Math.sin(az*6-elev*32)
  if(s>0)col.lerp(a,Math.min(.5,Math.max(0,cloud-.58)*.36))
  col.multiplyScalar(s<0?.42:night?.68:1.28)
  const k=(y*w+x)*4
  ;[col.r+glow,col.g+glow*.82,col.b+glow*.61,1].forEach((v,i)=>data[k+i]=T.DataUtils.toHalfFloat(v))
 }
 const t=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
 t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter
 return t
}
function ripples(){
 const n=256,buf=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const a=x/n*2*Math.PI,b=y/n*2*Math.PI,k=(x+n*y)*4
  buf[k]=127+18*Math.cos(16*a+8*b)+10*Math.cos(31*a-13*b)
  buf[k+1]=127+22*Math.sin(b*22+3*Math.sin(a*4))+12*Math.cos(47*b+3*a)
  buf[k+2]=248;buf[k+3]=255
 }
 const t=new T.DataTexture(buf,n,n);t.wrapT=t.wrapS=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
}
function random(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
// Ray integration of an exponentially decaying height fog, with drifting density.
function mist(){
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.BackSide,
  uniforms:{uTime:{value:0},tint:{value:new T.Color(0xb0c9d0)}},
  vertexShader:'varying vec3 point;void main(){vec4 p=modelMatrix*vec4(position,1.);point=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`varying vec3 point;uniform float uTime;uniform vec3 tint;
  void main(){vec3 ray=normalize(point-cameraPosition);float tau=0.;
   for(int i=0;i<12;i++){
    vec3 p=cameraPosition+ray*(float(i)+.5)*16.;
    float d=.60+.19*sin(p.x*.10+p.z*.12+uTime*.45)+.15*cos(p.z*.25-uTime*.35);
    tau+=d*exp(-max(p.y,0.)*.062)*.083;
   }
   gl_FragColor=vec4(tint,1.-exp(-tau));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 })
 return new T.Mesh(new T.SphereGeometry(440,24,12),material)
}
export function makeViewer(lost){
 const canvas=document.createElement('canvas')
 const context=canvas.getContext('webgl2',{antialias:true,alpha:false})
 if(!context)throw Error('WebGL 2 unavailable')
 const renderer=new T.WebGLRenderer({canvas,context,antialias:true})
 canvas.addEventListener('webglcontextlost',lost)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping
 return assemble(renderer,canvas)
}
export function assemble(renderer,canvas){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,2,.4,950)
 const sun=new T.DirectionalLight(0xffe0b8,3.4)
 sun.position.set(-55,85,48);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-99,right:99,top:75,bottom:-75,near:1,far:240})
 sun.shadow.normalBias=.075;sun.shadow.bias=-.00035
 const ambient=new T.HemisphereLight(0xe6f6ff,0xa3bdc7,.81)
 scene.add(sun,ambient)
 const sea=new Water(new T.PlaneGeometry(1300,1200),{textureWidth:512,textureHeight:256,waterNormals:ripples(),sunDirection:sun.position.clone().normalize(),waterColor:0x125560,distortionScale:1.25,fog:true})
 sea.rotation.x=-Math.PI/2;sea.material.uniforms.size.value=3.2;scene.add(sea)
 const vapor=mist();scene.add(vapor)
 const rainData=new Float32Array(1800*3)
 const rnd=random(11)
 for(let i=0;i<rainData.length;i+=6){
  const x=200*rnd()-100,y=75*rnd(),z=140*rnd()-48
  rainData.set([x,y,z,x+.19,y-1.25,z],i)
 }
 const drops=new T.BufferGeometry()
 drops.setAttribute('position',new T.BufferAttribute(rainData,3))
 const rain=new T.LineSegments(drops,new T.LineBasicMaterial({color:0xd9f6ff,transparent:true,opacity:.44,depthWrite:false}))
 scene.add(rain)
 const cube=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(.5,.5,1,14),sphere=new T.SphereGeometry(.5,16,10)
 const materials=new Map()
 function mat(c,m=.35,r=.54,glow=0){
  const key=[c,m,r,glow].join('/')
  if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:glow,emissiveIntensity:2}))
  return materials.get(key)
 }
 let structure=null,cars=[],selected,sky,climate,host,width=0,height=0,last=-1,angle=.12,pitch=.13,drag,pending=true,previous
 function group(build){
  const group=new T.Group(),sets=new Map()
  function block(material,x,y,z,w,h,d,rz=0,geo=cube,rx=0){
   const key=material.id+':'+geo.id
   if(!sets.has(key))sets.set(key,{material,geo,list:[]})
   const obj=new T.Object3D();obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,0,rz);obj.updateMatrix()
   sets.get(key).list.push(obj.matrix)
  }
  build(block)
  for(const {material,geo,list} of sets.values()){
   const mesh=new T.InstancedMesh(geo,material,list.length)
   mesh.castShadow=mesh.receiveShadow=true;list.forEach((mx,i)=>mesh.setMatrixAt(i,mx));group.add(mesh)
  }
  return group
 }
 const concrete=mat(0xaaa698,.06,.9),asphalt=mat(0x313b43,.06,.94),steel=mat(0x9ca8ac,.72,.35),white=mat(0xfaf2d8,.08),black=mat(0x151b20,.09,.9),glass=mat(0x194067,.65,.14),light=mat(0xffe7a3,.05,.5,0xffbd56)
 const walkers=[],trains=[]
 const truckColors=[0xff961f,0xfff8ec,0x1579cf,0xe14f29,0xaea9aa,0xf7e7d5]
 for(let i=0;i<6;i++){
  const large=i%3===0,paint=mat(truckColors[i],.28,.31)
  const human=group(b=>{
    b(paint,0,2.2,0,.95,1.6,.75);b(black,0,3.45,0,.74,.78,.75)
    for(const k of [-1,1]){b(black,k*.4,.78,0,.34,1.7,.34,k*.34);b(paint,k*.7,2.2,0,.32,1.45,.4,k*.4)}
  })
  const wagon=group(b=>{
    b(white,0,2.8,0,22,4,4.2);b(black,0,.65,0,19,1.3,3.4)
    for(const side of [-1,1]){
     b(steel,0,1.55,side*2.1,22,.5,.16)
     for(let x=-9;x<=9;x+=3)b(glass,x,3.25,side*2.1,2,1.48,.16)
    }
  })
  walkers.push(human);trains.push(wagon);scene.add(human,wagon)
  const vehicle=group(b=>{
   if(i===3){
    b(asphalt,0,.84,0,15.6,.85,2.8);b(paint,0,2.7,0,15.6,3.2,2.85);b(white,0,4.36,0,15.7,.14,2.9)
    for(const z of [-1.46,1.46])for(let j=-6;j<7;j+=2)b(glass,j,3.08,z,1.8,1.59,.08)
    b(glass,7.84,3,0,.09,1.85,2.64)
   }else if(large){
    b(asphalt,0,.92,0,16,1,2.6);b(white,-1.98,2.95,0,12.8,3.55,2.8)
    b(paint,6.2,2.04,0,3.2,3.3,2.75);b(glass,6.5,2.9,0,2.72,1.17,2.81)
    for(let x=-8;x<4.4;x+=.6)b(steel,x,3,0,.065,3.24,2.84)
    b(paint,-2,1.53,0,12.7,.2,2.9)
   }else{
    b(paint,0,.92,0,5.6,1.13,2.35);b(glass,-.25,1.78,0,3.2,.86,2.14);b(paint,-.25,2.2,0,3.23,.17,2.18)
   }
   for(const z of [-.85,.85])b(light,large?7.88:2.82,1,z,.11,.36,.48)
   for(const x of large?[-7,-5.3,2.5,6.4]:[-1.73,1.73]){
    b(black,x,.56,0,1.25,large?3:2.55,1.25,0,cyl,Math.PI/2)
    b(steel,x,.56,0,.62,large?3.1:2.65,.62,0,cyl,Math.PI/2)
   }
  })
  vehicle.rotation.y=i%2?Math.PI:0;cars.push(vehicle);scene.add(vehicle)
 }
 function build(p){
  if(structure){scene.remove(structure);structure.traverse(o=>{if(o.isInstancedMesh)o.dispose()})}
  const metal=mat(p.color,.58,.37),randomValue=random(41+p.index)
  structure=group(b=>{
   b(asphalt,0,15.1,0,204,1.4,11.6)
   const profile=members(p.shape)
   for(const z of [-5.7,5.7]){
    for(const [x,y,u,v,w] of profile){
     const a=Math.atan2(v-y,u-x),l=Math.hypot(v-y,u-x),c=w<.46?steel:metal
     b(c,(x+u)/2,15+(y+v)/2,z,l+w*.4,w,w,a)
     if(w>.8)b(c,(x+u)/2,15+(y+v)/2,z+.5*w,l,.19,w*.17,a)
    }
    for(let i=0;i<6;i++){
     const x=-60+24*i
     b(metal,x,15.3,z,4.1,2.7,2.25)
     for(let j=-1;j<=1;j++)for(let k of [-.5,.5])b(steel,x+j,15.2+k,z+1.17,.35,.2,.35,0,cyl,Math.PI/2)
    }
    b(steel,0,17,z,200,.19,.24)
    for(let x=-98;x<100;x+=2.5)b(steel,x,16.35,z,.12,1.4,.12)
   }
   if(p.load==='rail'){
    for(const z of [-1.45,1.45])b(steel,0,16, z,200,.27,.28)
    for(let x=-100;x<100;x+=2)b(black,x,15.88,0,.35,.16,4.4)
   }
   if(p.load==='road')for(let x=-100;x<100;x+=4)b(white,x,15.82,0,2.1,.02,.2)
   if(['truss','rail'].includes(p.shape))for(let x=-48;x<=48;x+=24)b(metal,x,36,0,1.4,1.42,12)
   if(['suspension','hybrid'].includes(p.shape))for(let x of [-48,48])for(let h of [24,33,42])b(metal,x,h,0,2,1.68,13)
   for(const x of supports(p.shape)){
    b(concrete,x,5,0,6.3,17,11.3);b(concrete,x,12.8,0,8,2.3,14);b(concrete,x,.5,0,9,2,14)
    for(let j=-2;j<=2;j++)b(concrete,x+j,6,5.7,.55,10,.48)
   }
   const urban=p.kind==='urban'||['NYC','BWS','HWH','SYD','DEL','LIS','BR0','BR30','BR49','BR50','BR51','BR52','BR57','BR58','BR119'].includes(p.id)
   for(let i=0;i<56;i++){
    const x=randomValue()*810-405,z=-105-randomValue()*160
    if(urban){
     const h=randomValue()**2*56+7,w=randomValue()*12+6
     b(mat([0x738698,0x92a0a6,0x6c838f][i%3],.12,.65),x,h/2,z,w,h,w)
     for(let j=4;j<h;j+=3.4)b(glass,x,j,z+w/2,w*.87,.85,.1)
    }else b(mat([0x375f52,0x356053,0x354e4e][i%3],.04,.99),x,-6,z,75+randomValue()*110,36+randomValue()*105,67,0,sphere)
   }
   for(let x of [-132,132])b(mat(0x485e3e,0,.98),x,-7,3,116,44,95,0,sphere)
  })
  scene.add(structure)
 }
 function mount(box,p,w){
  host=box
  box.querySelector('canvas').replaceWith(canvas);canvas.id='render3d';canvas.setAttribute('aria-label','Drag to orbit the simulated bridge. Double click to reset.')
  if(selected!==p){build(p);selected=p;angle=.12;pitch=.13}
  if(climate!==w){
   climate=w;const night=w==='Night',wet=w==='Monsoon'
   sky?.dispose();sky=atmosphere(night,wet);scene.environment=sky;scene.background=sky
   scene.environmentIntensity=night?.35:.8;sun.intensity=night?.49:wet?1.05:3.65
   sun.color.set(night?0x9abaff:wet?0xe1f3ff:0xffe0bd)
   renderer.toneMappingExposure=night?.69:wet?.88:1.07
   ambient.intensity=night?.32:1;rain.visible=vapor.visible=wet
   scene.fog=new T.FogExp2(night?0x182a4c:wet?0x91a9b5:0xa7c5d3,wet?.0042:.0026)
   sea.material.uniforms.sunColor.value.set(night?0x295482:wet?0x9dabb8:0xfff0ca)
  }
  pending=true
 }
 function paint(m,t,reduced,force=false){
  if(!host?.isConnected)return
  previous=[m,t,reduced]
  const w=host.clientWidth,h=host.clientHeight
  if(!w||!h)return
  if(w!==width||h!==height){
   width=w;height=h;renderer.setPixelRatio(Math.min(w<560?1.22:1.65,globalThis.devicePixelRatio||1,1450/w));renderer.setSize(w,h,false)
   camera.aspect=w/h;camera.fov=2*Math.atan(Math.max(34,76/camera.aspect)/133)*180/Math.PI;camera.updateProjectionMatrix();pending=true
  }
  if(!pending&&!force&&t>=last&&t-last<.048)return
  last=t;pending=false
  camera.position.set(133*Math.sin(angle),21+pitch*133,133*Math.cos(angle));camera.lookAt(0,21,0);camera.updateMatrixWorld()
  for(const [kind,set] of [['road',cars],['walk',walkers],['rail',trains]])set.forEach((o,i)=>{
    o.visible=kind===selected.load&&i<m.pos.length
    if(o.visible)o.position.set((m.pos[i]-450)*120/730,15.95+(kind==='walk'&&!reduced?.1*Math.sin(7*t+i):0),kind==='rail'?0:i%2?-2.6:2.6)
  })
  if(!reduced){
   sea.material.uniforms.time.value=t*(.53+(m.wind||0)*.026);vapor.material.uniforms.uTime.value=t
   if(rain.visible){
    rain.rotation.z=(m.wind||0)*.017
    const pos=drops.attributes.position
    for(let i=0;i<pos.count;i+=2){const y=(i*13.823+(75-(t*31)%75))%75;pos.setY(i,y);pos.setY(i+1,y-1.25)}
    pos.needsUpdate=true
   }
  }
  host.querySelectorAll('.jointPin').forEach((b,i)=>{
   const v=new V(i*24-60,15.3,6.89).project(camera)
   b.style.left=(v.x+1)*50+'%';b.style.top=(1-v.y)*50+'%';b.classList.toggle('under',m.signal[i]>.48)
  })
  renderer.render(scene,camera)
 }
 function repaint(){pending=true;if(previous)paint(...previous,true)}
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,angle,pitch];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(!drag)return;angle=T.MathUtils.clamp(drag[2]-(e.clientX-drag[0])*.004,-.59,.59);pitch=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.002,.02,.36);repaint()}
 canvas.onpointerup=canvas.onpointercancel=()=>drag=null
 canvas.ondblclick=()=>{angle=.12;pitch=.13;repaint()}
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{if(host?.isConnected)repaint()}).observe(canvas)
 return {mount,paint}
}
