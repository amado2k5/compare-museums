// The related records share an explicit bibliographic relationship or a named entity.
// This index is an exploration aid, not a causal graph.
module.exports=function connect(data){
 const byURL=new Map(data.map(x=>[x.sourceUrl,x])),byKey=new Map()
 const references=x=>x.links.filter(([label,kind])=>!['Medium','during reign'].includes(kind)&&label.length>2)
 const key=([label,kind,href])=>kind==='Connected place'?href:kind==='Maker credit'?'maker/'+label:'name/'+label
 for(const x of data)for(const ref of references(x)){
  const k=key(ref)
  if(!byKey.has(k))byKey.set(k,[])
  byKey.get(k).push(x)
 }
 for(const x of data){
  const related=new Map()
  for(const r of references(x)){
   const candidates=[byURL.get(r[2]),...byKey.get(key(r))]
   const other=candidates.find(y=>y&&x!==y&&y.effect!==x.effect)||candidates.find(y=>y&&x!==y)
   if(other)related.set(other.id,{id:other.id,subject:other.subject,via:r[0],period:other.period})
  }
  x.continueWith=[...related.values()].slice(0,3)
 }
}
