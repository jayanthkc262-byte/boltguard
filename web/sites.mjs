// Reference locations only. No sensors at these landmarks are linked to BoltGuard.
export const places=[
 ['KAV','Kaveri River Bridge','Virtual lab','Concept',null,null,'truss','Steel truss','Asia/Kolkata',0xce481a],
 ['BWS','Bandra–Worli Sea Link','Mumbai','India',19.031,72.816,'stay','Cable-stayed','Asia/Kolkata',0xd9dee1],
 ['HWH','Howrah Bridge','Kolkata','India',22.585,88.347,'cantilever','Cantilever truss','Asia/Kolkata',0x8a989f],
 ['DEL','Signature Bridge','Delhi','India',28.705,77.234,'spar','Asymmetric cable-stayed','Asia/Kolkata',0xe5e4df],
 ['BGB','Bogibeel Bridge','Dibrugarh','India',27.409,94.76,'rail','Road and rail truss','Asia/Kolkata',0x8899a2],
 ['GGB','Golden Gate Bridge','San Francisco','USA',37.82,-122.479,'suspension','Suspension','America/Los_Angeles',0xcc4121],
 ['NYC','Brooklyn Bridge','New York','USA',40.706,-73.996,'hybrid','Suspension and stays','America/New_York',0x998074],
 ['SYD','Sydney Harbour Bridge','Sydney','Australia',-33.852,151.211,'arch','Steel through arch','Australia/Sydney',0x435463],
 ['AKS','Akashi Kaikyō Bridge','Kobe','Japan',34.617,135.021,'suspension','Suspension','Asia/Tokyo',0x95b7bd],
 ['MIL','Millau Viaduct','Millau','France',44.079,3.022,'multi','Multi-span cable-stayed','Europe/Paris',0xdce1dd],
 ['LIS','25 de Abril Bridge','Lisbon','Portugal',38.69,-9.177,'suspension','Suspension','Europe/Lisbon',0x982c24]
].map(([id,name,city,country,lat,lon,shape,type,tz,color],index)=>({id,name,city,country,lat,lon,shape,type,tz,color,index}))
import {additions} from './catalogue.mjs'
for(const p of places)Object.assign(p,{length:120,kind:p.id==='BGB'?'rail':'major',load:p.id==='BGB'?'rail':'road'})
for(const p of additions)places.push({...p,index:places.length})
const clocks=new Map()
export function localTime(place,t=Date.now()){
 if(!clocks.has(place.tz))clocks.set(place.tz,new Intl.DateTimeFormat('en-GB',{timeZone:place.tz,timeStyle:'medium',hour12:false}))
 return clocks.get(place.tz).format(t)
}
export function jointName(place,n){
 return place.index===0?n.name:['Entry support','Entry deck','Midspan A','Midspan B','Exit deck','Exit support'][n.station/24]
}
export function layoutPoint(p,india=false){
 return india?[(p.lon-63)/38*100,(38-p.lat)/33*100]:[(p.lon+180)/3.6,(90-p.lat)/1.8]
}
export function diagnostic(row,prev,offline=false){
 if(!row||offline)return null
 const validStep=prev&&row.seq===prev.seq+1&&row.uptime>prev.uptime
 return {ms:row.ms,count:row.n,adc:row.adc,min:row.lo,max:row.hi,spread:row.hi-row.lo,edges:row.edges,
 hz:(row.n*1000/row.ms).toFixed(1),rate:(row.edges*1000/row.ms).toFixed(2),
 cycle:validStep?row.uptime-prev.uptime:null,uptime:row.uptime,
 gap:prev&&row.seq>prev.seq?row.seq-prev.seq-1:null,coverage:(100*row.n/Math.ceil(row.ms/10)).toFixed(1)}
}
export const parts=[
 ['Arduino UNO Q','1','MCU + Linux MPU','Samples both inputs and forwards complete windows over Arduino Router.','Check the sampler sequence and board uptime.'],
 ['FSR402','1','3V3 to A0','Relative contact pressure at the plate interface.','Keep the active disk beside the bolt hole under a smooth spreader. Never pierce it.'],
 ['Fixed resistor','1 × 10 kΩ','A0 to GND','Completes the divider with the FSR402.','Check the resistor independently with power off. Confirm the input stays within 0–3.3 V.'],
 ['SW-420 module','1','Digital output to D2','Counts both switch transitions with 100 ms cooldown.','Confirm a 3.3 V compatible supply and output, common ground and stable idle state.'],
 ['SSD1306 OLED','1 optional','D20 SDA · D21 SCL','Optional 128 × 64 display, address 0x3C.','Disabled by default. Verify bus pull-ups and 3.3 V compatibility before enabling.'],
 ['USB-C cable','1','UNO Q USB-C','Bench power and programming.','Use a suitable supply and data cable per the board manual.'],
 ['Breadboard and jumpers','1 set','Common ground','Connect the divider and digital module.','With power disconnected, check continuity and insulation.'],
 ['Steel plates','2','Unloaded fixture','Provide the contact surfaces and secure the vibration pickup.','Use a compression stop and keep the module electrically insulated.'],
 ['Bolt, nut and washers','1 set','Tabletop assembly','Hold the demonstration fixture together.','No torque or preload measurement. Do not adjust a load-bearing joint.'],
 ['Indicator LEDs','3 optional','D8, D9, D10 reserved','Excluded from the active firmware.','Leave disconnected. Driver and current limits are unverified.']
]
