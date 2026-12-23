const {chromium}=require('playwright-core'),{pathToFileURL}=require('url')
;(async()=>{const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:1440,height:810}})
p.on('pageerror',e=>console.log(e.message))
await p.goto(pathToFileURL(process.cwd()+'/index.html').href)
await p.evaluate(()=>show(3));await p.waitForTimeout(1500)
console.log(await p.locator('#mode').innerText())
await p.click('#hold');await p.addStyleTag({content:'#mode,#caption{visibility:hidden}'})
for(let j=0;j<6;j++){await p.locator('#stages button').nth(j+1).click();await p.waitForTimeout(200);await p.locator('#viewport').screenshot({path:'assets/auto'+j+'.jpg',quality:92})}
}finally{await b.close()}})()
