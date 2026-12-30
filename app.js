let evidence=[];
let trends={};
let recovery={};
const $=s=>document.querySelector(s);
const uniq=a=>[...new Set(a)].sort((x,y)=>x.localeCompare(y));
const titleSignal=s=>({"ai-signal":"AI signal",strain:"Strain",mixed:"Mixed",context:"Context",recovery:"Recovery",mechanism:"Mechanism"}[s]||s);

async function boot(){
  let notes;
  [evidence,trends,recovery,notes,comparisons,reviews]=await Promise.all(['evidence','trends','recovery','december_2026_metadata','comparisons','december_review'].map(getData));
  metadata=Object.fromEntries(notes.map(x=>[x.id,x]));
  populateFilters();
  renderLedger();
  renderSources();
  renderTrends();
  renderAttribution();
  renderStatus();
  renderRecovery();
  bind();populated();
}

function populateFilters(){
  uniq(evidence.map(d=>d.geography)).forEach(v=>$('#geoFilter').insertAdjacentHTML('beforeend',`<option>${v}</option>`));
  uniq(evidence.map(d=>d.stream)).forEach(v=>$('#streamFilter').insertAdjacentHTML('beforeend',`<option>${v}</option>`));
}
const getData = name => fetch('data/'+name+'.json?v=20261230').then(r=>{if(!r.ok) throw Error(name);return r.json()});
let metadata={}, comparisons, reviews, page=0;
const pageSize=12;
const ext=(url,txt)=>'<a href="'+escapeHtml(url)+'" target="_blank" rel="noopener">'+escapeHtml(txt)+'</a>';
const num=n=>n.toLocaleString('en-US');
const signed=(n,places=1)=>(n<0?'−':n>0?'+':'')+(places?Math.abs(n).toFixed(places):num(Math.abs(n)));
const diff=(a,b)=>Math.round((a-b)*10)/10;
const showGap=n=>n.toFixed(1)+' pp';
function tab(headers,rows){
 return '<table class="stat-table"><thead><tr>'+headers.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((s,i)=>i?'<td>'+s+'</td>':'<th scope="row">'+s+'</th>').join('')+'</tr>').join('')+'</tbody></table>';
}
function drawStarts(){
 const start=comparisons.england[+$('#compareStart').value],end=comparisons.england.at(-1);
 const a=[['Under 19','under_19'],['19–24','age_19_24'],['25 and over','age_25_plus'],['Under 25','under_25'],['All ages','all_ages']];
 const vals=a.map(([n,k])=>end[k]-start[k]),mx=Math.max(...vals.map(Math.abs));
 $('#ageBars').innerHTML=a.map(([n,k],i)=>{
   const v=vals[i],w=49*Math.abs(v)/mx;
   return '<div class="age-row'+(i>=3?' subtotal':'')+'"><span>'+n+'</span><span class="bar-track" aria-hidden="true"><i class="'+(v<0?'fall':'rise')+'" style="left:'+(v<0?50-w:50)+'%;width:'+w+'%"></i></span><b>'+signed(v,0)+'</b></div>'
 }).join('');
 $('#startTable').innerHTML=tab(['Age',start.academic_year,end.academic_year,'Change'],a.map(([n,k],i)=>[n,num(start[k]),num(end[k]),signed(100*vals[i]/start[k])+'%']))+'<p class="era-note">Under 25 combines the first two rows. Figures are rounded to tens. Age at the start of training gives no indication of previous employment.</p>';
}
const groupOptions=[['Q2','Q3'],['Aug','Oct'],['Sep','Oct']];
function countryRows(){
 const periods=groupOptions[+$('#window').value], areas=new Map();
 for(const row of comparisons.oecd){
  if(!periods.includes(row.period))continue;
  if(!areas.has(row.area))areas.set(row.area,{name:row.area,group:row.group,sa:row.seasonally_adjusted,note:row.note});
  areas.get(row.area)[row.period===periods[0]?'start':'end']=row;
 }
 for(const r of areas.values()){
  r.available=[r.start,r.end].every(v=>v.gap_pp!==null);
  r.move=r.available?diff(r.end.gap_pp,r.start.gap_pp):null;
 }
 return [...areas.values()];
}
function drawCountries(){
 const regions=countryRows(),periods=groupOptions[+$('#window').value],a=$('#area');
 if(!a.options.length)regions.forEach(r=>a.add(new Option(r.name,r.name)));
 const r=regions.find(r=>r.name===a.value), eligible=regions.filter(r=>r.available&&r.sa&&r.group==='Country');
 const wider=eligible.filter(t=>t.move>0).length,narrower=eligible.filter(t=>t.move<0).length,flat=eligible.length-wider-narrower;
 const precision='The calculation uses the two published rates for each period, rounded to one decimal.';
 const yn='youth_rate_pct',an='rate_25plus_pct';
 let words='',graph='';
 if(r.available){
  const max=Math.max(...[r.start,r.end].flatMap(x=>[x[yn],x[an]]))*1.13;
  graph='<div class="bar-legend"><span>'+periods[0]+' 2026</span><span>'+periods[1]+' 2026</span></div>'+[[yn,'Ages 15–24'],[an,'Ages 25+']].map(([key,label])=>'<div class="country-group"><b>'+label+'</b>'+[r.start,r.end].map((row,i)=>'<div class="country-row"><span>'+row.period+'</span><i><em style="width:'+row[key]/max*100+'%"></em></i><strong>'+row[key].toFixed(1)+'%</strong></div>').join('')+'</div>').join('');
  const msg=r.move<0?'Gap narrowed by '+Math.abs(r.move).toFixed(1)+' pp':r.move>0?'Gap widened by '+r.move.toFixed(1)+' pp':'Gap unchanged';
  words='<div class="kicker">'+r.name+'</div><h3>'+msg+'</h3><p>From '+showGap(r.start.gap_pp)+' to '+showGap(r.end.gap_pp)+'. The youth rate changed by '+signed(diff(r.end[yn],r.start[yn]))+' points, compared with '+signed(diff(r.end[an],r.start[an]))+' for ages 25 and over.</p>';
 }else{
  graph='<h3>'+r.name+'</h3>'+tab(['Age',...periods],[[yn,'15–24'],[an,'25+']].map(([key,label])=>[label,...[r.start,r.end].map(row=>row[key]===null?'Unavailable':row[key].toFixed(1)+'%')]));
  words='<h3>No matched comparison</h3><p>At least one age group is missing in the selected periods. The Observatory leaves the gap uncalculated. The source’s last available figure may refer to an earlier period.</p>';
 }
 const scope='Among '+eligible.length+' countries with complete seasonally adjusted pairs, '+wider+' gaps widened, '+narrower+' narrowed and '+flat+' were unchanged at published precision.';
 $('#countryChart').innerHTML=graph;
 $('#countryRead').innerHTML=words+(r.note?'<p>'+r.note+'</p>':'')+'<p class="sample">'+scope+'</p>';
 $('#allCountries').innerHTML=tab(['Area',...periods.map(v=>v+' · 15–24 / 25+'),...periods.map(v=>v+' gap'),'Change (pp)'],regions.map(c=>[c.name+(c.sa?'':' *'),...[c.start,c.end].map(row=>[row[yn],row[an]].map(v=>v===null?'n/a':v.toFixed(1)+'%').join(' / ')),...[c.start,c.end].map(x=>x.gap_pp===null?'n/a':showGap(x.gap_pp)),c.available?signed(c.move):'n/a']))+'<p class="era-note">* Unadjusted. '+precision+' A positive change indicates a wider gap.</p>';
}
function populated(){
 $('#compareStart').onchange=drawStarts; $('#area').onchange=drawCountries;$('#window').onchange=drawCountries;
 drawStarts();drawCountries();
 $('#checks').innerHTML=reviews.map(x=>'<article><span class="kicker">'+x.status+'</span><h3>'+x.label+'</h3><p>'+x.note+'</p>'+ext(x.url,'Source')+(x.other?' · '+ext(x.other,'Earlier count'):'')+'</article>').join('');
 document.querySelectorAll('[data-entry]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();openDetail(a.dataset.entry)}));
 document.querySelectorAll('[data-release]').forEach(a=>a.addEventListener('click',()=>resetAll(a.dataset.release)));
 $('#query').oninput=()=>renderLedger();$('#edition').onchange=()=>renderLedger();
 $('#prevPage').onclick=()=>turnPage(-1);$('#nextPage').onclick=()=>turnPage(1);
 $('#exportSelection').onclick=()=>{
  const data=filtered();if(!data.length)return;
  const fields=Object.keys(data[0]),q=v=>'"'+String(v).replaceAll('"','""')+'"';
  const content=[fields,...data.map(d=>fields.map(k=>d[k]))].map(r=>r.map(q).join(',')).join('\r\n');
  const blob=new Blob(['\uFEFF'+content+'\r\n'],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download='First_Rung_selection.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
 };
 const followHash=()=>{
  const el=document.getElementById(location.hash.slice(1));
  if(el&&el.closest('#previous')){$('#previous').open=true;el.scrollIntoView()}
  if(location.hash==='#december-ledger'){resetAll('new');$('#evidence').scrollIntoView()}
  if(location.hash.startsWith('#record-'))openDetail(location.hash.slice(8));
 };
 window.addEventListener('hashchange',followHash);followHash();
}
function resetAll(which='all'){
 for(const id of ['geoFilter','streamFilter','signalFilter','aiFilter'])$('#'+id).value='all';
 $('#edition').value=which;$('#query').value='';renderLedger();
}
function filtered(){
 const what=$('#edition').value,q=$('#query').value.trim().toLowerCase();
 return evidence.filter(d=>{
  const m=metadata[d.id],recent=m?.publication_date.startsWith('2026-12');
  if(what==='new'&&!m||what==='prior'&&m||what==='dec'&&!recent||what==='earlier'&&(!m||recent))return false;
  for(const [id,k] of [['geoFilter','geography'],['streamFilter','stream'],['signalFilter','signal'],['aiFilter','ai_specific']]){
   const v=$('#'+id).value;if(v!=='all'&&v!==d[k])return false;
  }
  return !q||[...Object.values(d),m?.source_title,m?.observation_period].join(' ').toLowerCase().includes(q)
 }).sort((a,b)=>Boolean(metadata[b.id])-Boolean(metadata[a.id]));
}
function turnPage(n){renderLedger(page+n);$('#ledger').scrollIntoView({block:'start'});$('#ledger .ledger-row')?.focus({preventScroll:true})}
function renderLedger(request=0){
 page=typeof request==='number'?request:0;
 const rows=filtered(), size=rows.length,pages=Math.ceil(size/pageSize);
 $('#evidenceCount').textContent=size+' observation'+(size===1?'':'s');
 $('#prevPage').disabled=page===0;$('#nextPage').disabled=page+1>=pages;$('#exportSelection').disabled=!size;
 $('#pageNumber').textContent=size?'Page '+(page+1)+' of '+pages:'No matches';
 $('#ledger').innerHTML=rows.slice(page*pageSize,(page+1)*pageSize).map(d=>'<article class="ledger-row" role="button" tabindex="0" data-id="'+d.id+'"><div class="stream">'+escapeHtml(d.stream)+'<small>'+escapeHtml(d.date)+'</small></div><div class="geo">'+escapeHtml(d.geography)+'<br>'+escapeHtml(d.source)+'</div><h3>'+escapeHtml(d.headline)+'</h3><div class="metric">'+escapeHtml(d.metric)+'</div><div class="pill '+d.signal+'">'+titleSignal(d.signal)+'</div></article>').join('')||'<p>No observations match. Try a broader search or reset the filters.</p>';
 document.querySelectorAll('.ledger-row').forEach(el=>{el.onclick=()=>openDetail(el.dataset.id);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openDetail(el.dataset.id)}}});
}
function openDetail(id){
 const d=evidence.find(x=>x.id===id);if(!d)return;
 const m=metadata[id],esc=escapeHtml;
 const more=reviews.find(x=>x.id===id);
 const block=(label,txt)=>'<div class="detail-box"><b>'+label+'</b><p>'+esc(txt)+'</p></div>';
 let info=block('Comparison',d.comparator)+block('Principal caveat',d.caveat)+block('Why it matters',d.why)+block('Source',[d.source,d.geography,d.date].join(' · '));
 if(m)info+=block('Observation period',m.observation_period)+block('Population',m.population)+block('Design',m.evidence_kind)+block('Checks and limits',m.verification_level);
 if(m&&m.related_existing_ids.length)info+=block('Related records',m.related_existing_ids.join(', '));
 const sources=m?.source_urls||[d.url];
 $('#dialogContent').innerHTML='<div class="detail"><div class="topline"><span class="pill '+d.signal+'">'+titleSignal(d.signal)+'</span><span>'+d.tier+'</span><span>AI-specific · '+d.ai_specific+'</span></div><h2>'+esc(d.headline)+'</h2><p>'+esc(d.detail)+'</p><div class="metric-big">'+esc(d.metric)+'</div>'+(more?'<aside class="companion"><b>Year-end qualification</b><p>'+esc(more.note)+'</p>'+ext(more.url,'Companion publication')+'</aside>':'')+'<div class="detail-grid">'+info+'</div>'+(m?'<h3>'+esc(m.source_title)+'</h3><p>'+esc(m.source_locator)+'</p>':'')+'<div class="byline downloads">'+sources.map((url,j)=>ext(url,j?'Supporting source '+j:'Direct source')).join('')+'</div></div>';
 $('#detailDialog').showModal();$('#detailDialog').scrollTop=0;
}
function renderSources(){
  const sourceNames=uniq(evidence.map(d=>d.source)); const geos=uniq(evidence.map(d=>d.geography)); const streams=uniq(evidence.map(d=>d.stream));
  $('#sourceSummary').innerHTML=`<div class="source-stat"><b>${sourceNames.length}</b><span>Distinct source labels</span></div><div class="source-stat"><b>${evidence.length}</b><span>Evidence observations</span></div><div class="source-stat"><b>${geos.length}</b><span>Geographic and scope labels</span></div><div class="source-stat"><b>${streams.length}</b><span>Evidence streams</span></div>`;
  const bySource={}; evidence.forEach(d=>(bySource[d.source]??=[]).push(d));
  $('#sourceList').innerHTML=Object.entries(bySource).sort((a,b)=>a[0].localeCompare(b[0])).map(([name,items])=>{
    const uniqueLinks=[...new Map(items.map(i=>[i.url,i])).values()];
    return `<article class="source-item"><div><h3>${name}</h3><p>${items.length} observation${items.length===1?'':'s'} · ${uniqueLinks.length} linked publication${uniqueLinks.length===1?'':'s'}</p><ul class="source-links">${uniqueLinks.map(i=>`<li><a href="${i.url}" target="_blank" rel="noopener">${i.date} · ${i.headline} ↗</a></li>`).join('')}</ul></div></article>`;
  }).join('');
}

