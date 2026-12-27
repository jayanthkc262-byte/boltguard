import {members,supports} from './frames.mjs'
// Side elevation in normalized scene coordinates. The load response is illustrative.
export const nodes=Array.from({length:6},(_,i)=>({
 id:'J-0'+(i+1), station:24*i, x:85+146*i, base:[2480,2110,2360,2570,2240,2420][i],
 name:['West end post','West diagonal','West midspan','East midspan','East diagonal','East end post'][i]
}))
export function influence(x,node){
 const gap=Math.abs(node.x-x)
 return Math.exp(-Math.pow(gap/100,2))
}
export function truckX(seconds){return -70+1040*Math.min(1,Math.max(0,seconds/21))}
export const station=id=>nodes.find(n=>n.id===id)
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function bar(x,y,a,b,w=14){
 const l=Math.hypot(a-x,b-y)
 return `<g transform="translate(${x} ${y}) rotate(${Math.atan2(b-y,a-x)*180/Math.PI})">
 <path d="M0 3H${l}" stroke="#5a251a" stroke-width="${w+2}"/>
 <rect x="0" y="${-w/2}" width="${l}" height="${w}" fill="url(#beam)"/>
 <path d="M0 ${1-w/2}H${l}" stroke="#ffc092" stroke-width="1.5" opacity=".85"/><path d="M0 ${w/2-2}H${l}" stroke="#762306" stroke-width="1.3"/>
 ${repeat(2,k=>repeat(3,i=>'<circle cx="'+(k?l-12-i*5:12+i*5)+'" cy="-1" r="1.25" fill="#702508" stroke="#ea956a" stroke-width=".55"/>'))}</g>`
}
function rivets(x,y){
 return `<g transform="translate(${x} ${y})"><path d="M-23 9L-14 -14 14 -14 23 9Z" fill="url(#plate)" stroke="#813812"/>${repeat(2,r=>repeat(5,j=>'<circle cx="'+(j*6-12)+'" cy="'+(r*8-8)+'" r="1.7" fill="#9c421b" stroke="#ffbb85" stroke-width=".7"/>'))}</g>`
}
const px=x=>450+x*730/120
function truss(shape){
 return members(shape).map(([x,y,u,v,w])=>w<.5?
 '<line x1="'+px(x)+'" y1="'+(242-y*5.35)+'" x2="'+px(u)+'" y2="'+(242-v*5.35)+'" stroke="#e3edf5" stroke-width="1.7"/>':
 bar(px(x),242-y*5.35,px(u),242-v*5.35,Math.max(3,w*6.1))).join('')+nodes.map(n=>rivets(n.x,242)).join('')
}
function pier(x){return `<g transform="translate(${x} 250)">
<path d="M-24 11H25L30 112Q10 119-29 110Z" fill="url(#concrete)"/>
<path d="M25 12L38 7 44 105 30 112Z" fill="#646661"/>
<path d="M-41 4H41V23L27 40H-26L-41 21Z" fill="url(#concrete)"/><path d="M41 4L53 -3V16L39 33 27 40 41 22Z" fill="#5c5c58"/>
<path d="M-41 7H41M-28 42H27M-29 97H29" stroke="#46433b" stroke-opacity=".4" stroke-width="2"/>
<path d="M-29 111h60l12-6" stroke="#edefdf" opacity=".8" stroke-width="2"/>
<path d="M-29 114l59 2 -7 66h-45Z" fill="#0b2626" opacity=".29"/>
</g>`}
function wheels(...positions){return positions.map(x=>`<g transform="translate(${x} -5)"><circle r="6" fill="#141a21"/><circle r="3.4" fill="#92989a"/><circle r="1.8" fill="#434d53"/></g>`).join('')}
const truck=`<path d="M-59-11H56V-5H-59Z" fill="#242b34"/><rect x="-62" y="-40" width="90" height="31" rx="2" fill="url(#box)" stroke="#424951" stroke-width=".8"/>
${repeat(19,i=>'<path d="M'+(i*4.5-59)+' -38v26" stroke="#6c7785" opacity=".38" stroke-width="1.1"/>')}
<path d="M31-6V-32H48Q52-32 58-16V-6Z" fill="#ffb018" stroke="#72421a"/><path d="M42 -29H49L55-18H42Z" fill="#203246"/><path d="M32-27h7v9h-7z" fill="#384457"/><rect x="52" y="-10" width="7" height="3" fill="#fff7b1"/><path d="M-60-11H26" stroke="#eb5c1c" stroke-width="2"/>${wheels(-52,-39,15,28,47)}`
function car(color){return `<path d="M-24-4V-13L-13-15 -6-22H10L17-14 26-11V-4Z" fill="${color}" stroke="#4d585d" stroke-width=".8"/><path d="M-11-14L-5-20H1V-14ZM4-20H10L15-14H4Z" fill="#1c3346"/><path d="M21-9h5" stroke="white" stroke-width="2"/>${wheels(-14,16)}`}

