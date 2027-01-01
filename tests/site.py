from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
import json
base=Path(__file__).resolve().parents[1]
pins=json.loads((base/'compare.json').read_text())
assert len(pins)==15 and pins=={a['museum']:a['commit'] for a in json.loads((base/'coverage/audit.json').read_text())}
pages=[f for f in base.rglob('index.html') if "node_modules" not in f.parts and ".wrangler" not in f.parts]
class Check(HTMLParser):
 def handle_starttag(self,tag,attrs):
  d=dict(attrs)
  for key in ('href','src'):
   if key not in d:continue
   u=urlsplit(d[key])
   if u.scheme or u.netloc:
    assert u.scheme in ['data','https'],d[key]
    continue
   if not u.path:continue
   if u.path in ("/what-if/","/scenarios/","/comparisons/","/api/v1/comparison/index.json","/api/v1/scenario/index.json","/.well-known/api-catalog","/api/v1/search","/api/v1/compare","/robots.txt","/sitemap.xml","/llms.txt","/openapi/v1.json","/api/v1/index.json"):continue
   p=(base/u.path[1:] if u.path.startswith('/') else f.parent/u.path).resolve()
   if p.is_dir():p=p/'index.html'
   assert p.is_relative_to(base) and p.is_file(),(f,p)
for f in pages:Check().feed(f.read_text())
pairs=sum(len(list((base/g).glob('*/*/index.html'))) for g in ('faiths','countries'))
assert pairs==55
q=json.loads((base/'api/questions.json').read_text())
for g,rows in q.items():
 for a in rows:
  for n,r in a['answers'].items():
   for t in [r]+r.get('more',[]):
    assert t['text'] and t['source'] and t['loc'] and t['url'].startswith('https://')
    if t.get('pin'):assert t['pin']==pins[n.lower()] and t['pin'] in t['url']
print(len(pages),'HTML pages with local href/src targets,',pairs,'pairs,',sum(map(len,q.values())),'questions,',len(pins),'matching pins')
shared=[row for row in q['faiths'] if len(row['answers'])==5]
assert len(shared)>=1025
assert len(set(row['question'] for row in shared))==len(shared)
for row in shared:
 assert set(row['answers'])=={'Buddhism','Christianity','Hinduism','Islam','Judaism'}
print(len(shared),'shared questions with five sourced answers each')
countries=set('Algeria Egypt Indonesia Iraq Morocco Pakistan Sudan Syria Turkey Yemen'.split())
complete=[row for row in q['countries'] if set(row['answers'])==countries]
assert len(complete)>=1025
assert len(set(row['question'] for row in complete))==len(complete)
indicators=[row for row in complete if row.get('indicator')]
assert len(set(row['indicator'] for row in indicators))==len(indicators)==72
for row in indicators:
 assert len({(x['year'],x['unit']) for x in row['answers'].values()})==1
 for x in row['answers'].values():
  assert str(x['year']) in x['text'] and row['indicator'] in x['url'] and isinstance(x['value'],(int,float))
print(len(complete),'shared country questions and',len(indicators),'matched indicator years and units')

for group, subjects in [('countries',countries), ('faiths',set(shared[0]['answers']))]:
 studies=[r for r in q[group] if r.get('study')]
 assert len({r['study'] for r in studies})==len(studies)
 for r in studies:
  assert set(r['answers'])==subjects
  cells=list(r['answers'].values())
  if any('value' in a for a in cells):
   assert len({(a['year'],a['unit']) for a in cells})==1
  if r['study'].startswith('reading-'):
   assert all(a['focus'].casefold() in a['text'].casefold() for a in cells)
 if group=='faiths':
  for subject in subjects:
   assert len({r['answers'][subject]['text'] for r in studies})==len(studies)
