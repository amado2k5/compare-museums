"""Run from a normalized source snapshot with choices.py, parent/data and met.ndjson."""
from choices import *
import hashlib,os,random
rng=random.Random(214)
cases=[];used=set()
countries='Egypt Iraq Syria Morocco Sudan Yemen Pakistan Algeria Indonesia Turkey'.split()
def put(subject,topic,country,faith,period,text,url,source,loc,question,effect,ask):
 key=re.sub('[^a-z0-9]','',subject.lower())
 if not key or key in used or len(subject)>120 or len(text)<28:return
 used.add(key)
 cases.append(dict(subject=subject,topic=topic,country=country,faith=faith,period=period,text=text,url=url,source=source,loc=loc,title=question,effect=effect,ask=ask))
for row in """170|Fez|Morocco|Islam|Medieval|Government|Fez replaced Marrakesh as the Marinid capital and flourished in the thirteenth and fourteenth centuries.|What if the Marinid court had stayed in Marrakesh?|Court suppliers might have followed commissions south while teachers continued to attract students to Fez.|Which buildings in Fez relied on royal commissions?
592|Borobudur|Indonesia|Buddhism|Medieval|Architecture|The Buddhist monument in central Java has three tiers and a series of reliefs on its lower levels.|What if visitors could climb straight to the top of Borobudur?|A direct stair could let visitors bypass long sequences of carved scenes. Guides might choose a few panels for short visits.|How much of the story can a visitor follow from a single staircase?
1336|Meroe|Sudan||Ancient|Trade|The Kushite heartland around Meroe lay between the Nile and Atbara rivers.|What if a major caravan stop moved away from Meroe?|Merchants could transfer goods closer to a new stop. Moving heavy loads back to the city would add a second journey.|Which goods could absorb the extra cost?
139|Taxila|Pakistan|Buddhism|Ancient|Learning|Taxila preserves a series of settlements and Buddhist learning centres along important routes.|What if students reached Taxila only in one season?|Teachers could concentrate introductory lessons in the arrival season. Advanced pupils might stay through the year.|Would lodging or teaching space limit the size of a class?
18|Lalibela|Ethiopia|Christianity|Medieval|Architecture|At Lalibela, builders carved eleven churches into rock in the Ethiopian highlands.|What if Lalibela’s builders had assembled quarried blocks?|Masons could prepare pieces in parallel. They would also need to move the stone uphill and seal joints against rain.|Which spaces would be hardest to span with blocks?
276|Samarra|Iraq|Islam|Medieval|Government|Samarra served as an Abbasid capital in the ninth century and retains large areas of its original plan.|What if the Abbasid court had stayed longer in Samarra?|A second generation of court households might have subdivided large plots close to the palace.|Where does the surviving street plan leave room for infill?
1656|Medieval Erfurt|Germany|Judaism|Medieval|Evidence|Erfurt preserves a synagogue, a mikveh and a stone house associated with its medieval Jewish community.|What if only Erfurt’s Stone House had survived?|Domestic architecture would be easier to study than communal spaces. Written descriptions might carry more weight in reconstructing the neighbourhood.|Which features could a property register recover?
23|Palmyra|Syria||Ancient|Trade|Palmyra grew at an oasis in the Syrian desert and connected several cultural traditions through trade.|What if caravans had bypassed the oasis at Palmyra?|A detour could shift demand for pack animals to another stop. Water supplies would constrain the distance between stops.|How far apart could dependable wells be?
611|Zabid|Yemen|Islam|Medieval|Learning|Zabid was a centre of Islamic learning in Yemen, with a university that attracted students.|What if teachers from Zabid had taken a travelling library to smaller towns?|More readers might encounter a few portable texts while large reference works stayed in Zabid.|What would a teacher pack for a term away?
642|Prambanan|Indonesia|Hinduism|Medieval|Architecture|The Hindu complex at Prambanan includes three tall central temples with narrative reliefs.|What if work at Prambanan had begun with the outer courtyards?|An early visitor might encounter a finished perimeter while central towers still required scaffolding and access for stone deliveries.|Where could carts enter without crossing finished paving?
565|Kasbah of Algiers|Algeria|Islam|Early modern|Trade|The old city of Algiers overlooks a Mediterranean harbour and contains a dense network of traditional houses.|What if the main market in Algiers moved up the hillside?|Porters might bundle high-value goods for the climb and leave bulky stores near the water.|Which trades would need premises at both ends?
1452|Bursa and Cumalıkızık|Turkey|Islam|Medieval|Government|Early Ottoman Bursa developed around building complexes connected to surrounding villages including Cumalıkızık.|What if one large district had concentrated Bursa’s public services?|Residents from outlying districts might converge on the same roads at meal times. Traders could follow those daily journeys.|How would a central district change the walk from each neighbourhood?
89|Historic Cairo|Egypt|Islam|Medieval|Architecture|Medieval Cairo developed a dense urban fabric of mosques, schools, baths and fountains.|What if Cairo’s public fountains had all clustered beside the river?|Water carriers could make shorter trips to refill at the river but longer trips to deliver uphill.|Which neighbourhoods would bear most of the extra travel?
1078|Třebíč|Czechia|Judaism · Christianity|Early modern|Evidence|The Jewish Quarter, cemetery and Basilica of St Procopius preserve different parts of the town’s history.|What if the only map of Třebíč marked public buildings?|A reader might miss the residential streets that connected workshops, homes and communal spaces.|What might household records add to the map?""".splitlines():
 i,s,c,f,p,t,e,q,a,b=row.split('|')
 put(s,t,c,f,p,e,'https://whc.unesco.org/en/list/'+i+'/','UNESCO World Heritage Centre','List '+i,q,a,b)
