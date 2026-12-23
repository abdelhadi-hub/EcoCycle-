const $=q=>document.querySelector(q),num=n=>Math.round(n).toLocaleString('en-US'),colors=['#c4f777','#6cdec3','#ffbc76','#c5aaff'],names=['Conservative','Base','Optimistic'],plans=[[18,5000],[20,10000],[7,15000]],fees=plans.reduce((s,[n,p])=>s+n*p,0),mass=[5000,10000,15000],rate=2,income=[[240000,30000,20000],[fees,75000,60000],[535000,160000,140000]].map((r,j)=>r.concat(mass[j]*rate)),sum=a=>a.reduce((x,y)=>x+y,0)
const row=(l,r)=>'<div class="row"><span>'+l+'</span><b>'+r+'</b></div>'
function choose(el,arr,cb){
let bs=arr.map((v,i)=>{let b=document.createElement('button');b.textContent=v;$(el).append(b);b.onclick=()=>{bs.forEach(x=>x.classList.toggle('on',x===b));cb(i)};return b});bs[1].click();return bs}
Chart.defaults.color='#e0ede6';Chart.defaults.font.family='M,Arial';Chart.defaults.font.size=15
const axes={grid:{color:'#89bb9c28'},beginAtZero:true}
let cashChart,expense=450000
function finance(i){
let [s,a,l,sort]=income[i],rev=sum(income[i])
$('#totals').innerHTML='<small>Monthly revenue · DZD</small><strong>'+num(rev)+'</strong><p>'+num(rev*12)+' DZD annualised at this monthly rate</p>'+row('Subscriptions',num(s))+row('Advertising',num(a))+row('Coordination',num(l))+row('Sorting · '+num(mass[i])+' kg × 2 DZD',num(sort))+'<label>Assumed expenses · DZD<input id="cost" type="number" min="0" step="1000" value="'+expense+'"></label><b id="result"></b>'
function calc(){expense=Math.max(0,Number($('#cost').value));let v=rev-expense;$('#result').textContent=(v<0?'Operating loss':'Operating surplus')+'   '+num(Math.abs(v))+' DZD/month';$('#result').style.color=v<0?colors[2]:colors[0]}
$('#cost').oninput=calc;calc()
$('#tiers').innerHTML=i==1?'<b>45 subscriptions · DZD · Full sorting rate assumed</b>'+plans.map(([n,p],k)=>row(['Starter','Growth','Industrial'][k],n+' × '+num(p)+' = '+num(n*p))).join(''):'Illustrative DZD totals at the full sorting rate. No account mix assumed for this case. Select Base for the 45-account breakdown.'
if(cashChart){cashChart.data.datasets.forEach((v,k)=>v.backgroundColor=income.map((_,j)=>colors[k]+(i==j?'ff':'88')));cashChart.update();return}
cashChart=new Chart($('#cash'),{type:'bar',data:{labels:names.map((x,j)=>[x,num(sum(income[j]))+' DZD']),datasets:['Subscriptions','Advertising','Logistics','Sorting'].map((label,k)=>({label,data:income.map(x=>x[k]),backgroundColor:income.map((_,j)=>colors[k]+(i==j?'ff':'88')),barThickness:34}))},options:{indexAxis:'y',maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{...axes,stacked:true,ticks:{callback:x=>x/1000+'k'}},y:{stacked:true,grid:{display:false}}}}})}
const equip=['Feeding conveyor','Sorting conveyor and stations','Cameras, lighting and computer','Scales','Separation bins','Baler or compactor','Electrical and safety equipment'],ranges=[[280,560],[700,1120],[210,420],[70,140],[70,140],[420,700],[140,420]]
$('#equipment').innerHTML=ranges.map(([lo,hi],i)=>'<div class="cost"><div>'+equip[i]+'<b>'+num(lo*1000)+' – '+num(hi*1000)+'</b></div><i style="width:'+hi/11.2+'%;animation-delay:'+i*.085+'s"></i></div>').join('')
$('#range').textContent=[0,1].map(k=>num(1000*sum(ranges.map(x=>x[k])))).join(' – ')
const defaults=[[400,2,75,70,75,0],[400,4,75,80,85,3],[400,7,75,88,92,6]],cfg=defaults.map(x=>x.slice()),titles=['Conservative','Base','Growth'],fields=[['Annual capacity per site',100,1000,25,' t'],['Sites by year 10',1,10,1,''],['Utilisation',10,100,1,'%'],['Pass verification',10,100,1,'%'],['Sold and delivered',10,100,1,'%'],['Annual capacity growth',0,15,1,'%']]
function series([cap,end,use,pass,sell,growth]){
let total=0,verified=0,delivered=0
let years=Array.from({length:10},(_,y)=>{let sites=1+Math.floor((end-1)*y/9),tonnes=sites*cap*(1+growth/100)**y*use/100
total+=tonnes;verified+=tonnes*pass/100;delivered+=tonnes*pass/100*sell/100
return {sites,tonnes,delivered}})
return {years,total,verified,delivered}}
let plots=[],choice=1
function project(){
let sets=cfg.map(series),cur=sets[choice];document.querySelectorAll('#impact .legend span').forEach((e,i)=>e.textContent=titles[i]+' · '+num(sets[i].delivered)+' t delivered')
;['tonnes','delivered'].forEach((key,i)=>{
let datasets=sets.map((x,k)=>({label:titles[k],data:x.years.map(y=>+y[key].toFixed(2)),borderColor:colors[k],pointRadius:k==choice?3:1,borderWidth:k==choice?4:2,borderDash:k==choice?[]:[5,3]}))
if(plots[i]){plots[i].data.datasets=datasets;plots[i].update();return}
plots.push(new Chart(i?$('#cum'):$('#annual'),{type:'line',data:{labels:Array.from({length:10},(_,i)=>'Y'+(i+1)),datasets},options:{maintainAspectRatio:false,animation:{duration:540},interaction:{intersect:false,mode:'index'},plugins:{legend:{display:false}},scales:{y:{...axes,ticks:{maxTicksLimit:5}},x:{grid:{display:false},ticks:{maxRotation:0}}}}}))})
$('#stats').innerHTML=['Processed','Verified','Delivered'].map((x,k)=>'<div><small>10 yr · '+x+'</small><strong>'+num([cur.total,cur.verified,cur.delivered][k])+' t</strong></div>').join('')
$('#sites').innerHTML='<span>Blida pilot &nbsp; → &nbsp; '+cfg[choice][1]+' possible sites across wilayas &nbsp;</span>'+Array.from({length:cfg[choice][1]},(_,i)=>'<i data-lucide="factory" style="animation-delay:'+i*.22+'s"></i>').join('')
lucide.createIcons()}
function controls(i){choice=i;$('#sliders').innerHTML=fields.map(([title,min,max,step,u],j)=>'<label for="s'+j+'">'+title+'<b>'+cfg[i][j]+u+'</b></label><input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+cfg[i][j]+'" id="s'+j+'">').join('')+'<p>Sites open in stages from one pilot. Annual tonnes = active sites × growing site capacity × utilisation. Pass and delivery rates apply in sequence.</p>'
fields.forEach((f,j)=>$('#s'+j).oninput=e=>{cfg[i][j]=+e.target.value;e.target.previousElementSibling.lastChild.textContent=e.target.value+f[4];project()});project()}
choose('#scenarios',names,finance);choose('#cases',titles,controls)
$('#cases').insertAdjacentHTML('beforeend','<button id="restore">Reset assumptions</button>')
$('#restore').onclick=()=>{cfg.forEach((x,i)=>cfg[i]=defaults[i].slice());controls(choice)}

