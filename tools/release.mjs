import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const mode=process.argv[2]
if(!['local','plan','publish'].includes(mode))throw Error('Expected local, plan or publish')
const W=process.env.WRANGLER_BIN||'node_modules/.bin/wrangler'
const run=(...args)=>execFileSync(W,args,{stdio:'inherit'})
const pack='dist/site.pack',sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const {key}=JSON.parse(fs.readFileSync('dist/manifest.json'))
if(key!=='releases/'+sha(pack)+'.pack')throw Error('Invalid release key')
const target='compare-islam-museum/'+key
if(!fs.readFileSync('wrangler.toml','utf8').includes('bucket_name = "compare-islam-museum"'))throw Error('Wrong binding')
console.log(mode,target,'one object, zero deletes')
run('deploy','--dry-run')
if(mode==='plan')process.exit()
if(mode==='publish'){
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
 if(git('status','--porcelain')||git('rev-parse','HEAD')!==git('rev-parse','origin/main'))throw Error('Expected clean origin/main')
}
const where=mode==='local'?'--local':'--remote'
run('r2','object','put',target,'--file',pack,where)
run('r2','object','get',target,'--file','dist/verify.pack',where)
if(sha('dist/verify.pack')!==sha(pack))throw Error('Upload differs')
if(mode==='publish')run('deploy')
