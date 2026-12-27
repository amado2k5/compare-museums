const el=id=>document.getElementById(id),results=el('results'),kind=results.dataset.kind
if(/^#[0-6]{8}\.[01]{8}$/.test(location.hash))location.replace('/what-if/journey/'+location.hash)
const controls=['term','topic','country','faith','period','edition'],params=new URLSearchParams(location.hash.slice(1,3000))
for(const key of controls)el(key).value=params.get(key==='term'?'q':key)||''
el('term').maxLength=120
let items=[],matches=[],limit=Math.max(24,Math.min(15248,parseInt(params.get('show'),10)||24))
const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
function update(){
 const state=new URLSearchParams()
 for(const key of controls)if(el(key).value)state.set(key==='term'?'q':key,el(key).value)
 if(limit>24)state.set('show',limit)
 history.replaceState(null,'',location.pathname+(state.size?'#'+state:''))
 const words=fold(el('term').value.trim()).split(/\s+/).slice(0,12)
 matches=items.filter(x=>controls.slice(1).every(k=>!el(k).value||String(x[k]).split(' · ').includes(el(k).value))&&words.every(w=>x.search.includes(w)))
 results.replaceChildren(...matches.slice(0,limit).map(x=>{
 const a=document.createElement('a'),label=document.createElement('small'),meta=document.createElement('span')
 a.href='/'+kind+'s/'+x.id+'/'
 label.textContent=x.topic
 meta.textContent=[x.country,x.faith,x.period].filter(Boolean).join(' · ')
 a.append(label,x.title,meta)
 return a
 }))
 el('found').textContent=matches.length?Math.min(limit,matches.length)+' of '+matches.length+' matches':'No matches. Try fewer filters.'
 el('more').hidden=limit>=matches.length
 for(const k of ['random','subset','notes'])el(k).disabled=!matches.length
}
for(const k of controls)el(k).oninput=()=>{limit=24;update()}
el('clear').onclick=()=>{for(const k of controls)el(k).value='';limit=24;update();el('term').focus()}
el('more').onclick=()=>{let n=limit;limit+=24;update();results.children[n]?.focus()}
el('random').onclick=()=>location.assign('/'+kind+'s/'+matches[Math.floor(Math.random()*matches.length)].id+'/')
function download(md){
 const rows=matches.map(({title,topic,detail,url,href:record})=>({title,topic,detail,url,record}))
 const notes='AI-built, no human review. Follow individual links for evidence and source terms. Imagined outcomes are speculative.'
 const body=md?['# '+kind+' selection',notes,...rows.map(x=>'- ['+x.title.replace(/[<>\[\]]/g,' ')+']('+x.url+') · '+x.topic)].join('\n\n'):JSON.stringify({selection:location.href,count:rows.length,notes,results:rows},null,2)
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([body],{type:md?'text/markdown':'application/json'}))
 a.download=kind+'-selection.'+(md?'md':'json');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
}
el('subset').onclick=()=>download(false)
el('notes').onclick=()=>download(true)
fetch('/api/v1/'+kind+'/index.json').then(r=>r.json()).then(data=>{
 items=data.items
 for(const x of items)x.search=fold([x.title,x.detail,x.topic,x.country,x.faith,x.period].join(' '))
 update()
}).catch(()=>el('found').textContent='Showing examples only. Reload to retry the catalogue.')

window.addEventListener('hashchange',()=>{
 const next=new URLSearchParams(location.hash.slice(1,3000))
 for(const k of controls)el(k).value=next.get(k==='term'?'q':k)||''
 limit=Math.max(24,Math.min(items.length,parseInt(next.get('show'),10)||24))
 update()
})
