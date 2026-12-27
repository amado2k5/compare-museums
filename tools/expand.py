"""Usage: python3 tools/expand.py SNAPSHOT_DIR. Produces additional anchors and evidence links."""
import sys,csv,json,random,re,collections
from pathlib import Path
root=Path(sys.argv[1])
rng=random.Random(314159)
old=json.load(open('history.json'))
def norm(s):return re.sub(r'[^\w]','',s.casefold())
used={norm(x['subject']) for x in old}
urls={x['url'] for x in old}
def valid(s,t):
 return len(s)>2 and len(s)<90 and norm(s) not in used and not re.search(r'unnamed|unidentified|unknown|unlocated|unlabeled|^\W|^fragment|^site [0-9]|[?<>]|\bmodern\b',s,re.I) and not re.search(r'prophet|qur.an|jesus|christ\b|madonna|virgin mary|apostle|crucifi|massacre|slave|slavery|murder|nude|rape\b|martyr|assassin|terroris|executed|killing|captiv|tortur|genocid|ibn battuta|holocaust|suicide|battle|mummy|sacrifice|erotic|corpse|nudity|victim|human remains|weapon|[<>]',s+' '+t,re.I)
def era(n):return 'Ancient' if n<500 else 'Medieval' if n<1500 else 'Early modern' if n<1800 else 'Modern'
def tag(t):
 for pat,f in [('jewish|judaism|synagogue|hanukkah|menorah|passover|torah','Judaism'),('buddh|bodhisattva|stupa|sutra','Buddhism'),('hindu|shiva|vishnu|krishna|durga|ganesha','Hinduism'),('christian|church|coptic|cathedral|basilica of st|monastery|bishop','Christianity'),('muslim|islam|mosque|madrasa|sufi','Islam')]:
  if re.search(pat,t,re.I):return f
 return ''
def select(rows):
 return [x.split('|') for x in rows.strip().splitlines()]
places=select("""
bridge|Crossings|carts had to cross one at a time|A queue could create a new stopping place for merchants|traffic could move to a ferry|Which approach could accommodate waiting animals
aqueduct|Water|the main channel ran dry during repairs|Households might queue at surviving wells|stored rainwater could sustain some districts|Where could water be stored between deliveries
river|Water|the nearest ford became impassable in spring|Regular traffic could concentrate on a more distant crossing|local boat operators might keep the shorter route open|What evidence would distinguish a seasonal landing from a permanent one
port|Ports|large vessels had to unload offshore|Small boats could gain a new role in moving freight|captains could favour a deeper harbour|Which cargo would be most costly to transfer twice
island|Islands|sailings became seasonal|Families might build up larger stores before the last departure|smaller boats could maintain occasional contact|Which necessities could be produced locally
road|Roads|a new toll redirected heavy loads|Alternative paths might gain inns and repair shops|high-value cargo could justify paying the toll|What evidence could distinguish a shortcut from a trade route
station|Roads|travellers had to supply their own fresh mounts|Merchants could coordinate animal exchanges among themselves|journeys could shorten to match a single animal’s range|Where could a traveller find fodder
city-gate|City gates|loaded carts entered only before noon|Wholesale activity could shift to the early morning|traders might open a second market outside the gate|Which streets could handle waiting carts
quarry|Stone supply|the largest blocks could no longer leave the quarry|Masons might assemble smaller sections at the destination|workshops could finish pieces before transport|Which tool marks could establish where cutting took place
bath|Baths|fuel deliveries arrived only once a month|Heated rooms might open on a rotating schedule|operators could pool fuel with a nearby workshop|How much storage would a regular delivery require
theatre|Performance|admission required a timed entry|Visitors could gather in nearby streets before a performance|smaller repeated performances could spread the crowd|How many independent entrances were available
amphitheatre|Performance|only half the seating was available|Organisers might repeat a programme for a second audience|access could be rationed through local associations|How might wear on stairs reveal changes in use
church|Architecture|builders had to retain the footprint of an earlier structure|The available span might determine where supports stood|an outer court could accommodate extra visitors|Which joints might reveal a later extension
temple|Architecture|a procession had to enter from the opposite direction|The order in which visitors encountered inscriptions could change|guides might retain the old sequence by taking a longer path|What would be visible from the alternative entrance
sanctuary|Gatherings|visits concentrated in one short season|Temporary traders could settle along the approach|local households might instead host visitors privately|What evidence would seasonal accommodation leave
villa|Estates|the estate had to store a second harvest on site|Rooms might be converted to storage|neighbouring estates could share existing stores|Which rooms could be kept cool and dry
townhouse|Housing|two households shared one entrance|The courtyard might become a common meeting space|a partition could create separate circulation routes|Where could a second doorway be cut
fort|Supply|the supply convoy arrived half as often|Larger reserves might occupy working space|local purchasing could reduce reliance on deliveries|Which supplies would spoil first
mountain|Travel|passage closed earlier each season|Guides could gather travellers for a final crossing|traffic could divert to a lower route|What evidence could identify seasonal camps
settlement|Cities|the market moved away from the main approach|Craftspeople might relocate close to passing customers|residents might keep older shops in use|Which routes would link the two markets
archaeological-site|Evidence|the first survey recorded only surface finds|A map might favour recent occupation layers|erosion could expose traces of older activity|What could a stratified excavation establish
""")
objects=select("""
photograph|Photography|the original negative was unavailable for a second edition|A copy made from a print could lose detail in shadow|a photographer might revisit the subject|What difference would reveal a new exposure
scroll|Scrolls|viewers saw the work one section at a time|Successive reveals could alter the narrative rhythm|a guide could describe the whole before unrolling it|Where would the first pause come
book|Books|the pages circulated as separate gatherings|Readers might assemble different sequences|catchwords could preserve the intended order|What marks would help a binder
tablet|Writing|the message required a second copy at another office|Two scribes might use different abbreviations|a single clerk might prepare both versions|Which signs could authenticate a copy
porcelain|Ceramics|the kiln could hold only half the planned order|Colour might vary between firings|the workshop might sort pieces into matching groups|Where would glaze differences be clearest
textile|Textiles|a wider order had to fit the same loom|Weavers might join strips along a border|they might reduce the width of repeated motifs|Which edge would preserve the original repeat
carpet|Textiles|a patron requested a shorter border after weaving began|A weaver might drop a repeated motif|a new band might absorb the difference|Where would the pattern break
map|Maps|travellers needed a pocket copy|Smaller landmarks might disappear|separate sheets could preserve local detail|What would a traveller need at a junction
painting|Painting|the work had to be seen from across a large room|A painter might enlarge the most important forms|placing it lower could bring small details closer|Which details would remain visible
drawing|Drawing|the drawing had to guide a second workshop|A copyist might add measurements to resolve ambiguous lines|a full-size tracing could replace written instructions|Which contour would be hardest to transfer
print|Printmaking|a publisher requested a smaller edition for travelling sellers|A lighter bundle might reach more distant markets|a higher unit cost could restrict sales to established buyers|Which mark could distinguish the edition
bronze|Metalwork|a workshop could cast only small parts|A maker might assemble sections with visible joins|a smaller single casting could preserve the outline|Where would a join face the most stress
silver|Silverwork|the available silver had to serve two commissions|A thinner surface could require reinforcement|a patron could choose a smaller design|Where could the maker conserve weight
gold|Goldwork|a patron supplied only half the gold|A maker might reserve gold for visible surfaces|a lighter design could retain the material throughout|Which surface would reveal the change
wood|Woodwork|the workshop received narrow boards|Joins could become part of the design|the design might shrink to fit a single board|Where would movement of the wood matter
glass|Glass|a second workshop supplied replacement glass|Differences in hue could make repairs visible|matching pieces could be selected under daylight|Which edge might retain an earlier finish
stone|Stonework|the stone arrived already cut to size|Carvers might adapt the design to existing dimensions|a separate base could extend the composition|Which surface would show a later adjustment
""")
new=[];counts=collections.Counter()
def add(s,rule,t,c,f,y,url,src,loc,links):
 key,topic,q,e,b,a=rule
 if url in urls or not valid(s,t) or counts[topic]>=380:return
 urls.add(url);used.add(norm(s));counts[topic]+=1
 new.append(dict(subject=s,title=s+' — what if '+q+'?',topic=topic,country=c,faith=f,period=era(y),text=t,url=url,source=src,loc=loc,effect=e+'.',alternative=b[0].upper()+b[1:]+'.',ask=a+'?',links=links))
