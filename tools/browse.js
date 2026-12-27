const el=id=>document.getElementById(id), items=Array.from(el('results').children),term=el('term'),topic=el('topic')
let max=20
function update(){
 let count=0
 const words=term.value.toLowerCase().trim().split(/\s+/).slice(0,10)
 for(let a of items){
 let match=(!topic.value||a.dataset.topic===topic.value)&&words.every(w=>a.textContent.toLowerCase().includes(w))
 a.hidden=!match||++count>max
 }
 el('found').textContent=Math.min(max,count)+' of '+count+' matches'
 el('more').hidden=count<=max
}
for(let control of [term,topic])control.oninput=()=>{max=20;update()}
el('more').onclick=()=>{max+=20;update()}
update()
