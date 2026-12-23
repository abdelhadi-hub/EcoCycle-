import seed from './seed.json'
const db=structuredClone(seed.states.collector)
db.listings=structuredClone(seed.states.contributor.listings)
db.regions=Object.values(seed.states).map(s=>s.regions.find(x=>x.owner===s.me.id)).filter(Boolean)
db.subscriptions=structuredClone(seed.states.industry.subscriptions)
let seq=1000
const role=()=>seed.states[sessionStorage.token]?.me||seed.states.contributor.me
const insert=(k,v)=>{let row={...v,id:++seq,created:new Date().toISOString()};db[k].unshift(row);return row}
const total=(a,k)=>a.reduce((s,x)=>s+(Number(x[k])||0),0)
function planning(query){
 let result=structuredClone(seed.plan),m=seed.models,p=new URLSearchParams(query)
 let pop=+p.get('population')||m.defaults.population,inc=+p.get('income')||m.defaults.income,region=p.get('region')||m.defaults.region
 result.inputs={population:pop,income:inc,region}
 let x=[Math.log(inc),Math.log(pop),...m.regions.map(r=>+(region===r))]
 for(let k of ['dryShare','generation'])result[k].value=Math.exp(m[k].weights.reduce((s,w,i)=>s+w*x[i],m[k].intercept))
 return result
}
function estimate(t,kind){
 if(t.site)return {lines:[],kg:null,profit:null,gross:null,pending:true}
 let lines=t.items.map(i=>{let m=db.materials.find(x=>x.id==i.material),price=+i.expected||m.price;return {...i,price,name:m.name,updated:m.updated,value:i.kg*price,factor:1}})
 let kg=total(lines,'kg'),gross=total(lines,'value'),trips=Math.ceil(kg/1000),effort={Easy:1,Standard:1.5,Difficult:2}[t.complexity]||1,workers=+t.workers||1,hours=Math.ceil(kg*effort/100/workers)
 let costs={Transport:+t.distance*trips*(db.policy.rate||30),Labor:hours*workers*250,Equipment:+t.equipment||0,Other:+t.other||0}
 if(kind==='Supply')costs.Purchase=+t.ask||0
 let expenses=Object.values(costs).reduce((a,b)=>a+b,0)
 return {lines,kg,gross,trips,hours,costs,expenses,fee:0,team:Math.ceil(kg*effort/800),profit:gross-expenses,gear:kg>=500?'Pallet jack and truck':'Hand trolley and van'}
}
export default async function api(path,d={}){
 let [act,q]=path.replace(/^do\//,'').split('?'),id=+d.id,me=role(),owner=me.id
 const get=(k,i=id)=>db[k].find(x=>x.id==i), note=(uid,body)=>insert('notifications',{owner:uid,body})
 if(act==='public')return seed.public
 if(act==='planning')return planning(q)
 if(act==='local-estimate')return {demo:true,estimate:null,n:0}
 if(act==='photo'){const file=d.get('file');if(!file.type.startsWith('image/')||file.size>8000000)throw Error('Choose an image under 8 MB.');return {photo:URL.createObjectURL(file)}}
 if(act==='state'){
 let threads=db.threads.filter(x=>x.sender===owner||x.recipient===owner)
 let offers=db.offers.filter(x=>x.bidder===owner||get('listings',x.listing)?.owner===owner)
 let listings=db.listings.filter(x=>x.owner===owner||!['Draft','Cancelled'].includes(x.status)).map(l=>l.terms.site&&l.owner!==owner&&!offers.some(o=>o.listing==l.id&&o.status==='Accepted')?{...l,location:l.terms.commune+' · exact location shared after acceptance'}:l)
 return structuredClone({...db,me,listings,offers,threads,messages:db.messages.filter(m=>threads.some(t=>t.id==m.thread)),notifications:db.notifications.filter(n=>n.owner===owner),subscriptions:db.subscriptions.filter(x=>x.owner===owner),dismissals:db.dismissals.filter(x=>x.owner===owner),transactions:db.transactions.filter(x=>offers.some(o=>o.id===x.offer))})
 }
 let l=get('listings'),tr=db.transactions.find(x=>x.listing===id)
 if(act==='site'||act==='draft'){
 let site=act==='site',terms={...d,simulation:true,items:[],site}
 if(site)Object.assign(terms,{title:d.purpose+' in '+d.commune,published:new Date().toISOString().slice(0,10)})
 else{for(let k of ['equipment','workers','distance','ask','other'])terms[k]=+d[k]||0
 terms.items=d.items.map(x=>({...x,material:+x.material,kg:+x.kg*(d.unit==='tonnes'?1000:1),expected:+x.expected}))
 if(!terms.items.length||terms.items.some(x=>!(x.kg>0)))throw Error('Enter a positive weight.')}
 let kind=d.kind||'Collection',r=insert('listings',{terms,owner,kind,status:site?'Published':'Draft',featured:0,location:d.location,photo:d.photo||'',description:d.description||'Site report · material and weight need confirmation',estimate:estimate(terms,kind)})
 if(site)note(2,'New site report #'+r.id+' · '+d.commune)
 return r.id}
 switch(act){
 case 'publish':l.status='Published';l.terms.published=new Date().toISOString().slice(0,10);break
 case 'cancel':l.status='Cancelled';break
 case 'feature':l.featured=500;break
 case 'dismiss':if(db.dismissals.some(x=>x.listing===id&&x.owner===owner))db.dismissals=db.dismissals.filter(x=>x.listing!==id||x.owner!==owner);else insert('dismissals',{owner,listing:id});break
 case 'offer':{
 let o=insert('offers',{listing:id,bidder:owner,amount:+d.amount,status:'Pending'})
 insert('bid_details',{offer:o.id,kg:+d.bidKg,grade:d.bidGrade,delivery:d.bidDelivery||''})
 if(l.terms.site)insert('assessments',{offer:o.id,material:+d.siteMaterial,expense:+d.siteExpense,minutes:+d.siteMinutes})
 l.status='Under negotiation';note(l.owner,'New offer on listing #'+id);break}
 case 'accept':case 'reject':{
 let o=get('offers');o.status=act==='accept'?'Accepted':'Rejected';l=get('listings',o.listing)
 if(act==='accept'){l.status='Accepted';db.offers.filter(x=>x.listing==l.id&&x.id!==id).forEach(x=>x.status='Rejected');insert('transactions',{offer:id,listing:l.id,kg:0,amount:0,rate:0,fixed:0,fee:0,proceeds:0,costs:0})}
 else if(!db.offers.some(x=>x.listing===l.id&&x.status==='Pending'))l.status='Published'
 note(o.bidder,'Offer #'+id+' • '+o.status);break}
 case 'schedule':l.status='Collection scheduled';tr.scheduled=d.scheduled;break
 case 'start':l.status='In progress';break
 case 'complete':Object.assign(tr,{kg:+d.kg,proceeds:+d.proceeds||0,costs:+d.costs||0});break
 case 'confirm':l.status='Completed';tr.amount=get('offers',tr.offer).amount;Object.assign(l.terms,{actualMinutes:+d.actualMinutes,actualExpense:+d.actualExpense});break
 case 'contact':case 'direct':case 'reply':{
 let thread=act==='reply'?get('threads'):insert('threads',{sender:owner,recipient:act==='contact'?l.owner:id,listing:act==='contact'?id:null})
 insert('messages',{thread:thread.id,author:owner,body:d.body});note(thread.sender===owner?thread.recipient:thread.sender,'New message from '+me.name);break}
 case 'report':insert('reports',{listing:id,owner,reason:d.reason});break
 case 'region':{
 let info=db.regions.find(x=>x.owner===owner).info;Object.assign(info,d,{needs:d.needs.map(Number),preferences:d.preferences.map(Number)})
 if(me.role==='collector')db.collectors[0].preferences=info.preferences
 if(d.company&&me.role==='industry')db.industries[0].company=d.company
 break}
 case 'requestTrip':{
 let trip=insert('shipments',{...d,provider:+d.provider,status:'Gathering participants',owner,quote:0,fee:0,extra:0})
 insert('cargo',{owner,shipment:trip.id,material:+d.cargoType,kg:+d.weight,listing:+d.link});break}
 case 'advance':get('shipments').status='Awaiting quotation';break
 case 'cancelTrip':get('shipments').status='Cancelled';break
 case 'enroll':insert('enrollments',{owner,plan:id,status:'Requested'});break
 default:throw Error('This action needs a connected operator and is unavailable in the isolated demo.')
 }
 return true
}