db={x['id']:x for x in csv.DictReader(open(root/'places.csv'))}
rows=list(db.values());rng.shuffle(rows)
rows.sort(key=lambda x:(not bool(tag(x['description'])),not bool(x['connectsWith'])))
for x in rows:
 s=x['title'];t=' '.join(x['description'].split())
 if not 73<=len(t)<=520 or not x['minDate'] or int(x['minDate'])>1450 or 'unlocated' in x['featureTypes']:continue
 rule=next((r for r in places if r[0] in x['featureTypes'].replace('settlement-modern','').replace('airport','').split(', ')[0].split('-2') or r[0] in x['featureTypes'].split(', ')),None)
 if not rule:continue
 c=next((w for w in 'Egypt Morocco Turkey Iraq Syria Yemen Sudan Pakistan Indonesia Algeria'.split() if re.search(r'\b'+w+r'\b',t)),'')
 links=[[db[k]['title'],'Connected place','https://pleiades.stoa.org/places/'+k] for k in x['connectsWith'].split(',') if k in db and len(db[k]['title'])<70 and valid(db[k]['title'],'')][:3]
 add(s,rule,t,c,tag(t),int(x['minDate']),'https://pleiades.stoa.org'+x['path'],'Pleiades · '+x['authors']+' · CC BY 3.0',x['id'],links)
 if len(new)>=3500:break
print(len(new),flush=True)
m=list(map(json.loads,open(root/'objects.jsonl')));rng.shuffle(m)
m.sort(key=lambda x:(not bool(tag(' '.join([x[2],x[8],x[10]]))),x[-2]!='True',x[-1]!='True',not bool(x[6])))
artists=collections.Counter()
for id,num,s,med,d,y,c,city,culture,artist,tags,kind,_,__ in m:
 if not med or len(artist)>85 or artist and artists[artist]>7 or len(c)>36 or '|' in c or re.search('possibly|fragment|attributed|after |untitled|^plate [0-9]|^page |^folio ',s,re.I):continue
 rule=next((r for r in objects if r[0] in kind.lower() or r[0] in med.lower() and r[0] not in ['print','painting','drawing','book']),None)
 if not rule:continue
 t=' · '.join(filter(None,[d,city,c,culture,artist,med])).replace('|',' / ')
 if len(t)<30:continue
 url='https://www.metmuseum.org/art/collection/search/'+id
 links=[[v,k,url] for v,k in [(artist,'Maker credit'),(city,'Place'),(med,'Medium')] if v and '|' not in v and v.lower()!='unknown']
 add(s,rule,t,c,tag(' '.join([s,culture,tags])),int(y),url,'The Metropolitan Museum of Art · Open Access CC0',num,links)
 artists[artist]+=1
 if len(new)==6000:break
print(len(new),counts)
assert len(new)==6000
rng.shuffle(new)
json.dump(new,open('additional.json','w'),ensure_ascii=False,indent=1)
