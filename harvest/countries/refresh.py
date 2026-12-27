"""Update WDI rows only. Run from the repository root. Review the diff before publishing."""
from pathlib import Path
import csv, json, math, subprocess, sys

here = Path(__file__).resolve().parent
target = here / "indicators.json"
countries = dict(zip("DZA EGY IDN IRQ MAR PAK SDN SYR TUR YEM".split(),
                     "Algeria Egypt Indonesia Iraq Morocco Pakistan Sudan Syria Turkey Yemen".split(), strict=True))
units = {
    'SP.POP.TOTL':'people','SP.POP.GROW':'%','EN.POP.DNST':'people/km²',
    'SP.DYN.CBRT.IN':'births per 1,000','SP.DYN.CDRT.IN':'deaths per 1,000',
    'SM.POP.NETM':'net migrants','SP.POP.DPND':'per 100 working-age residents',
    'SP.URB.GROW':'%','SP.RUR.TOTL':'people','SP.RUR.TOTL.ZG':'%',
    'AG.LND.TOTL.K2':'km²','AG.LND.ARBL.HA.PC':'ha per person',
    'AG.LND.PRCP.MM':'mm per year','ER.H2O.INTR.PC':'m³ per person',
    'EN.BIR.THRD.NO':'species','EN.MAM.THRD.NO':'species',
    'AG.PRD.CREL.MT':'metric tons','AG.YLD.CREL.KG':'kg/ha','AG.CON.FERT.ZS':'kg/ha',
    'ER.FSH.AQUA.MT':'metric tons','ER.FSH.CAPT.MT':'metric tons',
    'SP.DYN.LE00.IN':'years','SP.DYN.TFRT.IN':'births per woman',
    'SP.DYN.IMRT.IN':'per 1,000 live births','SH.DYN.MORT':'per 1,000 live births',
    'SH.STA.MMRT':'per 100,000 live births','SH.IMM.MEAS':'%','SH.TBS.INCD':'per 100,000',
    'EN.ATM.PM25.MC.M3':'µg/m³','EG.USE.ELEC.KH.PC':'kWh per person',
    'EG.USE.PCAP.KG.OE':'kg oil equivalent per person',
    'IT.CEL.SETS.P2':'per 100 people','IT.MLT.MAIN.P2':'per 100 people',
    'IT.NET.BBND.P2':'per 100 people','IS.AIR.PSGR':'passengers',
    'SL.TLF.TOTL.IN':'people','SE.PRM.DURS':'years','SE.SEC.DURS':'years',
    'NY.GDP.MKTP.CD':'current US$','NY.GDP.PCAP.CD':'current US$ per person','NY.GDP.MKTP.KD.ZG':'%'
}

def build(code, theme, topic, question):
    url = 'https://api.worldbank.org/v2/country/'+';'.join(countries)+'/indicator/'+code+'?format=json&per_page=1000&source=2'
    raw = (Path(sys.argv[1])/code).read_bytes() if len(sys.argv)>1 else subprocess.check_output(
        ['curl','--fail','--silent','--show-error','--max-time','45','--retry','3',url])
    meta, observations = json.loads(raw)
    assert meta['pages']==1 and str(meta['sourceid'])=='2'
    years = {}
    for item in observations:
        assert item['indicator']['id']==code
        iso, value = item['countryiso3code'],item['value']
        if value is None:
            continue
        assert iso in countries and math.isfinite(value)
        annual = years.setdefault(int(item['date']),{})
        assert iso not in annual
        annual[iso] = value
    year = max(y for y,entries in years.items() if entries.keys()==countries.keys())
    unit = units.get(code, '%' if code.endswith('.ZS') else None)
    assert unit and year>=2015, code
    answers = {}
    for iso,name in countries.items():
        val = years[year][iso]
        precision = 4 if 0<abs(val)<0.1 else 2
        display = f'{val:,.{precision}f}'.rstrip('0').rstrip('.')
        if val and float(display.replace(',',''))==0:
            display = f'{val:.3g}'
        answers[name] = dict(
            text=f'{display} {unit} · {year}', value=val, unit=unit, year=year,
            source='World Bank · World Development Indicators',
            loc=f"{code} · {iso} · {year} · {observations[0]['indicator']['value']}",
            url=f'https://api.worldbank.org/v2/country/{iso}/indicator/{code}?date={year}&format=json&source=2',
            references=[f"Dataset update {meta['lastupdated']}", "Values may be estimates. Display values are rounded."],
            credits=[dict(credit='World Bank and contributing providers',terms='See indicator metadata and source terms')])
    return dict(section=theme,topic=topic,question=question,indicator=code,answers=answers)

rows=[build(*r) for r in csv.reader((here/'indicators.tsv').read_text().splitlines(),delimiter='\t')]
assert len(rows)==len(set(r['indicator'] for r in rows))
target.write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
