;(()=>{
 const $=s=>document.querySelector(s),trial=$('#experiment'),pair=$('#compareNumbers'),saved=new URLSearchParams(location.hash.slice(1)),note=$('#journal'),change=$('#change')
 const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const fmt=n=>n.toLocaleString('en',{maximumFractionDigits:2})
 let bits=/^[01]{3}$/.test(saved.get('path'))?saved.get('path'):'000',focus=['All','People','Places','Events'].includes(saved.get('focus'))?saved.get('focus'):'All',hidden=saved.get('hide')==='1',mode=saved.get('mode')==='outline'?'outline':'timeline',record
 const inputs=['base','after','size','price','population']
 const rates=['first','second','third']
 const applyRates=()=>!!$('#compound')?.checked
 const chain=(saved.get('chain')||'').split(',').filter(s=>/^[a-f0-9]{16}:[01]{3}$/.test(s)).slice(-12)
 const pathURL=(include=false)=>{
  if(!trial&&!pair){
   if($('#only')){const u=new URL(location.href);if($('#only').checked)u.searchParams.set('changes','1');else u.searchParams.delete('changes');return u.href}
   return location.href
  }
  const q=new URLSearchParams({v:'1'})
  if(trial){if(chain.length)q.set('chain',chain.join(','));q.set('path',bits);q.set('focus',focus);q.set('mode',mode);if(hidden)q.set('hide','1')}
  if(applyRates())q.set('compound','1')
  for(let k of [...inputs,...rates]){let field=$('#num-'+k);if(field)q.set(k,field.value)}
  if(include&&note?.value)q.set('note',note.value)
  if(include&&change?.value)q.set('change',change.value)
  return location.origin+location.pathname+'#'+q
 }
 if(note&&saved.get('v')==='1'){
  note.value=saved.get('note')||''
  if(change)change.value=saved.get('change')||''
  if(note.value||change?.value)note.insertAdjacentHTML('beforebegin','<p>Shared visitor text · unverified</p>')
 }
 function share(){
  const d=document.createElement('dialog')
  d.setAttribute('aria-label','Share a link')
  d.innerHTML='<h2>Share this view</h2><p>Anyone with the link can open this selection. No account needed.</p>'+(note?'<label><input type="checkbox" id="attach"> Include my personal writing in the link</label>':'')+'<label>Link preview<textarea readonly rows="4"></textarea></label><p role="status"></p><div class="flex"><button class="action" type="button">Copy link</button><button type="button">Close</button></div>'
  d.style.cssText='max-width:min(92vw,560px);overflow-wrap:anywhere;padding:24px'
  document.body.append(d)
  const field=d.querySelector('textarea'),box=d.querySelector('input'),msg=d.querySelector('p[role]')
  field.style.cssText='width:100%;display:block;box-sizing:border-box;margin:10px 0'
  function refresh(){field.value=pathURL(box?.checked);msg.textContent=field.value.length>8000?'Long links may be truncated by messaging apps. Consider sharing without notes.':box?.checked?'Your notes will be readable by anyone with this URL.':''}
  refresh();if(box)box.onchange=refresh
  d.querySelector('button').onclick=async()=>{field.select();try{await navigator.clipboard.writeText(field.value);msg.textContent='Copied'}catch{msg.textContent='Use the copy command to copy the selected link.'}}
  d.querySelector('button:last-child').onclick=()=>d.close()
  d.onclose=()=>d.remove();d.showModal()
 }
 document.addEventListener('click',event=>{if(event.target.closest('[data-share]'))share()})
 if(!trial&&!pair)return
 const numbers=unit=>{
  const fields=[[trial?'Before · '+unit:'Left · count',100],[trial?'After · '+unit:'Right · count',75],['People per unit',2],['Income per unit (same currency)',5],['Population in scope',500]]
  const scenarioRates=trial?'<details id="rateBox" '+(saved.get('compound')==='1'?'open':'')+'><summary>Test your own three rates</summary><p>Choose your own percentage change at each step. A change of zero keeps the count steady. The choices carry no known historical growth rates.</p><label><input id="compound" type="checkbox" '+(saved.get('compound')==='1'?'checked':'')+'> Use my rates instead of a fixed after count</label><div class="fields">'+rates.map((k,i)=>'<label><span id="label-'+k+'"></span> · %<input id="num-'+k+'" type="number" min="-100" max="1000" step="any" value="'+(/^-?\d{1,4}(?:\.\d{1,4})?$/.test(saved.get(k))?saved.get(k):0)+'"></label>').join('')+'</div><p>Each step multiplies the previous count by 1 + rate ÷ 100. Changing a choice keeps your rates for comparison.</p></details>':''
  return '<section class="quant"><h2>Try the numbers</h2><p>Optional arithmetic exercise · These inputs are independent of the historical evidence and branch choices. Use the same period and currency on both sides. Reach assumes no person is counted twice.</p><button type="button" class="outline" id="loadExample">Load fictional example</button> <button type="button" class="text" id="blank">Clear values</button><div class="fields">'+fields.map(([label,n],i)=>'<label>'+escape(label)+'<input id="num-'+inputs[i]+'" type="number" min="0" max="10000000" step="any" value="'+(/^(?:\d{1,8})(?:\.\d{1,6})?$/.test(saved.get(inputs[i]))?saved.get(inputs[i]):'')+'"></label>').join('')+'</div>'+scenarioRates+'<div id="totals" aria-live="polite"></div><details><summary>How to read this</summary><p>Change = second count minus first. Income = count × income per unit in the same currency, before costs. Reach = count × people per unit. The population share assumes different people in every unit. Repeated trips can double-count travellers. No population growth is implied. Your inputs are independent of the story.</p></details></section>'
 }
 const amount=()=>{
  const fields=inputs.map(k=>$('#num-'+k)),out=$('#totals')
  fields[1].disabled=applyRates()
  fields[1].parentElement.hidden=applyRates()
  if(trial)rates.forEach((k,i)=>$('#label-'+k).textContent=record.model.decisions[i].options[+bits[i]][0])
  if(fields.some(e=>!e.disabled&&!e.validity.valid)||!fields[0].value||(!applyRates()&&!fields[1].value)){
   out.textContent='Enter the counts to start. Income and reach are optional. Use nonnegative values up to 10,000,000.';return
  }
  let [a,b,s,p,t]=fields.map(e=>+e.value)
  let flow=''
  if(trial){
   fields[1].disabled=applyRates()
   rates.forEach((k,i)=>$('#label-'+k).textContent=record.model.decisions[i].options[+bits[i]][0])
   if(applyRates()){
    const chosen=rates.map(k=>$('#num-'+k))
    if(chosen.some(e=>!e.value||!e.validity.valid)){out.textContent='Use rates between −100 and 1,000 percent.';return}
    b=a
    flow='<p id="computed">'+escape(record.model.unit)+' · '+fmt(a)+chosen.map(e=>{b*=1+(+e.value/100);return ' → '+fmt(b)}).join('')+'</p>'
   }
  }
  const share=n=>!t?'No population denominator':n*s>t?'Above 100% · check for repeat visits':fmt(n*s/t*100)+'%'
  const rows=[[record?.model.unit||'Count',a,b]]
  if(fields[2].value)rows.push(['Potential contacts',a*s,b*s])
  if(fields[3].value)rows.push(['Gross income',a*p,b*p])
  out.innerHTML=flow+'<div class="calc"><b>Measure</b><b>'+(trial?'Before':'Left')+'</b><b>'+(trial?'After':'Right')+'</b><b>Change</b>'+rows.map(([label,x,y])=>'<span>'+escape(label)+'</span><span>'+fmt(x)+'</span><span>'+fmt(y)+'</span><strong>'+(y>x?'+':'')+fmt(y-x)+'</strong>').join('')+'</div><p>Count change · '+(a?(b>a?'+':'')+fmt(100*(b-a)/a)+'%':'No starting base')+(fields[2].value&&fields[4].value?' &nbsp; Potential reach · '+share(a)+' → '+share(b):'')+'</p>'
 }
 function draw(){
  const m=record.model,lines=m.paths[bits],alt=m.paths[bits.replace(/[01]/g,x=>x==='0'?'1':'0')]
  const root=$('#paths')
  $('#prediction').hidden=hidden
  const trail=chain.concat(record.id+':'+bits).slice(-12).join(',')
  const steps=chain.map((entry,i)=>{
   const [id,path]=entry.split(':')
   return '<a href="/scenarios/'+id+'/#v=1&path='+path+'&chain='+chain.slice(0,i).join(',')+'">Trial '+(i+1)+' · '+path.replaceAll('0','A').replaceAll('1','B')+'</a>'
  }).join(' → ')
  const also=record.continueWith.map(y=>'<a href="/scenarios/'+y.id+'/#v=1&chain='+trail+'"><small>'+escape(y.via)+'</small>'+escape(y.subject)+'<span>'+escape(y.period)+' →</span></a>').join('')
  const network=m.links.filter(l=>focus==='All'||l.axis===focus).map(l=>'<li><b>'+escape(l.name)+'</b> · '+escape(l.relation)+'<br>'+escape(l.options[+bits[['People','Places','Events'].indexOf(l.axis)]])+'</li>').join('')
  const step=(choice,i)=>'<fieldset><legend>'+(i+1)+' · '+choice.label+'</legend>'+choice.options.map(([title,desc],j)=>'<button type="button" data-step="'+i+'" data-way="'+j+'" aria-pressed="'+(+bits[i]===j)+'">'+escape(title)+'</button>').join('')+'</fieldset>'
  const tracks=[['People',m.affected],['Places',m.place],['Events','Possible longer-term change']]
  root.innerHTML=(steps?'<p>Earlier trials · '+steps+'</p>':'')+'<div class="forks">'+m.decisions.map(step).join('')+'</div><div class="flex"><button data-toggle>'+ (hidden?'Reveal possible outcomes':'Hide outcomes for class')+'</button><button data-view>Show '+(mode==='outline'?'timeline':'outline')+'</button><button data-reset>Reset path</button></div>'+
   (hidden?'<p>Write a prediction in Make it yours, then reveal the outcomes.</p>':'<div class="flex">'+['All','People','Places','Events'].map(label=>'<button data-focus="'+label+'" aria-pressed="'+(label===focus)+'">'+label+'</button>').join('')+'</div><p role="status">Imagined path '+bits.replaceAll('0','A').replaceAll('1','B')+' of 8 · relative sequence, dates unknown</p><ol class="'+mode+'">'+lines.map((line,i)=>focus!=='All'&&tracks[i][0]!==focus?'':'<li><small>'+['First','Next','Later'][i]+' · '+tracks[i][0]+'</small><h3>'+escape(tracks[i][1])+'</h3><p>'+escape(line)+'</p><details><summary>Compare the opposite path</summary><p>'+escape(alt[i])+'</p></details></li>').join('')+'</ol><p class="gap"><b>Evidence gap</b> · '+escape(m.gap)+'</p>'+(network?'<h3>Possible effects on recorded connections</h3><ul class="impact">'+network+'</ul>':'')+(also?'<h3>Continue with another scenario</h3><p>Keep a trail of up to 12 earlier paths. Each new case is a separate thought experiment. Similarity or a shared place is not proof that one event caused another.</p><div class="cards">'+also+'</div>':''))
 }
 const fill=(target,unit)=>{
  target.insertAdjacentHTML('beforeend',numbers(unit))
  const populate=values=>{
   inputs.forEach((k,i)=>$('#num-'+k).value=values[i]??'')
   if(trial){$('#compound').checked=false;rates.forEach(k=>$('#num-'+k).value='0')}
   amount()
  }
  $('#loadExample').onclick=()=>populate([100,75,2,5,500])
  $('#blank').onclick=()=>populate([])
  target.addEventListener('input',amount);amount()
  window.trialNotes=()=>['## My trial',pathURL(),...chain.map((e,i)=>'Earlier trial '+(i+1)+' · '+location.origin+'/scenarios/'+e.split(':')[0]+'/#v=1&path='+e.split(':')[1]),...(trial?record.model.paths[bits].map((t,i)=>'### '+(i+1)+' · '+record.model.decisions[i].options[+bits[i]][0]+' (imagined)\n\n'+t):[]),'## Hypothetical arithmetic · independent of the evidence',...(applyRates()?inputs.filter(k=>k!=='after').concat(rates):inputs).filter(k=>$('#num-'+k).value).map(k=>$('#num-'+k).parentElement.textContent+' · '+$('#num-'+k).value),$('#computed')?.textContent||'',[...document.querySelectorAll('#totals .calc>*')].map(e=>e.textContent).join(' | '),$('#totals p:last-child')?.textContent||$('#totals').innerText,'Income = count × rate. Reach = count × people per unit. These are hypothetical values.'].join('\n\n')
 }
 if(pair){fill(pair,'units');return}
 fetch(trial.dataset.record).then(r=>r.json()).then(x=>{
  record=x
  const refs=x.links||[]
  trial.innerHTML='<p class="eyebrow">03 · Your experiment</p><h2>Trace the consequences</h2><p>Choose a response at each step. Change any choice to follow a different path. Open the opposite path to compare outcomes.</p><div class="connections"><strong>Recorded connections</strong> · '+escape(x.subject)+'<ul>'+refs.map(([label,rel,url])=>'<li>'+escape(rel)+' · <a href="'+escape(url)+'">'+escape(label)+'</a></li>').join('')+'</ul>'+(refs.length?'A recorded connection does not establish cause.':'No additional relationships verified for this record.')+'</div><p>Solid lines show evidence. Dashed lines show imagined effects. These fixed alternatives use shared patterns. Free text stays separate.</p><div id="paths"></div>'
  draw();fill(trial,x.model.unit)
  $('#paths').onclick=e=>{
   const btn=e.target.closest('button');if(!btn)return
   const d=btn.dataset
   if(d.step!==undefined)bits=bits.slice(0,+d.step)+d.way+bits.slice(+d.step+1)
   if(d.focus)focus=d.focus
   if('toggle'in d)hidden=!hidden
   if('view'in d)mode=mode==='timeline'?'outline':'timeline'
   if('reset'in d){bits='000';focus='All';hidden=false;mode='timeline'}
   const label=btn.textContent;draw();amount()
   const next=[...$('#paths').querySelectorAll('button')].find(t=>t.textContent===label)||$('#paths').querySelector('toggle'in d?'[data-toggle]':'[data-view]')
   next?.focus({preventScroll:true})
  }
 }).catch(()=>trial.textContent='The timeline could not load. Reload to try again. The recorded source is available above.')
})()
