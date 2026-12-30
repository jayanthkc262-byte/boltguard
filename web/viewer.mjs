let view=null,lastFrame=null,task=0,light=false,failed=false
const land=()=>document.getElementById('land')
function label(){
 const b=land()?.querySelector('.viewMode')
 if(b){b.textContent=failed?'2D · Retry 3D':light?'View 3D':view?'View 2D':'Loading 3D…';b.title='Toggle detailed 3D or lightweight view'}
}
function fallback(){
 failed=true;light=true;land()?.classList.remove('gpu')
 document.querySelectorAll('.jointPin').forEach((b,i)=>{b.style.left=(85+146*i)/9+'%';b.style.top='56.28%'})
 label()
}
export async function mountScene(p,weather){
 const token=++task,box=land()
 if(!box)return
 label()
 if(light)return
 try{
  const {makeViewer}=await import('./render.mjs')
  if(token!==task||!box.isConnected)return
  if(!view)view=makeViewer(fallback)
  view.mount(box,p,weather)
  box.classList.add('gpu')
  label()
  if(lastFrame)view.paint(...lastFrame,true)
 }catch(e){console.warn('Detailed view unavailable',e.message);fallback()}
}
export function frameScene(m,t,reduced){
 lastFrame=[m,t,reduced]
 if(view&&!light&&land()?.classList.contains('gpu')){
  try{view.paint(...lastFrame)}catch{fallback()}
 }
}
export function changeView(p,w){
 if(failed){failed=false;light=false;view=null;mountScene(p,w);return}
 if(!light){fallback();failed=false;label();return}
 light=false;mountScene(p,w)
}
