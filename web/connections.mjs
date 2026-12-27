import {probes} from './joints/probes.mjs'

// Illustration choices only. The code does not infer as-built hardware or condition.
const families={
 truss:'post brace gusset rail cross shoe',
 cantilever:'shoe post rivet gusset brace roller',
 rail:'roller cross rail splice web shoe',
 stay:'bearing socket stay fan splice roller',
 multi:'bearing stay fan splice socket pad',
 spar:'shoe fan socket stay flange bearing',
 arch:'shoe brace arch rivet cross roller',
 under:'bearing web flange splice brace shoe',
 suspension:'shoe clevis hanger clamp splice roller',
 hybrid:'bearing socket clamp hanger stay shoe',
 rope:'block clevis rope timber hanger parapet',
 beam:'pad joint beam splice web bearing',
 walkway:'pad timber cross brace joint shoe',
 box:'block joint slab masonry parapet pad',
 slab:'block slab masonry parapet slab block',
 stone:'block masonry parapet slab masonry block'
}
const special={
 KAV:'post brace gusset rail cross post',
 HWH:'shoe post rivet rail brace roller',
 NYC:'block stay clevis hanger socket masonry',
 SYD:'shoe cross arch rivet brace roller',
 AKS:'bearing hanger clamp clevis splice shoe',
 MIL:'pad stay fan flange socket bearing',
 BGB:'roller web rail cross splice shoe',
 BR12:'shoe rail arch gusset cross bearing',
 BR30:'block clevis splice joint hanger masonry',
 BR57:'shoe brace cross web flange bearing',
 BR76:families.stone,BR77:families.stone,BR78:families.stone,BR88:families.stone,
 BR79:'shoe arch rivet brace flange bearing',
 BR81:'pad timber brace cross timber shoe',
 BR89:'block timber cross brace timber masonry',
 BR93:'block rope timber clevis hanger parapet',
 BR101:'pad timber clevis rope hanger block',
 BR102:'block hanger rope clevis timber parapet',
 BR104:'pad rope hanger timber clevis block',
 BR104b:'block timber rope hanger clevis pad',
 BR16:'pad joint web beam flange bearing',
 BR98:'shoe fan stay socket web bearing'
}
export const labels={
 post:'End post plate',brace:'Diagonal brace',gusset:'Truss gusset',rail:'Truss node',cross:'Cross girder',
 shoe:'Pin bearing',rivet:'Riveted node',roller:'Roller bearing',splice:'Splice plate',web:'Web stiffener',
 bearing:'Layered bearing',socket:'Cable socket',stay:'Stay anchorage',fan:'Stay cable group',pad:'Bearing pad',
 flange:'Flange plate',arch:'Arch node',clevis:'Hanger pin',hanger:'Suspender link',clamp:'Cable clamp',
 block:'Masonry support',rope:'Rope clamp',timber:'Timber stringer',parapet:'Parapet mount',
 joint:'Deck joint',beam:'Girder web',slab:'Slab edge',masonry:'Masonry mount'
}
const notes={
 'stay socket fan':'The inclined cable ends in a sleeve at the deck. The coloured plate carries the illustrated pickup.',
 'rope clamp hanger clevis':'The pair of vertical strands connects to the deck through a clamp and pin. The marker sits on the clamp housing.',
 'shoe pad bearing roller':'The bearing sits between the deck girder and its support. The pickup is shown on the member above the bearing.',
 'block masonry parapet slab':'The marker belongs to a separate surface mount. The model makes no assumption about bolts inside the masonry or slab.',
 'rail gusset arch rivet post':'The members meet at a shared plate. A single pickup represents the whole connection, including any rivets in this illustration.',
 'timber':'The plate joins the timber deck members. The pickup is attached to the plate in this illustration.',
 'web flange beam cross brace splice joint':'The marker tracks a single instrumented section of the deck through its web, splice or brace.'
}
// Environment tiles describe a setting, never a surveyed viewpoint.
const settings=[
 'GGB BR49','BWS BR0','HWH BR1 BR14','BR58',
 'BR12 BR13 BR21 BR60 BR62 BR90 BR91 BR96',
 'KAV BR8 BR20 BR24 BR73 BR74 BR93 BR97 BR101 BR102 BR104 BR104b BR108 LAB0 LAB1 LAB2 LAB5',
 'BGB BR2 BR4 BR6 BR7 BR9 BR10 BR11 BR15 BR18 BR19 BR46 BR47 LAB6',
 'DEL BR16 BR45 BR59 BR98 LAB3 LAB7',
 'BR30 BR119','NYC BR50 BR51 BR52','AKS BR3 BR32 BR33 BR36 BR37 BR39 BR40 BR41 BR42 BR43 BR48 BR53 BR54 BR56 BR61 BR63 BR64 BR83 BR92 BR110',
 'LIS BR34 BR116','BR76 BR77','BR79 BR81 BR84 BR85 BR87 BR88 LAB4',
 'BR75 BR78 BR80 BR82 BR89 BR111 BR112 BR114 BR115 LAB9','SYD'
]
const paints={
 GGB:0xcb3921,KAV:0xe65818,BWS:0xe2e3db,HWH:0x879299,DEL:0xe5e7ed,BGB:0x688597,NYC:0xb09a7a,SYD:0x425667,
 AKS:0x9aaab0,MIL:0xe9e9df,LIS:0xa4342b,BR12:0x717c86,BR13:0xdce6ed,BR16:0xbabdc0,BR30:0x3984ae,
 BR31:0xb34028,BR93:0x286d5e,BR98:0xe5dcca,BR101:0x537995,BR102:0x3c715c,BR104:0x845d33,BR104b:0xc58434
}
const palette=[0x658292,0xa44632,0xced5d3,0x2b7477,0x506686,0xb99864,0x7d8682,0xaab8bb,0x425568,0xaf542c]
export function connection(place,node){
 const j=node.station/24
 const model=(special[place.id]||families[place.shape]).split(' ')[j]
 const [u,v]=probes[model]
 const flip=j>=3
 const seed=[...place.name].reduce((a,b)=>(Math.imul(a,31)+b.codePointAt(0))>>>0,0)
 let tile=settings.findIndex(ids=>ids.split(' ').includes(place.id))
 if(tile<0){
  if(place.load==='walk')tile=13
  else if(place.kind==='urban')tile=7
  else if(place.country==='India')tile=6
  else if(['suspension','hybrid','stay','multi'].includes(place.shape))tile=10
  else tile=[4,6,13,14][seed%4]
 }
 const paint=paints[place.id]??palette[seed%palette.length]
 const scale=1.04+((seed%11)*.01)+[.04,.11,.03,.09,.06,0][j]
 const offset=((seed%17)-8)*.32+(j-2.5)*1.35
 const x=50+(flip?50-u:u-50)*scale+offset,y=50+(v-50)*scale
 return {model,paint,flip,scale,x,y,offset,tile,seed,joint:node.id,place:place.id,title:labels[model],note:Object.entries(notes).find(([group])=>group.split(' ').includes(model))[1]}
}
const source=new Map(),cache=new Map()
function asset(name){
 if(!source.has(name)){
  const img=new Image()
  img.src='joints/'+name+'.webp'
  source.set(name,img.decode().then(()=>img).catch(err=>{source.delete(name);throw err}))
 }
 return source.get(name)
}
// Only the red primer in the 3D renders takes a project colour. Preserve speculars and hardware.
function painted(img,c){
 const key=c.model+':'+c.paint
 if(cache.has(key))return cache.get(key)
 const canvas=document.createElement('canvas')
 canvas.width=img.width;canvas.height=img.height
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(img,0,0)
 const pixels=ctx.getImageData(0,0,img.width,img.height),d=pixels.data
 const rgb=[c.paint>>16,(c.paint>>8)&255,c.paint&255]
 for(let i=0;i<d.length;i+=4){
  const r=d[i],g=d[i+1],b=d[i+2],sat=r-g
  if(!d[i+3]||sat<10||r-b<22||((c.model==='timber'||c.model==='rope')&&g-b>sat*.67))continue
  const t=Math.min(1,(sat-10)/55),shade=Math.min(1.16,r/210),shine=Math.max(0,(g-95)*.64)
  for(let j=0;j<3;j++)d[i+j]=d[i+j]*(1-t)+t*(rgb[j]*shade+shine)
 }
 ctx.putImageData(pixels,0,0)
 if(cache.size>=8)cache.delete(cache.keys().next().value)
 cache.set(key,canvas)
 return canvas
}
export async function drawConnection(canvas,c){
 const [atlas,img]=await Promise.all([asset('places'),asset(c.model)])
 if(!canvas.isConnected)return
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const tw=atlas.width/4,th=atlas.height/4
 const zoom=.78+(c.seed%11)*.012,sw=tw*zoom,sh=sw*h/w
 const sx=(c.tile%4)*tw+3+(tw-sw-6)*((c.seed%13)/24+(+c.joint.at(-1)-1)/10)
 const sy=Math.floor(c.tile/4)*th+(th-sh)*.43
 ctx.save();ctx.filter='blur(2px)'
 ctx.drawImage(atlas,sx,sy,sw,sh,-6,-6,w+12,h+12);ctx.restore()
 ctx.save();ctx.translate(w*(.5+c.offset/100),h/2)
 ctx.scale(c.flip?-c.scale:c.scale,c.scale)
 ctx.drawImage(painted(img,c),-w/2,-h/2,w,h)
 ctx.restore()
 canvas.dataset.loaded='true'
}
