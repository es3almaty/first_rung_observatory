let evidence=[];
let trends={};
let recovery={};
const $=s=>document.querySelector(s);
const uniq=a=>[...new Set(a)].sort((x,y)=>x.localeCompare(y));
const titleSignal=s=>({"ai-signal":"AI signal",strain:"Strain",mixed:"Mixed",context:"Context",recovery:"Recovery",mechanism:"Mechanism"}[s]||s);

async function boot(){
  [evidence,trends,recovery]=await Promise.all([
    fetch('data/evidence.json').then(r=>r.json()),
    fetch('data/trends.json').then(r=>r.json()),
    fetch('data/recovery.json').then(r=>r.json())
  ]);
  populateFilters();
  renderLedger();
  renderSources();
  renderTrends();
  renderAttribution();
  renderStatus();
  renderRecovery();
  bind();
}

function populateFilters(){
  uniq(evidence.map(d=>d.geography)).forEach(v=>$('#geoFilter').insertAdjacentHTML('beforeend',`<option>${v}</option>`));
  uniq(evidence.map(d=>d.stream)).forEach(v=>$('#streamFilter').insertAdjacentHTML('beforeend',`<option>${v}</option>`));
}
function filtered(){
  return evidence.filter(d=>( $('#geoFilter').value==='all'||d.geography===$('#geoFilter').value) && ($('#streamFilter').value==='all'||d.stream===$('#streamFilter').value) && ($('#signalFilter').value==='all'||d.signal===$('#signalFilter').value) && ($('#aiFilter').value==='all'||d.ai_specific===$('#aiFilter').value));
}
function renderLedger(){
  const rows=filtered(); $('#evidenceCount').textContent=`${rows.length} observation${rows.length===1?'':'s'}`;
  $('#ledger').innerHTML=rows.map(d=>`<article class="ledger-row" tabindex="0" data-id="${d.id}"><div class="stream">${d.stream}</div><div class="geo">${d.geography}<br>${d.source}</div><h3>${d.headline}</h3><div class="metric">${d.metric}</div><div class="pill ${d.signal}">${titleSignal(d.signal)}</div></article>`).join('') || '<p style="padding:24px 0;color:#66778a">No observations match these filters.</p>';
  document.querySelectorAll('.ledger-row').forEach(r=>{r.onclick=()=>openDetail(r.dataset.id);r.onkeydown=e=>{if(e.key==='Enter')openDetail(r.dataset.id)}})
}
function openDetail(id){
  const d=evidence.find(x=>x.id===id); if(!d)return;
  $('#dialogContent').innerHTML=`<div class="detail"><div class="topline"><span class="pill ${d.signal}">${titleSignal(d.signal)}</span><span class="pill">${d.tier}</span><span class="pill">AI: ${d.ai_specific}</span></div><h2>${d.headline}</h2><p>${d.detail}</p><div class="metric-big">${d.metric}</div><div class="detail-grid"><div class="detail-box"><b>COMPARATOR</b><p>${d.comparator}</p></div><div class="detail-box"><b>PRINCIPAL CAVEAT</b><p>${d.caveat}</p></div><div class="detail-box"><b>WHY IT MATTERS</b><p>${d.why}</p></div><div class="detail-box"><b>PROVENANCE</b><p>${d.source} · ${d.geography} · ${d.date}</p></div></div><a class="source-link" href="${d.url}" target="_blank" rel="noopener">Open direct source ↗</a></div>`;
  $('#detailDialog').showModal();
}
function renderSources(){
  const sourceNames=uniq(evidence.map(d=>d.source)); const geos=uniq(evidence.map(d=>d.geography)); const streams=uniq(evidence.map(d=>d.stream));
  $('#sourceSummary').innerHTML=`<div class="source-stat"><b>${sourceNames.length}</b><span>Named publishers / programs</span></div><div class="source-stat"><b>${evidence.length}</b><span>Evidence observations</span></div><div class="source-stat"><b>${geos.length}</b><span>Geographies / regions</span></div><div class="source-stat"><b>${streams.length}</b><span>Evidence streams</span></div>`;
  const bySource={}; evidence.forEach(d=>(bySource[d.source]??=[]).push(d));
  $('#sourceList').innerHTML=Object.entries(bySource).sort((a,b)=>a[0].localeCompare(b[0])).map(([name,items])=>{
    const uniqueLinks=[...new Map(items.map(i=>[i.url,i])).values()];
    return `<article class="source-item"><div><h3>${name}</h3><p>${items.length} observation${items.length===1?'':'s'} · ${uniqueLinks.length} linked publication${uniqueLinks.length===1?'':'s'}</p><ul class="source-links">${uniqueLinks.map(i=>`<li><a href="${i.url}" target="_blank" rel="noopener">${i.date} · ${i.headline} ↗</a></li>`).join('')}</ul></div></article>`;
  }).join('');
}

function renderStatus(){
  const geos=uniq(evidence.map(d=>d.geography));
  const streams=uniq(evidence.map(d=>d.stream));
  const el=$('#statusEvidence');
  if(el)el.textContent=`${evidence.length} observations · ${geos.length} geographies / regions · ${streams.length} evidence streams`;
}

function renderAttribution(){
  const grid=$('#attributionGrid'); if(!grid)return;
  const roles={
    'emanuel-proximity-2026':'PROXIMITY MECHANISM',
    'wang-remote-hiring-2026':'HIRING REQUIREMENTS',
    'lambert-schindler-2026':'JOINT ATTRIBUTION TEST'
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
  const uk=trends.ukVacancies;const archived=$('#ukVintage').value==='archive';
  const points=archived?uk.vintages[0].points:uk.points;
  const caption=archived?'Original August chart · ends May–Jul 2026 · historical values only':'17 Nov 2026 AP2Y table · ends Aug–Oct 2026 · latest value provisional';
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
  const selected=n<=5?labels.map((_,i)=>i):[0,Math.floor((n-1)/2),n-1];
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
  $('#resetFilters').onclick=()=>{['geoFilter','streamFilter','signalFilter','aiFilter'].forEach(id=>$(`#${id}`).value='all');renderLedger()};
  $('.dialog-close').onclick=()=>$('#detailDialog').close();
  $('#detailDialog').addEventListener('click',e=>{if(e.target===$('#detailDialog'))$('#detailDialog').close()});
}
boot().catch(err=>{
  console.error(err);
  const count=$('#evidenceCount'); if(count)count.textContent='Data failed to load';
});
