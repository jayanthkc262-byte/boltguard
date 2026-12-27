import {connection,drawConnection} from './connections.mjs'
import {places} from './sites.mjs'
import {nodes} from './span.mjs'
const get=id=>document.getElementById(id), slides=[...document.querySelectorAll('section')]
let i=0
function show(next){
 i=Math.max(0,Math.min(slides.length-1,next))
 slides.forEach((s,j)=>s.hidden=i!==j)
 get('counter').textContent=(i+1)+' / '+slides.length
 get('prev').disabled=!i
 get('next').disabled=i===slides.length-1
 window.scrollTo(0,0)
}
get('prev').onclick=()=>show(i-1)
get('next').onclick=()=>show(i+1)
get('print').onclick=()=>window.print()
document.addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft')show(i-1)
 if(e.key==='ArrowRight')show(i+1)
})
show(0)
get('wave').setAttribute('d',Array.from({length:501},(_,x)=>(x?'L':'M')+(x+40)+' '+(115-47*Math.sin(Math.PI*x/50))).join(' '))
const c=connection(places.find(p=>p.id==='BWS'),nodes[2])
await drawConnection(get('plate'),c)
get('caption').textContent+=' · '+c.title
