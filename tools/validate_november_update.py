#!/usr/bin/env python3
"""Read-only validation of the November 30 prepared update. No network or writes."""
from pathlib import Path
import json,csv,hashlib,collections,re
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
ROOT=Path(__file__).resolve().parents[1]
def read(p): return json.loads((ROOT/p).read_text())
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 records=read('data/evidence.json'); additions=read('data/november_2026_additions.json'); metadata=read('data/november_2026_metadata.json'); baseline=read('audit/2026-11-30/baseline_evidence.json'); source=read('NOVEMBER_2026_CONSOLIDATED_SOURCE_MANIFEST.json'); release=read('release.json'); schema=read('data/evidence.schema.json')
 checks={}
 fields=list(baseline[0]); ids=[r['id'] for r in records]; newids=[r['id'] for r in additions]
 checks['counts_76_plus_20_equal_96']=len(baseline)==76 and len(additions)==20 and len(records)==96
 checks['preserved_all_fields_and_order']=records[:76]==baseline
 original=(ROOT/'audit/2026-11-30/baseline_evidence.json').read_text(); prefix=original[:original.rfind(']')].rstrip()
 checks['preserved_original_json_record_serialization']=(ROOT/'data/evidence.json').read_text().startswith(prefix+',')
 checks['additions_exactly_match_tail']=records[76:]==additions
 checks['unique_ids']=len(ids)==len(set(ids)) and not(set(newids)&{x['id'] for x in baseline})
 checks['legacy_schema_fields_strings']=all(list(r)==fields and all(isinstance(v,str) and v for v in r.values()) for r in records)
 checks['valid_enums']=all(r['signal'] in ['ai-signal','strain','mixed','context','recovery','mechanism'] and r['tier'] in ['Tier 1','Tier 2','Tier 3'] and r['ai_specific'] in ['Yes','No','Mixed'] for r in records)
 checks['source_urls_https']=all(urlsplit(r['url']).scheme=='https' and urlsplit(r['url']).netloc for r in records)
 checks['new_ids_slug_format']=all(re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',id) for id in newids)
 with (ROOT/'data/evidence.csv').open(newline='') as f: csv_rows=list(csv.DictReader(f))
 with (ROOT/'data/november_2026_additions.csv').open(newline='') as f: delta_csv=list(csv.DictReader(f))
 checks['csv_exact_json_round_trip']=csv_rows==records and delta_csv==additions
 checks['csv_original_records_preserved']=csv_rows[:76]==baseline
 checks['metadata_exact_linkage']=len(metadata)==20 and {m['id'] for m in metadata}==set(newids)
 checks['metadata_required_fields']=all(all(m.get(k) for k in ['evidence_kind','study_family','publication_date','observation_period','source_urls','source_locator','verification_level','verified_on']) for m in metadata)
 checks['metadata_related_ids_exist']=all(set(m['related_existing_ids']).issubset(set(ids[:76])) for m in metadata)
 checks['17_new_source_families']=len(set(m['study_family'] for m in metadata))==17 and len(source['sources'])==17
 checks['seven_november_thirteen_earlier']=sum(m['accession_class']=='November publication' for m in metadata)==7
 checks['source_manifest_links_all_additions']=set(x for s in source['sources'] for x in s['observation_ids'])==set(newids)
 with (ROOT/'NOVEMBER_2026_CONSOLIDATED_RECONCILIATION.csv').open(newline='') as f: recon=list(csv.DictReader(f))
 checks['24_compact_references_reconciled']=len(recon)==24 and sum(r['decision']=='Add' for r in recon)==17 and sum(r['decision']=='Retain existing; do not add' for r in recon)==4
 checks['release_count_correct']=release['expected_observation_count']==len(records) and release['expected_source_count']==len(records)
 checks['no_duplicate_new_headlines']=len(set(r['headline'] for r in records))==len(records)
 # Repeated publication URLs are intentional only for different measures in one named family.
 dupes=collections.defaultdict(list)
 for r in additions: dupes[r['url']].append(r['id'])
 family_by_id={m['id']:m['study_family'] for m in metadata}
 checks['repeated_new_urls_share_family']=all(len({family_by_id[i] for i in v})==1 for v in dupes.values())
 baseline_files=read('audit/2026-11-30/baseline_file_manifest.json')
 changed_expected={'data/evidence.json','data/evidence.csv','index.html','README.md','release.json'}
 # December statistical refresh: historical snapshots checked by the current validator.
 if release.get('release')=='2026-12-02-statistical-update':
  changed_expected.update({'app.js','styles.css','data/trends.json','data/trends.csv','data/recovery.json','sitemap.xml','november-2026-synthesis.html','tools/validate_november_update.py','PACKAGE_SHA256.json'})
 unexpected=[]
 for path,info in baseline_files.items():
  if path not in changed_expected and sha(ROOT/path)!=info['sha256']:unexpected.append(path)
 checks['unchanged_baseline_files_hash_match']=not unexpected
 checks['baseline_snapshots_match_git_source_hashes']=sha(ROOT/'audit/2026-11-30/baseline_evidence.json')==baseline_files['data/evidence.json']['sha256'] and sha(ROOT/'audit/2026-11-30/baseline_evidence.csv')==baseline_files['data/evidence.csv']['sha256']
 class Links(HTMLParser):
  def __init__(self):super().__init__();self.refs=[];self.ids=[]
  def handle_starttag(self,tag,attrs):
   a=dict(attrs)
   if 'id' in a:self.ids.append(a['id'])
   for k in ['href','src']:
    if k in a:self.refs.append(a[k])
 issues=[]
 for filename in ['index.html','november-2026-synthesis.html']:
  p=Links();p.feed((ROOT/filename).read_text())
  if len(p.ids)!=len(set(p.ids)):issues.append(filename+': duplicate element IDs')
  for ref in p.refs:
   u=urlsplit(ref)
   if u.scheme or u.netloc:continue
   if not u.path and u.fragment and u.fragment not in p.ids:issues.append(filename+': '+ref)
   elif u.path and not (ROOT/unquote(u.path)).exists():issues.append(filename+': missing '+ref)
 checks['internal_html_targets_exist']=not issues
 try:
  import jsonschema
  jsonschema.Draft202012Validator.check_schema(schema);jsonschema.validate(records,schema);jsonschema.validate(additions,schema)
  checks['json_schema_validation']=True
  schema_engine='jsonschema Draft 2020-12'
 except ImportError:
  schema_engine='Built-in contract checks; optional jsonschema package unavailable'
 result={'status':'pass' if all(checks.values()) else 'fail','checks':checks,'baseline_count':len(baseline),'added_count':len(additions),'total_count':len(records),'schema_engine':schema_engine,'unexpected_file_changes':unexpected,'internal_link_issues':issues,'source_verification_limit':'Documented primary-source checks, not replication; inherited entries were preserved.'}
 print(json.dumps(result,ensure_ascii=False,indent=2))
 if not all(checks.values()):raise SystemExit(1)
if __name__=='__main__':main()
