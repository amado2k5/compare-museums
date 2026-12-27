const notes=document.querySelector('#journal'),link=document.querySelector('.save')
document.querySelector('#saveNotes').onclick=async()=>{
 const status=document.querySelector('#saved')
 try{
 const r=await fetch(link.href)
 if(!r.ok)throw Error()
 const quote=value=>value.trim().split(/\r?\n/).map(line=>'> '+line.replaceAll('<','&lt;').replace(/[\[\]]/g,'\\$&')).join('\n')
 const change=document.querySelector('#change')
 const data=[await r.text(),window.trialNotes?.(),change?.value.trim()?'## My imagined change\n\n'+quote(change.value):'',notes.value.trim()?'## My notes · personal interpretation\n\n'+quote(notes.value):''].filter(Boolean).join('\n\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([data],{type:'text/markdown;charset=utf-8'}));a.download=link.download;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),15000);status.textContent='Markdown file prepared.'
 }catch{status.textContent='Could not load the source file. Keep this page open and try again.'}
}
