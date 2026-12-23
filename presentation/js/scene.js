function createLine(){
const q=x=>document.querySelector(x),stage=q('#viewport'),cats=['Plastic','Cardboard','Glass','Metal','Organic','Unknown'],palette=[0x63d8f0,0xe1ad66,0x4cbe86,0xc4cede,0xcb9848,0xe47c58],scores=[96,91,89,94,73,38],stages=['Receive','AI scan','Sort','AI check','Weigh','Return'],copy=['Tag the incoming batch and check for hazards.','Model 1 classifies items and assigns sorting lanes.','Model 1 triggers a gate to isolate organics and unknowns.','Model 2 checks a fresh image. Mismatches go on hold.','A scale records net mass. Example verified batch: 10 kg.','Store separate lots and return them to the collector.']
let paused=false,selected=-1,clock=0,prev=performance.now(),current=-1,draw=null
const btn=(id,t,fn)=>{let b=document.createElement('button');b.textContent=t;b.onclick=fn;q(id).append(b);return b}
let steps=stages.map((x,i)=>btn('#stages',x,()=>{clock=i*5+2.25;render()}))
let filters=['All materials',...cats].map((x,i)=>btn('#materials',x,()=>{selected=i-1;filters.forEach((b,k)=>b.classList.toggle('on',i==k));render()}));filters[0].classList.add('on')
window.rewindLine=()=>{clock=0;if(paused)q('#hold').click();filters[0].click();render()}
q('#hold').onclick=()=>{paused=!paused;q('#hold').innerHTML='<i data-lucide="'+(paused?'play':'pause')+'"></i>';lucide.createIcons()}
function fallback(i){
q('#fallback').style.display='block';q('#fallback').style.objectPosition='center';q('#mode').textContent='Illustrated fallback · '+stages[i];q('#tags').innerHTML=''
q('#fallback').src=q('#frames img:nth-child('+(i+1)+')').src
q('#caption').textContent=(selected>=0?cats[selected]+' · '+scores[selected]+'% demo · ':'')+copy[i]}
function render(){
let i=Math.floor(clock/5)%6
if(i!=current){steps.forEach((b,j)=>b.classList.toggle('on',j==i));current=i;q('#caption').textContent=copy[i]}
if(draw)draw(clock%30,i);else fallback(i)}
function tick(now){if(q('#line').classList.contains('active')&&!document.hidden){if(!paused)clock+=Math.min(200,now-prev)/1000;if((!paused||current<0)&&(draw||Math.floor(clock/5)%6!==current))render()}prev=now;requestAnimationFrame(tick)}
requestAnimationFrame(tick)
if(location.search.includes('fallback'))return
try{
let T=THREE,renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
renderer.setSize(910,401);renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
stage.prepend(renderer.domElement);q('#fallback').style.display='none'
q('#mode').textContent='3D simulation · automated pilot'
renderer.domElement.addEventListener('webglcontextlost',()=>{draw=null;renderer.domElement.style.display='none';render()})
let scene=new T.Scene,cam=new T.OrthographicCamera(-10,10,4.41,-4.41,.1,90)
scene.background=new T.Color(0x102f28);cam.position.set(1,10,18);cam.lookAt(0,1.1,0)
scene.add(new T.HemisphereLight(0xffffff,0x97b3aa,2.1))
let sun=new T.DirectionalLight(0xfff7df,2.3);sun.position.set(-4,10,6);scene.add(sun)
const white=0xcfe2db,dark=0x223c38,green=0x12705c,lime=0xbef365,warn=0xff8c4d
function obj(par,geo,c,x,y,z){let a=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.52,metalness:.16}));a.position.set(x,y,z);par.add(a);return a}
let box=(p,c,x,y,z,w,h,d)=>obj(p,new T.BoxGeometry(w,h,d),c,x,y,z),cyl=(p,c,x,y,z,r,h)=>obj(p,new T.CylinderGeometry(r,r,h,18),c,x,y,z),ball=(p,c,x,y,z,r)=>obj(p,new T.SphereGeometry(r,16,12),c,x,y,z,r)
function group(x=0,y=0,z=0){let a=new T.Group;a.position.set(x,y,z);scene.add(a);return a}
let grid=new T.GridHelper(42,42,0x45685f,0x255047);grid.position.y=-.04;scene.add(grid)
function belt(x,w){box(scene,green,x,1,0,w,.42,2.5);box(scene,0x425955,x,1.24,0,w,.12,2.21)
for(let k of [-1,1]){box(scene,white,x,1.23,k*1.2,w,.18,.09);for(let l of [-1,1])box(scene,green,x+l*(w/2-.3),.48,k,.23,1,.21)}}
belt(-2.7,11.5);belt(4.3,2.3)
for(let j=0;j<16;j++){let x=-8.2+j*.73;let gear=cyl(scene,dark,x,1.02,1.27,.145,.13);gear.rotation.x=1.57;cyl(scene,white,x,1.02,1.346,.065,.03).rotation.x=1.57}
const dest=[[6.4,0],[8,0],[6.4,2.1],[8,2.1]]
for(let j=0;j<4;j++){let [x,z]=dest[j];box(scene,dark,x,.68,z+.72,.77,.39,.03);box(scene,palette[j],x,.68,z+.75,.53,.13,.02)}
let stripes=Array.from({length:24},()=>box(scene,0x758b85,0,1.315,0,.04,.02,2.2))
function bin(x,z,c,w=1.25,h=1.12){
let b=group(x,0,z);box(b,dark,0,.18,0,w,.15,1.4)
for(let d of [-1,1]){box(b,c,0,h/2+.12,.67*d,w,h,.08);box(b,c,d*(w-.09)/2,h/2+.12,0,.09,h,1.31);box(b,white,0,h+.12,d*.67,w+.05,.08,.11);cyl(b,dark,.36*d,.1,.5,.1,.2).rotation.z=Math.PI/2}
return b}
bin(-8.6,.3,green,1.6,1.55);bin(.35,2.8,warn,2.2)

