"""Install the labeled Blida demo once in a demo marketplace, without touching user records."""
import main as m
from datetime import date
def install():
    if not m.demo:raise RuntimeError("Demo mode required")
    with m.Session.begin() as db:
        db.execute(m.text("BEGIN IMMEDIATE"))
        if any(x.terms.get("sample")=="Blida pilot" for x in db.query(m.Listing)): return
        def demo(role):
            return db.query(m.User).filter_by(role=role,email=role+"@eco.test",disabled=False).one()
        owner,collector,buyer=map(demo,["contributor","collector","industry"])
        pet=db.query(m.Material).filter_by(name="PET",active=True).one()
        plastic=db.query(m.Material).filter_by(name="Plastic",active=True).one()
        today=date.today().isoformat()
        for u in [owner,collector,buyer]:
            if db.query(m.Region).filter_by(owner=u.id).first():continue
            info=dict(wilaya="Blida",commune="Blida",notes="Demo profile")
            if u==buyer:info.update(preferences=[pet.id,plastic.id],needs=[pet.id],sector="Packaging · Demo",description="Example factory looking for sorted PET",company="Atlas Demo")
            if u==collector:info.update(preferences=[plastic.id,pet.id],capacity=650,address="Blida · demo pickup route")
            db.add(m.Region(owner=u.id,info=info))
        base=dict(simulation=True,sample="Blida pilot",wilaya="Blida",commune="Blida",published=today)
        report=m.add(db,m.WasteOpportunity,owner=owner.id,status="Published",location="Example collection point",description="Simulation only · Bottles awaiting assessment",terms=dict(**base,site=True,items=[],purpose="Available waste",title="Demo · Bottle collection in Blida",preferred=today))
        bid=m.add(db,m.Offer,listing=report.id,bidder=collector.id,amount=90)
        db.add(m.BidDetails(offer=bid.id,kg=3,grade="A",delivery="Example · 100 empty 1.5 L PET bottles at about 30 g each"))
        db.add(m.Assessment(offer=bid.id,material=pet.id,expense=0,minutes=10))
        report.status="Under negotiation"
        for role,cls,title,weight in [(collector,m.WasteOpportunity,"Demo · Sorted PET from a collector",30),(buyer,m.Requirement,"Demo · Factory seeks sorted PET",300)]:
            db.add(cls(owner=role.id,status="Published",location="Blida · demo",description="Example using 30 g per empty 1.5 L bottle and the midpoint of a 2023 PET range. Confirm all terms.",terms=dict(**base,title=title,items=[dict(material=pet.id,kg=weight,expected=30,quality="Clean")],distance=5,workers=1,complexity="Easy",equipment=0,other=0,ask=30*weight)))
if __name__=="__main__":install()

