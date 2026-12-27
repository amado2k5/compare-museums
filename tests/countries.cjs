const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 const base=process.env.TEST_URL||'http://127.0.0.1:8793/'
 const browser=await chromium.launch({channel:'chrome'})
 try {
  const p=await browser.newPage(), errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(9000)
  await p.goto(base+'countries/all/')
  await p.waitForSelector('#grid table')
  assert.equal(await p.locator('tbody tr').count(),105)
  assert.equal(await p.locator('tbody td button:not(.gap)').count(),1050)
  for(const width of [375,1280,2560]){
   await p.setViewportSize({width,height:920})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await p.selectOption('#Topic',{label:'Population'})
  assert.equal(await p.locator('tbody tr').count(),1)
  assert.equal(await p.locator('.scale').count(),10)
  assert.equal(await p.locator('.scale span').evaluateAll(xs=>Math.max(...xs.map(x=>parseFloat(x.style.width)))),100)
  await p.locator('tbody td button').first().click()
  assert.match(await p.innerText('dialog'),/SP.POP.TOTL/)
  await p.keyboard.press('Escape')
  await p.click('[data-share]')
  const url=await p.inputValue('dialog[open] textarea')
  await p.keyboard.press('Escape')
  const q=await browser.newPage()
  await q.goto(url)
  await q.waitForSelector('#grid table')
  assert.equal(await q.locator('tbody td').count(),10)
  const [dl]=await Promise.all([q.waitForEvent('download'),q.click('[data-act="md"]')])
  const markdown=fs.readFileSync(await dl.path(),'utf8')
  const year=require('../harvest/countries/indicators.json').find(row=>row.indicator==='SP.POP.TOTL').answers.Algeria.year
  for(const v of ['Algeria','Yemen','SP.POP.TOTL',String(year)])assert(markdown.includes(v),v)
  await p.goto(base+'comparisons/#edition=16')
  await p.waitForFunction(()=>document.querySelector('#found')?.textContent.includes('500 matches'))
  assert.deepEqual(errors,[])
  console.log('105 questions, ten countries, charts, sharing, Markdown and volume 16 verified')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
