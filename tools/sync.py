"""Check upstream heads, prepare verified changes in a private staging copy and emit a patch."""
import sys, json, subprocess as sp, pathlib, shutil, re, os
from pathlib import Path
root=Path(__file__).resolve().parents[1]
os.chdir(root)
sys.path.insert(0,str(root/'coverage'))
from audit import audit,snapshot
def get(repo,path):
    return json.loads(sp.check_output(['gh','api','repos/amado2k5/'+repo+'/'+path]))
def write(path,obj):
    path.write_text(json.dumps(obj,indent=2)+'\n')
def sync(apply):
    pins=json.load(open('compare.json'))
    audits={a['museum']:a for a in json.load(open('coverage/audit.json'))}
    saved=json.load(open('upstreams.json'))
    folder=root/'.cache/sync'
    folder.mkdir(exist_ok=True,parents=True)
    (folder/'candidate.patch').unlink(missing_ok=True)
    held={arg.split('=',1)[1] for arg in sys.argv if arg.startswith('--hold=')}
    if held - saved.keys():raise ValueError('Unknown repository in --hold')
    report={}
    for name,pin in sorted(saved.items()):
        assert re.fullmatch('[a-z-]+',name) and re.fullmatch('[0-9a-f]{40}',pin)
        latest=get(name,'commits/main')['sha']
        row={'before':pin,'after':latest,'status':'unchanged','changed':[]}
        if pin!=latest:
            diff=get(name,'compare/'+pin+'...'+latest)
            files=diff.get('files',[])
            paths=sorted({p for f in files for p in [f.get('previous_filename'),f['filename']] if p})
            row['changed']=paths
            row['status']='metadata'
            if any(p.startswith('data/') for p in paths):row['status']='data'
            if len(files)>=300 or diff['status']!='ahead' or any(p.startswith(('schema/','registry/','site/lib/licence','tools/ingest/lib/types','workers/')) for p in paths) or (name=='islam-museum' and row['status']=='data'):
                row['status']='requires adapter review'
        if row['status']=='requires adapter review' and name!='islam-museum' and len(files)<300 and diff['status']=='ahead' and '--reviewed='+name+'@'+latest in sys.argv:
            row['status']='data' if any(p.startswith('data/') for p in paths) else 'metadata'
        if name in held:
            row['pending']=row['status']
            row['status']='held'
        report[name]=row
        print(name,row['status'],latest[:12],len(row['changed']),flush=True)
    write(folder/'report.json',report)
    if not apply:return
    if any('review' in r['status'] for r in report.values()):raise SystemExit('Review changed contracts or Islam YAML before refreshing. See .cache/sync/report.json')
    if sp.check_output(['git','status','--porcelain']).strip():raise SystemExit('Start from a clean branch')
    import tempfile
    with tempfile.TemporaryDirectory(dir=folder) as tmp:
        stage=Path(tmp)/'staged'
        shutil.copytree(root,stage,ignore=shutil.ignore_patterns('.git','.cache','.wrangler','dist','node_modules','__pycache__'))
        raw=Path(tmp)/'records';raw.mkdir()
        old=json.load(open('api/questions.json'))
        changed=set()
        for repo,r in report.items():
            if r['status'] in ('unchanged','held'):continue
            saved[repo]=sha=r['after']
            if repo.endswith('-engine'):continue
            name=repo.removesuffix('-museum');pins[name]=sha
            audits[name]['commit']=sha
            if r['status']!='data':continue
            tree=get(repo,'git/trees/'+sha+'?recursive=1')
            if tree['truncated'] or tree['sha']!=sha:raise ValueError('Unverified tree')
            write(raw/(name+'.tree'),tree)
            for entry in tree['tree']:
                p=entry['path']
                if not p.startswith('data/') or not p.endswith('.jsonl') or p.split('/')[1] in ('media','holder') or p.split('/')[1].startswith('_'):continue
                if not re.fullmatch(r'data/[a-z0-9_-]+/[a-zA-Z0-9_.-]+\.jsonl',p):raise ValueError('New shard layout')
                f=raw/'data'/name/p;f.parent.mkdir(exist_ok=True,parents=True)
                sp.run(['curl','--fail','--silent','--show-error','--retry','2','--max-time','120',f'https://raw.githubusercontent.com/amado2k5/{repo}/{sha}/{p}','-o',f],check=True)
            stats=audit(name,sha,snapshot(raw/'data'/name,tree))
            if stats['counts']['records']<audits[name]['counts']['records']:raise ValueError('Record count fell in '+name)
            audits[name]=stats;changed.add(name.title())
        (raw/'islam-museum.sha').write_text(pins['islam'])
        sp.run([sys.executable,'harvest/select.py',raw],cwd=stage,check=True,stdout=sp.DEVNULL)
        src=(stage/'museum.js').read_text().splitlines()
        output=[]
        for i,group in enumerate(['countries','faiths']):
            pre,body=src[i].split('=',1)
            fresh=json.loads(body.rstrip(';'))
            orig=[q for q in old[group] if not q.get('section')][-len(fresh):]
            for a,b in zip(orig,fresh,strict=True):
                if a['question']!=b['question']:raise ValueError('Question mapping changed')
                for subject,x in a['answers'].items():
                    if not x.get('pin'):continue  # Editorial fallbacks load separately.
                    if subject not in changed:b['answers'][subject]=x
                    elif subject not in b['answers']:raise ValueError('Lost answer for '+subject)
                    else:
                        prior={t['loc'] for t in [x,*x.get('more',[])]}
                        answer=b['answers'][subject]
                        current={t['loc'] for t in [answer,*answer.get('more',[])]}
                        if prior-current:raise ValueError('Lost selected examples for '+subject+' in '+a['question'])
                for sub,x in b['answers'].items():
                    for t in [x,*x.get('more',[])]:
                        pin=pins[sub.lower()]
                        t['url']=t['url'].replace('/blob/'+t['pin']+'/','/blob/'+pin+'/');t['pin']=pin
                        if not t['url'].startswith('https://github.com/amado2k5/') or not t['loc'] or not t['text']:raise ValueError('Invalid source')
                        if re.search(r'[<>]',t['text']):raise ValueError('Review markup in source')
                b['answers']=dict(sorted(b['answers'].items(),key=lambda t:(t[0]=='Islam',t[0])))
            output.append(pre+'='+json.dumps(fresh,ensure_ascii=False)+';')
        (stage/'museum.js').write_text('\n'.join(output))
        write(stage/'coverage/audit.json',list(audits.values()))
        write(stage/'compare.json',dict(sorted(pins.items())))
        write(stage/'upstreams.json',saved)
        (stage/'docs/sources-of-record.md').write_text('# Reviewed revisions\n\n'+'\n'.join(f'- [{n} · {sha}](https://github.com/amado2k5/{n}/tree/{sha})' for n,sha in sorted(saved.items()))+'\n')
        sp.run([sys.executable,'render.py'],cwd=stage/'coverage',check=True)
        sp.run(['npm','run','build'],cwd=stage,check=True)
        sp.run(['npm','test'],cwd=stage,check=True)
        # Compute the patch against the tracked files only. No credentials or upstream code enter it.
        gitdir=sp.check_output(['git','rev-parse','--absolute-git-dir'],text=True).strip()
        patch=sp.check_output(['git','--git-dir='+gitdir,'--work-tree='+str(stage),'diff','--no-ext-diff','--binary','HEAD'],cwd=stage)
        (folder/'candidate.patch').write_bytes(patch)
        if patch:sp.run(['git','apply','--check',folder/'candidate.patch'],check=True)
        print('Review .cache/sync/candidate.patch. No source file or remote repository was changed.')
if __name__=='__main__':sync('--stage' in sys.argv)