featured=len(cases)
def era(y):return 'Ancient' if y<500 else 'Medieval' if y<1500 else 'Early modern' if y<1800 else 'Modern'
def rules(lines):
 return [r.split('|') for r in lines.strip().splitlines()]
lenses=rules("""
poet|Poetry|poems circulated anonymously|A listener could remember a line while losing the connection to its author|How could a compiler check attribution across copies
physician|Medicine|medical teaching moved from bedside visits to letters|Written descriptions could travel farther while leaving fewer chances to question a patient|Which observations would be difficult to put into words
historian|Chronicles|a chronicler could consult only local witnesses|A local account might preserve street names while losing the sequence of distant events|Which dates could an independent archive confirm
jurist|Law|legal questions arrived through a distant intermediary|The intermediary might compress a dispute into a short question and omit local custom|What detail might change how the question was understood
teacher|Learning|classes had to split into small reading circles|Each circle could annotate its own copy and develop a different order of lessons|How could the groups reconcile their notes
ruler|Government|provincial officials gained control of appointments|Local patrons could reward service before news reached the court|Which appointments would still require a royal seal
writer|Books|only excerpts reached later readers|Compilers might favour short passages that made sense outside the original argument|What would a complete copy reveal about the order of ideas
scholar|Learning|access to a library depended on a single borrowed copy|Readers might divide the text among themselves and share notes before returning it|Which parts would need checking against another manuscript
muhaddith|Transmission|students compared written notes only after leaving town|Corrections could travel along different routes from the first set of notes|Where might two independent copies meet again
sultan|Government|the court moved between two cities each year|Officials might keep duplicate registers to avoid moving an entire archive|How would petitioners know where to send a request
merchant|Trade|partners had to settle accounts in goods|Storage and transport could become as important as price|Which goods would retain their value in transit
student_of|Learning|the lessons with @ took place by correspondence|A question might travel for weeks before a correction came back|Could a local reader clarify the difficult passages
authored|Books|the first circulating copy of @ lacked a title page|A catalogue might file the work under its opening words|What internal clue could identify its author
traveled_to|Travel|the road to @ closed for a season|Travellers could wait for a caravan or spend scarce funds on a detour|Which meetings would be hardest to reschedule
successor_of|Government|a council shared authority after @|Several seals might be needed before orders could leave the capital|Who could settle a disagreement between signatories
ruler_of|Government|tax records for @ stayed in provincial towns|The court might rely on periodic summaries from local scribes|How could officials detect a missing district
lived_in|Cities|access to @ required a local sponsor|New arrivals might settle near contacts who could vouch for them|What traces might those connections leave in local records
born_in|Cities|letters from @ travelled only once a year|News from home might arrive in batches long after a reply could affect local decisions|What kinds of news would still be useful
""")
event=rules("""
appoint|Government|the appointment required a second nomination|A vacancy could persist while patrons negotiated over a candidate|Who could perform the duties in the meantime
found|Institutions|the founders had to finance upkeep through rents|Nearby property values might shape the size of the operating budget|Would rent cover the cost of repairs
travel|Travel|travellers had to leave before the usual caravan|A smaller party could choose its pace but would share costs among fewer people|Where could it find reliable guides
writ|Books|the writing circulated first in draft form|Readers could copy an argument before the author revised it|How could an editor distinguish the versions
capital|Government|the treasury stayed behind when the court moved|Payments might depend on couriers carrying orders between cities|How long could local officials advance funds
treaty|Diplomacy|the negotiators exchanged separate written proposals|Small differences in wording could survive until the final exchange|Who would reconcile two versions of a disputed clause
read|Learning|the reading was repeated for a second audience|Different questions might produce two sets of marginal notes|Which points would both groups record
build|Architecture|construction had to proceed in independent phases|The first completed space might serve several temporary uses|What would builders need to leave accessible for later work
""")
event.extend([[w,*event[i][1:]] for i,words in enumerate(["accession|succeeds|office|vizier","establish|endow","return|journey|leaves|arrives|pilgrimage","compos|complet|dictat|compil","court moves","embassy|truce","hears|lesson|teaches|session|studies","construct"]) for w in words.split("|")])
build=rules("""
mosque|Architecture|the courtyard needed a second entrance|A new approach could separate arrivals from departures but take space from neighbouring shops|Which streets could accommodate the added traffic
madrasa|Learning|students had to live outside the school|Local housing costs might determine who could attend early lessons|How far could students walk each day
palace|Government|audiences took place outside the palace|Petitioners might gain easier access while officials had to transport registers|Which records could safely leave the archive
bridge|Travel|a ferry served the crossing instead|Traffic might bunch around departure times and fall during high water|Which loads would require a special boat
tomb|Architecture|builders relied entirely on locally available stone|The span of a doorway might depend on the largest block available nearby|Where could a mason substitute several pieces
""")
tech=rules("""
astronomy|Astronomy|observers had to share one set of measurements|A common reference could simplify comparisons while hiding a local observation error|Which observation could another site repeat independently
mathematics|Mathematics|only worked examples survived|Readers could reconstruct a procedure yet disagree on when it applied|What test case might distinguish two interpretations
medicine|Medicine|a description travelled without its illustrations|A teacher might substitute a local demonstration for a missing diagram|Which details could a drawing clarify
navigation|Travel|travellers exchanged route notes without maps|Landmarks might become more important than scale|Which directions would still work on the return journey
timekeeping|Timekeeping|each town set its own reference time|Visitors might need a local conversion before arranging a meeting|How could two towns compare their time signals
mechanics|Machines|a workshop had to rebuild the device at half scale|Smaller parts could demand tighter tolerances|Which joint would be hardest to reproduce
water|Water|a local council rationed the water supply by time|Users at the far end might lose part of their turn while water travelled|How could users measure the amount delivered
optics|Optics|two observers had to repeat the demonstration outdoors|Changing light could make small differences harder to reproduce|What could they hold constant across trials
""")
avoid=r'prophet|messenger of god|\bcompanion|qur.an|massacre|kill|martyr|assassin|executed|murder|slav|captive|terroris|crucifi|suicide|jihad|genocid|ibn battuta|plague|tortur|rape\b|holocaust|victim|warfare|\bbattle|siege|\bwar\b|revolt|burial of|holy family|apostle|\bjesus|madonna|virgin mary|fatima bint|ahl al|karbala'
def faith(t):
 for pat,f in [('jewish|judaism|synagogue|sabbath|menorah|passover|hanukkah|hanukah|torah|ketubbah|judaica','Judaism'),('buddh|bodhisattva|stupa|mandala|sutra','Buddhism'),('hindu|shiva|vishnu|durga|ganesha|krishna|parvati|ramayana|mahabharata','Hinduism'),('christian|church|chalice|coptic|gospel|bishop|crucifix|monastery|christ |saint ','Christianity'),('muslim|islam|mosque|hadith|madrasa|muhaddith|sufi|sunni|maliki|shafi.i|hanafi|hanbali','Islam')]:
  if re.search(pat,t,re.I):return f
 return ''
