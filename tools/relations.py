"""Refresh sourced network links from parent snapshot and Met Open Access extract."""
from choices import *
from pathlib import Path
folder=Path(__file__).resolve().parent.parent
items=json.load(open(folder/'history.json'))
met={x['Object ID']:x for x in map(json.loads,open('met.ndjson'))}
links={}
for x in items:
 k=x['loc'];url=x['url'];net=[]
 if k in db and 'islam-museum/blob' in url:
  record=db[k]
  for r in record.get('relations',[]):
   if r.get('confidence')=='low' or not r.get('sources') or r['target'] not in db:continue
   label=name(db[r['target']])
   if not label or len(label)>70 or r['type'] not in ['born_in','lived_in','authored','student_of','traveled_to','occurred_at','had_participant','located_in','ruler_of','during_reign','successor_of']:continue
   if re.search('prophet|messenger of god|qur.an',label,re.I):continue
   net.append([label,r['type'].replace('_',' '),url])
  if k=='person/ibn-al-mandai':
   x.update(country='Iraq',faith='Islam',text=x['text'].replace('517–605','517–605 AH, about 1123–1209 CE, with an alternative birth year of 507 AH'))
 elif url.split('/')[-1] in met and 'metmuseum.org' in url:
  z=met[url.split('/')[-1]]
  for field,kind in [('Artist Display Name','Maker credit'),('City','Place'),('Medium','Medium')]:
   val=z[field]
   if val and len(val)<100 and '|' not in val and val.lower()!='unknown':net.append([val,kind,url])
 if net:links[url]=net[:4]
json.dump(links,open(folder/'connections.json','w'),ensure_ascii=False,indent=1)
json.dump(items,open(folder/'history.json','w'),ensure_ascii=False,indent=1)
