// Small uncompressed XLSX writer. Strings are inert inline cells, never formulas.
const utf=s=>new TextEncoder().encode(s)
function bytes(...parts){
 const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0))
 let pos=0
 for(const p of parts){out.set(p,pos);pos+=p.length}
 return out
}
const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)]
function crc32(b){
 let c=-1
 for(const v of b){c^=v;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1}
 return ~c
}
function zip(entries){
 let off=0;const items=[],central=[]
 for(const [key,val] of Object.entries(entries)){
  const file=utf(key),data=utf(val)
  const h=[20,0,0,0,0,0,0,0,33,0,...u32(crc32(data)),...u32(data.length),...u32(data.length),...u16(file.length),0,0]
  const local=bytes([80,75,3,4,...h],file,data)
  items.push(local)
  central.push(bytes([80,75,1,2,20,0,...h,...Array(10).fill(0),...u32(off)],file));off+=local.length
 }
 const index=bytes(...central),n=items.length
 return bytes(...items,index,[80,75,5,6,0,0,0,0,...u16(n),...u16(n),...u32(index.length),...u32(off),0,0])
}
const xml=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function workbook(tables){
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',sheet='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
 const links=body=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+body+'</Relationships>'
 const files={'_rels/.rels':links('<Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/>')}
 let types='',sheets='',rels=''
 Object.entries(tables).forEach(([name,rows],i)=>{
  const id=i+1,key='worksheets/sheet'+id+'.xml'
  types+='<Override PartName="/xl/'+key+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
  sheets+='<sheet name="'+xml(name)+'" sheetId="'+id+'" r:id="rId'+id+'"/>'
  rels+='<Relationship Id="rId'+id+'" Type="'+rel+'/worksheet" Target="'+key+'"/>'
  files['xl/'+key]='<worksheet xmlns="'+sheet+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="24" width="22" customWidth="1"/></cols><sheetData>'+rows.map(r=>'<row>'+r.map(v=>Number.isFinite(v)?'<c><v>'+v+'</v></c>':'<c t="inlineStr"><is><t>'+xml(v)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>'
 })
 files['xl/workbook.xml']='<workbook xmlns="'+sheet+'" xmlns:r="'+rel+'"><sheets>'+sheets+'</sheets></workbook>'
 files['xl/_rels/workbook.xml.rels']=links(rels)
 files['[Content_Types].xml']='<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+types+'</Types>'
 return zip(files)
}
