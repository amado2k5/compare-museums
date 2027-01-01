"""Build the GeoNames place comparisons from a local cities1000.zip snapshot."""
import csv
import hashlib
import io
import json
import math
import sys
import zipfile
from collections import Counter
from datetime import date
from pathlib import Path

COUNTRIES = dict(zip('DZ EG ID IQ MA PK SD SY TR YE'.split(),
                     'Algeria Egypt Indonesia Iraq Morocco Pakistan Sudan Syria Turkey Yemen'.split()))
CODES = {'PPL', 'PPLA', 'PPLA2', 'PPLA3', 'PPLA4', 'PPLC'}
URL = 'https://download.geonames.org/export/dump/cities1000.zip'


def distance(a, b):
    lat1, lon1, lat2, lon2 = map(math.radians, [*a['point'], *b['point']])
    h = math.sin((lat1-lat2)/2)**2 + math.cos(lat1)*math.cos(lat2)*math.sin((lon1-lon2)/2)**2
    return 12742 * math.asin(min(1, math.sqrt(h)))


def measures(places):
    capital, = [p for p in places if p['code'] == 'PPLC']
    largest, second = places[:2]
    top = places[:10]
    other = [p for p in places if p != capital]
    nearest = min(other, key=lambda p: distance(capital, p))
    farthest = max(other, key=lambda p: distance(capital, p))
    north = max(places, key=lambda p: p['point'][0])
    south = min(places, key=lambda p: p['point'][0])
    east = max(places, key=lambda p: p['point'][1])
    west = min(places, key=lambda p: p['point'][1])
    def describe(p):
        return f"{p['name']} · {p['population']:,} listed residents"
    def route(a, b):
        return f"{a['name']} to {b['name']} · {distance(a,b):,.0f} km"
    def coordinate(p, axis):
        value = p['point'][axis]
        return f"{p['name']} · {abs(value):.3f}° {('NS','EW')[axis][value<0]}"
    def count(n):
        return f'{n:,} places'
    total = sum(p['population'] for p in places)
    regions = Counter(p['region'] for p in places if p['region'])
    yield 'largest', 'Which listed settlement has the largest population?', describe(largest), [largest]
    yield 'capital-rank', 'Where does the capital rank by listed population?', f"{capital['name']} · rank {1+sum(p['population']>capital['population'] for p in places)}", [capital]
    yield 'runner-up', 'Which settlement ranks second by listed population?', describe(second), [second]
    yield 'size-gap', 'How large is the population gap between the two largest entries?', f"{largest['name']} and {second['name']} · {largest['population']-second['population']:,} people", [largest,second]
    yield 'capital-share', 'What share of the listed population is in the capital?', f"{capital['name']} · {capital['population']/total:.1%}", [capital]
    yield 'top-ten-share', 'How concentrated is the listed population in the ten largest settlements?', f"{sum(p['population'] for p in top)/total:.1%} in the top ten", top
    yield 'million', 'How many entries list at least one million inhabitants?', count(sum(p['population']>=1000000 for p in places)), []
    yield 'small', 'How many listed settlements have between 1,000 and 9,999 inhabitants?', count(sum(p['population']<10000 for p in places)), []
    yield 'median', 'What is the median listed settlement population?', f"{(places[(len(places)-1)//2]['population']+places[len(places)//2]['population'])/2:,.1f} people", []
    yield 'seats', 'How many listed places serve as first-level administrative seats?', count(sum(p['code']=='PPLA' for p in places)), []
    yield 'regions', 'In how many first-level administrative areas does the extract list settlements?', f'{len(regions)} areas with a recorded code', []
    yield 'capital-region', 'How many listed settlements share the capital’s first-level administrative code?', count(regions[capital['region']]), [capital]
    yield 'north', 'Which listed settlement lies farthest north?', coordinate(north,0), [north]
    yield 'south', 'Which listed settlement lies farthest south?', coordinate(south,0), [south]
    yield 'east', 'Which listed settlement lies farthest east?', coordinate(east,1), [east]
    yield 'west', 'Which listed settlement lies farthest west?', coordinate(west,1), [west]
    yield 'span', 'How far apart are the northernmost and southernmost entries?', route(north,south), [north,south]
    yield 'distance', 'What is the straight-line distance between the two largest settlements?', route(largest,second), [largest,second]
    yield 'nearest', 'Which listed settlement is nearest to the capital?', route(capital,nearest), [capital,nearest]
    yield 'farthest', 'Which listed settlement is farthest from the capital?', route(capital,farthest), [capital,farthest]
    yield 'near-capital', 'How many other listed settlements lie within 50 km of the capital?', count(sum(distance(capital,p)<=50 for p in other)), [capital]
    yield 'near-largest', 'Which is the largest other settlement within 100 km of the most populous entry?', describe(next(p for p in places if p!=largest and distance(largest,p)<=100)), [largest,next(p for p in places if p!=largest and distance(largest,p)<=100)]
    yield 'timezone', 'How many time zones appear in the settlement records?', ', '.join(sorted({p['zone'] for p in places})), []
    yield 'alternate', 'Which listed settlement has the most alternate names in the gazetteer?', max(places,key=lambda p:p['aliases'])['name']+' · '+str(max(p['aliases'] for p in places))+' alternate names', [max(places,key=lambda p:p['aliases'])]


def build(path):
    by_country = {k: [] for k in COUNTRIES}
    with zipfile.ZipFile(path) as archive:
        stamp = date(*archive.getinfo('cities1000.txt').date_time[:3]).isoformat()
        for row in csv.reader(io.TextIOWrapper(archive.open('cities1000.txt'), encoding='utf-8'), delimiter='\t',quoting=csv.QUOTE_NONE):
            if row[8] in by_country and row[7] in CODES and int(row[14])>=1000:
                by_country[row[8]].append(dict(name=row[1],id=row[0],point=(float(row[4]),float(row[5])),
                    population=int(row[14]),code=row[7],region=row[10],zone=row[17],aliases=len([v for v in row[3].split(',') if v])))
    questions = {}
    for code, places in by_country.items():
        places.sort(key=lambda p:(-p['population'],int(p['id'])))
        for key, question, text, refs in measures(places):
            row = questions.setdefault(key,dict(study='geonames-'+key,section='Settlements and distances',topic='GeoNames · '+key.replace('-',' '),question=question,answers={}))
            row['answers'][COUNTRIES[code]]=dict(text=text,source='GeoNames · cities1000',url=URL,
                loc=f'{stamp} · {code} · {len(places)} eligible records' + (' · IDs '+', '.join(p['id'] for p in refs) if refs else ''),
                credits=[dict(credit='GeoNames · calculations by Compare',terms='CC BY 4.0')],references=['https://www.geonames.org/'+p['id']+'/' for p in refs])
    return list(questions.values())


if __name__ == '__main__':
    path=Path(sys.argv[1])
    rows=build(path)
    print(len(rows), hashlib.sha256(path.read_bytes()).hexdigest())
    target=Path('harvest/studies/countries.jsonl')
    previous=[line for line in target.read_text().splitlines() if not json.loads(line)['study'].startswith('geonames-')]
    target.write_text('\n'.join(previous+[json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows])+'\n')
