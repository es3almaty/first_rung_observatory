"""Run with Python 3.10+ and Node from any directory. No network or third-party libraries."""
from pathlib import Path
import hashlib, json, posixpath, re, subprocess
from html.parser import HTMLParser
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

if not __debug__:
    raise SystemExit('Run without -O so that all tests execute.')
root = Path(__file__).resolve().parents[1]

def read(path):
    return (root/path).read_text(encoding='utf8')

def load(path):
    return json.loads(read(path))

def target(page, raw):
    part = urlsplit(raw)
    if part.scheme or part.netloc:
        return None
    local = posixpath.normpath(posixpath.join(posixpath.dirname(page),part.path)) if part.path else page
    if local.startswith('/'):
        local = local[1:]
    if (root/local).is_dir():
        local = posixpath.normpath(posixpath.join(local,'index.html'))
    assert (root/local).is_relative_to(root) and '..' not in Path(local).parts
    return local

class SitePage(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.name = page
        self.lang = 'ru' if page.startswith('ru/') else 'en'
        self.ids, self.folders, self.entries = set(), {}, []
        self.links, self.external, self.switches, self.downloads = [], [], [], set()
        self.article = False
        self.headings, self.mast = 0, False
        self.anchor = None
        html = read(page)
        assert '�' not in html and not re.search(r'\[\d+\||@@|\[\[',html)
        self.feed(html)
        self.close()
        assert self.mast and self.headings==1
        assert set(self.folders)=={'ru','en','x-default'}
        assert self.folders['en']==self.folders['x-default']
        assert len(self.switches)==1
    def handle_starttag(self,tag,attrs):
        a = dict(attrs)
        if tag=='html':
            self.mast=True
            assert a.get('lang')==self.lang
        if tag=='h1':
            self.headings+=1
        if 'id' in a:
            assert a['id'] not in self.ids, (self.name,a['id'])
            self.ids.add(a['id'])
        if 'data-entry' in a:
            self.entries.append(a['data-entry'])
        if tag=='link' and a.get('rel')=='alternate':
            self.folders[a['hreflang']]=a['href']
        if 'language-switch' in a.get('class','').split():
            self.switches.append(target(self.name,a['href']))
            assert a['hreflang']!=self.lang
        for k in ['src','href']:
            if not a.get(k): continue
            link=a[k]
            dest=target(self.name,link)
            if dest is None:
                if tag=='a':
                    self.external.append(link)
                continue
            self.links.append((dest,urlsplit(link).fragment))
            if tag=='a' and not dest.endswith('.html'):
                self.downloads.add(dest)
                self.anchor=''
    def handle_data(self,txt):
        if self.anchor is not None: self.anchor+=txt
    def handle_endtag(self,tag):
        if tag=='a' and self.anchor is not None:
            if self.lang=='ru': assert 'EN' in self.anchor,self.anchor
            self.anchor=None

evidence=load('data/evidence.json')
metadata=load('data/december_2026_metadata.json')
extra=load('ru/content.json')
ids={r['id'] for r in evidence}
recent={r['id'] for r in metadata}
assert set(extra['records'])==ids and len(ids)==131
assert set(extra['geography'])=={r['geography'] for r in evidence}
assert set(extra['streams'])=={r['stream'] for r in evidence}
assert set(extra['countries'])=={r['area'] for r in load('data/comparisons.json')['oecd']}
assert len(recent)==35 and recent=={k for k,v in extra['records'].items() if 'period' in v}
for k,v in extra['records'].items():
    expected={'headline','detail','metric','caveat'}
    if k in recent:
        expected|={'period','population','design','verification'}
    assert set(v)==expected and all(s.strip() and '�' not in s for s in v.values()), k
    assert all(re.search('[А-Яа-яёЁ]',s) for name,s in v.items() if name!='metric'),k
for group in ('countries','geography','streams'):
    assert len(set(extra[group].values()))==len(extra[group]),group
    assert all(re.search('[А-Яа-яёЁ]',s) for s in extra[group].values())
for row in metadata: assert set(row['related_existing_ids'])<=ids
pages={}
for f in ['index.html','december-2026-synthesis.html','november-2026-synthesis.html']:
    en,ru=SitePage(f),SitePage('ru/'+f)
    assert en.switches==[ru.name] and ru.switches==[en.name],f
    assert en.ids<=ru.ids and en.folders==ru.folders
    assert en.entries==ru.entries and set(ru.entries)<=ids
    assert en.downloads==ru.downloads,(en.downloads^ru.downloads)
    if f=='index.html':
        assert 'https://ewansimpson.org/' in en.external and 'https://ewansimpson.org/ru/' in ru.external
        ru.external[ru.external.index('https://ewansimpson.org/ru/')]='https://ewansimpson.org/'
    assert sorted(en.external)==sorted(ru.external),(f,set(en.external)^set(ru.external))
    pages[en.name]=en
    pages[ru.name]=ru
for p in pages.values():
    for dest,frag in p.links:
        assert (root/dest).is_file(),(p.name,dest)
        if frag and dest in pages:
            assert frag in pages[dest].ids or (frag=='december-ledger' and dest.endswith('index.html')),(p.name,frag)
for f in ('ru/app.js','languages.js'):
    subprocess.run(['node','--check',str(root/f)],check=True)
js=read('ru/app.js')
assert set(re.findall(r"\$\('#([\w-]+)'\)",js))<=pages['ru/index.html'].ids
assert 'filtered().map(d=>original[d.id])' in js
assert all(r['id'] in js for r in load('data/december_review.json'))
assert [s for s in ('−1 290','+26 210','+24 920') if s not in read('ru/steps.svg')]==[]
ET.parse(root/'ru/steps.svg')
assert {e.text for e in ET.parse(root/'sitemap.xml').findall('.//{*}loc')}=={p.folders[p.lang] for p in pages.values()}
# Validate the 31 December English source after removing only the added navigation and asset tags.
baseline={
    "DECEMBER_2026_RECONCILIATION.csv": "9b6a3c3c5f177993689a900ecaa6e4891d39af97fdb366b623b05d9c42feb0b2",
    "First_Rung_November_2026_Website_Update.zip": "4087628eb33d04cea3f791b43d4adadd365b2b85ee75f05222ae00a05d6cea7e",
    "NOVEMBER_2026_CLOSING_AUDIT_NOTES.md": "98129f6326993b473d1cc5fae43cffa8b8a2e062578169de76918e85143c3d5a",
    "NOVEMBER_2026_CLOSING_AUDIT_RECONCILIATION.csv": "b27f7885bf96dfd5361470a5447de52fb1d1ce0b969df720e2c19102bc7c7ba7",
    "NOVEMBER_2026_CLOSING_AUDIT_SOURCE_MANIFEST.json": "d1481bf873cac17e7e67e7ec98f06731ea8f041a7d0847118ee4cc27b09b2adf",
    "NOVEMBER_2026_CLOSING_AUDIT_VALIDATION.json": "e2a1eb17c29d6fca06cf63fbdbdafd03d2f1aacae8484f675c4548c5fb5482b3",
    "NOVEMBER_2026_CONSOLIDATED_NOTES.md": "782115b853dbd4e025df479dd3742f58ad6a2c3d129b2f53a9099030cc963218",
    "NOVEMBER_2026_CONSOLIDATED_RECONCILIATION.csv": "73fde45f08c75c6d6149d1623d3f0e9478610cd6bd256dc57dd1b758609b9f31",
    "NOVEMBER_2026_CONSOLIDATED_SOURCE_MANIFEST.json": "19f4563217ac430e997fca191af9a9db630b0f8170eb5a1ddc6a0d250dc96a7e",
    "NOVEMBER_2026_CONSOLIDATED_VALIDATION.json": "5534be9c56d900adae478a687f4e8e28422adfe3e7211ba7ac1ad80d48301ff5",
    "NOVEMBER_2026_EDITORIAL_SYNTHESIS.md": "947b4bdb53fed525bcb86b81f74c1165d41e8e14f066db7722708b7b85f650e9",
    "NOVEMBER_2026_RECONCILIATION.csv": "a656ea1459c92498a35281407a306248c9d74585fa7e35135e770cadaa93a395",
    "NOVEMBER_2026_RELEASE_NOTES.md": "f08fd254971ba954426254eec0a61d961c15e3167b1878819eff22d6ea2da3a3",
    "NOVEMBER_2026_SOURCE_MANIFEST.json": "dc3cbb0743a21e12fdace61342303f6f1c30f2c0b941153fb3fc80243ba7b83e",
    "NOVEMBER_2026_SUPPLEMENT_RECONCILIATION.csv": "dbf66a05a823785bb95f5041471743c92fe33780ddb0306f8f72dc21739621b6",
    "NOVEMBER_2026_SUPPLEMENT_RELEASE_NOTES.md": "48faa94bfb9155efa6a8464d519dc90632c5eabf11909dbc4a1ee02b60bdcf37",
    "NOVEMBER_2026_SUPPLEMENT_SOURCE_MANIFEST.json": "0ded1bb9c9acf26563f036ca78673b6de7d285c6b131aeb32d0597bbe1480829",
    "NOVEMBER_2026_SUPPLEMENT_VALIDATION.json": "bba04770f8dd41aa7bf3fda689ed4e253d206fbcbba1d6aead0d779ecccd67c4",
    "OI_DELTA_NOVEMBER_2026.jsonl": "6fb921d9333def6917a8525d42aa7e0b8d4cb68b7446d4f1109843cbd50f2db9",
    "OI_DELTA_NOVEMBER_2026_CLOSING_AUDIT.jsonl": "a096d0ca7772b512fd9332038fea7d9254b5727db685364f8d7dcd8898f15c26",
    "OI_DELTA_NOVEMBER_2026_SUPPLEMENT.jsonl": "54dc9cce7e7f6f56ce188065c71cdee3adc1ec089f3caf1ff6b354c0ce8ca8d3",
    "README.md": "fb7c722abf74ad8ae5052652d3e0d1fa894aa2a7a8995f5e5a26397be0668427",
    "STATISTICAL_UPDATE_NOTES.md": "d8e2aafa7917bce167572b85799608b78ff3f51def594b5b4154717bd4ca17c9",
    "STATISTICAL_UPDATE_SOURCES.json": "58a781978abcf2eac1f1537411c1b680731409a83a4fa4ad61419c46a9590666",
    "STATISTICAL_UPDATE_VALIDATION.json": "1b60d33bb7da7b89e871858c5c3e6381828f09c1b204af53f118ec1f88f045c9",
    "YEAR_END_2026.md": "0efb165f223af17a3d9b190c1418ebc6c6a3a187c7a1d33e3316ca142f15caca",
    "YEAR_END_VALIDATION.json": "4c83a193f355ca6e1668543d40ffac18c27068b672394c6ab80acd8d5601c072",
    "app.js": "f37307646f9eced18a1f56613253af7e734c770de155464a2c22d5c7edbc1830",
    "assets/first-rung-hero.png": "f7dd85e61f5c743961d9568f2b5c51561ae3218ef2e46eaa11356c5dd14d5795",
    "audit/2026-11-30/baseline_evidence.csv": "312432634753d6c425eff97d3cf49a7b3a7fb8dc86903a2d2cfcf5ac009b86e8",
    "audit/2026-11-30/baseline_evidence.json": "fcf4d0aa4567161c9ab76a276883fa214094b647762d3685939ce376c11fd367",
    "audit/2026-11-30/baseline_file_manifest.json": "7cdfa9276cc8c0cb956307777ef4b19f193e64e04ad4e616fcba7bfec8137fa2",
    "audit/2026-12-02/baseline_PACKAGE_SHA256.json": "7e658040059a976635ad3559c6bd59e9c87b346d8ea792c21201078527f11fed",
    "audit/2026-12-02/baseline_file_manifest.json": "165c8751c6a7688a060d4c82adf6804f09f7672b326521a204119184b993bc89",
    "audit/2026-12-02/baseline_recovery.json": "e7fda8b2f8aa258b41c9daa1b2079689a2bc90cc711f4c6e260339424795e27c",
    "audit/2026-12-02/baseline_release.json": "8a4a212794f454c61c96336806e9bb80ad87fad15d813ed2f82df8cc2113c479",
    "audit/2026-12-02/baseline_trends.csv": "bfceb5a147bb3d920b6e0eef4973e3a844ba164c773af6784a8ac8d9b5e78df2",
    "audit/2026-12-02/baseline_trends.json": "0aa70424e01875cf383bfbba7d8812668de134f74375d38a1b7db6a338e652b3",
    "audit/2026-12-02/baseline_validate_november_update.py": "06d3d3f6c5a28aeebc709b91792dc8fadd28ef500edd2818ce0de107243e8c0f",
    "audit/2026-12-02/college-labor-chart-meta.json": "a8cb5b4f6e810d8a1f1607b03b251b130eb2156f82893de3cb52076a232d3364",
    "audit/2026-12-02/college-labor-underemployment-data.csv": "58338df58ccde8dc5cdaba31a09562fba1e9a64b8d18974811a12df0b923b176",
    "audit/2026-12-02/college-labor-unemployment-data.csv": "f7a508bb5d8091b2d67a3ab1266526cf0b39fc424ad9bd6c2278c3785b55dae7",
    "audit/2026-12-02/ons_ap2y_selected_extract.json": "b60cba17d72e5f6e9bdf41b9103297e26f1115997a611502f100c40dc9d4668a",
    "audit/2026-12-30/baseline_PACKAGE_SHA256.json": "4ecbb53379a953f39bd61cfac727aad3241d12dce89a71b4afea9f8e85d33eda",
    "audit/2026-12-30/baseline_STATISTICAL_UPDATE_SOURCES.json": "83943cfca569b9a09a18cf016a427fa2ad5b0cac4beef5c63df4e7b38f66d7b4",
    "audit/2026-12-30/baseline_evidence.csv": "cdfd5260a1a010db805cbd8cda6dd85cc68d202f4317934fda0e0629804239da",
    "audit/2026-12-30/baseline_evidence.json": "30e152a525082fae97ba49c963b0a1a079b4e58847be59cc8fa6cb0136c98e44",
    "audit/2026-12-30/baseline_recovery.json": "2b9faccf1eb27de9600d473017857fa6f0276fe6a8ebec88c0df129223a9af05",
    "audit/2026-12-30/baseline_release.json": "0cceb3b2970128f7c9c93c4ccf076394e9db7c7c712881855fa910e0dc756fcf",
    "audit/2026-12-30/baseline_trend_revisions.csv": "c7eff010bc2dd1fbbad024a9d3799115e896f830ed1eead94796b511d6367d44",
    "audit/2026-12-30/baseline_trends.csv": "99eb964d5214742b4efe74124be49fc8213423b75d10a1d8f57ea9c54feb1eeb",
    "audit/2026-12-30/baseline_trends.json": "d9d60abacc246b79c58803a5c317ee7b155d1b37381442df3dbf446b9993043f",
    "data/comparisons.json": "a6dd49bad4d1d9a4e8b106f0c6114463d94dbd37b5206079842a4db6b6646ff1",
    "data/december_2026_additions.csv": "196bcb2bfc3ce65f54c4ca8fa4eabbac5c60dd5a8d4f48b0e3c25e8464d22389",
    "data/december_2026_additions.json": "73f33e9c2eb3b9b2a7fa46a5193c36fcdcdebceed631ba048d4b0155293c53bb",
    "data/december_2026_metadata.json": "e696fcc4923cb9d67230cea9ecaf22a884ce8aac455b0987c44e6c8e38ead1ad",
    "data/december_review.json": "cb1ace59e790050c1e56e0a111ac88edb765b899c081adbbc6df0e518edf98aa",
    "data/england_apprenticeships.csv": "00bb85923f96cc030e35e23d69d69924348ed4d886ef306a44adf20636d7dfdd",
    "data/evidence.csv": "9c63694b973b44c7d556c23cb71ebb5bb90683dc8c6579c0e1fe3c400fe03ee9",
    "data/evidence.json": "8e68e570d3127882cd6457a1f2d3658005c57bb5062e92d923dddaa93ff7a00c",
    "data/evidence.schema.json": "e35fe8372d6a1ca156d11ba9d53d9a0471544ee1f7217e2ac0b69f2c538c857c",
    "data/november_2026_additions.csv": "1a18d9cb342a930006113b2be262333985e65ce2387c3290b043259c7d513a93",
    "data/november_2026_additions.json": "082b19d20255b1df1efb55f8c7792b4df0340b2a337803a2fb32dfd067357d82",
    "data/november_2026_metadata.json": "3af13a7aa071e53c01877aeb0d3b2631ed9ed44ba5a33ca50f1e528111c6d5db",
    "data/oecd_age_gaps.csv": "4747fd4735b353ec413189c6663eabf11fcfd5b5de0db2a9b8ac4dfa446f88b6",
    "data/recovery.json": "6cefba7aa642c1ec51a7edd85b4176e37c130d00e1b6065824c9f13d1785ee50",
    "data/trend_revisions.csv": "85411075f0bc9475208615e4607186fe01b9791a1226255eeb4b70207eca01e8",
    "data/trends.csv": "ecc09e4758e267adcb03a9ef296ae34d6ed92b5728e7c066ceada081d95615ad",
    "data/trends.json": "d67ec818d2db2f07f52b65cf61f3561d3bed1de55eea4f9f466a519edd6669bc",
    "december-2026-synthesis.html": "3177d82474fca1f92149dd96f346de38f0c687ff817c8c80bf3f34ba50323ae4",
    "downloads/first-rung-quarterly-november-2026.pdf": "8e82b5876218de9951ac2ca0c032ccf82918a95807922e50db332beaa844b370",
    "index.html": "11dc3493909d73824d19a6907aec7e8b59a4188349e67aae12803f254fca4086",
    "netlify.toml": "ffec34829ff0e8f283cb6f168bbdebd1be507d15dae1b478f5115e541c069721",
    "november-2026-synthesis.html": "f04fb7274fcf3ddb5ff183717d505af1787a018e03874fde0600b17f371f8ec3",
    "release.json": "7ada51b309c30ac2c08b65ed53692f5c2a69642154d129d8abec246e9f3a942a",
    "robots.txt": "90a65bd07b7a07644f19169bdaaba094045557d3b7e497638fe5a6df116c3684",
    "styles.css": "280de06a905053e96a648c7b7e0b4e383adb518a03903c327ce1dd0a8e734e39",
    "tools/validate_december_update.py": "841fe5856fbbf5199375eb09e125c100eafc70959bad7aaefdad9ee8da82f18a",
    "tools/validate_november_update.py": "f48ff39fd23123336ddddcde23a0f14c0307eb9224bd867700a8f7f695818ad5"
}
for path,expected in baseline.items():
    contents=(root/path).read_bytes()
    if path in pages:
        contents=re.sub(b'<!--languages-->.*?<!--/languages-->', b'',contents,flags=re.S)
    assert hashlib.sha256(contents).hexdigest()==expected,path
files=set.union(*(p.downloads for p in pages.values()))
assert files<=baseline.keys()
print(f'Passed. {len(pages)} pages, {len(ids)} records, {len(recent)} method notes, {len(files)} original linked files, {len(baseline)} baseline checksums.')
