const {solve,zero}=require('./study.js'),assert=require('node:assert/strict')
const digits=['0','1','3','4','5','6']
// Each expected entry lists the other stop indices with a conflict, indexed from zero.
const checks=[
 ['','','','12','12','123'],
 ['0','','2','2','2','23'],
 ['01','1','','','','3'],
 ['','','','','',''],
 ['','','','','5','567'],
 ['','','','6','67','67'],
 ['5','','','7','7','7'],
 ['6','','','','','']
]
let count=0
for(let i=0;i<8;i++)for(let j=0;j<6;j++){
 const r=solve(zero.slice(0,i)+digits[j]+zero.slice(i+1))
 const got=r.pairs.flat().filter(x=>x!==i).join('')
 assert.equal(got,checks[i][j],i+' '+digits[j]); count++
}
for(const s of ['','11111111.11111111','00000000.00000001','99999999.00000000','<script>',zero+'x',null])assert.throws(()=>solve(s))
for(let i=0;i<256;i++){
 const variant=(i*777).toString(7).padStart(8,'0')+'.0'+(i%64).toString(2).padStart(6,'0')+'0'
 const out=solve(variant)
 assert(out.rows.every(r=>r.type.includes('Imagined')))
 assert.equal(JSON.stringify(out),JSON.stringify(solve(variant)))
 let year=0,ok=true
 for(const r of out.rows){year=Math.max(year,r.low);if(year>r.high)ok=false}
 assert.equal(ok,out.pairs.length===0)
}
assert.equal(solve(zero).pairs.length,0)
console.log(count+' date checks and 256 combinations passed')
