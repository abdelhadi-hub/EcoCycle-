const fs=require('fs')
let a=fs.readFileSync('../../app.jsx','utf8').replace(/async function api[\s\S]*?let find =/,'import api from "./demo.js";\nlet find =').replace(/"\/api\/image\/" \+ /g,'')
a=a.replace('function App() {',`if(location.hash==="#/Overview"&&!sessionStorage.token)sessionStorage.token='contributor'
function App() {`).replace(/  if \(!s\)\s+return \(\s+<div className="login">[\s\S]*?  const \{\s+me,/, `  function choose(role){sessionStorage.token=role;setLogin(false);nav('/Overview');refresh()}
  if (!s) return <div className="login"><section>{logo}<h1>Explore EcoCycle AI</h1><p>Interactive jury demo · Blida, Algeria</p></section><article><h2>Choose a demo role</h2><p>Try the three perspectives in one tab. Changes stay in this tab until you reload. Use sample data only.</p>{['contributor','collector','industry'].map(r=><button style={{marginTop:15}} key={r} onClick={()=>choose(r)}>{r==='contributor'?'Contributor':r==='collector'?'Collector':'Industry'}</button>)}<button className="light" onClick={()=>setLogin(false)}>Back to home</button></article></div>
  const { me,`)
a=a.replace('location.reload();','location.hash="/";location.reload();').replace('Sign out','Reset demo')
a=a.replace(/<p className="demo">\s+Simulation · Demo companies,[\s\S]*?<\/p>/,`<div className="demo" style={{display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}><label style={{display:'flex',gap:8,alignItems:'center'}}>Demo role <select aria-label="Demo role" value={role} onChange={e=>choose(e.target.value)} style={{width:'auto'}}><option value="contributor">Contributor</option><option value="collector">Collector</option><option value="industry">Industry</option></select></label><span>Sample data only. Changes reset on reload. No real messages or payments.</span></div>`)
fs.writeFileSync('app.jsx',a)
fs.writeFileSync('platform.jsx',fs.readFileSync('../../platform.jsx','utf8').replace('Sign Up <ArrowUpRight','Explore demo <ArrowUpRight').replace('Login','Demo roles').replace('Sign in to respond','Open demo to respond'))

fs.writeFileSync('local.jsx',fs.readFileSync('../../local.jsx','utf8').replace(/Signed-in users can see the photo[\s\S]*?details in the photo\./,'This demo keeps reports and photos in this tab until reload. Use fictional locations and sample photos only.').replace(/function locate\(\) \{[\s\S]*?navigator.geolocation.getCurrentPosition\(/,'function locate(){set("36.470000, 2.830000");msg("Example coordinates in Blida");return; navigator.geolocation.getCurrentPosition(').replace('Use my location','Use demo location'))

