const el=id=>document.getElementById(id), items=Array.from(el('results').children),term=el('term'),topic=el('topic')
const params=new URLSearchParams(location.hash.slice(1,600))
term.maxLength=120
term.value=(params.get('q')||'').slice(0,120)
if([...topic.options].some(o=>o.value===params.get('topic')))topic.value=params.get('topic')
const edition=el('edition');edition.value=['1','2'].includes(params.get('edition'))?params.get('edition'):''
let max=20
function update(){
 let count=0
 const words=term.value.toLowerCase().trim().split(/\s+/).slice(0,10)
 for(let a of items){
 let match=(!edition.value||a.dataset.edition===edition.value)&&(!topic.value||a.dataset.topic===topic.value)&&words.every(w=>a.textContent.toLowerCase().includes(w))
 a.hidden=!match||++count>max
 }
 const state=new URLSearchParams()
 if(term.value)state.set('q',term.value)
 if(edition.value)state.set('edition',edition.value)
 if(topic.value)state.set('topic',topic.value)
 history.replaceState(null,'',location.pathname+(state.size?'#'+state:''))
 el('found').textContent=Math.min(max,count)+' of '+count+' matches'
 el('more').hidden=count<=max
}
for(let control of [term,topic,edition])control.oninput=()=>{max=20;update()}
el('more').onclick=()=>{max+=20;update()}
update()
el('clear').onclick=()=>{term.value='';topic.value='';edition.value='';max=20;update();term.focus()}
el('subset').onclick=()=>{
 const results=items.filter(a=>(!edition.value||a.dataset.edition===edition.value)&&(!topic.value||a.dataset.topic===topic.value)&&term.value.toLowerCase().trim().split(/\s+/).slice(0,10).every(w=>a.textContent.toLowerCase().includes(w))).map(a=>({title:a.querySelector('a').textContent,topic:a.dataset.topic,detail:a.querySelector('p').textContent,url:a.querySelector('a').href,record:a.dataset.source}))
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({type:location.pathname,selection:location.href,count:results.length,notes:'AI-built, no human review. Each record link includes sources. Imagined journeys are conditional exercises.',results},null,2)],{type:'application/json'}))
 a.download=location.pathname.split('/')[1]+'-selection.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
}
