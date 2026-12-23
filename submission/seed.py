import os, tempfile, json, pathlib, sys, secrets
root=pathlib.Path.cwd()
sys.path.insert(0,str(root))
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
 os.environ.update(MARKET_DATABASE_URL="sqlite:///"+pathlib.Path(tmp,'preview.db').as_posix(),DEMO="1",DEMO_PASSWORD=secrets.token_hex(12),MARKET_SECRET=secrets.token_hex(32))
 os.chdir(tmp)
 pathlib.Path("algeria_recycling_clean.csv").write_text((root/"algeria_recycling_clean.csv").read_text(encoding="utf-8-sig").splitlines()[0]+"\nBlida Plastics Demo,Blida,Factory,PET,Clean,30,,Simulation,Demo,true,true,false\n",encoding="utf8")
 import demo_local, main as m
 demo_local.install()
 with m.Session() as db:
  states={u.role:m.state(u,db) for u in db.query(m.User) if u.role!='admin'}
  data=m.public(db)
  for state in [*states.values(),data]:
   state['orgs']=[o for o in state['orgs']]
   for u in state.get('users',[]): 
    for k in ['password','email','phone']:u.pop(k,None)
  for k,v in states['collector'].items():
   if type(v)==list: print(k,len(v), list(v[0]) if v else '')
  print('user',states['collector']['me'].keys(),'orgs',len(data['orgs']))
  plan=m.planning(None,None,None,None)
  (root/'submission/build/seed.json').write_text(json.dumps(dict(states=states,public=data,models=m.load_models(),plan=plan),default=str),encoding='utf8')
 m.engine.dispose()
 os.chdir(root)
