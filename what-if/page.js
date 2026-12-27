const $=id=>document.getElementById(id)
const span=(a,b)=>a===b?a:a+'–'+b
const replace=(s,i,k)=>s.slice(0,i)+k+s.slice(i+1)
const presets=stops.map((s,i)=>replace(zero,i,shifts.indexOf(s.delay)))
const labels=['Leave Morocco ten years later','Reach Alexandria three years later','Visit Damascus five years later','Sail to Alanya ten years later','Reach Sumatra three years later','Return to Damascus three years later','Reach Marrakech three years later','Return to Fez three years earlier']
$('preset').innerHTML='<option value="" disabled>Custom journey</option><option value="'+zero+'">Recorded dates and routes</option>'+labels.map((s,i)=>'<option value="'+presets[i]+'">'+s+'</option>').join('')
$('list').innerHTML=stops.map((s,i)=>`<tr><td><b>${i+1}. ${s.city}</b>${span(s.start,s.end)}<a href="${s.source}" target="_blank" rel="noreferrer">ORIAS · ${s.section} ↗</a></td><td>${s.event}<small>${s.route}</small></td><td><select aria-label="Imagined year shift for stop ${i+1}, ${s.city}" id="shift${i}">${shifts.map((v,k)=>'<option value="'+k+'">'+(v>0?'+':'')+v+' '+(Math.abs(v)===1?'year':'years')+'</option>').join('')}</select>${s.route?'<label><input id="close'+i+'" type="checkbox" aria-label="Close '+s.route+'"> Close route</label>':''}</td><td id="out${i}"></td></tr>`).join('')
let current,back=[],ahead=[]
function render(recipe,remember=true){
 if(remember&&current&&current.recipe!==recipe){back.push(current.recipe);ahead=[]}
 $('undo').disabled=!back.length;$('redo').disabled=!ahead.length
 $('warning').textContent=''
 try{current=solve(recipe)}catch{current=solve(zero);$('warning').textContent='This link is outside the study. The recorded dates and routes are shown.'}
 const {rows,pairs,credit}=current
 history.replaceState(null,'','#'+current.recipe)
 $('preset').value=[zero,...presets].includes(current.recipe)?current.recipe:''
 $('notice').textContent=''
 $('credit').textContent=credit
 const n=rows.filter(r=>r.closed).length
 $('report').textContent=pairs.length+' date conflict'+(pairs.length===1?'':'s')+' · '+n+' closed route'+(n===1?'':'s')
 let chart='<svg aria-hidden="true" viewBox="0 0 1000 165" fill="currentColor" font-size="15"><text x="0" y="65">Recorded</text><text x="0" y="130">Imagined</text><path d="M135 60H940" stroke="#97c4bb"/><path d="M135 125H940" stroke="#f7d3aa" stroke-dasharray="6 5"/>'
 rows.forEach((r,i)=>{
  $('shift'+i).value=current.recipe[i]
  if(r.route)$('close'+i).checked=r.closed
  const out=$('out'+i),bad=r.result==='Impossible as recorded'
  out.className=bad?'bad':''
  out.innerHTML='<b>Imagined · '+span(r.low,r.high)+'</b><strong>'+r.result+'</strong><small>'+(r.closed?'Route closed. ':'')+r.reasons.join(' ')+'</small>'
  chart+=`<g transform="translate(${135+i*115},0)" text-anchor="middle"><text y="20">${r.city}</text><circle cy="60" r="6"/><text y="88">${span(r.start,r.end)}</text><g fill="#f7d3aa">${bad?'<path d="M-7 118L7 132M-7 132L7 118" stroke="#f7d3aa" stroke-width="4"/>':'<rect x="-6" y="119" width="12" height="12"/>'}<text y="153">${span(r.low,r.high)}</text></g></g>`
 })
 $('chart').innerHTML=chart+'</svg>'
 const edits=$('edits');edits.replaceChildren()
 function pill(label,pos){const b=document.createElement('button');b.textContent=label+' ×';b.setAttribute('aria-label','Remove imagined change '+label);b.onclick=()=>render(replace(current.recipe,pos,zero[pos]));edits.append(b)}
 rows.forEach((r,i)=>{
  if(r.delta)pill('Imagined · '+r.city+' '+r.start+' → '+r.low,i)
  if(r.closed)pill('Imagined closure · '+r.route,9+i)
  $('out'+i).closest('tr').hidden=$('only').checked&&!r.closed&&!r.delta&&!r.reasons.some(t=>t.startsWith('Stop '))
 })
 if($('only').checked&&current.recipe===zero)$('notice').textContent='No imagined changes. Uncheck Changes only to see recorded stops.'
}
$('preset').onchange=e=>render(e.target.value)
$('reset').onclick=()=>{ $('only').checked=false;render(zero) }
$('only').onchange=()=>render(current.recipe,false)
$('undo').onclick=()=>{if(back.length){ahead.push(current.recipe);render(back.pop(),false)}}
$('redo').onclick=()=>{if(ahead.length){back.push(current.recipe);render(ahead.pop(),false)}}
$('list').onchange=e=>{const v=e.target;render(replace(current.recipe,+v.id.slice(5)+(v.type==='checkbox'?9:0),v.type==='checkbox'?+v.checked:v.value))}
function save(type,content){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([content],{type:type==='md'?'text/markdown':type==='csv'?'text/csv;charset=utf-8':'application/json'}))
 a.download='imagined-journey.'+type;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('csv').onclick=()=>save('csv','\ufeff'+[Object.keys(current.rows[0]).concat(['recipe','credit']),...current.rows.map(r=>Object.values(r).concat([current.recipe,current.credit]))].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'))
$('json').onclick=()=>save('json',JSON.stringify(current,null,2))
$('print').onclick=()=>window.print()
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('notice').textContent='Link copied'}catch{$('notice').textContent='Copy the link from your address bar.'}}
function load(){render(location.hash.slice(1)||presets[0])}
$('only').checked=new URLSearchParams(location.search).get('changes')==='1'
window.onhashchange=load;load()
$('md').onclick=()=>save('md',['# Imagined journey · Ibn Battuta',location.href,current.credit,...current.rows.map(r=>'## '+r.city+'\n\nRecorded · '+span(r.start,r.end)+' · '+r.event+'\n\nImagined · '+span(r.low,r.high)+' · '+r.result+' '+r.reasons.join(' ')+'\n\n['+r.section+']('+r.source+')')].join('\n\n'))