dest.forEach(([x,z],i)=>bin(x,z,palette[i]))
for(let k of [-1,1])box(scene,white,-3,2.63,k*1.32,.15,2.9,.16)
box(scene,green,-3,4.05,0,.46,.22,2.88);box(scene,white,-3,3.74,0,.72,.46,.7);cyl(scene,dark,-3,3.4,0,.24,.32)
let beam=box(scene,0x74ffba,-3,2.35,0,.08,2.07,2.12);beam.material.transparent=true;beam.material.opacity=.45;beam.material.emissive.setHex(0x19bc83)
box(scene,white,4.3,1.38,0,1.8,.14,1.9);box(scene,dark,5.05,2,-1,.09,1.4,.09);let screen=box(scene,lime,5.05,2.68,-1,.98,.46,.16)
// Second inference station with its own sensor and re-scan illumination.
for(let k of [-1,1])box(scene,0x43a995,2.05,2.53,k*1.25,.15,2.8,.16)
box(scene,0x3ae9ce,2.05,3.91,0,.58,.23,2.8)
box(scene,white,2.05,3.62,0,.7,.38,.7)
cyl(scene,dark,2.05,3.36,0,.25,.28)
const beam2=beam.clone();beam2.material=beam.material.clone();beam2.material.color.setHex(0x38eeff);scene.add(beam2)
const paddle=box(scene,warn,.96,1.69,-1,.93,.69,.12)
const ram=box(scene,white,.96,1.68,-1,.14,.14,1.5)
box(scene,dark,.96,1.68,-1.76,.52,.54,.8)
const signal=box(scene,lime,2.05,3.88,1.47,.4,.21,.15)
let goods=cats.map((label,i)=>{
let b=group(),c=palette[i]
if(i==0||i==2){cyl(b,c,0,.37,0,.22,.68);ball(b,c,0,.68,0,.22);cyl(b,c,0,.91,0,.115,.34);cyl(b,lime,0,1.085,0,.14,.1);cyl(b,white,0,.39,0,.226,.25)}
if(i==1){box(b,c,0,.24,0,.77,.46,.52);box(b,white,0,.48,0,.12,.02,.53)}
if(i==3){cyl(b,c,0,.36,0,.26,.7);cyl(b,0xe85839,0,.32,0,.27,.46)}
if(i>3)obj(b,new T.DodecahedronGeometry(.37),c,0,.38,0)
let tag=document.createElement('span');tag.innerHTML='<b>'+label+' '+scores[i]+'%</b>';q('#tags').append(tag)
return {b,tag}})
const eased=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
draw=(t,step)=>{
// Smooth dolly follows the batch, then pulls back to reveal the whole line.
let track=eased((t-.15)/3)*(1-eased((t-24.4)/3.7)), center=-3.2+5.8*eased((t-9)/6)+1.5*eased((t-17)/4)
if(selected>=0)track=0;let target=center*track
cam.zoom=1+track*.46
cam.position.set(target+3.7-3*track,11+track*1.8,18);cam.lookAt(target,1.25+track*.42,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
stripes.forEach((m,j)=>m.position.x=-8.4+(j*.47+t*.75)%11.26)
beam.visible=step==1;beam.position.x=-3+1.38*Math.sin(t*4)
screen.material.color.setHex(step>=4?lime:dark)
beam2.visible=step==3;beam2.position.x=1.9+.83*Math.sin(5*t)
signal.material.color.setHex(t>17.4?lime:0x465c55)
let push=eased((t-11.9)/1.2)*(1-eased((t-13.1)/.7))
paddle.position.z=-1+push*2.15;ram.position.z=-1.75+push*2.15
goods.forEach(({b,tag},i)=>{
let x=-8.62,y=1.66,z=(i%2-.5)*.96,col=Math.floor(i/2)-1
function travel(start,duration,X,Y,Z,lift=.13){let u=eased((t-start)/duration);x+=(X-x)*u;y+=(Y-y)*u+Math.sin(u*Math.PI)*lift;z+=(Z-z)*u}
travel(.2,.5+(.3*(2-col)),-7.1+col,1.34,z,.67);travel(1.7,3.4,-3+col*1.12,1.34,z,0)
travel(9.3,2.5,.06+col*.96,1.34,z,0)
if(i>3)travel(12+(i-4)*.5,1.6,.35+(i-4.5)*.86,.77,2.8,1)
else{
travel(12+i*.4,2.2,1.9+(i%2-.5)*1.06,1.34,i<2?-.55:.55,.33)
travel(18+i*.34,1.8,4.25+(i%2-.5)*.85,1.48,i<2?-.46:.46,.6)
travel(24.1+i*.48,2.1,dest[i][0],.89,dest[i][1],1.38)}
b.position.set(x,y,z);b.scale.setScalar(selected==i?1.28:1)
b.children.forEach(o=>{o.material.emissive.setHex(selected==i?0x385627:0)})
let v=new T.Vector3(x,y+.42,z).project(cam)
let show=step==1||step==3&&i<4||selected==i||step==5&&i<4||step==2&&i>3||step==4&&i==2
tag.style.display=show?'block':'none';if(show){
let px=(v.x+1)*455,py=(1-v.y)*200.5;if(px<0||px>910)tag.style.display='none'
tag.style.left=Math.max(58,Math.min(849,px))+'px';tag.style.top=py+'px';tag.style.borderColor=i>3?'#ff9951':'#c6fb70'
let label=tag.firstChild;label.textContent=step==3&&i<4?(t<17?'Scan 2':'✓ Match'):step==4&&i==2?'10 kg · demo':step==5&&i<4?'✓ '+cats[i]:i>3&&step>1?'Hold':cats[i]+' '+scores[i]+'%'
label.style.fontSize=step==1?'13px':'15px'
label.style.bottom=(step==1&&i%2?'auto':'100%');label.style.top=step==1&&i%2?'100%':'auto'
if(step==1)label.style.marginLeft=(col*57)+'px';else label.style.marginLeft='0'
if(step==3&&i<4){label.style.top=i>=2?'100%':'auto';label.style.bottom=i>=2?'auto':'100%';label.style.marginLeft=(i%2?14:-14)+'px'}if(step==2&&i==4)label.style.marginLeft='-25px';if(step==2&&i==5)label.style.marginLeft='25px';if(step==5&&i>=2){label.style.top='100%';label.style.bottom='auto'};if(step==5){label.style.marginLeft=(i%2?26:-26)+'px'}
}}
)
renderer.render(scene,cam)}
}catch(e){console.warn('Illustrated mode',e);draw=null}
render()
}
