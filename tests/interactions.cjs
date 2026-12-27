const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const base=process.env.TEST_URL||'http://127.0.0.1:8793/'
 const p=await b.newPage({viewport:{width:375,height:800}})
 p.setDefaultTimeout(5000)
 let errors=[];p.on('pageerror',e=>errors.push(e.message))
 for(let [path,word] of [['comparisons','Egypt'],['scenarios','Morocco']]){
 await p.goto(base+path+'/')
 await p.selectOption('#edition','2');assert.match(await p.innerText('#found'),/1000/);await p.fill('#term',word);await p.reload();assert.equal(await p.inputValue('#term'),word)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 const count=Number((await p.innerText('#found')).split(' ')[2]);assert(count>20)
 const [download]=await Promise.all([p.waitForEvent('download'),p.click('#subset')])
 const matches=JSON.parse(fs.readFileSync(await download.path()))
 assert.equal(matches.results.length,count);assert(matches.results.every(x=>x.record.startsWith('https://compare.islam.museum/api/v1/')))
 await p.click('#clear');assert.match(await p.innerText('#found'),/2000/)
 }
 await p.goto(base+'what-if/');await p.check('#close1');const changed=p.url()
 await p.click('#undo');assert(!await p.isChecked('#close1'));await p.click('#redo');assert.equal(p.url(),changed)
 await p.locator('#edits button').last().click();assert(!await p.isChecked('#close1'))
 await p.check('#only');assert(await p.locator('#list tr:visible').count()<8)
 await p.click('#reset');assert.equal(await p.locator('#list tr:visible').count(),8);assert.deepEqual(errors,[])
 console.log('Library filters, matching exports, mobile width and reversible scenarios passed')
 }finally{await b.close()}
})()
