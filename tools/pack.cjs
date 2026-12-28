const fs=require('fs'),crypto=require('crypto'),host='https://compare.islam.museum'
const files=new Map(), add=(url,body,type='application/json')=>{
 if(files.has(url)||!url.startsWith('/')||url.includes('..'))throw Error(url)
 files.set(url,[Buffer.isBuffer(body)?body:Buffer.from(typeof body==='string'?body:JSON.stringify(body)),type])
}
const read=f=>fs.readFileSync(f,'utf8')
const records={}
for(const [group,rows] of Object.entries(require('../api/questions.json')))for(const row of rows){
 const id=group+'-'+row.question.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')
 const url=host+'/questions/'+id+'/'
 if(records[id])throw Error('Duplicate question')
 records[id]={id,group,url,...row}
 add('/api/v1/question/'+id+'.json',records[id])
}
const summary=Object.values(records).map(({answers,...r})=>({...r,subjects:Object.keys(answers),href:host+'/api/v1/question/'+r.id+'.json'}))
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/catalog.json',JSON.stringify(summary))
const index={name:'Compare',version:'1.0.0',scope:'Selected examples. Gaps are unknown. AI-built, no human review. What-if scenarios are separate.',openapi:host+'/openapi/v1.json',mcp:host+'/v1/graph/mcp',questions:summary,sourceRevisions:require('../compare.json'),rights:'Original text CC BY-SA 4.0. Keep each record’s references, credits and terms.'}

add('/data/index.json',{files:['/api/questions.json','/api/readings.json','/coverage/audit.json','/compare.json'].map(url=>({url:host+url,terms:index.rights}))})
const paths={}
function route(path,desc,parameters=[]){paths[path]={get:{summary:desc,parameters,responses:{200:{description:desc,content:{'application/json':{schema:{type:'object'}}}},404:{description:'Unknown identifier'}}}}}
const param=(name,where='path')=>({name,in:where,required:true,schema:{type:'string'}})
route('/api/v1/index.json','List question identifiers, subjects and source revisions')
route('/api/v1/question/{id}.json','Read one question with its cited examples',[param('id')])
route('/api/v1/search','Find question and subject matches',[param('q','query')])
route('/api/v1/compare','Compare two subjects for a question',['id','left','right'].map(k=>param(k,'query')))
route('/coverage/audit.json','Collection coverage observations')
if(fs.existsSync('tools/library.cjs'))require('./library.cjs')({host,add,route,param,records,index})
paths['/api/v1/compare'].get.responses[200].content['application/json'].schema={type:'object',required:['meta','answers'],properties:{meta:{type:'object',required:['ai_built','human_reviewed','snapshot_date','editorial_license']},answers:{type:'object',additionalProperties:{type:'object',required:['credit','terms','text']}}}}
if (process.argv[2] === '--neo4j') {
 const output = fs.openSync('dist/graph.jsonl','w')
 for (const [path,[body]] of files) {
  if (/^\/api\/v1\/(question|comparison|scenario)\/[^/]+\.json$/.test(path) && !path.endsWith('/index.json')) {
   fs.writeSync(output,body)
   fs.writeSync(output,'\n')
  }
 }
 fs.closeSync(output)
 process.exit(0)
}
add('/api/v1/index.json',index);add('/api/v1/',index)
add('/openapi/v1.json',{openapi:'3.1.0',info:{title:'Compare API',version:'1.0.0',description:index.scope},servers:[{url:host}],paths})
add('/.well-known/api-catalog',{linkset:[{anchor:host+'/api/v1/','service-desc':[{href:index.openapi,type:'application/vnd.oai.openapi+json'}],'service-doc':[{href:host+'/api/',type:'text/html'}],related:[{href:index.mcp,type:'application/json'}]}]},'application/linkset+json')
add('/robots.txt','User-agent: *\nAllow: /\nContent-Signal: ai-train=yes, search=yes, ai-input=yes\nSitemap: '+host+'/sitemap.xml\n','text/plain')
add('/llms.txt',`# Compare · islam.museum

> ${index.scope} Cite individual sources and their locators. Preserve perspective, uncertainty and source terms. A missing record does not imply absence. Do not treat imagined edits as historical facts.

- [Questions](${host}/questions/)
- [API documentation](${host}/api/)
- [JSON catalogue](${host}/api/v1/index.json)
- [Downloadable data and source terms](${host}/data/index.json)
- [Comparison index](${index.library.comparison.href})
- [Scenario index](${index.library.scenario.href})
- [Sitemap](${host}/sitemap.xml)
- [OpenAPI](${index.openapi})
- [Read-only MCP via Streamable HTTP POST](${index.mcp})
- [Coverage](${host}/coverage/)
- [Imagined itinerary study](${host}/what-if/journey/)

- [15,248 cited comparisons](${host}/comparisons/)
- [10,000 imagined historical scenarios, separate from recorded history](${host}/scenarios/)`,'text/plain')
const types={js:'text/javascript',css:'text/css',json:'application/json',woff2:'font/woff2',txt:'text/plain',md:'text/markdown'}
const allowed=['index.html','app.js','study-data.js','style.css','faith.js','faith-depth.js','readings.js','museum.js','country-depth.js','compare.json','packages/comparison/index.js','coverage/audit.json','coverage/README.md','coverage/contract.schema.json','what-if/14-what-if.md','what-if/study.js','what-if/page.js','api/questions.json','api/readings.json',...fs.readdirSync('assets').map(f=>'assets/'+f)]
for(let dir of 'about api bench countries coverage data engineering faiths questions shared tours what-if'.split(' '))for(let f of fs.readdirSync(dir,{recursive:true}))if(f==='index.html'||f.endsWith('/index.html'))allowed.push(dir+'/'+f)
for(let f of allowed.sort()){
 if(f.endsWith('.html')){
 let url='/'+f.slice(0,-10),html=read(f).replace('</head>','<script defer src="/trial.js"></script></head>').replace('<title>',`<link rel="canonical" href="${host+url}"><link rel="service-desc" href="/openapi/v1.json" type="application/vnd.oai.openapi+json"><link rel="service-doc" href="/api/"><link rel="alternate" href="/llms.txt" type="text/plain"><title>`)
 if(/noindex|\/Users\/|\/Volumes\//i.test(html))throw Error(f)
 if(!html.includes('/trial.js'))html+='<script defer src="/trial.js"></script>'
 if(!html.includes('/app.js'))html=html.replace('</header>','</header><div style="text-align:center;margin:10px"><button type="button" data-share>Share this page</button></div>')
 add(url,html,'text/html')
 }else add('/'+f,fs.readFileSync(f),types[f.split('.').pop()]||'text/plain')
}
const pages=[...files].filter(([path,[_,type]])=>type==='text/html'&&!files.get(path)[0].subarray(0,110).toString().includes('http-equiv="refresh"')).map(([path])=>host+path)
add('/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(u=>'<url><loc>'+u+'</loc></url>').join('')+'</urlset>','application/xml')
const routes={},parts=[];let pos=0
for(let [path,[body,type]] of files){routes[path]=[pos,body.length,type];parts.push(body);pos+=body.length}
const pack=Buffer.concat(parts),sha=crypto.createHash('sha256').update(pack).digest('hex')
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/site.pack',pack)
fs.writeFileSync('dist/manifest.json',JSON.stringify({key:'releases/'+sha+'.pack',routes}))
console.log(pages.length,'pages,',files.size,'resources,',pos,'bytes',sha)
