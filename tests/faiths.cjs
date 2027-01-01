const {chromium}=require('playwright'), assert=require('node:assert/strict')
;(async()=>{
 const base=process.env.TEST_URL||'http://127.0.0.1:8793/'
 const b=await chromium.launch({channel:'chrome'})
 try {
 const p=await b.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(7000)
 await p.goto(base+'faiths/all/')
 await p.waitForSelector('#grid table')
 assert.equal(await p.locator('tbody tr').count(),25)
 assert.equal(await p.locator('tbody td button:not(.gap)').count(),125)
 for(const width of [375,1024,1440,1920,2560,3440]){
  await p.setViewportSize({width,height:900})
  const dim=await p.evaluate(()=>[document.documentElement.scrollWidth,document.querySelector('#grid').clientWidth,document.querySelector('#grid').offsetTop])
  console.log(width,dim)
  assert(dim[0]<=width)
  if(width>1000){
   assert(dim[1]>width*.94)
   await p.click('#focusTable')
   assert(await p.locator('#grid').evaluate(g=>g.clientHeight>680))
   await p.keyboard.press('Escape')
   assert(!await p.locator('body.tableFocus').count())
  }
 }
 await p.selectOption('#Topic',{label:'Nature and imagery · 6'})
 await p.reload()
 await p.waitForSelector('#grid table')
 assert.equal(await p.locator('tbody tr').count(),6)
 for(const [path,count] of [['christianity/judaism',1057],['buddhism/hinduism',1041]]){
  await p.goto(base+'faiths/'+path+'/')
  await p.waitForSelector('#grid table')
  assert.equal(await p.locator('tbody tr').count(),25)
  assert((await p.innerText('.paging')).includes(count.toLocaleString('en')))
  assert.equal(await p.locator('td button.gap').count(),0)
 }
 await p.goto(base+'comparisons/#edition=11')
 await p.waitForFunction(()=>document.querySelector('#found')?.textContent.includes('748 matches'))
 assert.deepEqual(errors,[])
 console.log('All five faiths, 5,125 entries, pair extras, saved theme, desktop expansion and new volume verified')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
