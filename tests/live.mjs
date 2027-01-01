import assert from 'node:assert/strict'
const base=process.argv[2]||'http://127.0.0.1:8793'
async function get(path){let r=await fetch(base+path);assert.equal(r.status,200,path);return r.text()}
for(let path of ['/','/countries/','/what-if/','/api/','/coverage/','/about/'])assert.doesNotMatch(await get(path),/noindex/)
for(let path of ['/data/index.json','/.well-known/api-catalog','/openapi/v1.json','/api/v1/index.json','/api/v1/question/faiths-when-do-people-fast.json','/api/v1/search?q=fasting'])JSON.parse(await get(path))
const robots = await get('/robots.txt')
assert.match(robots,/Allow: \//)
assert.match(robots,/Content-Signal: ai-train=yes, search=yes, ai-input=yes/)
assert.ok(robots.includes('Sitemap: https://compare.islam.museum/sitemap.xml'))
const catalogue = JSON.parse(await get('/api/v1/index.json'))
for (const [group, count] of [['countries',10],['faiths',5]]) {
 const full = catalogue.questions.filter(row => row.group === group && row.subjects.length === count)
 assert.ok(new Set(full.map(row => row.id)).size >= 1025, group)
 const detail = JSON.parse(await get(new URL(full.at(-1).href).pathname))
 assert.equal(Object.keys(detail.answers).length, count)
}
assert.equal(catalogue.mcp, 'https://compare.islam.museum/v1/graph/mcp')
assert.match(await get('/llms.txt'),/MCP/)
assert.match(await get('/sitemap.xml'),/questions/)
const args={id:'faiths-when-do-people-fast',left:'Islam',right:'Judaism'}
const expected=JSON.parse(await get('/api/v1/compare?'+new URLSearchParams(args)))
assert.equal(Object.keys(expected.answers).length,2)
async function post(method,params){let r=await fetch(base+'/v1/graph/mcp',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});assert.equal(r.status,200);return r.json()}
assert((await post('initialize',{protocolVersion:'2025-11-25'})).result.capabilities.tools)
assert((await post('tools/list',{})).result.tools.length>=3)
assert.deepEqual((await post('tools/call',{name:'compare_subjects',arguments:args})).result.structuredContent,expected)
assert((await post('tools/call',{name:'invalid',arguments:{}})).error)
console.log('Discovery, pages, API and MCP verified at',base)
for(let [kind,q] of [['comparison','Islam'],['scenario','Morocco']]){
 const list=JSON.parse(await get('/api/v1/'+kind+'/index.json'))
 assert.equal(list.items.length,kind==='comparison'?15248:10000)
 const hit=(await post('tools/call',{name:'search_cases',arguments:{kind,q}})).result.structuredContent.matches[0]
 const item=(await post('tools/call',{name:'get_case',arguments:{kind,id:hit.id}})).result.structuredContent
 assert.deepEqual(item,JSON.parse(await get(new URL(hit.href).pathname)))
 assert.match(await get(new URL(hit.url).pathname),kind==='scenario'?/Imagined/:/Two examples/)
}
console.log('Both case libraries verified via HTTP and MCP')
