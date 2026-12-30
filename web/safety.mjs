import {icon} from './visual.mjs'
export const chapters=[
 [0,'Approach','Two vehicles approach a steel bridge over a river. The crossing and the incident are fictional.'],
 [4,'Loose fastener','The yellow marks drift apart. The nut rotates away from the plate, then comes off. The sensor light is a scripted cue.'],
 [10.45,'Connection failure','A section of bolt breaks away. The scene assumes additional fasteners and support capacity are lost. A loose fastener alone does not establish this outcome.'],
 [14,'Deck separation','The middle section breaks apart. The deck drops into the river as traffic approaches the opening.'],
 [17,'Vehicles fall','A yellow SUV and a blue van leave the broken road and hit the water. This is a staged animation.'],
 [21,'Emergency response','The view pulls back from the gap. Call emergency services from safety. Report the crossing and what you saw.'],
 [25,'Earlier intervention','The scene resets. The operator has closed the crossing. Red lights, a barrier and traffic cones stop both vehicles before the bridge.']
]
const $=id=>document.getElementById(id)
export const chapterAt=t=>chapters.reduce((v,[start],i)=>t>=start?i:v,0)
export const clock=t=>'0:'+String(Math.floor(t)).padStart(2,'0')
export function safetyPage(){
 return `<div class="safetyRoom">
  <div class="filmLead"><div><span class="captionFilm">ILLUSTRATIVE SCENARIO &nbsp; / &nbsp; 33 SEC</span>
  <h2>One warning, two outcomes</h2></div><a class="downloadFilm" href="BoltGuard-Safety.mp4" download>${icon('out')} Download MP4</a></div>
  <div class="filmGrid"><div class="filmDeck">
   <div class="cinema">
    <video id="film" controls playsinline preload="metadata" poster="safety-poster.webp" aria-label="Fictional bridge failure and earlier closure" aria-describedby="filmText"></video>
    <button id="playFilm" aria-label="Play safety film">${icon('play')} Play film</button>
    <div id="turnChoice" hidden><div><span class="captionFilm">PAUSED AT THE WARNING</span><h3>Which outcome do you want to see?</h3>
    <div><button id="safeCut">Earlier closure</button><button id="breakCut">Failure sequence</button></div></div></div>
   </div>
   <div class="filmRead"><b id="filmPhase">Approach</b><span id="filmTime">0:00 / 0:33</span></div>
   <p id="filmText"></p><p role="alert" id="filmError" hidden></p>
   <div class="filmTools"><button id="decisionMode">Try decision exercise</button><button id="early">Skip to prevention</button><button id="restartFilm">Restart</button></div>
  </div>
  <aside class="chapterList"><h3>Chapters</h3>${chapters.map(([t,title],i)=>'<button data-cue="'+i+'"><span>'+clock(t)+'</span>'+title+icon('play')+'</button>').join('')}
   <p>Fictional crossing. The animation assumes multiple failures. No field data or calculated failure time is shown.</p>
  </aside></div>
  <section class="safetyActions"><h2>What to do if you see damage</h2><div>
   <article><h3>Keep clear</h3><p>Stay off the damaged crossing and away from the edge. Never approach a joint to test or tighten it. Follow barriers and signed diversions.</p></article>
   <article><h3>Report the danger</h3><p>Call local emergency services from safety if anyone is in danger. In India, call <strong>112</strong>. Give the location, direction of travel and what happened. Stay out of the water.</p></article>
   <article><h3>Leave access to responders</h3><p>Notify the bridge operator. Keep emergency access clear. Only authorized teams should assess the damage and decide when to reopen.</p></article>
  </div></section>
  <details class="filmNotes"><summary>Scene descriptions and safety references</summary>
  ${chapters.map(([t,title,desc])=>'<p><b>'+clock(t)+' · '+title+'</b> &nbsp; '+desc+'</p>').join('')}
  <p>The soundtrack uses mechanical, traffic and water effects. All instructions are displayed as text. The staged sequence is independent of the six-joint study and cannot trigger alarms or control a real crossing.</p>
  <p><a href="https://112.gov.in/" target="_blank" rel="noopener">India emergency response</a> · <a href="https://www.fhwa.dot.gov/bridge/nbip/critical.pdf" target="_blank" rel="noopener">FHWA critical findings review</a> · <a href="https://rnli.org/water-safety/respect-the-water" target="_blank" rel="noopener">RNLI water safety</a></p></details>
  <a href="#study" class="backStudy">← Return to load study</a></div>`
}
export function bindSafety(){
 const v=$('film'),choice=$('turnChoice'),error=$('filmError'),play=$('playFilm')
 let waiting=false,phase=-1,disposed=false
 const cueButtons=Array.from(document.querySelectorAll('[data-cue]'))
 function sync(){
  if(disposed)return
  const t=v.currentTime
  $('filmTime').textContent=clock(t)+' / 0:33'
  const i=chapterAt(t)
  if(phase!==i){
   phase=i
   $('filmPhase').textContent=chapters[i][1]
   $('filmText').textContent=chapters[i][2]
   cueButtons.forEach((b,j)=>b.setAttribute('aria-current',i===j?'step':'false'))
  }
  if(waiting&&t>=8){
   waiting=false;v.pause();v.controls=false;v.currentTime=8
   choice.hidden=false
   $('safeCut').focus({preventScroll:true})
  }
 }
 function showError(){
  if(disposed)return
  error.hidden=false
  error.textContent='Playback is unavailable in this browser. Download the MP4 or open the scene descriptions below.'
 }
 // A static host may ignore byte ranges and silently seek back to 0.
 // Use a seekable local object URL there. Keep range streaming on localhost.
 const source=document.querySelector('.downloadFilm').href
 const controller=new AbortController()
 let localURL='',queued=null
 function start(t,exercise=false){
  if(!v.hasAttribute('src')){
   queued=[t,exercise]
   play.disabled=true
   play.textContent='Loading film…'
   return
  }
  waiting=exercise;choice.hidden=true;play.hidden=true;error.hidden=true;v.controls=true
  $('decisionMode').textContent=exercise?'Exercise · pause at 0:08':'Try decision exercise'
  if(t!==undefined)v.currentTime=t
  v.play().catch(e=>{if(e.name==='NotAllowedError'&&!disposed){
   play.hidden=true;error.hidden=false;error.textContent='Press play on the video to continue.'
  }else if(e.name!=='AbortError')showError()})
  sync()
 }
 v.ontimeupdate=sync;v.onloadedmetadata=sync;v.onerror=showError
 function ready(url){
  if(disposed)return
  v.src=url
  v.controls=true
  play.disabled=false
  play.innerHTML=icon('play')+' Play film'
  if(queued){
   const args=queued;queued=null
   start(...args)
  }
 }
 if(location.protocol==='https:' || location.search.includes('bufferFilm=1')){
  v.controls=false
  fetch(source,{signal:controller.signal}).then(response=>{
   if(!response.ok)throw new Error('Film unavailable')
   return response.blob()
  }).then(blob=>{
   if(disposed)return
   localURL=URL.createObjectURL(blob.slice(0,blob.size,'video/mp4'))
   ready(localURL)
  }).catch(()=>{if(!disposed)ready(source)})
 }else ready(source)
 v.onplay=()=>{play.hidden=true;error.hidden=true}
 v.onended=()=>{waiting=false;play.hidden=false;sync()}
 play.onclick=()=>start(0)
 $('early').onclick=$('safeCut').onclick=()=>start(25)
 $('breakCut').onclick=()=>start(8)
 $('restartFilm').onclick=()=>start(0)
 $('decisionMode').onclick=()=>start(0,true)
 for(const b of cueButtons)b.onclick=()=>start(chapters[Number(b.dataset.cue)][0])
 sync()
 if(v.error)showError()
 return ()=>{disposed=true;controller.abort();v.pause();v.removeAttribute('src');v.load();if(localURL)URL.revokeObjectURL(localURL)}
}