def region(t):
 for c,p in zip(countries,['egypt|cairo|alexandria|fustat','iraq|baghdad|basra|mosul|kufa','syria|damascus|aleppo','morocco|moroccan|marrak|fez|tangier','sudan|dongola','yemen|zabid|sana.a|aden','pakistan|lahore|multan|sindh','algeria|algiers|tlemcen','indonesia|aceh|java|sumatra','turkey|istanbul|anatolia|konya|bursa|izmir']):
  if re.search(r'\b('+p+r')\w*\b',t,re.I):return c
 return ''
def date(v):
 if isinstance(v,dict):v=v.get('edtf')
 m=re.match(r'([0-9]{2}[0-9X]{2})',str(v))
 return int(m[1].replace('X','0')) if m else 0
def clean(t):return re.sub(r' +([,.;])',r'\1',' '.join(re.sub(r'\{cite:[^}]+\}','',t).split()))
def safe(s,t):return not re.search(avoid,s+' '+t,re.I) and not re.search(r'draft|not yet|placeholder|stub|\{|\}|\b20[0-2]\d\b',t,re.I) and len(t)>46
rev='dcb5bf8d54a8927c48e52b2eb0127e9aa3a30616'
for k in ['event','building','invention','person']:
 for x in A[k]:
  s=name(x);t=clean(x.get('summary',{}).get('en','') or '')
  if not pub(x) or not x.get('sources') or not safe(s,t) or not os.path.exists('parent/data/'+x['id']+'.yaml'):continue
  y=date(x.get('died') or x.get('built') or (x.get('date') or {}).get('start') or (x.get('era') or {}).get('first_attested'))
  if not 800<=y<=1940:continue
  rr=rel(x);role=x.get('roles') or []
  if 'companion' in role:continue
  if k=='person':
   opts=[r for r in lenses if r[0] in role or r[0] in rr and len(name(rr[r[0]]))<65 and not re.search(avoid,name(rr[r[0]]),re.I)]
   if not opts:continue
   # Prefer a specific network connection to a generic role.
   opts.sort(key=lambda r:r[0] not in ['authored','student_of','traveled_to','ruler_of','successor_of'])
   rule=opts[0] if opts[0][0] in rr else rng.choice(opts[:3])
  elif k=='invention':rule=next((r for r in tech if r[0] in x['domain']),None)
  else:rule=next((r for r in (event if k=='event' else build) if r[0] in s.lower()),None)
  if not rule:continue
  key,topic,q,e,a=rule
  if key in rr:
   target=name(rr[key])
   q=q.replace('@',target)
   if key in ['authored','student_of','traveled_to','ruler_of','successor_of'] and target not in t:
    t+=' Museum link · '+dict(authored='Author of ',student_of='Student of ',traveled_to='Travelled to ',ruler_of='Ruler of ',successor_of='Successor to ')[key]+target+'.'
  if key in ['lived_in','born_in']:
   city=name(rr[key])
   alt=[
    ('the gates of '+city+' closed to arrivals at dusk','Visitors might lodge outside the walls and enter with the morning crowd','What would an extra night cost a traveller'),
    ('couriers serving '+city+' had to change horses outside town','A message could reach the outskirts in time yet miss its intended reader','Who might carry the last leg of a letter'),
    ('newcomers to '+city+' could rent rooms only near the market','Visitors could meet merchants easily but travel farther for lessons or court business','Would the market offer useful contacts for '+s),
    ('a new toll diverted caravans around '+city,'Letters and small consignments could follow a slower local route','Which journeys could still justify the toll'),
    ('the main road into '+city+' closed during repairs','Travellers might enter in small groups along paths unsuitable for carts','Which supplies could still reach '+city+' by pack animal'),
    ('book dealers in '+city+' traded only at an annual fair','Readers might pool orders and borrow copies between fairs','Who might carry a request from '+s+' to another town'),
    ('letters for '+city+' had to pass through a public registry','The registry could preserve addresses while discouraging private correspondence','What might a surviving entry tell us about the contacts of '+s)]
   q,e,a=rng.choice(alt+[(q,e,a)])
   if city not in t:t+=' The museum also records '+city+' as a place of '+('residence.' if key=='lived_in' else 'birth.')
  if k=='person':
   follow=[(label,name(rr[r])) for r,label in [('authored','the circulation of'),('student_of','contact with the teacher'),('traveled_to','a journey to'),('lived_in','a stay in'),('born_in','connections to')] if r in rr and r!=key and name(rr[r]) in t and name(rr[r]) not in q and len(name(rr[r]))<55]
   if follow:
    action,detail=follow[0]
    a+='? How might this affect '+action+' '+detail
   place=next((name(rr[w]) for w in ['lived_in','traveled_to','born_in'] if w in rr and len(name(rr[w]))<35 and name(rr[w]) in t),'')
   if place and place not in q and key not in rr:suffix=' · '+place
   else:suffix=''
  else:suffix=''
  put(s,topic,region(t+' '+s),faith(t+' '+s+' '+' '.join(role)),era(y),t,'https://github.com/amado2k5/islam-museum/blob/'+rev+'/data/'+x['id']+'.yaml','Islam Museum · CC BY-SA 4.0',x['id'],s+suffix+' — what if '+q+'?',e+'.',a+'?')
 print(k,len(cases))
