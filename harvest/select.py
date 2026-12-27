import json,sys,pathlib as p
root=p.Path(sys.argv[1])
out=p.Path(__file__).resolve().parents[1]
pins={f.stem:json.loads(f.read_text())['sha'] for f in root.glob('*.tree') if not f.stem.endswith('-engine')}
pins['islam']=(root/'islam-museum.sha').read_text().strip()
def record(n,file,i,r):
 sources=r.get('src',[])
 return dict(wikidata=r.get('ext',{}).get('wikidata'),credits=[sources_by_id.get(a.get('id'),{'source':a.get('id'),'terms':'Check the cited edition'}) for a in sources],text=r['label'],source=n.title()+' Museum',url=f'https://github.com/amado2k5/{n}-museum/blob/{pins[n]}/data/{file}#L{i}',loc=r['id'],references=[a.get('id','')+' · '+str(a.get('loc','')) for a in sources[:5]],names=[a['t'] for a in r.get('names',[]) if a.get('lang')!='en'][:2],geo=r.get('geo'),kind=r['kind'],pin=pins[n])
qs=[]
def add(topic,q,cla,kinds=''):
 qs.append(dict(topic=topic,question=q,answers={},cla=cla,kinds=kinds.split()))
for topic,q,c,k in [
 ('Places','Which cities appear in the collection?','place','city town'),('Places','Which ancient settlements are documented?','place','ancient-city ancient-place'),('Places','Which regions are represented?','area land',''),('Places','Which islands are listed?','place','island island-group'),
 ('History','Which historical states are represented?','state',''),('History','Which periods does the museum explore?','period',''),('History','Which rulers or other figures have entries?','person','person'),('History','Which dynasties have their own entries?','state','dynasty'),('History','Which kingdoms are listed?','state','kingdom'),('History','Which sultanates are listed?','state','sultanate'),
 ('Objects','Which objects can we study?','object',''),('Objects','What examples of coinage survive in these records?','object','coin'),('Objects','What textiles are catalogued?','object','textile'),('Objects','What inscriptions are catalogued?','object','inscription'),('Objects','What architectural fragments are recorded?','object','tile architectural-element inlay relief'),
 ('Writing','Which written works are listed?','work','chronicle text written-work book literary-work'),('Writing','Which languages are listed?','topic','language'),('Writing','Which scripts are listed?','topic','script'),('Writing','Which chronicles are recorded?','work','chronicle'),('Writing','Which documents are catalogued as objects?','object','document'),
 ('Faith & place','Which mosques appear in the records?','monument','mosque'),('Faith & place','Which churches are recorded?','monument','church'),('Faith & place','Which monasteries are recorded?','monument','monastery'),('Faith & place','Which shrines are recorded?','monument','shrine zawiya'),('Faith & place','Which religious communities have entries?','group','religious-community'),('Faith & place','Which temples are catalogued?','monument','temple'),('Faith & place','Which madrasas are listed?','monument','madrasa'),('Faith & place','Which ritual objects are listed?','object','ritual-object'),('Faith & place','Which mausoleums appear in the records?','monument','mausoleum'),('Faith & place','Which synagogues appear in the records?','monument','synagogue')]:add(topic,q,c,k)
cut=len(qs)
for q,c,k in [('Which places are documented?','place',''),('Which works appear in the collection?','work',''),('Which objects are catalogued?','object',''),('Which festivities have entries?','feast',''),('Which traditions have their own records?','tradition','school movement church sect family'),('Which manuscripts are catalogued?','object','manuscript')]:add('Collections',q,c,k)
existing=json.loads((out/'api/questions.json').read_text())
for n in sorted(pins):
 sources_by_id={}
 for file in (root/'data'/n/'data'/'source').glob('*.jsonl'):
  for line in file.open():
   if line.strip():
    entry=json.loads(line); sources_by_id[entry['id']]=dict(source=entry['id'],credit=entry.get('label'),terms=entry.get('lic','Check source'))
 faith=n in 'christianity buddhism judaism hinduism islam'.split()
 subset=qs[cut:] if faith else qs[:cut]
 previous=[q for q in existing['faiths' if faith else 'countries'] if not q.get('section')][-len(subset):]
 priority={}
 for a,q in zip(previous,subset,strict=True):
  x=a['answers'].get(n.title())
  priority[q['question']]=[v['loc'] for v in [x,*x.get('more',[])]] if x else []
 for f in sorted((root/'data'/n/'data').glob('*/*.jsonl')):
  group=[q for q in subset if f.parent.name in q['cla'].split()]
  if not group:continue
  for i,line in enumerate(f.open(),1):
   if not line.strip():continue
   r=json.loads(line)
   if str(r.get('label')).startswith('To be checked') or not r.get('src') or not r.get('label') or r.get('flags') or r.get('protect') or r.get('sensitive'):continue
   for q in group:
    if q['kinds'] and r['kind'] not in q['kinds']:continue
    keep=priority[q['question']]
    current=q['answers'].get(n.title())
    found=[current,*current.get('more',[])] if current else []
    if r['id'] not in keep and sum(v['loc'] not in keep for v in found)>=max(0,4-len(keep)):continue
    item=record(n,str(f.relative_to(f.parents[1])),i,r)
    if any('odbl' in str(x).lower() or 'openstreetmap' in str(x).lower() for x in item['credits']):continue
    found=[{k:v for k,v in entry.items() if k!='more'} for entry in found]+[item]
    found.sort(key=lambda x:keep.index(x['loc']) if x['loc'] in keep else len(keep))
    q['answers'][n.title()]=dict(found[0],more=found[1:])
for i,(slug,label) in enumerate([('place/mecca','Mecca · مكة المكرمة'),('work/quran',"The Qur’an · القرآن"),('object/astrolabe-umar-ibn-yusuf','Astrolabe of Umar ibn Yusuf'),('practice/eid-al-fitr','Eid al-Fitr')]):
 qs[cut+i]['answers']['Islam']=record('islam',slug+'.yaml',1,dict(label=label,id=slug,kind=slug.split('/')[0]))
for q in qs:
 del q['cla'],q['kinds']
(out/'museum.js').write_text('window.country='+json.dumps(qs[:cut],ensure_ascii=False)+';\nwindow.collections='+json.dumps(qs[cut:],ensure_ascii=False)+';')
(out/'compare.json').write_text(json.dumps(pins,indent=2))
for q in qs:print(q['question'],len(q['answers']),', '.join(a['text'] for a in q['answers'].values())[:150])
