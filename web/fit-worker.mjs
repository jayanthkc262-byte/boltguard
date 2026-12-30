import {rankCandidates} from './inference.mjs?asset=c582a9791a2f'
self.onmessage=({data:{model,load,speed,observed}})=>{
 try{postMessage(rankCandidates(model,load,speed,observed))}
 catch{postMessage({error:true})}
}
