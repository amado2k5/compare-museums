const {solve,zero}=require('../what-if/study.js')
const hash=s=>require('node:crypto').createHash('sha256').update(s).digest('hex').slice(0,16)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function simulations(){
 const changes=[]
 for(let i=0;i<8;i++)for(let k of [0,1,3,4,5,6])changes.push([i,k])
 for(let i=10;i<16;i++)changes.push([i,1])
 const edit=(str,[i,k])=>str.slice(0,i)+k+str.slice(i+1)
 const singles=changes.map(c=>edit(zero,c)),pairs=[]
 for(let [i,c] of changes.entries())for(let d of changes.slice(i+1))if(c[0]!==d[0])pairs.push(edit(edit(zero,c),d))
 const triples=[]
 for(let [i,a] of changes.entries())for(let [j,b] of changes.entries())if(j>i&&a[0]!==b[0])for(let c of changes.slice(j+1))if(c[0]!==a[0]&&c[0]!==b[0])triples.push(edit(edit(edit(zero,a),b),c))
 const all=[...singles,...pairs,...triples], available=new Map(all.map(r=>[hash(r),r]))
 const ids=require('../scenario-ids.json')
 if(ids.length<2000){
  const taken=new Set(ids)
  const rest=[...available.keys()].filter(id=>!taken.has(id)).sort()
  ids.push(...rest.slice(0,2000-ids.length))
  require('node:fs').writeFileSync('scenario-ids.json',JSON.stringify(ids,null,2)+'\n')
 }
 return ids.map(id=>available.get(id)).map(recipe=>{
 const {rows,credit,pairs}=solve(recipe)
 const changed=rows.flatMap((r,i)=>[r.delta?'Stop '+(i+1)+' · '+r.city+' '+(r.delta>0?'+':'')+r.delta+' yr':null,r.closed?'Close '+r.route:null].filter(Boolean))
 return {id:hash(recipe),type:'Imagined itinerary',topic:rows.some(r=>r.closed)?(rows.some(r=>r.delta)?'Date and route':'Route closure'):'Date shift',title:'Imagined · '+changed.join(' / '),recipe,conflicts:pairs.length,credit,rows}
 })
}
function comparisons(records){
 const tiers=[],keys=new Set()
 for(let q of Object.values(records)){
 const names=Object.keys(q.answers).sort()
 for(let [i,a] of names.entries())for(let b of names.slice(i+1)){
 const items=n=>{let {more=[],...r}=q.answers[n];return [r,...more].map(t=>({subject:n,...t}))}
 let tier=0
 for(let left of items(a))for(let right of items(b)){
 if(left.wikidata&&left.wikidata===right.wikidata)continue
 const identity=[left,right].map(t=>t.subject+'/'+(t.pin?t.loc:q.id)).join('|')
 if(keys.has(identity))continue
 keys.add(identity)
 const id=hash(identity)
 ;(tiers[tier++]??=[]).push({id,type:'Pair of cited examples',topic:q.topic,title:a+' and '+b+' · '+q.question,question:q.id,context:q.url,left,right})
 }
 }}
 const rows=tiers.flatMap(t=>t.sort((a,b)=>a.id.localeCompare(b.id)))
 const saved=require('node:fs').existsSync('case-ids.json')?require('../case-ids.json'):[]
 const byId=new Map(rows.map(x=>[x.id,x]))
 if(saved.some(k=>!byId.has(k)))throw Error('A published comparison lost its evidence. Review case-ids.json before release.')
 const chosen=saved.map(k=>byId.get(k)), buckets=new Map()
 for(let r of rows)if(!saved.includes(r.id)){
 const k=r.left.subject+'|'+r.right.subject
 if(!buckets.has(k))buckets.set(k,[])
 buckets.get(k).push(r)
 }
 while(chosen.length<2000&&buckets.size){
 for(let [k,list] of buckets){
 if(chosen.length>=2000)break
 chosen.push(list.shift())
 if(!list.length)buckets.delete(k)
 }
 }
 if(saved.length!==chosen.length)require('node:fs').writeFileSync('case-ids.json',JSON.stringify(chosen.map(x=>x.id),null,2)+'\n')
 return chosen
}
module.exports=({host,add,route,param,records,index})=>{
 const wrap=(title,body,js='')=>'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+' · Compare</title><link rel="stylesheet" href="/style.css">'+js+'</head><body><header><div class="wrap"><a href="/" class="brand">Compare</a><a href="/comparisons/">Pairs</a><a href="/scenarios/">Imagined journeys</a></div></header><main class="doc">'+body+'</main><footer><a href="/api/">API and MCP</a> AI-built examples · No human review</footer></body></html>'
 index.library={}
 for(let [kind,entries] of [['comparison',comparisons(records)],['scenario',simulations()]]){
 if(entries.length!==2000||new Set(entries.map(x=>x.id)).size!==entries.length)throw Error('Library failed uniqueness or size check')
 const imagined=kind==='scenario',path='/'+kind+'s/',api='/api/v1/'+kind+'/',name=imagined?'Imagined journeys':'Pairwise comparisons'
 const listings=[]
 for(let [idx,r] of entries.entries()){
 r.edition=idx<1000?1:2
 const url=host+path+r.id+'/',href=host+api+r.id+'.json'
 let body='<p class="eyebrow">'+esc(r.topic)+'</p><h1>'+esc(r.title)+'</h1>'
 if(imagined){
 body+='<p>Imagined test of one documented journey. Changes affect the order of dates or the use of a route. No alternative history is asserted.</p><p><a href="/what-if/#'+r.recipe+'">Adjust this imagined journey →</a></p>'
 for(let [i,t] of r.rows.entries())body+='<article><h2>'+esc(t.city)+' · stop '+(i+1)+'</h2><p>Recorded · '+t.start+(t.end!==t.start?'–'+t.end:'')+' · '+esc(t.event)+'</p><p><strong>Imagined · '+t.low+(t.high!==t.low?'–'+t.high:'')+' · '+esc(t.result)+'</strong> '+esc(t.reasons.join(' '))+'</p><a href="'+esc(t.source)+'">UC Berkeley ORIAS · '+esc(t.section)+'</a></article>'
 }else{
 body+='<p>Two examples from the selected sources. Neither represents an entire collection or tradition.</p>'
 for(let a of [r.left,r.right])body+='<article><h2>'+esc(a.subject)+'</h2><p>'+esc(a.text)+'</p><p><a href="'+esc(a.url)+'">'+esc(a.source)+' · '+esc(a.loc)+'</a></p><p>'+esc((a.credits||[]).map(c=>(c.credit||c.source)+' · '+c.terms).join(' | ')||'See source for terms')+'</p></article>'
 body+='<a href="'+r.context+'">Read the other examples →</a>'
 }
 body+='<p><a href="'+href+'">JSON record</a> · <a href="'+path+'">All '+name.toLowerCase()+'</a></p>'
 add(path+r.id+'/',wrap(r.title,body),'text/html')
 add(api+r.id+'.json',{...r,url})
 listings.push({id:r.id,edition:r.edition,topic:r.topic,title:r.title,url,href,detail:imagined?r.conflicts+' date conflicts':r.left.text+' / '+r.right.text})
 }
 index.library[kind]={count:listings.length,href:host+api+'index.json',url:host+path}
 add(api+'index.json',{kind,items:listings})
 route(api+'index.json','List '+name)
 route(api+'{id}.json','Get one '+kind+' with its sources',[param('id')])
 const intro=imagined?'2,000 imagined edits to Ibn Battuta’s itinerary. Try a different date, close a route or combine up to three changes. Each test checks eight stops against one account.':'2,000 pairs of sourced examples across 60 questions. Compare a specific practice, place or object. A topic can contain more than one pair for the same two subjects.'
 let content='<p class="eyebrow">Collection · 2,000 cases</p><h1>'+name+'</h1><p>'+intro+'</p><div class="flex"><input id="term" aria-label="Search cases" placeholder="Search '+(imagined?'cities and routes':'subjects and records')+'" style="margin:0;min-width:0"><select id="topic" aria-label="Choose topic"><option value="">All topics</option>'+[...new Set(listings.map(x=>x.topic))].sort().map(t=>'<option>'+esc(t)+'</option>').join('')+'</select><select id="edition" aria-label="Case edition"><option value="">All cases</option><option value="1">First 1,000</option><option value="2">Next 1,000</option></select></div><p id="found" aria-live="polite"></p><p><a href="/api/v1/'+kind+'/index.json">Full catalogue · JSON</a> · <button id="subset" class="text">Export matches</button> · <button id="clear" class="text">Clear filters</button></p><section id="results">'+listings.map(x=>'<article data-edition="'+x.edition+'" data-source="'+esc(x.href)+'" data-topic="'+esc(x.topic)+'"><small>'+esc(x.topic)+'</small><h3><a href="'+x.url+'">'+esc(x.title)+'</a></h3><p>'+esc(x.detail)+'</p></article>').join('')+'</section><button class="outline" id="more">Show more</button>'
 add(path,wrap(name,content,'<script defer src="/library.js"></script>'),'text/html')
 }
 add('/library.js',require('fs').readFileSync('tools/browse.js'),'text/javascript')
}