# Country collections
for c in countries:
 slug=c.lower();sha=open('latest/'+slug+'-museum.sha').read().strip()
 for path in sorted(glob.glob('latest/data/'+slug+'/data/*/*.jsonl')):
  for i,line in enumerate(open(path),1):
   if not line.strip():continue
   x=json.loads(line);s=x.get('label','');t=x.get('desc','') or ''
   if x.get('kind') not in ['monument','person','event','work'] or not x.get('src') or x.get('flags') or not safe(s,t):continue
   y=(x.get('start') or {}).get('y') or (x.get('end') or {}).get('y')
   if not y or y>1930 or x['kind']=='person' and (y>1850 and not (x.get('end') or {}).get('y',3000)<1940 or y in range(530,800)):continue
   opts=[r for r in (build if x['kind']=='monument' else event if x['kind']=='event' else lenses[:11]) if re.search(r'\b'+r[0],t+' '+s,re.I)]
   if x['kind']=='person' and re.search(r'\b(king|queen|emir|pharaoh)\b',t,re.I):opts.append(lenses[5])
   if not opts:continue
   key,topic,q,e,a=rng.choice(opts)
   put(s,topic,c,faith(t),era(y),t,'https://github.com/amado2k5/'+slug+'-museum/blob/'+sha+'/'+path.split('/'+slug+'/')[1]+'#L'+str(i),c+' Museum · see record for terms',x['id'],s+' — what if '+q+'?',e+'.',a+'?')
