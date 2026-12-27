"""Read museum data without changing a source checkout. Python 3.10+ and PyYAML."""
import collections, hashlib, json, pathlib, subprocess, re, sys
from pathlib import Path
import yaml
load_yaml=getattr(yaml,"CSafeLoader",yaml.SafeLoader)
ignore={'source','media','holder','_imports','_atlas'}
def eligible(name):
    bits=Path(name).parts
    return len(bits)>=3 and bits[0]=='data' and not any(p in ignore or p.startswith('_') for p in bits[1:-1]) and Path(name).suffix in ('.jsonl','.yaml','.yml')
def records(path,body):
    if path.endswith('.jsonl'):
        for line in body.splitlines():
            if line.strip(): yield json.loads(line)
    else:
        yield yaml.load(body,Loader=load_yaml)
def gitdata(repo,pin):
    git=['git','-C',str(repo)]
    rows=subprocess.check_output(git+['ls-tree','-r',pin,'data']).decode().splitlines()
    with subprocess.Popen(git+['cat-file','--batch'],stdin=subprocess.PIPE,stdout=subprocess.PIPE) as process:
        for line in rows:
            meta,path=line.split('\t',1)
            if not eligible(path):continue
            process.stdin.write((meta.split()[-1]+'\n').encode())
            process.stdin.flush()
            size=int(process.stdout.readline().split()[2])
            body=process.stdout.read(size)
            assert process.stdout.read(1)==b'\n'
            yield from records(path,body)
        process.stdin.close()
def snapshot(root,tree):
    if tree['truncated']:raise ValueError('incomplete tree')
    for item in tree['tree']:
        name=item['path']
        if not eligible(name):continue
        body=(root/name).read_bytes()
        if hashlib.sha1(b'blob %d\0'%len(body)+body).hexdigest()!=item['sha']:
            raise ValueError('snapshot mismatch')
        yield from records(name,body)
def audit(name,pin,rows):
    c=collections.Counter()
    incoming=collections.Counter()
    missing={}
    for r in rows:
        id=r['id']
        family=id.partition('/')[0]
        c['records']+=1
        c[family]+=1
        ext=r.get('ext') or r.get('external_ids') or {}
        wd=bool(re.fullmatch(r'Q[1-9][0-9]*',str(ext.get('wikidata',''))))
        im=bool(ext.get('im')) or name=='islam'
        src=bool(r.get('src') or r.get('sources'))
        dates=[r.get(k) for k in ['start','end','born','died','date'] if r.get(k)]
        explicit=any((v.get('calendar') or v.get('cal')) and (v.get('p') or v.get('precision')) for d in dates if isinstance(d,dict) for v in [d,d.get('start'),d.get('end')] if isinstance(v,dict))
        geo=bool(r.get('geo') or r.get('coordinates'))
        certain=bool(geo and (r.get('geop') or r.get('coordinate_precision')))
        named=bool(id and src and (wd or im))
        for key,value in [('wikidata',wd),('im',im),('sourced',src),('dates',dates),('explicit',explicit),('geo',geo),('geoPrecision',certain),('named',named)]:
            c[key]+=int(bool(value))
        for rel in r.get('relations') or r.get('rel') or []:
            if isinstance(rel,dict):
                kind,target,sources=rel.get('type'),rel.get('target'),rel.get('sources')
            elif isinstance(rel,list) and len(rel)>=2:
                kind,target=rel[:2]
                sources=len(rel)>2 and isinstance(rel[2],dict) and 's' in rel[2]
            else:continue
            if isinstance(target,str):incoming[target]+=1
            if kind in ('caused','enabled','prevented'):
                c[kind]+=1
                if sources: c[kind+'Sourced']+=1
        if family in ('place','state','period','polity','event','work','route','person','tradition','feast') and not r.get('flags'):
            gaps=[]
            if not src:gaps.append('source')
            if not (wd or im):gaps.append('crosswalk ID')
            if family in ('event','state','period','polity','person') and not explicit:gaps.append('calendar and precision')
            if family=='place' and not certain:gaps.append('position and precision')
            if gaps:missing[id]=gaps
    # Restrict public suggestions to short, conventional place ids.
    priority=sorted((k for k in missing if re.fullmatch('place/[a-z0-9-]{1,42}',k)),key=lambda k:(-incoming[k],k))
    return dict(museum=name,commit=pin,level=1 if c['named'] else 0,
        counts={k:c[k] for k in 'records wikidata im sourced named dates explicit geo geoPrecision event place person route caused causedSourced enabled prevented'.split()},
        examples=[dict(id=k,needs=missing[k],links=incoming[k]) for k in priority[:3]])
def scan(work,repo,pin):
    result=[]
    for t in sorted(work.glob('*.tree')):
        tree=json.loads(t.read_bytes())
        result.append(audit(t.stem,tree['sha'],snapshot(work/'data'/t.stem,tree)))
    sha=subprocess.check_output(['git','-C',repo,'rev-parse','--verify',pin+'^{commit}']).decode().strip()
    result.append(audit('islam',sha,gitdata(repo,sha)))
    return sorted(result,key=lambda r:r['museum'])
if __name__=='__main__':
    if len(sys.argv)==2:
        root=Path(sys.argv[1]).resolve()
        data=root if root.name=='data' else root/'data'
        if not data.is_dir():raise SystemExit('Expected data directory')
        rows=(r for f in sorted(data.rglob('*')) if eligible(str(f.relative_to(data.parent))) for r in records(f.name,f.read_bytes()))
        print(json.dumps(audit(data.parent.name.removesuffix('-museum'),None,rows),indent=2))
    else:
        result=scan(Path(sys.argv[1]),sys.argv[2],sys.argv[3])
        Path('audit.json').write_text(json.dumps(result,indent=2)+'\n')
        for r in result:print(r['museum'],r['level'],r['counts'])
