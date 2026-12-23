const fs=require("fs")
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
const data=(f,mime)=>'data:'+mime+';base64,'+fs.readFileSync(f).toString('base64')
const css=read('css/style.css').replace('../assets/manrope.ttf',()=>data('assets/manrope.ttf','font/ttf'))
let h=read('index.html').replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+css+'</style>').replace(/src="(assets\/[^"]+\.jpg)"/g,(_,f)=>'src="'+data(f,'image/jpeg')+'"').replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>\n'+read(f).replace(/<\/script/gi,'<\\/script').replace(/\/\/# sourceMappingURL=.+/g,'')+'\n</script>')
fs.writeFileSync('../output/pitch/EcoCycle-Interactive.html',h)
let notes=JSON.parse(read("js/main.js").split('const pages')[0].replace('const script=','').trim().replaceAll("'",'"'))
let s=0
fs.writeFileSync('Speaker-notes.md','# EcoCycle AI • Six-minute pitch\n\n'+notes.map(([sec,h,n],i)=>{let time=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');s+=sec;return '## '+(i+1)+'. '+h+' • '+time+' ('+sec+' seconds)\n\n'+n}).join('\n\n'))

