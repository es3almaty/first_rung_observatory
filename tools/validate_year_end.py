"""Validate the 31 December edition using only Python's standard library and Node.js."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
from collections import Counter
import csv, hashlib, json, re, subprocess, sys, xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1]
audit = 'audit/2026-12-30/baseline_'
report = 'YEAR_END_VALIDATION.json'
manifest = 'PACKAGE_SHA256.json'
if not __debug__:
    raise SystemExit('Enable assertions for validation.')
save = sys.argv[1:] == ['--record']
assert save or not sys.argv[1:], 'Unexpected argument'

def read(name):
    return (root / name).read_text(encoding='utf-8-sig')

def doc(name):
    return json.loads(read(name))

def rows(name):
    with (root / name).open(encoding='utf-8-sig', newline='') as fh:
        return list(csv.DictReader(fh))

def digest(name):
    return hashlib.sha256((root / name).read_bytes()).hexdigest()

def record(name, obj):
    (root / name).write_text(json.dumps(obj, indent=2, ensure_ascii=False) + '\n', encoding='utf8')

def valid(url):
    parsed = urlsplit(url)
    return parsed.scheme in ('https','http') and parsed.netloc and not re.search(r'\s',url)

def same_csv(name, items):
    assert rows(name) == [{k: str(x) if x is not None else '' for k,x in item.items()} for item in items], name

release = doc('release.json')
base = doc(audit+'evidence.json')
data = doc('data/evidence.json')
new = doc('data/december_2026_additions.json')
metadata = doc('data/december_2026_metadata.json')
ids = {i['id'] for i in data}
assert len(base)==96 and len(new)==35 and base+new==data
assert len(data)==len(ids)==release['expected_observation_count']==131
assert len({x['source'] for x in data})==release['expected_source_count']==95
assert data[-1]['id']=='FR-2026-12-30-01' and data[-1]['tier']=='Tier 3'
assert data[-1]['signal']=='context' and data[-1]['ai_specific']=='No'
assert not metadata[-1]['independent_replication']
same_csv('data/evidence.csv',data)
same_csv(audit+'evidence.csv',base)
same_csv('data/december_2026_additions.csv',new)
schema = doc('data/evidence.schema.json')['items']
for r in data:
    assert set(r) == set(schema['required']) and valid(r['url']), r['id']
    for k, v in r.items():
        spec = schema['properties'][k]
        assert isinstance(v,str) and len(v.strip()) >= spec['minLength'] and v in spec.get('enum',[v]),(r['id'],k)
assert len(metadata) == len(new)
for r,m in zip(new,metadata):
    assert r['id'] == m['id'] and r['date']==m['publication_date'] <= release['ledger_cutoff']
    assert r['url']==m['source_urls'][0] and all(map(valid,m['source_urls']))
    assert set(m['related_existing_ids'])<=ids
    assert all(m[k] for k in ('population','source_locator','observation_period','evidence_kind','verification_level'))
assert sum(m['publication_date'].startswith('2026-12') for m in metadata)==25
assert len({m['study_family'] for m in metadata})==27
decisions = rows('DECEMBER_2026_RECONCILIATION.csv')
review = doc('data/december_review.json')
assert [r['id'] for r in decisions if r['decision']=='added']==[r['id'] for r in new]
assert [r['id'] for r in decisions if r['decision']!='added']==[r['id'] for r in review]
assert len(decisions)==40 and len(review)==5
prior = doc(audit+manifest)
for name in ['release.json','data/evidence.csv','data/evidence.json','data/trends.json','data/trends.csv',
             'data/recovery.json','data/trend_revisions.csv','STATISTICAL_UPDATE_SOURCES.json']:
    assert digest(audit+Path(name).name)==prior[name],name
pdf = release['quarterly_pdf']
assert digest(pdf)==prior[pdf]=='8e82b5876218de9951ac2ca0c032ccf82918a95807922e50db332beaa844b370'
assert hashlib.sha256(re.sub('<!--languages-->.*?<!--/languages-->','',read('november-2026-synthesis.html'),flags=re.S).encode('utf-8')).hexdigest()==prior['november-2026-synthesis.html']
comp = doc('data/comparisons.json')
uk = comp['england']
same_csv('data/england_apprenticeships.csv',uk)
assert len(uk)==9 and len({i['academic_year'] for i in uk})==9
for y in uk:
    assert y['under_25']==y['under_19']+y['age_19_24']
    assert abs(y['under_25']+y['age_25_plus']-y['all_ages'])<=10
def delta(j, k):
    return uk[-1][k]-uk[j][k]
assert [delta(-2,k) for k in ('under_19','age_19_24','under_25','age_25_plus','all_ages')]==[-4380,3090,-1290,26210,24920]
assert (delta(0,'under_25'),delta(0,'all_ages'))==(-49340,2660)
assert uk[4]['academic_year']=='2021/22' and uk[0]['under_25']-uk[4]['under_25']==36430
assert '36,430' in read('december-2026-synthesis.html')
assert round(delta(0,'under_25')/uk[0]['under_25']*100,1)==-22.4
assert round(delta(-2,'all_ages')/uk[-2]['all_ages']*100,1)==7.0
matrix = comp['oecd']
same_csv('data/oecd_age_gaps.csv',matrix)
gaps = {(x['area'],x['period']):x['gap_pp'] for x in matrix}
areas = {x['area'] for x in matrix}
assert len(gaps)==len(matrix)==210 and len(areas)==42
assert len({x['area'] for x in matrix if x['group']=='Country'})==38
for r in matrix:
    a,b = r['youth_rate_pct'],r['rate_25plus_pct']
    assert r['gap_pp']==(None if a is None or b is None else round(a-b,1))
    assert (r['area']=='Israel') == (not r['seasonally_adjusted'])
assert gaps['OECD','Oct']==7.2 and gaps['OECD','Sep']==7.4
eligible={x['area'] for x in matrix if x['group']=='Country' and x['seasonally_adjusted']}
pairs = {}
for a,b in [('Q2','Q3'),('Aug','Oct'),('Sep','Oct')]:
    co=Counter()
    for name in eligible:
        u,v=gaps[name,a],gaps[name,b]
        if None not in (u,v):
            co['wider' if v>u else 'narrower' if v<u else 'unchanged']+=1
    pairs[a+' to '+b]={k: co[k] for k in ('wider','narrower','unchanged') if k in co}
assert pairs['Q2 to Q3']==dict(wider=19,narrower=14,unchanged=2)
assert pairs['Sep to Oct']==dict(wider=12,narrower=13,unchanged=3)

t = doc('data/trends.json')
tc = rows('data/trends.csv')
assert len(tc)==72 and t['_meta']['ledger_observations']==len(data)
vac=t['ukVacancies']
assert vac['points'][-1]['value']==vac['latest']==704 and vac['yoy']==-3.7
assert vac['points'][-4]['value']==707 and vac['points'][-13]['value']==732
for series in [vac]+vac['vintages']:
    key='current' if series is vac else series['id']
    assert [(x['period'],int(x['value'])) for x in tc if x['series_id']==vac['id'] and x['vintage']==key]==[(p['label'],p['value']) for p in series['points']]
for field in ('adpYoungEmployment','fedGraduates'):
    for series in t[field]['series']:
        assert [(x['period'],float(x['value'])) for x in tc if x['series_id']==t[field]['id'] and x['series']==series['name'] and x['vintage'] in ('current','as-released')]==[(p['label'],p['value']) for p in series['points']],field
for s,point in zip(t['adpYoungEmployment']['series'],[-4.2,-1.3]):
    assert [x['value'] for x in s['points'][-2:]]==[point,point]
    assert len({x['url'] for x in s['points'][-2:]})==2 and len(s['points'])==5
rev=rows('data/trend_revisions.csv')
assert any(x['previous_value']=='11.5' and x['current_value']=='11.6' for x in rev)
assert any(x['previous_value']=='690' and x['current_value']=='695' for x in rev)
rec=doc('data/recovery.json')
reg=doc('STATISTICAL_UPDATE_SOURCES.json')['sources']
for x in rec['broad_market']+rec['first_rung']:
    assert any(s['url']==x['url'] and s['release_date']==x['source_date'] for s in reg)
assert rec['historical_snapshot']==doc(audit+'recovery.json')['historical_snapshot']

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids=set()
        self.links=[]
        self.entries=[]
        html=read(path)
        assert '[[' not in html and '@@' not in html
        self.feed(html)
        self.close()
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if 'id' in attrs:
            assert attrs['id'] not in self.ids,attrs['id']
            self.ids.add(attrs['id'])
        if 'data-entry' in attrs:
            self.entries.append(attrs['data-entry'])
        for k in ('href','src'):
            if attrs.get(k):
                self.links.append(urlsplit(attrs[k]))
pages={p.name:Page(p.name) for p in root.glob('*.html')}
js=read('app.js')
for name,p in pages.items():
    assert set(p.entries)<=ids
    for link in p.links:
        if link.netloc or link.scheme:
            continue
        dest=link.path or name
        if dest.endswith('/'): dest+='index.html'
        if dest==report and save:
            continue
        assert (root/dest).is_file(),(dest,name)
        if link.fragment and dest in pages:
            assert link.fragment in pages[dest].ids or (link.fragment=='december-ledger' and '#december-ledger' in js),(dest,link.fragment)
roles=re.findall(r"'([\w-]+)':",js.split('const roles={')[1].split('};')[0])
assert len(roles)==3 and set(roles)<=ids
assert set(re.findall(r"\$\('#([\w-]+)'\)",js))<=pages['index.html'].ids
assert len(ET.parse(root/'sitemap.xml').getroot())==6
subprocess.run(['node','--check',str(root/'app.js')],check=True)
result=dict(release=release['release'],status='passed',observations=len(data),prior_preserved=len(base),
            added=len(new),source_labels=95,december_publications_or_versions=25,earlier_additions=10,
            related_or_excluded_reviews=len(review),metadata_groups=27,
            country_periods=len(matrix),country_moves=pairs,apprenticeship_years=len(uk),
            annual_change_under25=delta(-2,'under_25'),annual_change_all=delta(-2,'all_ages'),
            trend_rows=len(tc),revision_rows=len(rev),attribution_ids=roles,
            local_references='passed',ledger_csv_json='equal',javascript_syntax='passed',
            ledger_sha256=digest('data/evidence.json'),november_pdf_sha256=digest(pdf),
            scope='Local files and calculations. No source microdata replication, remote link testing or deployment test in this script.')
if save:
    record(report,result)
    files=sorted(p for p in root.rglob('*') if p.is_file() and not any(k.startswith('.') or k=='__pycache__' for k in p.relative_to(root).parts) and p!=root/manifest)
    record(manifest,{str(p.relative_to(root).as_posix()):digest(p) for p in files})
assert doc(report)==result
for path,expected in doc(manifest).items():
    assert digest(path)==expected,path
print('Passed.',len(data),'observations.',len(doc(manifest)),'file checksums.',pairs)