function renderStatus(){

  const el=$('#statusEvidence');
  if(el)el.textContent=evidence.length+' observations · '+Object.keys(metadata).length+' added in December';
}

function renderAttribution(){
  const grid=$('#attributionGrid'); if(!grid)return;
  const roles={
   'dorn-swiss-unemployment-2026':'OCCUPATIONAL EXPOSURE',
   'fairlie-wu-graduates-2026':'GRADUATE COMPARISON',
   'emanuel-harrington-pallais-proximity-2026':'SUPERVISION AND FEEDBACK'
  };
  const ids=Object.keys(roles);
  grid.innerHTML=ids.map(id=>{
    const d=evidence.find(x=>x.id===id); if(!d)return '';
    return `<article class="attribution-card" tabindex="0" data-id="${d.id}"><span class="micro">${roles[id]}</span><div class="attribution-metric">${d.metric}</div><h3>${d.headline}</h3><p>${d.detail}</p><div class="attribution-caveat"><b>CAUTION</b>${d.caveat}</div><a href="${d.url}" target="_blank" rel="noopener">Direct source ↗</a></article>`;
  }).join('');
  grid.querySelectorAll('.attribution-card').forEach(card=>{
    card.addEventListener('keydown',e=>{if(e.key==='Enter')openDetail(card.dataset.id)});
  });
}

