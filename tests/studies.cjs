const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 const base=process.env.TEST_URL||'http://127.0.0.1:8793/'
 const b=await chromium.launch({channel:'chrome'})
 try {
 const p=await b.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(15000)
 for (const [group,count] of [['faiths',5],['countries',10]]) {
  await p.goto(base+group+'/all/')
  await p.waitForSelector('#pageRows')
  assert.equal(await p.locator('#pageRows option').count(),41)
  assert.match(await p.innerText('.paging'),/1,025 questions/)
  await p.selectOption('#pageRows','40')
  await p.reload()
  await p.waitForSelector('#pageRows')
  assert.equal(await p.inputValue('#pageRows'),'40')
  assert.equal(await p.locator('tbody td button:not(.gap)').count(),25*count)
  assert.equal(await p.isDisabled('#nextRows'),true)
  if(group==='faiths')assert.equal(await p.locator('td mark').count(),0)
  await p.click('#prevRows')
  assert.equal(await p.inputValue('#pageRows'),'39')
  if(group==='faiths')assert.equal(await p.locator('td mark').count(),125)
  await p.click('[data-share]')
  let shared=await p.inputValue('dialog[open] textarea')
  await p.keyboard.press('Escape')
  await p.goto(shared)
  await p.waitForSelector('#pageRows')
  assert.equal(await p.inputValue('#pageRows'),'39')
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-act="md"]')])
  const text=fs.readFileSync(await dl.path(),'utf8')
  for (const q of await p.evaluate(group=>[window.studies[group][0].question,window.studies[group].at(-1).question],group)) assert(text.includes(q),q)
  const section=group==='faiths'?'Places in religious history':'Settlements and distances'
  await p.getByRole('link',{name:section,exact:true}).first().click()
  await p.waitForSelector('#grid tbody')
  assert.equal(await p.locator('tbody tr').count(),group==='faiths'?15:24)
  await p.locator('tbody td button').first().click()
  assert.match(await p.innerText('dialog'),group==='faiths'?/Museum/:/GeoNames/)
  await p.keyboard.press('Escape')
  const term=group==='faiths'?'pledge':'democracy'
  await p.fill('#query',term)
  await p.press('#query','Enter')
  await p.reload()
  await p.waitForSelector('#grid tbody')
  assert.equal(await p.inputValue('#query'),term)
  assert(await p.locator('tbody tr').count()>0)
  await p.click('#clearSearch')
  assert.equal(await p.inputValue('#pageRows'),'0')
  for(const width of [360,1280,2200]){
   await p.setViewportSize({width,height:860})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),group+' '+width)
  }
 }
 assert.deepEqual(errors,[])
 console.log('Search, paging, shared page 40, highlighted extracts and complete Markdown exports verified')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
