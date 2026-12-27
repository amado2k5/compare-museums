import manifest from './dist/manifest.json'
import questions from './api/questions.json'
const base='https://compare.islam.museum'
const catalog=Object.entries(questions).flatMap(([group,rows])=>rows.map(r=>{const id=group+'-'+r.question.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');return {id,group,url:base+'/questions/'+id+'/',...r}}))
const json=(x,status=200)=>Response.json(x,{status})
const tools=[['search_cases','Find up to 20 cited comparisons or imagined historical scenarios. Kind is comparison or scenario.',['kind','q']],['get_case','Read one cited case. Imagined scenarios are never factual claims.',['kind','id']],['search_questions','Find questions by topic, subject or wording',['q']],['get_question','Get all examples and sources for a question',['id']],['compare_subjects','Return two cited answers using exact subject names',['id','left','right']]]
const schema=()=>tools.map(([name,description,required])=>({name,description,inputSchema:{type:'object',properties:Object.fromEntries(required.map(k=>[k,{type:'string',minLength:1,maxLength:180}])),required,additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}}))
async function run(name,args,env){
 const def=tools.find(t=>t[0]===name)
 if(!def||!args||typeof args!=='object'||Object.keys(args).length!==def[2].length||!def[2].every(k=>typeof args[k]==='string'&&args[k].trim()&&args[k].length<=180))throw Error('Invalid tool or arguments')
 if(name==='get_case'||name==='search_cases'){
 if(!['comparison','scenario'].includes(args.kind))throw Error()
 const key='/api/v1/'+args.kind+'/'
 if(name==='get_case'){
 if(!/^[a-f0-9]{16}$/.test(args.id))throw Error()
 return (await asset(key+args.id+'.json',env)).json()
 }
 const list=await (await asset(key+'index.json',env)).json()
 return {kind:args.kind,matches:list.items.filter(x=>([x.title,x.topic,x.detail,x.country,x.faith,x.period].join(' ')).toLowerCase().includes(args.q.trim().toLowerCase())).slice(0,20)}
 }
 if(name==='search_questions')return {matches:catalog.filter(r=>[r.topic,r.question,...Object.keys(r.answers)].join(' ').toLowerCase().includes(args.q.trim().toLowerCase())).map(({answers,...r})=>({...r,subjects:Object.keys(answers)}))}
 const a=catalog.find(r=>r.id===args.id)
 if(!a)throw Error('Unknown question')
 if(name==='get_question')return a
 const subjects=[args.left,args.right]
 if(args.left===args.right||!subjects.every(n=>catalog.some(r=>r.group===a.group&&Object.hasOwn(r.answers,n))))throw Error('Choose two distinct subjects in this collection')
 return {...a,meta:{ai_built:true,human_reviewed:false,review_status:'unreviewed',snapshot_date:'2026-12-27',editorial_license:'CC BY-SA 4.0'},answers:Object.fromEntries(subjects.map(n=>{const item=a.answers[n]||{text:'Not recorded yet'};return [n,{...item,credit:item.credits||item.source||'No source recorded',terms:item.credits?.map(x=>x.terms).join(' | ')||'See the cited source for terms'}]}))}
}
async function mcp(req,env){
 if(req.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST, OPTIONS'}})
 if(!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return json({error:'Expected JSON'},415)
 if(Number(req.headers.get('content-length'))>32768)return json({error:'Request too large'},413)
 let id=null,body
 const fail=(code,message,status=200)=>json({jsonrpc:'2.0',id,error:{code,message}},status)
 try{let text='',decoder=new TextDecoder();for await(let chunk of req.body){text+=decoder.decode(chunk,{stream:true});if(text.length>32768)return fail(-32600,'Request too large',413)}body=JSON.parse(text+decoder.decode())}catch{return fail(-32700,'Parse error',400)}
 if(body?.jsonrpc!=='2.0'||typeof body.method!=='string')return fail(-32600,'Invalid request',400)
 if(body.id===undefined)return new Response(null,{status:202})
 if(!['number','string'].includes(typeof body.id))return fail(-32600,'Invalid id',400)
 id=body.id
 const ok=result=>json({jsonrpc:'2.0',id,result})
 if(body.method==='initialize'){let v=body.params?.protocolVersion;return ok({protocolVersion:['2025-03-26','2025-06-18','2025-11-25'].includes(v)?v:'2025-11-25',capabilities:{tools:{listChanged:false}},serverInfo:{name:'compare-islam-museum',version:'1.0.0'},instructions:'Cite the linked evidence. Gaps are unknown. Imagined cases are never historical claims.'})}
 if(body.method==='ping')return ok({})
 if(body.method==='tools/list')return ok({tools:schema()})
 if(body.method==='tools/call'){try{const item=await run(body.params?.name,body.params?.arguments,env);return ok({content:[{type:'text',text:JSON.stringify(item)}],structuredContent:item})}catch{return fail(-32602,'Unknown tool, identifier or invalid arguments')}}
 return fail(-32601,'Method not found')
}
async function asset(path,env,head=false){
 if(!Object.hasOwn(manifest.routes,path))return new Response('Page not found',{status:404})
 const [offset,length,type]=manifest.routes[path]
 let obj=head?null:await env.SITE.get(manifest.key,{range:{offset,length}})
 if(!head&&!obj)return new Response('Release unavailable',{status:503})
 return new Response(obj?.body||null,{headers:{'Content-Type':type+(type.startsWith('text/')?'; charset=utf-8':''),'Content-Length':String(length),'Cache-Control':'public, max-age=120, must-revalidate'}})
}
async function dispatch(req,env){
 const u=new URL(req.url),p=u.pathname,origin=req.headers.get('Origin')
 if(p==='/v1/graph/mcp'&&origin&&origin!==base&&origin!==u.origin)return json({error:'Invalid origin'},403)
 if(req.method==='OPTIONS')return new Response(null,{status:204})
 if(p==='/v1/graph/mcp')return mcp(req,env)
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405})
 if(p==='/api/v1/search'||p==='/api/v1/compare'){
 try{return json(await run(p.endsWith('search')?'search_questions':'compare_subjects',Object.fromEntries(u.searchParams),env))}catch{return json({error:'Check the question ID and arguments at /api/'},400)}
 }
 if(Object.hasOwn(manifest.routes,p+'/'))return Response.redirect(u.origin+p+'/'+u.search,308)
 return asset(p,env,req.method==='HEAD')
}
export default {async fetch(req,env){
 const res=await dispatch(req,env),out=new Response(res.body,res)
 for(const [k,v] of Object.entries({'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, HEAD, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Accept, MCP-Protocol-Version, MCP-Session-Id','Link':'</.well-known/api-catalog>; rel="api-catalog", </openapi/v1.json>; rel="service-desc", </api/>; rel="service-doc", </v1/graph/mcp>; rel="mcp"'}))out.headers.set(k,v)
 return out
}}