const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const percent=v=>`${v<0?'−':v>0?'+':''}${Math.abs(v).toFixed(1)}%`;
function table(series,unit){
  return `<div class="table-scroll"><table class="stat-table"><thead><tr><th scope="col">Measure</th><th scope="col">Period</th><th scope="col">Value</th><th scope="col">Release / vintage</th></tr></thead><tbody>${series.flatMap(s=>s.points.map(p=>`<tr><th scope="row">${escapeHtml(s.name)}</th><td>${escapeHtml(p.label)}</td><td>${escapeHtml(Number(p.value).toFixed(unit==='000s'?0:1))}${unit==='000s'?'k':'%'}</td><td>${p.url?`<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener">${escapeHtml(p.source_date||'Original chart')}</a>`:escapeHtml(p.source_date||'Original chart')}</td></tr>`)).join('')}</tbody></table></div>`;
}
function renderTrends(){
  const fed=trends.fedGraduates;
  const un=fed.series.find(s=>s.name==='Unemployment').points;
  const under=fed.series.find(s=>s.name==='Underemployment').points;
  $('#fedUnemp').textContent=`${un.at(-1).value.toFixed(1)}%`;
  $('#fedUnder').textContent=`${under.at(-1).value.toFixed(1)}%`;
  $('#fedUnempMove').textContent=`${un.at(-2).value.toFixed(1)}% → ${un.at(-1).value.toFixed(1)}% · Q2 to Q3`;
  $('#fedUnderMove').textContent=`${under.at(-2).value.toFixed(1)}% → ${under.at(-1).value.toFixed(1)}% · Q2 to Q3`;
  $('#fedNote').textContent=fed.note;
  $('#fedRevision').textContent=fed.revision_note;
  $('#fedSource').href=fed.url;
  $('#fedTable').innerHTML=table(fed.series,'%');
  $('#fedArchiveTable').innerHTML=table(fed.vintages[0].series,'%');
  const adp=trends.adpYoungEmployment;
  $('#adpHigh').textContent=percent(adp.series[0].points.at(-1).value);
  $('#adpLow').textContent=percent(adp.series[1].points.at(-1).value);
  $('#adpNote').textContent=adp.note;
  $('#adpVintage').textContent=adp.vintage_policy;
  $('#adpSource').href=adp.url;
  $('#adpTable').innerHTML=table(adp.series,'%');
  const sg=trends.stanfordGap;
  $('#stanfordStart').textContent=`${sg.points[0].value}%`;
  $('#stanfordEnd').textContent=`${sg.points.at(-1).value}%`;
  $('#stanfordNote').textContent=sg.note;
  $('#stanfordSource').href=sg.url;
  $('#stanfordTable').innerHTML=table([{name:'Kept-pace shortfall',points:sg.points}],'%');
  const uk=trends.ukVacancies;
  $('#ukVacTitle').textContent=uk.title;
  $('#ukVacLatest').textContent=`${uk.latest}k`;
  $('#ukVacPeriod').textContent=uk.latest_label;
  $('#ukVacDelta').textContent=`${percent(uk.yoy)} YoY (bulletin)`;
  $('#ukVacSource').href=uk.url;
  $('#ukVacNote').textContent=uk.note;
  $('#ukRevision').textContent=uk.revision_note;
  drawFed();drawUkVacContext();
  drawLines('#adpChart',adp.series,{min:-5,max:1,ticks:[-5,-3,-1,0,1],unit:'%',detail:'#adpChartDetail',title:'Annual employment change, ages 22–25; as-released values',colors:['#a84b25','#1769aa']});
  const sources=new Map();
  [fed,adp,sg,uk].forEach(d=>{
    sources.set(d.url,`${d.source} · ${d.source_date}`);
    (d.series||[]).forEach(s=>s.points.forEach(p=>sources.set(p.url,`${d.source} · ${p.source_date}`)));
    (d.release_observations||[]).forEach(p=>sources.set(p.url,`${d.source} · ${p.source_date}`));
  });
  [...recovery.broad_market,...recovery.first_rung].forEach(d=>sources.set(d.url,`${d.label} · ${d.source_date}`));
  $('#statSources').innerHTML=`<ul>${[...sources].map(([url,label])=>`<li><a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(label)}</a></li>`).join('')}</ul>`;
}
function drawFed(){
  const name=$('#fedMeasure').value;
  const series=trends.fedGraduates.series.filter(s=>s.name===name);
  drawLines('#fedChart',series,{min:name==='Unemployment'?0:35,max:name==='Unemployment'?8:45,ticks:name==='Unemployment'?[0,2,4,6,8]:[35,37.5,40,42.5,45],unit:'%',detail:'#fedChartDetail',title:`${name}: quarter-end observations; November 2026 vintage`,colors:['#1769aa']});
}
function drawUkVacContext(){
  const uk=trends.ukVacancies,mode=$('#ukVintage').value;
  const points=mode==='archive'?uk.vintages[0].points:mode==='nov'?uk.vintages[1].points:uk.points;
  const caption=mode==='archive'?'Original August chart · ends May–Jul 2026':mode==='nov'?'17 Nov 2026 AP2Y table · ends Aug–Oct 2026':'15 Dec 2026 AP2Y table · ends Sep–Nov 2026 · provisional';
  $('#ukVacLatest').textContent=points.at(-1).value+'k';
  $('#ukVacPeriod').textContent=points.at(-1).label;
  $('#ukVacDelta').textContent=mode==='archive'?'Historical series':mode==='nov'?'−5.0% YoY (November bulletin)':'−3.7% YoY (December bulletin)';
  $('#ukVacNote').textContent=mode==='current'?uk.note:'Earlier published estimates. Select the December table to see subsequent revisions.';
  $('#ukVacSource').href=mode==='current'?uk.url:mode==='nov'?uk.release_observations.find(d=>d.source_date==='2026-11-17').url:uk.vintages[0].url;
  $('#ukVacSource').textContent=mode==='current'?'ONS AP2Y series':'Earlier ONS source';
  $('#ukVintageCaption').textContent=caption;
  $('#ukTable').innerHTML=table([{name:'UK vacancies',points}],'000s');
  drawLines('#ukVacChart',[{name:'UK vacancies',points}],{min:650,max:760,ticks:[650,675,700,725,750],unit:'000s',detail:'#ukChartDetail',title:caption,colors:['#1769aa']});
}
function drawLines(selector,series,config){
  const svg=$(selector),W=560,H=240,ml=55,mr=20,mt=24,mb=43;
  const labels=series[0].points.map(p=>p.label),n=labels.length;
  const x=i=>ml+i/(n-1||1)*(W-ml-mr),y=v=>mt+(config.max-v)/(config.max-config.min)*(H-mt-mb);
  const suffix=config.unit==='000s'?'k':'%';
  const grid=config.ticks.map(v=>`<line x1="${ml}" x2="${W-mr}" y1="${y(v)}" y2="${y(v)}" class="chart-grid ${v===0?'zero':''}"/><text x="${ml-9}" y="${y(v)+5}" text-anchor="end">${v}${suffix}</text>`).join('');
  const selected=n<=4?labels.map((_,i)=>i):[0,Math.floor((n-1)/2),n-1];
  const axis=selected.map(i=>`<text x="${x(i)}" y="${H-13}" text-anchor="${i===0?'start':i===n-1?'end':'middle'}">${escapeHtml(labels[i].replace(' data vintage',''))}</text>`).join('');
  const paths=series.map((s,j)=>{
    const color=config.colors[j],path=s.points.map((p,i)=>`${i?'L':'M'}${x(i)},${y(p.value)}`).join(' ');
    return `<path d="${path}" fill="none" stroke="${color}" stroke-width="3" ${j?'stroke-dasharray="7 4"':''}/>`+s.points.map((p,i)=>{
      const value=`${p.value}${suffix}`,desc=`${s.name}: ${p.label}, ${value}; ${p.source_date||'original August chart'}`;
      return `<circle cx="${x(i)}" cy="${y(p.value)}" r="5" fill="${color}" stroke="white" stroke-width="1.5" tabindex="0" role="button" aria-label="${escapeHtml(desc)}" data-series="${j}" data-point="${i}"><title>${escapeHtml(desc)}</title></circle>`;
    }).join('');
  }).join('');
  svg.setAttribute('aria-label',config.title);
  svg.innerHTML=`<title>${escapeHtml(config.title)}</title>${grid}${axis}${paths}`;
  const describe=(j,i)=>{const s=series[j],p=s.points[i];$(config.detail).textContent=`${s.name} · ${p.label}: ${p.value}${suffix} · release / vintage: ${p.source_date||'original August chart'}`;};
  svg.querySelectorAll('circle').forEach(c=>{
    const show=()=>describe(+c.dataset.series,+c.dataset.point);
    c.addEventListener('mouseenter',show);c.addEventListener('focus',show);c.addEventListener('click',show);
    c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show();}});
  });
  describe(0,n-1);
}
function renderRecovery(){
  $('#recoveryReading').textContent=recovery.reading;
  $('#recoveryUpdated').textContent=`Checked ${recovery.updated} · ${recovery.status}`;
  $('#broadMarketLane').innerHTML=recovery.broad_market.map(recoveryItem).join('');
  $('#firstRungLane').innerHTML=recovery.first_rung.map(recoveryItem).join('');
  $('#recoveryLimit').textContent=recovery.comparison_limit;
  $('#recoveryRequirement').textContent=recovery.test_requirement;
  $('#recoveryHistoryReading').textContent=`Original ${recovery.historical_snapshot.updated} reading: ${recovery.historical_snapshot.reading}`;
  $('#recoveryHistory').innerHTML=[...recovery.historical_snapshot.broad_market,...recovery.historical_snapshot.first_rung].map(recoveryItem).join('');
}
function recoveryItem(d){
  return `<article class="lane-item ${escapeHtml(d.status)}"><div><h3>${escapeHtml(d.label)}</h3><p>${escapeHtml(d.detail)}</p>${d.observation_period?`<p class="lane-meta">Period: ${escapeHtml(d.observation_period)} · Published: ${escapeHtml(d.source_date)}</p>`:''}${d.caveat?`<p class="lane-caveat">${escapeHtml(d.caveat)}</p>`:''}<a href="${escapeHtml(d.url)}" target="_blank" rel="noopener">Primary source</a></div><div class="lane-value"><b>${escapeHtml(d.metric)}</b><span>${escapeHtml(d.change)}</span></div></article>`;
}

function bind(){
  $('#fedMeasure').addEventListener('change',drawFed);
  $('#ukVintage').addEventListener('change',drawUkVacContext);
  ['geoFilter','streamFilter','signalFilter','aiFilter'].forEach(id=>$(`#${id}`).addEventListener('change',renderLedger));
  $('#resetFilters').onclick=()=>resetAll();
  $('.dialog-close').onclick=()=>$('#detailDialog').close();
  $('#detailDialog').addEventListener('click',e=>{if(e.target===$('#detailDialog'))$('#detailDialog').close()});
}
boot().catch(err=>{
  console.error(err); $('#statusEvidence').textContent='Interactive data could not load. The ledger and review are available as downloads.';
  const count=$('#evidenceCount'); if(count)count.textContent='Data failed to load';
});
