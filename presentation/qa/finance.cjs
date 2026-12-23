const {chromium}=require("playwright-core"),assert=require('node:assert/strict'),{pathToFileURL}=require('url')
;(async()=>{const br=await chromium.launch({channel:'chrome'})
try{for(let [width,file] of [[1920,'/index.html'],[1280,'/../output/pitch/EcoCycle-Interactive.html']]){
let p=await br.newPage({viewport:{width,height:width*9/16}})
await p.goto(pathToFileURL(process.cwd()+file).href)
await p.evaluate(()=>show(6))
for(let i of [0,2,1]){
await p.locator('#scenarios button').nth(i).click()
let r=await p.locator('#result').innerText(),s=await p.locator('#totals strong').innerText()
console.log(width,r,s);assert.equal(s,['300,000','550,000','865,000'][i]);assert(r.includes(['150,000','100,000','415,000'][i]))
}
assert((await p.locator('#totals p').innerText()).includes('6,600,000'))
await p.waitForTimeout(950);await p.screenshot({path:'qa/sl6.jpg'})
await p.close()
}}finally{await br.close()}})()
