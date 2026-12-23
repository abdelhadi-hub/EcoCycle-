const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
;(async()=>{
let br=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
let url=pathToFileURL(process.cwd()+'/index.html').href
for(let width of [1920,1280]){
let p=await br.newPage({viewport:{width,height:width*9/16}}),errors=[]
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
await p.goto(url);await p.evaluate(()=>document.fonts.ready)
for(let i=0;i<11;i++){
if(i)await p.keyboard.press('ArrowRight')
await p.waitForTimeout(100)
let v=await p.evaluate(()=>{if(window.gsap)gsap.globalTimeline.getChildren().forEach(t=>t.progress(1));let s=pages[at],f=s.querySelector('footer')||document.querySelector('nav');return [at,Math.round((f.getBoundingClientRect().top-Math.max(...[...s.children].filter(x=>!x.matches('footer,.orbit')).map(x=>x.getBoundingClientRect().bottom)))*1440/innerWidth),s.scrollWidth]})
console.log(width,i,v);assert.equal(v[0],i)
if(i===3){await p.locator('#stages button').nth(2).click();await p.waitForTimeout(360);console.log(await p.locator('#mode').textContent())}
if(i==6||i==8)await p.waitForTimeout(850)
if(width==1280)await p.screenshot({path:'qa/sl'+i+'.jpg'})
}
await p.keyboard.press('Home');await p.keyboard.press('n');assert(await p.locator('#speech').isVisible());await p.keyboard.press('n')
console.log(await p.evaluate(()=>[total,fees,income.map(sum),sum(income[1])*12,cfg.map(s=>series(s).delivered),series(cfg[1]).years[0],ranges.map(a=>a[0]).reduce((x,y)=>x+y),ranges.map(a=>a[1]).reduce((x,y)=>x+y)]))
await p.evaluate(()=>show(6))
for(let i of [0,1,2]){await p.locator('#scenarios button').nth(i).click();console.log(await p.locator('#result').textContent())}
await p.evaluate(()=>show(8))
await p.locator('#s3').fill('50');console.log(await p.locator('#stats').innerText());await p.locator('#restore').click()
await p.goto(url+'?fallback');await p.evaluate(()=>show(3));await p.waitForTimeout(200);console.log(await p.locator('#mode').textContent());assert.equal(errors.length,0);await p.close()
}
}finally{await br.close()}
})()
