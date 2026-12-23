const script=[
[23,'Opening','Imagine a resident who sees a pile of bottles, a collector who needs a worthwhile pickup and a factory looking for clean PET. They share a problem. How can one person’s report become material a factory can accept? That is the question behind EcoCycle AI.'],
[28,'Algeria','Algeria’s National Waste Agency estimated 13.5 million tonnes of household and similar waste in 2020. In a separate survey conducted in 2018 and 2019, plastics accounted for over fifteen percent by weight. Those are historical measurements. Before we size a centre, we need to find out what local collectors can recover and what buyers will accept.'],
[29,'Ecosystem','Residents simply report a location and take a picture. They never need to handle the waste. A collector checks access, collects eligible material and brings it to our proposed centre. We sort it, verify it and hand it back. The collector keeps ownership and chooses a buyer. Subscribing factories can compare material type, weight, grade and location before making an offer.'],
[66,'Sorting centre','The proposed line uses two AI checkpoints. Watch the first camera as the batch moves onto the belt. We would train a lightweight YOLO11n model to recognize visible categories. A controller uses each position and the belt speed to fire a diverter at the right moment. Low confidence items and organics go into a separate hold bin.\n\nAt the second checkpoint, another model checks a fresh image against the expected category and looks for visible contamination. The second model can reject the first decision. If the two disagree, the controller blocks release. A scale then measures net weight and we return the separated lots to their owner.\n\nThis is a simulation. We still need to train and test both models, including cases where both make the same mistake.'],
[32,'Intelligence','Our prototype matches multilingual material terms and prioritises local profiles. We also trained four experimental regressions on World Bank data for national waste generation, composition and two international metal prices. Waste generation error fell by 44 percent against a median baseline. Copper did worse than repeating the previous price. We will separately test the camera, buyer recommendations and route grouping.'],
[35,'Business model','The proposed sorting fee depends on weight. For PET, the ceiling is two dinars per kilogram accepted and sold. Ten kilograms would cost at most twenty dinars. We also cap the charge at a third of the extra gain after additional costs compared with selling directly. If the collector gains nothing, we charge nothing. Factories subscribe for verified listings. We also plan relevant advertising and optional delivery coordination.'],
[53,'Financial scenarios','Imagine one month with forty-five subscribing industries. They contribute 395,000 dinars. Advertising adds 75,000 and delivery coordination adds 60,000. If ten thousand eligible kilograms qualify for the full two-dinar rate, sorting adds 20,000 dinars. That gives 550,000 dinars in monthly revenue, or 6.6 million over twelve identical months.\n\nAt an assumed monthly expense of 450,000 dinars, this leaves a 100,000 dinar operating surplus. These are scenarios. Lower collector gains would reduce the fee, and automated equipment may increase our costs. We need buyer commitments and a measured cost per kilogram to judge viability.'],
[27,'Investment','Our preliminary equipment range is 1.89 to 3.5 million dinars. This covers the original equipment list only. We use 2.8 million as a planning allowance. We still need supplier quotes and a separate budget for premises, installation, people and working capital. We need separate quotes for automated gates, controls and the second inspection stage.'],
[48,'Ten-year projection','Start with one PET pilot. At 400 tonnes of annual capacity and 75 percent utilisation we process 300 tonnes in year one. If 80 percent passes verification and 85 percent of that is sold and delivered, 204 tonnes reach a recycler.\n\nCollection alone does not count. The first graph tracks annual processing and the second adds up only deliveries. Adjust the pass rate or expansion plan to see what happens. Each scenario opens centres in stages, with annual growth in capacity per centre. These are projections, and we cannot claim final recycling without confirmation from the plant.'],
[19,'Invitation','A resident identifies a site. A collector keeps the value of a sorted lot. A recycler gets a clearer view of supply. We are looking for a buyer and collectors to test our first route together. EcoCycle AI. Giving waste a second life.']
]
const pages=[...document.querySelectorAll('section')],dur=script.map(x=>x[0]),total= sum(dur)
let at=0,elapsed=0,playing=false,stamp=performance.now(),activeLine=false
$('#chain').innerHTML=[['camera','Citizen','Reports a location and photo.'],['truck','Collector','Collects eligible material.'],['scan-line','EcoCycle AI','Sorts and verifies by AI.'],['package-check','Collector','Receives the sorted material back.'],['factory','Industry','Buys from the collector.']].map(x=>'<article><i data-lucide="'+x[0]+'"></i><b>'+x[1]+'</b><p>'+x[2]+'</p></article>').join('')
lucide.createIcons()
const size=()=>$('#deck').style.transform='scale('+Math.min(innerWidth/1440,innerHeight/810)+') translate(-50%,-50%)'
onresize=size;size()
function show(i){
at=(i+pages.length)%pages.length;elapsed=0;stamp=performance.now()
let page=pages[at]
pages.forEach(p=>p.classList.toggle('active',p===page))
$('#deck').classList.toggle('light',page.classList.contains('pale'))
$('#chapter').textContent=script[at][1];$('#count').textContent=String(at+1).padStart(2,'0')+' / '+pages.length
$('#speech h3').textContent=script[at][1]+' · '+dur[at]+' sec';$('#speech p').textContent=script[at][2]
if(at===3&&activeLine)window.rewindLine();if(at===3&&!activeLine){activeLine=true;createLine()}
if(!playing)$('#auto').textContent=at?'Play from here':'Play 6 min';if(at==6||at==8)(at==6?[cashChart]:plots).forEach(c=>{c.resize();c.reset();c.update()})
if(window.gsap&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
gsap.fromTo(page,{opacity:.3,x:28},{opacity:1,x:0,duration:.5,overwrite:true})
gsap.fromTo(page.querySelectorAll('h1,h2,.front>*:not(h1),article,.split>div,.impactgrid,.bridge,.linebody'),{opacity:0,y:24},{opacity:1,y:0,stagger:.09,duration:.64,ease:'power3.out',overwrite:true})
}
}
function play(v){playing=v;stamp=performance.now();$('#auto').textContent=v?'Pause':elapsed||at?'Resume':'Play 6 min'}
function frame(now){
if(playing){elapsed+=Math.max(0,now-stamp)/1000;if(elapsed>=dur[at]){if(at==9){play(false);elapsed=19;$('#auto').textContent='Replay'}else show(at+1)}}
stamp=now;$('#track').style.setProperty('--pct',(at+Math.max(.09,elapsed/dur[at]))*100/pages.length+'%');requestAnimationFrame(frame)}
$('#prev').onclick=()=>show(at-1);$('#next').onclick=()=>show(at+1)
$('#auto').onclick=()=>{if(at===9&&elapsed>=19)show(0);play(!playing)}
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
$('#notes').onclick=()=>{if($('#speech').open)$('#speech').close();else{play(false);$('#speech').showModal()}}
$('#close').onclick=()=>$('#speech').close()
$('#home').onclick=()=>{show(0);play(false)}
onkeydown=e=>{if(e.target.matches('input')&&e.key!='Escape'&&!['n','f','Home','PageDown','PageUp'].includes(e.key))return
if(e.key=='Escape')e.target.blur()
let id=({ArrowLeft:'prev',ArrowRight:'next',PageUp:'prev',PageDown:'next',' ':'auto',n:'notes',f:'full',Home:'home',r:'home'})[e.key]
if(id){e.preventDefault();$('#'+id).click()}}
let last=0;onwheel=e=>{if($('#speech').open||e.target.matches('input')||Math.abs(e.deltaY)<28||Date.now()-last<850)return;last=Date.now();show(at+Math.sign(e.deltaY))}
let sx=null;ontouchstart=e=>sx=e.target.closest('input,dialog')?null:e.touches[0].clientX;ontouchend=e=>{if(sx!==null&&Math.abs(e.changedTouches[0].clientX-sx)>64)show(at+Math.sign(sx-e.changedTouches[0].clientX))}
document.onvisibilitychange=()=>{if(document.hidden)play(false)}
show(0);requestAnimationFrame(frame)
