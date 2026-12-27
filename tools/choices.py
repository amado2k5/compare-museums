import json,re,collections,glob
A=json.load(open('all.json'));A['place']=json.load(open('places.json'))
db={x['id']:x for k in A for x in A[k]}
def year(x):
 if isinstance(x,dict):x=x.get('edtf','')
 return int(str(x)[:4]) if re.match(r'^\d{4}',str(x)) else 0
def name(x):return str(x.get('label',{}).get('en',''))
def pub(x):return x.get('status',{}).get('review')=='published'
def rel(x):return {r['type']:db[r['target']] for r in x.get('relations',[]) if r.get('sources') and r['target'] in db and name(db[r['target']])}