const walker='<g stroke="#182b46" stroke-width="3" stroke-linecap="round"><path d="M-5 0L0-10 5 0M-6-10L0-19 6-11" fill="none"/><path d="M0-10V-20" stroke="#fd9a22" stroke-width="7"/><circle cy="-25" r="3.7" stroke="none" fill="#aa6142"/></g>'
const train='<rect x="-67" y="-39" width="134" height="32" rx="7" fill="#edf2f4"/><path d="M-67-14H67" stroke="#e55522" stroke-width="5"/>'+repeat(8,i=>'<rect x="'+(i*16-61)+'" y="-34" width="12" height="13" rx="2" fill="#253851"/>')+wheels(-51,-39,39,51)
const bus='<rect x="-54" y="-38" width="108" height="31" rx="5" fill="#d8572c" stroke="#344656"/>'+repeat(8,i=>'<rect x="'+(i*13-50)+'" y="-34" width="11" height="14" rx="1" fill="#182d44"/>')+'<path d="M-53 -15H54" stroke="white" stroke-width="2"/>'+wheels(-37,36)
export function scene(place){
 const shape=place.shape,paint="#"+place.color.toString(16).padStart(6,"0")
 const diagram=`<div class="land" id="land"><div class="valley" data-place="${place.id}"></div>
 <svg class="bridge" viewBox="0 0 900 430" preserveAspectRatio="none" role="img" aria-label="Illustrative ${place.type} bridge with moving loads over a river">
 <defs>
 <linearGradient id="beam" x2="0" y2="1"><stop stop-color="#f98141"/><stop offset=".23" stop-color="${paint}"/><stop offset=".88" stop-color="${paint}"/><stop offset="1" stop-color="#f27538"/></linearGradient>
 <linearGradient id="plate" x2=".3" y2="1"><stop stop-color="#ff9254"/><stop offset="1" stop-color="#b32c0b"/></linearGradient>
 <linearGradient id="box" x2=".1" y2="1"><stop stop-color="white"/><stop offset=".7" stop-color="#d4dbe2"/><stop offset="1" stop-color="#8b98a1"/></linearGradient>
 <linearGradient id="concrete"><stop stop-color="#89867b"/><stop offset=".1" stop-color="#b2afa5"/><stop offset=".55" stop-color="#ceccc4"/><stop offset="1" stop-color="#94918a"/></linearGradient>
 <g id="steel">${truss(shape)}</g>
 </defs>
 <g id="basePiers">${supports(shape).map(x=>pier(px(x))).join('')}</g>
 <g id="deck">
 <use href="#steel" transform="translate(13 -13)" style="filter:brightness(.64)"/>
 <path d="M0 227H900V250H0Z" fill="#31363a"/><path d="M0 229h900" stroke="#babbb6" stroke-width="4"/>
 <g id="traffic">${[truck,car('#f3f7fa'),car('#2662ab'),bus,car('#d33114'),car('#d9e1e5')].map((v,i)=>'<g id="vehicle'+i+'">'+(place.load==='walk'?walker:place.load==='rail'?train:v)+'</g>').join('')}</g>
 <path d="M0 217H900M0 221H900" stroke="#c3c9cb" stroke-width="1.7"/>
 ${repeat(45,i=>'<path d="M'+(i*20)+' 217v17" stroke="#747d84" stroke-width="2"/>')}
 <use href="#steel"/><path d="M0 255h900" stroke="#3e3029" stroke-width="5"/>
 <path d="M0 257h900" stroke="#aba398" stroke-width="1.5"/>
 ${repeat(45,i=>'<path d="M'+(i*20)+' 247v-10" stroke="#752b12" stroke-width="2"/>')}</g>
 <g id="pulses">${nodes.map((n,i)=>`<g id="radiate${i}" transform="translate(${n.x} 242)" opacity="0"><circle r="27" stroke="#f9bb48" stroke-width="4" fill="#fd8d171a"/><circle r="40" stroke="#fabe49" stroke-width="2" fill="none"/></g>`).join('')}</g>
 </svg><canvas id="render3d" aria-label="Drag to orbit the simulated bridge"></canvas><div class="pinLayer">${nodes.map(n=>`<button class="jointPin" id="pin${n.id}" data-action="pick${n.id}" style="left:${n.x/9}%;top:56.28%" aria-label="Select ${n.id}"><i></i><span>${n.id}</span></button>`).join('')}</div>
 <div id="bridgeInfo"></div><div class="photoCaption">Simulated span · ${place.length} m</div><div class="raining"></div><button class="viewMode" data-action="viewMode">View 3D</button></div>`
 if(place.index===0||place.id==='GGB'||place.id==='LIS')return diagram
 return diagram.replaceAll('#5a251a','#344154').replaceAll('#ffc092','#f9fcff').replaceAll('#762306','#435770').replaceAll('#f98141','#d4dde3').replaceAll('#f27538','#65707b').replaceAll('#702508','#334356').replaceAll('#ea956a','#c1c7cd').replaceAll('#ff9254','#a6b4c0').replaceAll('#b32c0b','#546578').replaceAll('#ffbb85','#c7ced6').replaceAll('#9c421b','#4a5360')
}
export function movement(seconds,traffic,testSeconds,load='road'){
 if(load==='walk')seconds*=.42
 const x=testSeconds===null?(seconds*39+335)%1080-90:truckX(testSeconds)
 const pos=[x,910-(seconds*58+212)%980,(seconds*64+628)%980-40,980-(seconds*39+80)%1080,(seconds*56+44)%980-40,940-(seconds*49+514)%980]
 const count=traffic==='Light traffic'?2:traffic==='Heavy traffic'?6:3
 if(load==='rail')for(let i=1;i<count;i++)pos[i]=pos[0]-i*138
 const weight=i=>load==='walk'?(i===0&&testSeconds!==null?.58:.18):load==='rail'?(i===0&&testSeconds!==null?1.35:.86):(i===0?testSeconds===null?.76:1.4:i===3?.73:.12)
 return {load,pos:pos.slice(0,count),signal:nodes.map(n=>Math.min(1.8,pos.slice(0,count).reduce((v,p,i)=>v+influence(p,n)*weight(i),.05)))}
}
export function animateScene(m,seconds,reduce){
 const el=id=>document.getElementById(id)
 if(!el('land'))return
 for(let i=0;i<6;i++){
 const v=el('vehicle'+i),x=m.pos[i]
 v.style.display=x===undefined?'none':''
 if(x!==undefined)v.setAttribute('transform','translate('+x+' '+(m.load==='rail'?229:i%2?224:229)+') scale('+(i%2&&m.load!=='rail'?-.83:1)+' '+(i%2&&m.load!=='rail'?.83:1)+')')
 const a=m.signal[i],s=reduce?1:1+.09*Math.sin(seconds*14)
 const r=el('radiate'+i);r.setAttribute('transform','translate('+nodes[i].x+' 242) scale('+s+')');r.setAttribute('opacity',Math.max(0,a-.25)*.85)
 }
}
