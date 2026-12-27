"""Render the static coverage report from the adjacent audit.json."""
import json
from pathlib import Path
from html import escape

rows=json.loads(Path('audit.json').read_text())
faith='buddhism christianity hinduism islam judaism'.split()
tasks={
'algeria':['Trace Rustamid place names','Date Fatimid rule locally','Source desert roads'],
'iraq':['Link Baghdad across collections','Date Abbasid rule locally','Document translation networks'],
'egypt':['Connect shared people and states','Cite routes and their dates','Review evidence for event links'],
'indonesia':['Link ports across collections','Date local kingdoms','Cite routes of transmission'],
'morocco':['Check shared IDs under order 02','Trace roads under order 14','Review dynasties shared with Algeria'],
'pakistan':['Link Indus settlements','Check Gandhara place names','Date Mughal rule locally'],
'sudan':['Cross-reference Kush with Egypt','Date Nubian sites','Source Funj state boundaries by period'],
'syria':['Connect Damascus records','Date Umayyad rule locally','Check early script evidence'],
'turkey':['Match Ottoman records across lands','Date Seljuk centres','Cite road segments under T-07'],
'yemen':['Link incense and coffee ports','Date Himyar records','Trace routes to Indonesia'],
'islam':['Cite unsupported cause links','Index answers by question and voice','Review links to Buddhist collections'],
'buddhism':['Match shared places','Identify schools and named editions','Source events and teachers by tradition'],
'christianity':['Match shared places','Connect community and text records','Review events under R-08'],
'hinduism':['Match shared places','Record multiple traditions by name','Check calendar and festival sources'],
'judaism':['Match shared places','Link named text editions','Verify community calendars and events']}
out="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="index,follow">
<title>Collection coverage · Compare</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:0 clamp(1rem,5vw,6rem) 4rem;max-width:1320px;background:#f8f6ef;color:#172f32;font:1rem/1.55 system-ui,sans-serif;--t:#006b63;--line:#bbc6c1}header{display:flex;justify-content:space-between;gap:1rem;border-bottom:1px solid var(--line);padding:1.4rem 0}a{color:var(--t);text-underline-offset:4px}h1,h2{font:normal clamp(2.6rem,5.7vw,5.5rem)/1.07 Georgia,serif;letter-spacing:-.035em;margin:3rem 0 1rem}h2{font-size:clamp(1.8rem,3vw,3.1rem)}p,ol{max-width:74ch}.intro{font:1.34rem/1.5 Georgia,serif}.scroll{overflow:auto}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:.95rem}th,td{text-align:end;padding:.74rem;border-bottom:1px solid var(--line);white-space:nowrap}th:first-child,td:first-child{text-align:start;position:sticky;left:0;background:#f8f6ef}thead th{color:var(--t);border-bottom:2px solid var(--t)}caption{text-align:left;margin-top:1.4rem;font-size:1.25rem;font-weight:600}summary{cursor:pointer;font-size:1.05rem;padding:1rem 0;color:var(--t);font-weight:600}details{border-top:1px solid var(--line);overflow-wrap:anywhere}details p{font-size:.94rem}.stage{color:var(--t);font-size:.85rem;letter-spacing:.06em;text-transform:uppercase}li{margin:.5rem 0}a:focus-visible,summary:focus-visible,div:focus-visible{outline:3px solid #ac5a19;outline-offset:2px}@media(max-width:700px){th,td{padding:.65rem .4rem}header{font-size:.9rem}}@media(prefers-color-scheme:dark){body,th:first-child,td:first-child{background:#14292b;color:#f8f6ef;--t:#80d5c7;--line:#476565}}@media print{body{padding:0}table{font-size:8pt}th,td{padding:3pt}details{break-inside:avoid}}
</style>
<header><a href="/">← Compare</a><a href="/comparisons/">Comparisons</a><a href="/what-if/">What if?</a><a href="/api/">API</a><a href="audit.json" download>Download audit data</a></header>
<main><h1>Collection coverage</h1>
<p class="intro">Which comparisons can the records support? A gap tells you what the museum has yet to catalogue. It says nothing about whether a practice, place or event exists.</p>
<p>These tables cover the source collections. The comparison workspace uses a smaller selection and can also draw on separately cited research. Open a museum below for its revision and suggested next steps.</p>"""
for group,caption in [(True,'Faith collections'),(False,'Country collections')]:
 out+=f'<div class="scroll" tabindex="0" role="region" aria-label="{caption}"><table><caption>{caption}</caption><thead><tr>'+''.join('<th scope="col">'+h+'</th>' for h in ['Museum','Readiness','Records','Named','Wikidata','Dated','Events','Places'])+'</tr></thead><tbody>'
 for r in rows:
    name=r['museum']
    if (name in faith)!=group:continue
    c=r['counts']
    n=c['records']
    fmt=lambda key: f"{c[key]*100//n}%" if n else '—'
    out+=f'<tr><th scope="row"><a href="#{name}">{name.title()}</a></th><td>'+('1 · Named' if r['level'] else 'ID needed')+f'</td><td>{n:,}</td><td>{c["named"]:,}</td><td>{fmt("wikidata")}</td><td>{fmt("dates")}</td><td>{c["event"]:,}</td><td>{c["place"]:,}</td></tr>'
 out+='</tbody></table></div>'
out+="""<p>Wikidata and date percentages use all eligible records in that museum, rounded down. A zero counts entries in this snapshot only. Scroll horizontally for more columns on a phone.</p>
<h2>What each level unlocks</h2>
<ol><li><strong>Named.</strong> At least one sourced record has a local identifier and a Wikidata or islam.museum identifier. Matching records still need review.</li>
<li><strong>Placed.</strong> Maps and timelines need calendars, precision, location certainty and links to the relevant states and periods.</li>
<li><strong>Answered.</strong> To compare claims, each answer needs a question, a named perspective, a type of evidence and a source.</li>
<li><strong>Connected.</strong> To follow a route or test a historical dependency, we need attributed links and evidence for each step.</li></ol>
<p>The checker measures the first level. The three further levels await review. “ID needed” means the checker found no qualifying link, even if the museum has many local identifiers.</p>
<h2>Museum notes</h2>
<p>These local proposals are for each museum’s editorial team. They have not been sent or approved. The place examples come first by incoming links, a guide to where a correction might help several records.</p>"""
for r in rows:
 name=r['museum']
 c=r['counts']
 pin=r['commit']
 out+=f'<details id="{name}"><summary>{name.title()} · {c["records"]:,} records</summary><p class="stage">Proposed work for the {name.title()} team</p><ol>'+''.join('<li>'+a+'</li>' for a in tasks[name])+'</ol>'
 out+=f'<p>{c["dates"]:,} records have dates. Of these, {c["explicit"]:,} give an explicit calendar and precision. {c["geo"]:,} records have coordinates, of which {c["geoPrecision"]:,} include precision. The collection lists {c["route"]:,} route records and {c["caused"]:,} forward cause links, with source fields on {c["causedSourced"]:,} of those links.</p>'
 if r['examples']:
    out+='<p>Place records to check</p><ul>'
    for e in r['examples']:
        out+=f'<li><code>{escape(e["id"])}</code> · {e["links"]:,} incoming links · Check {escape(" and ".join(e["needs"]))}</li>'
    out+='</ul>'
 out+=f'<p>Source revision <a href="https://github.com/amado2k5/{name}-museum/tree/{pin}/data"><code>{pin[:12]}</code></a></p></details>'
out+='''<h2>How we counted</h2><p>We read JSON Lines and YAML records in the pinned data folders. We excluded metadata, sources, media, holders, imports and atlas folders. An islam.museum record carries its own identifier. An entry counts as dated if it has a start, end, birth, death or date field. Only forward <code>caused</code> links count here. The presence of a citation field does not establish that a claim is true.</p><p>AI agents prepared this audit. It has not had human review.</p><p><a href="README.md">Reproduction notes</a> · <a href="contract.schema.json">Readiness schema</a> · <a href="https://github.com/amado2k5/compare-museums/blob/main/coverage/audit.py" download>Download checker</a></p></main><script>function reveal(){const d=document.getElementById(location.hash.slice(1));if(d instanceof HTMLDetailsElement)d.open=true}addEventListener("hashchange",reveal);reveal()</script></html>'''
Path('index.html').write_text(out)
