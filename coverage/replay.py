"""Check pinned audit results using read-only local Git object stores."""
from audit import audit, gitdata
from pathlib import Path
import json,sys
root=Path(sys.argv[1]).resolve()
for saved in json.loads(Path('audit.json').read_text()):
    name,pin=saved['museum'],saved['commit']
    actual=audit(name,pin,gitdata(root/(name+'-museum'),pin))
    if actual!=saved:
        raise SystemExit('Audit differs for '+name)
    print(name,'matched',pin[:12])
