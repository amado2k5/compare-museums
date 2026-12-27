const fs=require('fs'),assert=require('node:assert/strict'),{solve}=require('../what-if/study.js')
const pack=fs.readFileSync('dist/site.pack'),manifest=require('../dist/manifest.json'),seen=new Set()
function read(path){let [start,len]=manifest.routes[path];return pack.subarray(start,start+len).toString()}
for(const kind of ['comparison','scenario']){
 let rows=JSON.parse(read('/api/v1/'+kind+'/index.json')).items
 assert.equal(rows.length,kind==='comparison'?15248:10000)
 for(const start of [0,2]){
 const batch=rows.filter(x=>x.edition>start&&x.edition<=start+2)
 for(const name of 'Egypt Morocco Iraq Syria Sudan Algeria Pakistan Turkey Yemen Indonesia Islam Judaism Christianity Hinduism Buddhism'.split(' '))assert(batch.some(x=>[x.country,x.faith].join(' · ').split(' · ').includes(name)),kind+' '+start+' '+name)
 }
 if(kind==='comparison'){
  const additions=rows.filter(x=>x.edition>=12)
  assert.equal(additions.length,4500)
  assert.equal(new Set(additions.map(x=>x.country)).size,45)
  for(const topic of new Set(additions.map(x=>x.topic)))assert.equal(new Set(additions.filter(x=>x.topic===topic).map(x=>x.country)).size,45)
 }
 if(kind==='scenario')assert.equal(new Set(rows.map(x=>x.title)).size,10000)
 let keys=new Set(),groups=Array.from({length:16},()=>new Set())
 for(let edition of [1,2,3,4,5,6,7,8,9,10])assert.equal(rows.filter(r=>r.edition===edition).length,1000)
 for(let row of rows){
 assert(!seen.has(row.id));seen.add(row.id)
 let r=JSON.parse(read(new URL(row.href).pathname))
 assert.equal(r.id,row.id)
 const md=read(new URL(r.markdown).pathname)
 assert(md.includes(row.url)&&md.includes('https://'))
 const html=read(new URL(row.url).pathname)
 if(kind==='comparison'){
 groups[r.edition-1].add([r.left.subject,r.right.subject].sort().join('|'));assert.notEqual(r.left.subject,r.right.subject)
 for(let a of [r.left,r.right])assert(a.source&&a.loc&&a.url.startsWith('https://')&&a.text)
 keys.add([r.left,r.right].map(a=>a.subject+'/'+(a.pin?a.loc:r.question)).sort().join('|'))
 }else{
 assert(html.includes('Imagined')&&r.type.startsWith('Imagined'))
 assert.equal(new Set(Object.values(r.model.paths).map(paths=>paths.join('|'))).size,8)
 for(const edge of r.continueWith)assert(manifest.routes['/scenarios/'+edge.id+'/'])
 assert(r.model.gap&&r.model.unit&&r.model.place)
 assert(r.text&&r.effect&&r.ask&&r.sourceUrl.startsWith('https://'))
 assert(md.includes('## Recorded evidence')&&md.includes('## Imagined possibility')&&md.includes('## Open question'))
 keys.add(r.sourceUrl)
 }}
 assert.equal(keys.size,kind==='comparison'?15248:10000)
 if(kind==='comparison')assert.deepEqual(groups.slice(0,2).map(g=>g.size),[55,55])
}
for(const [path,[start,len,type]] of Object.entries(manifest.routes)){
 assert(start+len<=pack.length)
 if(type!=='text/html')continue
 for(const m of read(path).matchAll(/(?:href|src)="([^"]+)"/g)){
 const u=new URL(m[1],'https://compare.islam.museum'+path)
 if(u.hostname==='compare.islam.museum'&&!['/api/v1/search','/api/v1/compare'].includes(u.pathname))assert(manifest.routes[u.pathname],u.pathname+' from '+path)
 }
}
console.log('Verified 25,248 distinct cases and every internal link in the public HTML')
