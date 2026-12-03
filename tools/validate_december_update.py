#!/usr/bin/env python3
"""Read-only validation. Run from any directory; Python stdlib plus Node."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
import json,csv,hashlib,subprocess,collections
R=Path(__file__).resolve().parents[1]
def load(p):return json.loads((R/p).read_text())
def sha(p):return hashlib.sha256((R/p).read_bytes()).hexdigest()
def main():
 c={};issues=[];t=load('data/trends.json');r=load('data/recovery.json');b=load('audit/2026-12-02/baseline_trends.json');m=load('audit/2026-12-02/baseline_file_manifest.json')
 allowed={'app.js','styles.css','index.html','november-2026-synthesis.html','README.md','release.json','sitemap.xml','data/trends.json','data/trends.csv','data/recovery.json','tools/validate_november_update.py','PACKAGE_SHA256.json'}
 c['all_original_repository_files_present']=all((R/p).is_file() for p in m)
 c['all_other_original_files_byte_identical']=all(sha(p)==d['sha256'] for p,d in m.items() if p not in allowed)
 c['ledger_json_byte_identical']=sha('data/evidence.json')==m['data/evidence.json']['sha256']
 c['ledger_csv_byte_identical']=sha('data/evidence.csv')==m['data/evidence.csv']['sha256']
 e=load('data/evidence.json');c['96_unique_observations']=len(e)==len({x['id'] for x in e})==96
 c['ledger_csv_matches_json']=list(csv.DictReader((R/'data/evidence.csv').open()))==e
 pdf='downloads/first-rung-quarterly-november-2026.pdf'
 c['quarterly_pdf_byte_identical']=sha(pdf)==m[pdf]['sha256'] and (R/pdf).read_bytes().startswith(b'%PDF-')
 for path in ['trends.json','trends.csv','recovery.json']:
  c['original_'+path+'_archived']=sha('audit/2026-12-02/baseline_'+path)==m['data/'+path]['sha256']
 c['original_uk_observations_retained']=t['ukVacancies']['vintages'][0]['points']==b['ukVacancies']['points']
 c['original_fed_observations_retained']=t['fedGraduates']['vintages'][0]['series']==b['fedGraduates']['series']
 c['original_recovery_preserved']=r['historical_snapshot']==load('audit/2026-12-02/baseline_recovery.json')
 c['stanford_not_spliced']=[(p['label'],p['value']) for p in t['stanfordGap']['points']]==[(p['label'],p['value']) for p in b['stanfordGap']['points']]
 c['measure_ids_distinct']=len({t[k]['measure_id'] for k in ['ukVacancies','fedGraduates','stanfordGap','adpYoungEmployment']})==4
 c['ons_primary_table_matches']=t['ukVacancies']['points']==load('audit/2026-12-02/ons_ap2y_selected_extract.json')['points']
 u=t['ukVacancies'];c['ons_latest_and_yoy']=u['latest']==u['points'][-1]['value']==690 and u['latest_label']=='Aug–Oct 2026' and u['yoy']==-5.0
 c['ons_same_vintage_line']=all(p['source_date']=='2026-11-17' for p in u['points'])
 c['ons_discrepancy_explicit']=u['reported_comparisons']['quarterly_change_thousands']==-22 and u['chart_comparisons']['quarterly_change_thousands']==-21 and 'discrepancy' in u['revision_note']
 c['ons_initial_releases_preserved']=[p['value'] for p in u['release_observations']]==[702,691,690]
 fed=t['fedGraduates'];fc=True
 for s,filename in zip(fed['series'],['college-labor-unemployment-data.csv','college-labor-underemployment-data.csv']):
  source={v['Date']:float(v['Recent graduates']) for v in csv.DictReader((R/'audit/2026-12-02'/filename).open())}
  for p,month in zip(s['points'],[3,6,9]):fc &= p['raw_value']==source[f'{month}/1/2026'] and p['value']==round(source[f'{month}/1/2026'],1)
 c['fed_matches_downloaded_quarter_end_rows']=bool(fc)
 c['fed_release_date_verified']=load('audit/2026-12-02/college-labor-chart-meta.json')['date']=='November 2, 2026' and fed['source_date']=='2026-11-02'
 adp=t['adpYoungEmployment'];c['adp_primary_release_values']=[[p['value'] for p in s['points']] for s in adp['series']]==[[-3,-4.4,-3.7,-4.2],[0,-2,.2,-1.3]]
 c['adp_growth_gap_arithmetic']=round(adp['series'][0]['points'][-1]['value']-adp['series'][1]['points'][-1]['value'],1)==-2.9
 rows=list(csv.DictReader((R/'data/trends.csv').open()));expected=[]
 def add(d,s,vintage,date=None):
  for p in s['points']:expected.append((d['id'],s['name'],p['label'],float(p['value']),vintage,p.get('source_date',date or d['source_date'])))
 for k in ['ukVacancies','fedGraduates','stanfordGap','adpYoungEmployment']:
  d=t[k]
  for s in d.get('series',[{'name':d['title'],'points':d.get('points',[])}]):add(d,s,'as-released' if k=='adpYoungEmployment' else 'historical-research' if k=='stanfordGap' else 'current')
  for v in d.get('vintages',[]):
   for s in v.get('series',[{'name':d['title'],'points':v.get('points',[])}]):add(d,s,v['id'],v['source_date'])
 for p in u['release_observations']:add(u,{'name':u['title'],'points':[p]},'historical-release')
 actual=[(p['series_id'],p['series'],p['period'],float(p['value']),p['vintage'],p['source_date']) for p in rows]
 c['all_52_csv_rows_match_json_vintages']=len(rows)==52 and collections.Counter(actual)==collections.Counter(expected)
 c['csv_urls_and_measure_ids_present']=all(p['url'].startswith('https://') and p['measure_id'] and p['source_date'] for p in rows)
 c['no_future_dates']=all((p['source_date']<='2026-12-02') if '-Q' not in p['source_date'] else (p['vintage']=='august-2026-inherited' and p['source_date']=='2026-Q2') for p in rows)
 c['recovery_current_cards_dated']=all(x.get('observation_period') and x.get('source_date') and x.get('caveat') for x in r['broad_market']+r['first_rung'])
 c['recovery_keeps_counter_evidence']=any(x['label']=='ISE graduate recruitment' for x in r['first_rung']) and any(x['label']=='Indeed overall postings' for x in r['broad_market'])
 class Parser(HTMLParser):
  def __init__(self):super().__init__();self.refs=[];self.ids=[]
  def handle_starttag(self,tag,attrs):
   a=dict(attrs)
   if 'id' in a:self.ids.append(a['id'])
   self.refs += [a[k] for k in ['href','src'] if k in a]
 for file in ['index.html','november-2026-synthesis.html']:
  p=Parser();p.feed((R/file).read_text());
  if len(p.ids)!=len(set(p.ids)):issues.append(file+': duplicate IDs')
  for ref in p.refs:
   v=urlsplit(ref)
   if v.scheme or v.netloc:continue
   target=(R/unquote(v.path)) if v.path else R/file
   if not target.is_file():issues.append(file+': missing '+ref)
   if not v.path and v.fragment and v.fragment not in p.ids:issues.append(file+': missing anchor '+ref)
 c['all_internal_html_links_resolve']=not issues
 js=subprocess.run(['node','--check',str(R/'app.js')],capture_output=True,text=True);c['javascript_syntax']=js.returncode==0
 inherited=subprocess.run(['python3',str(R/'tools/validate_november_update.py')],capture_output=True,text=True);c['inherited_ledger_contract']=inherited.returncode==0
 if inherited.returncode:issues.append(inherited.stdout+inherited.stderr)
 result={'status':'pass' if all(c.values()) else 'fail','checked_on':'2026-12-02','checks':c,'check_count':len(c),'evidence_count':len(e),'trend_csv_rows':len(rows),'issues':issues,'limits':['ONS table/bulletin comparator discrepancy is disclosed, not reconciled by assumption.','No independent replication of proprietary payroll, posting or survey microdata.','Historical ledger and quarterly PDF retained; neither re-audited nor rewritten.']}
 print(json.dumps(result,indent=2));return 0 if all(c.values()) else 1
if __name__=='__main__':raise SystemExit(main())
