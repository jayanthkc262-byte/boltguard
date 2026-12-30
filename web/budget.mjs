// User quotations are held as whole paise. A missing price is not a zero quotation.
export function quote(parts,quantities,prices){
 const items=parts.map(([name],i)=>{
  const qty=quantities[i],raw=prices[i]
  if(!Number.isInteger(qty)||qty<0||qty>999)throw Error('Enter a whole quantity from 0 to 999.')
  if(raw!==''&& !/^\d{1,8}(\.\d{1,2})?$/.test(raw))throw Error('Enter a non-negative price with up to two decimal places.')
  const paise=raw===''?null:Math.round(Number(raw)*100)
  return {name,qty,paise,cost:paise===null?null:paise*qty}
 })
 return {items,total:items.reduce((s,x)=>s+(x.cost||0),0),missing:items.filter(x=>x.qty&&x.paise===null).length}
}
export function quoteCSV(q){
 const rupees=n=>n===null?'':(n/100).toFixed(2)
 return ['Component,Quantity,Unit_INR,Subtotal_INR',...q.items.map(x=>['"'+x.name.replaceAll('"','""')+'"',x.qty,rupees(x.paise),rupees(x.cost)].join(',')),'Quoted subtotal,,,'+rupees(q.total),'Unpriced lines,'+q.missing+',,'].join('\r\n')
}