print('local',len(cases))
media=rules("""
gold|Goldwork|a workshop used gold leaf over a cheaper core|Wear at exposed edges could reveal a second material|How might weight help identify the core
silver|Silverwork|the workshop had to use half as much silver|Thinner walls might need reinforcement at points of stress|Which surfaces would show repairs first
glass|Glass|a glassmaker had to work with mixed recycled glass|Colour could vary from batch to batch|Could a workshop match a broken section
silk|Textiles|silk imports stopped for a weaving season|Local fibres might change the sheen and weight of the cloth|How would the pattern look in a heavier fibre
wood|Woodwork|the only available timber came in short pieces|Extra joints could interrupt the surface or allow individual parts to be replaced|Where would joins be easiest to conceal
bronze|Metalwork|the foundry could cast only small pieces|A larger form would need joints and a second finishing stage|Could a seam become part of the design
paper|Paper|the workshop had access only to small sheets|A large design might be divided across joins or reduced in scale|Which detail would disappear first in a smaller version
stone|Stonework|a quarry could supply only narrow blocks|Carvers might divide the design into adjoining panels|How might a vertical join change the composition
linen|Textiles|the loom was half as wide|Joining narrow strips could interrupt a repeating border|Could a seam double as decoration
wool|Textiles|the dyer could obtain only undyed wool|Natural variations in fleece could carry a pattern through contrast|Which details would still read from a distance
ivory|Carving|carvers had to use offcuts|A continuous surface might become a mosaic of fitted pieces|Which contours would need a separate piece
ink|Drawing|only one colour of ink was available|Hatching and changes of line weight could take the place of colour contrasts|Where would a reader need the strongest contrast
faience|Ceramics|the kiln could handle only a small batch|Separate firings might produce different shades of glaze|How would a maker match pieces from successive batches
clay|Clay|a maker used a reusable mould|Repeated impressions might preserve the same tiny flaws|What detail could distinguish hand finishing from copying
earthenware|Ceramics|fuel shortages limited the workshop to one firing|The potter might apply decoration before the body had hardened|What marks could reveal the order of work
marble|Stonework|the workshop had to reuse a carved slab|Traces of the earlier design might limit the depth of a new cut|Which surfaces could preserve tool marks from both uses
copper|Metalwork|the smith worked from several small sheets|Fastenings could add weight and leave a visible rhythm on the surface|Would joints make repairs easier
papyrus|Writing|scribes had to reuse an older sheet|Traces of earlier writing might overlap a new line|How could a reader distinguish the two hands
""")
processes=rules("""
negative|Photography|the negative broke after the first print|Further prints might depend on rephotographing that impression, losing fine detail with each generation|What could a second surviving print tell us about the original exposure
silver print|Photography|a photographer had to ration photographic paper|A smaller proof could conserve supplies while making fine details harder to inspect|Which features might be lost in a small reproduction
woodblock|Printmaking|one printing block had to be recut from a finished impression|Lines could shift slightly from one edition to the next|Which repeated detail would best reveal the replacement
engraving|Printmaking|the plate had to serve a much larger edition|Fine lines might fade from later impressions as the plate wore down|Where would a collector look for the earliest signs of wear
etching|Printmaking|a printer had to work without a second proof|Corrections could appear only after some impressions had already circulated|Could two sheets reveal the order of printing
lithograph|Printmaking|a single stone had to serve several designs|Each new design could require erasing the previous image before another edition was possible|Could a later printer reconstruct the design from a surviving proof
watercolor|Painting|one pigment was unavailable to the painter|The artist might use contrasting tones in neighbouring areas to keep shapes distinct|Which colour boundary matters most to the composition
ink on paper|Drawing|an apprentice copied the composition from memory|The main outlines might survive while the spacing between small marks changed|Which repeated motif would be most difficult to reproduce
ink inscription|Writing|the writer had half the space for the same message|A scribe might abbreviate names or crowd the final lines|What would a reader need to expand an abbreviation
gilded|Gilding|the workshop could gild only one surface|A maker might concentrate expensive decoration on the side facing the viewer|Which side was usually visible
inlaid|Inlay|one colour of inlay became unavailable|An artisan might repeat an adjacent material and rely on texture to separate motifs|Would the pattern remain legible from across a room
embroid|Textiles|a second workshop had to finish the embroidery|Changes in stitch density might reveal where the work changed hands|How could we trace the order of stitching
tapestry|Textiles|weavers shared a design without a full-size guide|Small changes in proportion could accumulate across the width|Which border could serve as a measuring guide
glazed|Ceramics|the workshop reserved glaze for one face|A difference in surface finish could signal which side was meant to be seen|Where would wear expose the underlying body
""")
forms=[r.split('|') for r in """bowl|How would wear around the rim compare with wear at the base
lamp|What traces would distinguish a working lamp from one kept on display
jar|How might the change affect the fit of a stopper
tile|Could the pattern still continue across a wall
carpet|What might differences between the centre and the border tell us about use
ring |Could a wearer notice a difference in weight
portrait|Which feature would let a viewer recognise the sitter
mosque|What architectural detail would help identify the building
map |Which landmark would a traveller need to recognise
letter |How could a recipient verify who sent the letter
inscription|Which signs would a reader find hardest to distinguish
coin |Could someone recognise the issuing authority from a worn example
panel|How might we reconstruct the order of adjacent panels
fragment|What could a matching edge reveal about the missing portion
manuscript|Would a reader be able to reconstruct the order of leaves
vessel|What traces would distinguish storage from serving
necklace|How would the change affect the balance of the necklace
statue|What would a viewer see from the back
scroll|Which detail might a reader see first while unrolling it
dish|What part of the decoration would remain visible during use
jug |How would the change affect the balance when pouring""".splitlines()]
m=list(map(json.loads,open('met.ndjson')));rng.shuffle(m)
def tags(x):return faith(x['Title']+' '+x['Culture']+' '+x['Tags'])
m.sort(key=lambda x:(not bool(tags(x)),x['Country']=='Egypt',len(x['Title'])<25))
for x in m:
 s=clean(x['Title']);med=clean(x['Medium']);c=x['Country'];f=tags(x)
 if len(s)<14 or len(med)>140 or re.search(avoid+'|christ preaching|witch|nude|fragment of a |possibly|uncertain|copy of |study for |after [A-Z]|erotic|sexual|mummy|human remains',s,re.I):continue
 if not f and c not in countries+['Nubia (Sudan)','Byzantine Egypt']:continue
 ops=[r for r in media if re.search(r'\b'+r[0]+r'\b',med.lower())]
 if not ops:continue
 if any(r[0]!='ink' for r in ops):ops=[r for r in ops if r[0]!='ink']
 key,topic,q,e,a=ops[0]
 for pat,top,change,impact,investigate in processes:
  if re.search(pat,med,re.I) and not (top=='Ceramics' and 'glazed' in pat and not re.search('ware|pottery|ceramic|clay|faience',med,re.I)):
   topic,q,e,a=top,change,impact,investigate
   break
 for pat,detail in forms:
  if re.search(pat,s,re.I):
   a=detail
   break
 t=' · '.join(filter(None,[x['Object Date'],x['Period'],x['Culture'],c,x['Artist Display Name'],med]))
 put(s,topic,region(c) or c,f,era(int(x['Object Begin Date'])),t,'https://www.metmuseum.org/art/collection/search/'+x['Object ID'],'The Metropolitan Museum of Art · Open Access CC0',x['Object Number'],s+' — what if '+q+'?',e+'.',a+'?')
 if len(cases)>=4000:break
print(len(cases),collections.Counter(x['faith'] for x in cases),collections.Counter(x['country'] for x in cases).most_common(13))
tail=cases[featured:];rng.shuffle(tail)
cases=cases[:featured]+tail
for x in cases:
 if x['source'].startswith('The Metropolitan'):
  x['ask']=x['ask'][:-1]+'? Look for evidence in the listed medium ('+x['text'].split(' · ')[-1]+').'
from variations import refine
refine(cases[featured:])
json.dump(cases,open('history.json','w'),ensure_ascii=False,indent=1)
