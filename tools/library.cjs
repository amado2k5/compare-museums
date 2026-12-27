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
 if(q.study)continue // New rows are composed on demand in the question workspace and compare API.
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
 // Keep the 748 faith pairs in volume 11 and append the ten-country series.
 const supplemental=rows.filter(r=>records[r.question].section)
 return chosen.concat(supplemental.filter(r=>records[r.question].group==='faiths'),
                      supplemental.filter(r=>records[r.question].group==='countries'))
}
const fs=require('fs'),wheel=require('./wheel.cjs')
const linked=require('../connections.json'),model=require('./branches.cjs')
const data=require('../history.json').concat(require('../additional.json')).map(({url,...x})=>({...x,links:x.links||linked[url]||[],sourceUrl:url,id:hash('anchor/'+(url.includes('github.com')?url.split('/blob/')[0]+'/'+x.loc:url)),type:'Imagined historical scenario'}))
const patterns=new Map()
for(const x of data)patterns.set(x.effect,1+(patterns.get(x.effect)||0))
const trail=(x)=>[x.country,x.faith,x.period].filter(Boolean).join(' · ')
function pairHistory(){
 const groups=new Map(),out=[]
 for(const x of data.slice(0,4000)){
  if(!groups.has(x.topic))groups.set(x.topic,[])
  groups.get(x.topic).push(x)
 }
 for(const [topic,list] of groups){
  if(list.length<2)continue
  // Interleave places and periods whenever evidence permits.
  const pool=list.slice()
  while(pool.length>1){
   const a=pool.shift()
   let i=pool.findIndex(b=>b.period!==a.period&&b.country!==a.country&&b.effect!==a.effect)
   if(i<0)i=pool.findIndex(b=>b.country!==a.country)
   const b=pool.splice(Math.max(0,i),1)[0]
   out.push(pair(a,b))
  }
  if(pool.length)out.push(pair(pool[0],list[0]))
 }
 function pair(a,b){
  const side=x=>({subject:x.subject,furtherReading:x.furtherReading,text:x.text,source:x.source,url:x.sourceUrl,loc:x.loc,scenario:x.id,period:x.period,country:x.country,faith:x.faith})
  const id=hash([a.id,b.id].sort().join('/'))
  const r={id,type:'Pair of cited examples',topic:a.topic,title:a.subject+' and '+b.subject,question:'history-'+id,left:side(a),right:side(b)}
  for(const k of ['country','faith','period'])r[k]=[...new Set([a[k],b[k]].filter(Boolean))].join(' · ')
  return r
 }
 const all=out.slice(0,2000),extra=data.slice(4000)
 const topics=new Map()
 for(const x of extra){if(!topics.has(x.topic))topics.set(x.topic,[]);topics.get(x.topic).push(x)}
 // One new edge per new anchor. Prefer a different constraint in the same field.
 const used=new Set(all.map(r=>r.id))
 for(const x of extra){
  const candidates=topics.get(x.topic)
  const start=candidates.indexOf(x)
  const ordered=candidates.slice(start+1).concat(candidates.slice(0,start))
  const b=ordered.find(y=>y.effect!==x.effect&&y.country!==x.country&&!used.has(pair(x,y).id))||ordered.find(y=>!used.has(pair(x,y).id))
  if(!b)throw Error(x.topic)
  const r=pair(x,b);used.add(r.id);all.push(r)
 }
 return all
}
const wrap=(title,body,js='')=>'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+' · Compare</title><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/collection.css"><script defer src="/trial.js"></script>'+js+'</head><body><header><div class="wrap"><a href="/" class="brand">'+wheel(true)+'Compare</a><div class="flex"><a href="/comparisons/">Comparisons</a><a href="/what-if/">What if?</a><a href="/coverage/">Coverage</a><a href="/api/">API</a></div></div></header><main class="collection">'+body+'</main><footer><a href="/api/">API and MCP</a> AI-built examples · No human review</footer></body></html>'
const credit=a=>(a.credits||[]).map(c=>(c.credit||c.source)+' · '+c.terms).join(' | ')
const evidence=a=>'<article><small>'+esc(trail(a))+'</small><h2>'+esc(a.subject)+'</h2><p>'+esc(a.text)+'</p><p><a href="'+esc(a.sourceUrl||a.url)+'">'+esc(a.source)+' · '+esc(a.loc)+'</a></p><small>'+esc(credit(a))+'</small>'+(a.furtherReading||[]).map(ref=>'<p><a href="'+esc(ref.url)+'">'+esc(ref.name)+'</a></p>').join('')+(a.scenario?'<p><a href="/scenarios/'+a.scenario+'/">Imagine a change →</a></p>':'')+'</article>'
function markdown(r,url){
 const clean=t=>String(t).replaceAll('<','&lt;').replace(/([*\[\]_`])/g,'\\$1')
 const fact=a=>'### '+clean(a.subject)+'\n\n'+clean(trail(a))+'\n\n'+clean(a.text)+'\n\n['+clean(a.source+' · '+a.loc)+']('+encodeURI(a.sourceUrl||a.url).replaceAll(')','%29')+') '+clean(credit(a))+(a.furtherReading||[]).map(ref=>'\n\n['+clean(ref.name)+']('+ref.url+')').join('')
 return ['# '+(r.effect?'Imagined · ':'')+clean(r.title),url,r.effect?'## Recorded evidence\n\n'+fact(r)+'\n\n## Imagined possibility\n\n'+clean(r.effect)+'\n\n## Open question\n\n'+clean(r.ask):[fact(r.left),fact(r.right)].join('\n\n'),'AI-built · No human review. Original writing CC BY-SA 4.0. Source terms apply.'].join('\n\n')
}
const axes={Government:'Who held authority, and how was it exercised?',Learning:'Who could study, and how was knowledge passed on?',Cities:'What connected each person to a place?',Books:'What can we trace about authorship and circulation?',Travel:'Which stops or routes shaped each journey?',Evidence:'What survives, and what is missing?',Architecture:'How did the design serve the people using the space?',Trade:'What made each place useful for exchange?',Law:'What do the records tell us about legal authority?',Poetry:'How did each poet reach an audience?'}
module.exports=({host,add,route,param,records,index})=>{
 for(const x of data.slice(0,14)){
  const f=require('./features.cjs').get(x.subject)
  x.links=[[f.place,x.subject==='Fez'?'Former capital':'Place',x.sourceUrl]]
 }
 require('./network.cjs')(data)
 const sizes=Object.fromEntries(require('../coverage/audit.json').map(x=>[x.museum,x.counts.records]))
 const anchors=new Map(data.map(x=>[x.id,x]))
 const examples={}
 const history=pairHistory()
 const related=new Map()
 for(let r of history)for(let a of [r.left,r.right])related.set(a.scenario,r)
 index.library={}
 for(const r of simulations()){
  const target='/what-if/journey/#'+r.recipe
  add('/scenarios/'+r.id+'/','<!doctype html><meta http-equiv="refresh" content="0;url='+target+'"><title>Archived journey</title><a href="'+target+'">Open saved journey</a>','text/html')
  add('/api/v1/scenario/'+r.id+'.json',{...r,archived:true,url:host+target})
 }
 const pairs=comparisons(records)
 for(let [kind,entries] of [['comparison',pairs.slice(0,2000).concat(history,pairs.slice(2000))],['scenario',data]]){
 if(entries.length!==(kind==='comparison'?15248:10000)||new Set(entries.map(x=>x.id)).size!==entries.length)throw Error('Library failed uniqueness or size check')
 const imagined=kind==='scenario',path='/'+kind+'s/',api='/api/v1/'+kind+'/',name=imagined?'What if?':'Comparisons'
 const listings=[]
 for(let [idx,r] of entries.entries()){
 if(imagined){
  r.pattern={family:r.topic,uses:patterns.get(r.effect),total:patterns.size}
  r.model=model(r)
  if(!r.continueWith.length&&related.has(r.id)){
   const p=related.get(r.id),s=p.left.scenario===r.id?p.right:p.left
   r.continueWith=[{id:s.scenario,subject:s.subject,period:s.period,via:'Shared topic · '+r.topic}]
  }
 }
 if(imagined&&!r.continueWith.length){
  const next=data.find(y=>y.topic===r.topic&&y!==r)
  if(next)r.continueWith=[{id:next.id,subject:next.subject,period:next.period,via:'Shared topic · '+r.topic}]
 }
 r.edition=idx>=10748 ? 12+Math.floor((idx-10748)/1000) : 1+Math.floor(idx/1000)
 const url=host+path+r.id+'/',href=host+api+r.id+'.json'
 const md=path+r.id+'/notes.md'
 let body='<p class="eyebrow"><a href="'+path+'">'+name+'</a> &nbsp; / &nbsp; '+esc(r.topic)+'</p><h1>'+(imagined?'<small>Imagined</small> ':'')+esc(r.title)+'</h1><div class="flex"><button type="button" class="outline" data-share>Share this '+(imagined?'what-if':'comparison')+'</button><a class="save" download="'+kind+'-'+r.id+'.md" href="'+md+'">↓ Download Markdown</a><a href="'+api+r.id+'.json">JSON</a></div>'
 if(imagined){
 let pair=related.get(r.id)
 body+='<p class="pattern">Thought experiment · '+esc(r.topic)+' · '+(r.pattern.uses===1?'Individual opening outcome':r.pattern.uses+' records share this opening outcome')+'. The premise is invented. Only the recorded section describes the source.</p><section class="split" id="baseline"><div><h2>01 · Recorded</h2>'+evidence(r)+'</div><div><h2>02 · Imagined</h2><article class="imagine" id="prediction"><details open><summary>One possible outcome</summary><p>'+esc(r.effect)+'</p><h3>What remains open?</h3><p>'+esc(r.ask)+'</p></details><small>The source documents the subject. The change and its consequences are speculative.</small></article></div></section>'
 body+='<section id="experiment" data-record="'+api+r.id+'.json"><h2>Trace the consequences</h2><p>Loading the branching timeline…</p><noscript>Enable JavaScript for the interactive view, or open the JSON record for all eight precomputed paths.</noscript></section>'
 if(pair)body+='<p>Compare the evidence → <a href="/comparisons/'+pair.id+'/">'+esc(pair.title)+'</a></p>'
 }else{
 body+='<p>Two examples from selected sources. Neither represents a whole tradition or country.</p>'
 if(!r.context)body+='<h2>'+esc(axes[r.topic]||'Which details do these records share, and where do they differ?')+'</h2>'
 body+='<section class="split">'+evidence(r.left)+evidence(r.right)+'</section>'
 const nums=[r.left,r.right].map(side=>side.scenario?anchors.get(side.scenario).links.length:sizes[side.subject.toLowerCase()])
 if(nums.every(Number.isFinite)){
  const label=r.left.scenario?'Recorded connections shown per source':'Records in each source collection'
  r.measure={label,left:nums[0],right:nums[1]}
  body+='<h2>'+label+'</h2>'+nums.map((n,i)=>'<p>'+esc((i?r.right:r.left).subject)+' · <strong>'+n.toLocaleString('en')+'</strong></p><meter style="width:100%" min="0" max="'+Math.max(1,...nums)+'" value="'+n+'" aria-label="'+esc((i?r.right:r.left).subject)+'"></meter>').join('')+'<p>These counts describe the evidence available here. A larger count says nothing about historical importance.</p>'
 }
 body+='<div id="compareNumbers"></div>'
 if(r.context)body+='<p><a href="'+r.context+'">Read the other examples →</a></p>'
 }
 body+='<section class="journal"><h2>Make it yours</h2>'+(imagined?'<label for="change">What would you change?</label><textarea id="change" rows="2" placeholder="Try another assumption…"></textarea>':'')+'<label for="journal">'+(imagined?'What might follow, and why?':'What stands out when you compare these records?')+'</label><textarea id="journal" rows="3" placeholder="Add your interpretation…"></textarea><small>Your writing stays on this page until you leave. Download a copy to keep it.</small><br><button class="action" id="saveNotes">Download with my notes · Markdown</button> <span id="saved" role="status"></span></section>'
 body+='<h2>Keep exploring</h2><section class="cards">'+[1,2,3].map(n=>entries[(idx+n)%entries.length]).map(x=>'<a href="'+path+x.id+'/"><small>'+esc(x.topic)+'</small>'+esc(x.title)+'</a>').join('')+'</section>'
 add(path+r.id+'/',wrap((imagined?'Imagined · ':'')+r.title,body,'<script defer src="/journal.js"></script>'),'text/html')
 add(md,markdown(r,url),'text/markdown')
 add(api+r.id+'.json',{...r,url,markdown:host+md})
 const subjects=imagined?[]:[r.left.subject,r.right.subject]
 const tag=pat=>subjects.filter(s=>pat.split(' ').includes(s)).join(' · ')
 listings.push({id:r.id,edition:r.edition,topic:r.topic,title:r.title,url,href,detail:imagined?r.text.slice(0,225):r.left.text.slice(0,140)+' / '+r.right.text.slice(0,140),country:r.country||tag('Egypt Morocco Iraq Syria Sudan Algeria Pakistan Turkey Yemen Indonesia'),faith:r.faith||tag('Islam Judaism Christianity Hinduism Buddhism'),period:r.period||''})
 }
 if(!imagined){
 const first=[],seen=new Set()
 for(const r of listings)if(!seen.has(r.topic)){seen.add(r.topic);first.push(r)}
 listings.splice(0,listings.length,...first,...listings.filter(r=>!first.includes(r)))
 }
 index.library[kind]={count:listings.length,href:host+api+'index.json',url:host+path}
 add(api+'index.json',{kind,items:listings})
 route(api+'index.json','List '+name)
 route(api+'{id}.json','Get one '+kind+' with its sources',[param('id')])
 const select=(key,label)=>'<select aria-label="'+label+'" id="'+key+'"><option value="">'+label+'</option>'+[...new Set(listings.flatMap(x=>x[key].split(' · ')).filter(Boolean))].sort().map(t=>'<option>'+esc(t)+'</option>').join('')+'</select>'
 const intro=imagined?'Explore 10,000 what-ifs built from '+patterns.size+' opening outcomes. Many records share a prompt pattern. Follow a path, then check the source.':'See two sources side by side. Follow a question across countries, faiths, people and objects.'
 let content='<section class="intro">'+wheel()+'<p class="eyebrow">Explore · '+entries.length.toLocaleString('en')+' '+(imagined?'historical records':'sourced pairs')+'</p><h1>'+name+'</h1><p>'+intro+'</p><a href="'+(imagined?'/what-if/journey/':'/')+'">'+(imagined?'Edit Ibn Battuta’s journey':'Build your own comparison')+' →</a>'+(imagined?'':'<p><a href="/comparisons/#edition=11">748 faith comparisons →</a> · <a href="/countries/all/">Compare all ten countries →</a></p>')+'</section><details class="scope"><summary>How to read these examples</summary>Places and faiths are search tags for the evidence. They can refer to a setting or object and do not assign personal beliefs. Coverage varies by collection. A tag is not a population count. Ancient covers years before 500 CE, Medieval 500–1499, Early modern 1500–1799 and Modern 1800 onward. Dates may reflect the earliest attested period of a site. AI-generated questions use recurring patterns. Read the source before drawing conclusions.</details><div class="filters"><input type="search" id="term" aria-label="Search cases" placeholder="Search people, places or questions">'+select('topic','All topics')+select('country','All places')+select('faith','All faiths')+select('period','All periods')+'<select id="edition" aria-label="Case edition"><option value="">All editions</option>'+Array.from({length:listings.at(-1) && Math.max(...listings.map(r=>r.edition))},(_,i)=>i+1).map(i=>'<option value="'+i+'">Volume '+i+'</option>').join('')+'</select></div><div class="flex"><p id="found" aria-live="polite">24 examples</p><button class="text" id="clear">Clear filters</button><button class="outline" data-share>Share this page</button><button class="outline" id="random">Surprise me ↗</button><button id="subset" class="text">Export list · JSON</button><button id="notes" class="text">List · Markdown</button></div><section class="cards" id="results" data-kind="'+kind+'">'+listings.slice(0,24).map(x=>'<a href="'+path+x.id+'/"><small>'+esc(x.topic)+'</small>'+esc(x.title)+'</a>').join('')+'</section><button class="outline" id="more">Show more</button>'
 examples[kind]=listings.slice(0,12).map(({id,title})=>({id,title}))
 const page=wrap(name,content,'<script defer src="/library.js"></script>')
 add(path,page,'text/html')
 if(imagined)add('/what-if/',page,'text/html')
 }
 add('/examples.json',examples)
 for(let [file,type] of [['trial.js','text/javascript'],['browse.js','text/javascript'],['journal.js','text/javascript'],['collection.css','text/css']])add('/'+file.replace('browse','library'),fs.readFileSync('tools/'+file),type)
}
