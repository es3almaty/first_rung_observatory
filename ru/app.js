'use strict';
// The source ledger is never mutated. Russian summaries are joined by the stable observation ID.
const $=selector=>document.querySelector(selector);
const unique=values=>[...new Set(values)];
const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ext=(url,txt)=>'<a href="'+escapeHtml(url)+'" target="_blank" rel="noopener">'+escapeHtml(txt)+'</a>';
const num=n=>n.toLocaleString('ru-RU');
const dec=(n,places=1)=>Number(n).toFixed(places).replace('.',',').replace('-','−');
const signed=(n,places=1)=>(n<0?'−':n>0?'+':'')+(places?dec(Math.abs(n),places):num(Math.abs(n)));
const diff=(a,b)=>Math.round((a-b)*10)/10;
const showGap=n=>dec(n)+' п. п.';
const titleSignal=s=>({'ai-signal':'Связь с ИИ',strain:'Ухудшение',mixed:'Неоднозначно',context:'Контекст',recovery:'Восстановление',mechanism:'Механизм'}[s]);
const ai={Yes:'Да',Mixed:'Частично',No:'Нет'};
const recordsCount=n=>n+' '+({one:'наблюдение',few:'наблюдения',many:'наблюдений'}[new Intl.PluralRules('ru').select(n)]||'наблюдения');
const normalize=s=>s.toLocaleLowerCase('ru-RU').replaceAll('ё','е').replace(/[\s\u00a0]+/g,' ').replace(/[–−]/g,'-');
// Keep exact phrase and ID search. For common Russian topics also match inflected forms.
const roots=['ученичеств','стажиров','выпускник','работодател','безработиц','трудоустройств','молодеж','практик','наставничеств','ваканси','обучени','занятост','новичк','квалификаци'];
function matches(text,q){
 if(q==='ии')return /(^|[^а-я])ии([^а-я]|$)/.test(text);
 if(!q||text.includes(q))return true;
 const words=q.split(' ');
 if(!/[а-я]/.test(q))return false;
 return words.every(word=>{
   if(word==='ии')return /(^|[^а-я])ии([^а-я]|$)/.test(text);
   if(word==='найм'||word==='наем'||word==='найма')return text.includes('найм')||text.includes('наем');
   if(word==='новичок')return text.includes('новичк')||text.includes('новичок');
   const root=roots.find(r=>word.startsWith(r));
   return text.includes(root||word);
 });
}
const monthNames='январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь'.split(' ');
function dateLabel(s) {
 if(!s)return 'Исходная версия';
 if(/^\d{4}-\d\d-\d\d$/.test(s))return s.split('-').reverse().join('.');
 if(/^\d{4}-\d\d$/.test(s))return monthNames[Number(s.slice(5))-1]+' '+s.slice(0,4);
 return s.replace('n.d.','без даты').replace('updated','обновлено').replace('revised','пересмотрено').replace('survey:','опрос').replace('2026 Q2','II кв. 2026');
}
const months={Jan:'янв',Feb:'фев',Mar:'мар',Apr:'апр',May:'май',Jun:'июн',Jul:'июл',Aug:'авг',Sep:'сен',Oct:'окт',Nov:'ноя',Dec:'дек',Q1:'I кв.',Q2:'II кв.',Q3:'III кв.',Q4:'IV кв.'};
const period=s=>s.replace(/^(\d{4}) (Q\d)$/,'$2 $1').replace(' data vintage','').replace(/[A-Z][a-z]{2}|Q\d/g,w=>months[w]||w);
const chartLabel=n=>({Unemployment:'Безработица',Underemployment:'Работа без требования диплома','High AI exposure':'Высокая применимость ИИ','Least AI exposure':'Наименьшая применимость ИИ'}[n]||n);
const cardLabels={
  'dorn-swiss-unemployment-2026':'Сравнение профессий',
  'fairlie-wu-graduates-2026':'Выпускники вузов',
  'emanuel-harrington-pallais-proximity-2026':'Наставничество и обратная связь'
};
const qualifications={
 'northeastern-ai-in-hiring-room-2026':['Один опрос, две базы расчёта','Связанные оценки','Из 8 174 участников, влияющих на наём, 8 163 ответили на вопрос об ИИ. Из них 12% сообщили о сокращении найма новичков, 3% о росте. Если учитывать только 47% респондентов, которым задали уточняющий вопрос, эти доли составляют 26% и 7%. Остальные 53% уточняющий вопрос пропустили.'],
 'reed-december':['Вакансии для выпускников на Reed','Требует уточнения','В июле Reed приводила значения около 180 тыс. и 50 тыс. В декабре пресса сообщила о снижении со 180 тыс. до 40 тыс. примерно за четыре года. Неясны период подсчёта, удаление повторов, охват и база сравнения. По этим цифрам нельзя судить о стране или вкладе ИИ.'],
 'iab-apprenticeships':['Ученичество и ИИ в Германии','Ожидаем полную работу','В описании проекта IAB за 2019–2024 годы указано относительное сокращение вакансий на 3,5% в профессиях с более широкой применимостью ИИ. Дата работы и полная методика недоступны. Снижение на 3,5% по данным BIBB относится к новым договорам в другой период.'],
 'bgi-fewer-rungs-shortfall-2026':['Оценка отставания занятости в США','Уже учтено','Разница в 1,5 млн получена при сравнении занятости всех возрастов с продолжением допандемического роста. Повторный комментарий к этой оценке не добавляет ещё одного наблюдения.'],
 'korea-detail':['Данные Южной Кореи по пятилетним возрастным группам','Использован диапазон 20–29 лет','Официальная сводка подтверждает изменение в группе 20–29 лет. Отдельное значение для 20–24-летних не удалось сверить с полным приложением, поэтому его нет в расчётах.']
};
let original,ru,metadata,evidence,reviews,trends,recovery,comparisons,page=0;
const pageSize=12;
async function loadJSON(path){
 const r=await fetch(path+'?v=20261230ru1');
 if(!r.ok)throw Error(path);
 return r.json();
}
async function boot(){
 const get=name=>loadJSON('../data/'+name+'.json');
 const [raw,notes,t,z,c,checks,local]=await Promise.all([...['evidence','december_2026_metadata','trends','recovery','comparisons','december_review'].map(get),loadJSON('content.json')]);
 original=Object.fromEntries(raw.map(d=>[d.id,d]));
 ru=local;
 metadata=Object.fromEntries(notes.map(x=>[x.id,x]));
 evidence=raw.map(d=>{
   const text=ru.records[d.id];
   const m=metadata[d.id];
   if(!text||!ru.streams[d.stream]||!ru.geography[d.geography])throw Error('Нет русской записи для '+d.id);
   const v={...d,...text,stream:ru.streams[d.stream],geography:ru.geography[d.geography],date:dateLabel(d.date)};
   v.keywords=normalize([...Object.values(d),...Object.values(v),titleSignal(d.signal),m?.source_title,m?.observation_period].join(' '));
   return v;
 });
 reviews=checks.map(x=>{const [label,status,note]=qualifications[x.id];return {...x,label,status,note}});
 const remarks={
 'Quarterly youth rates are repeated for months in each quarter.':'Квартальное значение для молодёжи повторяется во всех месяцах квартала.',
 'No matching 25+ rate after Q2 in this table.':'После II квартала нет сопоставимых данных для группы от 25 лет.',
 'Rolling quarters labeled by their middle month.':'Скользящие кварталы обозначены средним месяцем.',
 'Only Q2 is available in this selection.':'За выбранный период есть данные только за II квартал.',
 'Unadjusted. Excluded from the seasonally adjusted comparison.':'Без сезонной поправки. Страна исключена из общего подсчёта.'
 };
 comparisons={england:c.england,oecd:c.oecd.map(x=>({...x,area:ru.countries[x.area],note:remarks[x.note]||''}))};
 trends=t;recovery=z;
 for(const [id,k] of [['geoFilter','geography'],['streamFilter','stream']]){
   const el=$('#'+id);
   unique(evidence.map(d=>d[k])).sort((x,y)=>x.localeCompare(y,'ru')).forEach(v=>el.add(new Option(v,v)));
 }
 $('#statusEvidence').textContent=recordsCount(evidence.length)+' · в декабре добавлено '+notes.length;
 renderLedger();renderSources();renderRecovery();renderTrends();renderAttribution();bind();populated();
}
function tab(headers,rows){
 return '<table class="stat-table"><thead><tr>'+headers.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((s,i)=>i?'<td>'+s+'</td>':'<th scope="row">'+s+'</th>').join('')+'</tr>').join('')+'</tbody></table>';
}
function drawStarts(){
 const start=comparisons.england[+$('#compareStart').value],end=comparisons.england.at(-1);
 const a=[['До 19 лет','under_19'],['19–24','age_19_24'],['От 25 лет','age_25_plus'],['До 25 лет','under_25'],['Все возрасты','all_ages']];
 const vals=a.map(([n,k])=>end[k]-start[k]),mx=Math.max(...vals.map(Math.abs));
 $('#ageBars').innerHTML=a.map(([n,k],i)=>{
   const v=vals[i],w=49*Math.abs(v)/mx;
   return '<div class="age-row'+(i>=3?' subtotal':'')+'"><span>'+n+'</span><span class="bar-track" aria-hidden="true"><i class="'+(v<0?'fall':'rise')+'" style="left:'+(v<0?50-w:50)+'%;width:'+w+'%"></i></span><b>'+signed(v,0)+'</b></div>'
 }).join('');
 $('#startTable').innerHTML=tab(['Возраст',start.academic_year,end.academic_year,'Изменение'],a.map(([n,k],i)=>[n,num(start[k]),num(end[k]),signed(100*vals[i]/start[k])+'%']))+'<p class="era-note">Группа до 25 лет объединяет первые две строки. Значения округлены до десятков. Возраст на момент начала обучения не говорит о том, работал ли ученик раньше.</p>';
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
 if(!a.options.length){
  const sorted=[...regions].sort((a,b)=>a.group===b.group?(a.group==='Aggregate'?0:a.name.localeCompare(b.name,'ru')):(a.group==='Aggregate'?-1:1));
  sorted.forEach(r=>a.add(new Option(r.name,r.name)));
 }
 const r=regions.find(r=>r.name===a.value), eligible=regions.filter(r=>r.available&&r.sa&&r.group==='Country');
 const wider=eligible.filter(t=>t.move>0).length,narrower=eligible.filter(t=>t.move<0).length,flat=eligible.length-wider-narrower;
 const yn='youth_rate_pct',an='rate_25plus_pct',label=p=>({Q2:'II кв.',Q3:'III кв.',Aug:'Август',Sep:'Сентябрь',Oct:'Октябрь'})[p];
 const value=v=>v===null?'нет данных':dec(v)+'%';
 let words='',graph='';
 if(r.available){
  const max=Math.max(...[r.start,r.end].flatMap(x=>[x[yn],x[an]]))*1.13;
  graph='<div class="bar-legend"><span>'+label(periods[0])+' 2026</span><span>'+label(periods[1])+' 2026</span></div>'+[[yn,'15–24 года'],[an,'От 25 лет']].map(([key,age])=>'<div class="country-group"><b>'+age+'</b>'+[r.start,r.end].map(row=>'<div class="country-row"><span>'+label(row.period)+'</span><i><em style="width:'+row[key]/max*100+'%"></em></i><strong>'+value(row[key])+'</strong></div>').join('')+'</div>').join('');
  const msg=r.move<0?'Разрыв сократился на '+showGap(-r.move):r.move>0?'Разрыв вырос на '+showGap(r.move):'Разрыв не изменился';
  words='<div class="kicker">'+r.name+'</div><h3>'+msg+'</h3><p>Разница в уровнях безработицы изменилась с '+dec(r.start.gap_pp)+' до '+showGap(r.end.gap_pp)+'. Изменение в младшей группе составило '+signed(diff(r.end[yn],r.start[yn]))+' п. п., в старшей '+signed(diff(r.end[an],r.start[an]))+' п. п.</p>';
  if(!r.move)words=words.replace('Разница в уровнях безработицы изменилась с '+dec(r.start.gap_pp)+' до ','Разница в оба периода составляла ');
 }else{
  graph='<h3>'+r.name+'</h3>'+tab(['Возраст',...periods.map(label)],[[yn,'15–24'],[an,'25+']].map(([key,age])=>[age,...[r.start,r.end].map(row=>value(row[key]))]));
  words='<h3>Недостаточно данных</h3><p>Для сравнения нужны обе возрастные группы за оба периода. Пропуски не заменяются оценками или нулями.</p>';
 }
 const scope='В сравнение вошли страны с полными сезонно скорректированными данными ('+eligible.length+'). Рост разрыва отмечен в '+wider+', сокращение в '+narrower+'. Без изменений при данном округлении осталось '+flat+'.';
 $('#countryChart').innerHTML=graph;
 $('#countryRead').innerHTML=words+(r.note?'<p>'+r.note+'</p>':'')+'<p class="sample">'+scope+'</p>';
 $('#allCountries').innerHTML=tab(['Страна или группа',...periods.map(v=>label(v)+' · 15–24 / 25+'),...periods.map(v=>label(v)+' · разрыв'),'Изменение (п. п.)'],regions.map(c=>[c.name+(c.sa?'':' *'),...[c.start,c.end].map(row=>[row[yn],row[an]].map(value).join(' / ')),...[c.start,c.end].map(x=>x.gap_pp===null?'нет данных':showGap(x.gap_pp)),c.available?signed(c.move):'нет данных']))+'<p class="era-note">* Без сезонной поправки. Расчёт по опубликованным значениям с одним десятичным знаком. Знак «+» означает рост разрыва.</p>';
}
function populated(){
 $('#compareStart').onchange=drawStarts; $('#area').onchange=drawCountries;$('#window').onchange=drawCountries;
 drawStarts();drawCountries();
 $('#checks').innerHTML=reviews.map(x=>'<article><span class="kicker">'+x.status+'</span><h3>'+x.label+'</h3><p>'+x.note+'</p>'+ext(x.url,'Источник')+(x.other?' · '+ext(x.other,'Ранние данные'):'')+'</article>').join('');
 document.querySelectorAll('[data-entry]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();openDetail(a.dataset.entry)}));
 document.querySelectorAll('[data-release]').forEach(a=>a.addEventListener('click',()=>resetAll(a.dataset.release)));
 $('#query').oninput=()=>renderLedger();$('#edition').onchange=()=>renderLedger();
 $('#prevPage').onclick=()=>turnPage(-1);$('#nextPage').onclick=()=>turnPage(1);
 $('#exportSelection').onclick=()=>{
  const data=filtered().map(d=>original[d.id]);if(!data.length)return;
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
 const what=$('#edition').value,q=normalize($('#query').value.trim());
 return evidence.filter(d=>{
  const m=metadata[d.id],recent=m?.publication_date.startsWith('2026-12');
  if(what==='new'&&!m||what==='prior'&&m||what==='dec'&&!recent||what==='earlier'&&(!m||recent))return false;
  for(const [id,k] of [['geoFilter','geography'],['streamFilter','stream'],['signalFilter','signal'],['aiFilter','ai_specific']]){
   const v=$('#'+id).value;if(v!=='all'&&v!==d[k])return false;
  }
  return !q||matches(d.keywords,q)
 }).sort((a,b)=>Boolean(metadata[b.id])-Boolean(metadata[a.id]));
}
function turnPage(n){renderLedger(page+n);$('#ledger').scrollIntoView({block:'start'});$('#ledger .ledger-row')?.focus({preventScroll:true})}
function renderLedger(request=0){
 page=typeof request==='number'?request:0;
 const rows=filtered(), size=rows.length,pages=Math.ceil(size/pageSize);
 $('#evidenceCount').textContent=recordsCount(size);
 $('#prevPage').disabled=page===0;$('#nextPage').disabled=page+1>=pages;$('#exportSelection').disabled=!size;
 $('#pageNumber').textContent=size?'Страница '+(page+1)+' из '+pages:'Нет совпадений';
 $('#ledger').innerHTML=rows.slice(page*pageSize,(page+1)*pageSize).map(d=>'<article class="ledger-row" role="button" tabindex="0" data-id="'+d.id+'"><div class="stream">'+escapeHtml(d.stream)+'<small>'+escapeHtml(d.date)+'</small></div><div class="geo">'+escapeHtml(d.geography)+'<br>'+escapeHtml(d.source)+'</div><h3>'+escapeHtml(d.headline)+'</h3><div class="metric">'+escapeHtml(d.metric)+'</div><div class="pill '+d.signal+'">'+titleSignal(d.signal)+'</div></article>').join('')||'<p>Нет подходящих записей. Попробуйте более общий запрос или сбросьте фильтры.</p>';
 document.querySelectorAll('.ledger-row').forEach(el=>{el.onclick=()=>openDetail(el.dataset.id);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openDetail(el.dataset.id)}}});
}
function openDetail(id){
 const d=evidence.find(x=>x.id===id);if(!d)return;
 const m=metadata[id],esc=escapeHtml,more=reviews.find(x=>x.id===id);
 const block=(label,txt)=>'<div class="detail-box"><b>'+label+'</b><p>'+esc(txt)+'</p></div>';
 const sources=m?.source_urls||[d.url];
 const tier={'Tier 1':'1 · официальные данные','Tier 2':'2 · отрасли и платформы','Tier 3':'3 · исследования и обзоры'}[d.tier];
 let info=block('География и охват',d.geography)+block('Источник и дата',d.source+' · '+d.date);
 if(d.period)info+=block('Период наблюдения',d.period)+block('Кого или что изучали',d.population)+block('Метод',d.design)+block('Проверка в исходном реестре',d.verification);
 info+=block('Тип данных',d.stream)+block('Категория источника',tier)+block('Изучается ли ИИ',ai[d.ai_specific]);
 const other=m?.related_existing_ids.map(k=>evidence.find(x=>x.id===k)).filter(Boolean)||[];
 $('#dialogContent').innerHTML='<div class="detail"><div class="topline"><span class="pill '+d.signal+'">'+titleSignal(d.signal)+'</span><a class="version-link" href="../#record-'+id+'" hreflang="en">Запись на английском</a></div><h2>'+esc(d.headline)+'</h2><div class="metric-big">'+esc(d.metric)+'</div><p>'+esc(d.detail)+'</p><aside class="companion"><h3>Что важно учесть</h3><p>'+esc(d.caveat)+'</p></aside>'+(more?'<aside class="companion"><h3>Уточнение в декабре</h3><p>'+esc(more.note)+'</p>'+ext(more.url,'Дополнительная публикация')+'</aside>':'')+'<div class="detail-grid">'+info+'</div>'+(m?'<div class="original-title"><small>Название в оригинале</small><p>'+esc(m.source_title)+'</p></div>':'')+'<div class="byline downloads">'+sources.map((url,j)=>ext(url,j?'Дополнительный источник '+j:'Первоисточник')).join('')+'</div>'+(other.length?'<h3>Связанные наблюдения</h3>'+other.map(x=>'<button class="related" data-related="'+x.id+'">'+esc(x.headline)+'</button>').join(''):'')+'</div>';
 const dialog=$('#detailDialog');
 dialog.querySelectorAll('.related').forEach(b=>b.onclick=()=>openDetail(b.dataset.related));
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;$('.dialog-close').focus({preventScroll:true});
}
function renderSources(){
 const names=unique(evidence.map(d=>d.source)).sort((a,b)=>a.localeCompare(b));
 const stats=[[names.length,'Названия источников'],[evidence.length,'Наблюдения'],[unique(evidence.map(d=>d.geography)).length,'Страны и группы'],[unique(evidence.map(d=>d.stream)).length,'Типы данных']];
 $('#sourceSummary').innerHTML=stats.map(([n,k])=>'<div class="source-stat"><b>'+n+'</b><span>'+k+'</span></div>').join('');
 $('#sourceList').innerHTML=names.map(name=>{
  const items=evidence.filter(d=>d.source===name);
  const links=[...new Map(items.map(d=>[d.url,d])).values()];
  return '<article class="source-item"><div><h3>'+escapeHtml(name)+'</h3><p>'+recordsCount(items.length)+'</p><ul class="source-links">'+links.map(d=>'<li>'+ext(d.url,d.headline+' · '+d.date+' ↗')+'</li>').join('')+'</ul></div></article>';
 }).join('');
}
function renderAttribution(){
 $('#attributionGrid').innerHTML=Object.entries(cardLabels).map(([id,label])=>{
  const d=evidence.find(item=>item.id===id);
  return '<article class="attribution-card"><span class="micro">'+label+'</span><div class="attribution-metric">'+escapeHtml(d.metric)+'</div><h3>'+escapeHtml(d.headline)+'</h3><p>'+escapeHtml(d.detail)+'</p><div class="attribution-caveat"><b>Ограничение</b>'+escapeHtml(d.caveat)+'</div><a href="#evidence" data-entry="'+id+'">Открыть запись</a> · '+ext(d.url,'Источник ↗')+'</article>';
 }).join('');
}

function renderRecovery(){
 const entries=[
 ['Опрос домохозяйств Великобритании','4,7%','−0,4 п. п. за год','Безработица среди лиц от 16 лет снизилась. Доля занятых в возрасте 16–64 лет выросла на 0,4 п. п. до 75,3%.','У этих двух показателей разные базы расчёта.'],
 ['Наёмные работники всех возрастов','30,3 млн','−34 тыс. за год','По предварительной оценке, число работников за год сократилось на 0,1%. За месяц оно почти не изменилось.','Самозанятые не учитываются.'],
 ['Вакансии в Великобритании','704 тыс.','−3,7% за год','В бюллетене ONS указано на 3 тыс. вакансий меньше, чем в июне–августе.','О пересмотре данных AP2Y см. пояснения к графику вакансий.'],
 ['Приём на постоянную работу','Снижение','Второй месяц подряд','По данным кадровых агентств, темпы снижения замедлились по сравнению с октябрём. Выручка от подбора временного персонала также сократилась.','Опрос показывает направление изменений. Число принятых на работу неизвестно.'],
 ['REC и Lightcast','1 591 797','Активные объявления','По сравнению с октябрём активных объявлений стало на 10,9% меньше. Число новых сократилось на 10,1% до 693 218.','Месячные изменения могут отражать сезонность найма.'],
 ['Объявления на Indeed','−6,6%','За год','За четыре недели индекс объявлений снизился на 2,3% до 72. В феврале 2020 года он составлял 100.','Здесь учтены все объявления. Сравнение с вакансиями для выпускников есть в более ранней публикации.'],
 ['Молодёжь 16–24 лет','14,9%','−1,0 п. п. за год','Безработица снизилась. Доля занятых сократилась с 51,6 до 51,4%, а доля тех, кто не входит в состав рабочей силы, выросла с 38,6 до 39,7%.','Многие из тех, кто не входит в состав рабочей силы, учатся. Ссылки на все три показателя есть в реестре.'],
 ['Наёмные работники до 25 лет','+28 тыс.','За год','В той же публикации по всем возрастам зафиксировано снижение на 34 тыс. человек.','Оценка предварительная. В неё входят и те, кто давно работает.'],
 ['Ученичество до 25 лет','170 940','На 1 290 меньше','До 19 лет обучение начинали реже, в возрасте 19–24 лет чаще. По всем возрастам число начатых программ выросло на 7%.','Только Англия. Начать обучение может и действующий сотрудник.'],
 ['Вакансии для выпускников на Indeed','Около −4%','За год','В той же статье по всем британским объявлениям указано снижение на 6%. Вакансий для выпускников было примерно на пятую часть меньше, чем до пандемии.','Обе цифры приведены в статье от 1 декабря. Точный день наблюдения не указан.'],
 ['Наём выпускников по данным ISE','+4%','Медиана по работодателям 0%','В 2025/26 году опрошенные работодатели приняли на 4% больше выпускников. Без крайних значений рост составил 0,8%. Снижение найма выпускников не было повсеместным.','В основном крупные работодатели с программами набора. Малый и средний бизнес представлен слабо. Набор за год нельзя напрямую сравнивать с изменением вакансий за месяц. Планы на следующий год могут не осуществиться.'],
 ['Первый опыт работы по данным ISE','−8%','Число мест по данным опроса','Заявок на стажировки стало на 27% больше, на практику на 15% больше. Число мест сократилось на 8%. Конкуренция усилилась ещё до выпуска.','Здесь и в данных о найме использованы материалы одного опроса ISE. Считать их независимыми подтверждениями нельзя. Один человек мог подать несколько заявок.'],
 ['Вакансии по данным ONS','707 тыс.','−2,7% за год','В мае–июле 2026 года насчитывалось 707 тыс. вакансий, на 19 тыс. меньше, чем годом ранее. С начала года показатель менялся мало.'],
 ['Активные объявления по данным REC','1,67 млн','+7,7% за год','В июле 2026 года REC насчитала 1,67 млн активных объявлений. Во многих случаях число мест для начинающих восстанавливалось медленнее.'],
 ['Приём на постоянную работу','Без изменений','Июль 2026 года','По данным KPMG и REC, после 45 месяцев непрерывного снижения приём на постоянную работу стабилизировался.'],
 ['Объявления для выпускников','−7%','За год','По оценке Indeed, объявлений было примерно на 7% меньше, чем год назад. Для этого времени года показатель оказался самым низким с 2020 года.'],
 ['Работа на лето','Минимум за 4 года','Август 2026 года','По данным Indeed, объявлений о работе на лето было меньше всего за четыре года. У молодёжи стало меньше возможностей получить первый опыт.'],
 ['LinkedIn. Наём начинающих','Разные результаты','Пять стран','В пяти странах наём на начальные должности лишь немного отставал от найма в целом. В профессиях, где ИИ дополняет труд работников, отставание найма младших сотрудников от общего темпа по профессии составляло 3–10 п. п.']
 ];
 const snapshot=recovery.historical_snapshot;
 const all=[...recovery.broad_market,...recovery.first_rung,...snapshot.broad_market,...snapshot.first_rung];
 const time={'Dec 11, 2026':'11 декабря 2026','England · 2025/26':'Англия · 2025/26','Year-on-year comparison':'Сравнение с прошлым годом','2025/26 recruitment cycle':'Цикл набора 2025/26','2025/26 recruitment cycle; December commentary':'Цикл набора 2025/26 · декабрьский комментарий'};
 if(all.length!==entries.length)throw Error('Требуется обновить данные о найме');
 all.forEach((d,i)=>{
   const [label,metric,change,detail,caveat]=entries[i];
   Object.assign(d,{label,metric,change,detail,caveat,when:time[d.observation_period]||period(d.observation_period||'')});
 });
 $('#recoveryReading').textContent='Среди молодёжи безработица снизилась, а наёмных работников стало больше. При этом доля занятых среди всех 16–24-летних почти не изменилась. Вне рабочей силы оказалось больше молодых людей. В целом по стране наём остаётся слабым.';
 $('#recoveryUpdated').textContent='Данные о начале карьеры неоднозначны. Устойчивого восстановления найма пока не видно.';
 $('#broadMarketLane').innerHTML=recovery.broad_market.map(recoveryItem).join('');
 $('#firstRungLane').innerHTML=recovery.first_rung.map(recoveryItem).join('');
 $('#recoveryLimit').textContent='Уровень безработицы рассчитывают по отношению к рабочей силе, а долю занятых и экономически неактивных по отношению ко всему населению данной группы. Рост числа студентов может повлиять на все три показателя. Общие данные по стране включают молодёжь, а в статистику наёмных работников входят и опытные сотрудники.';
 $('#recoveryRequirement').textContent='В 2027 году стоит сравнить приём начинающих и опытных сотрудников у одних и тех же работодателей за несколько циклов набора. Важно выяснить, кто смог закрепиться на оплачиваемой работе, чему научился и кто отвечал за обучение.';
 $('#recoveryHistoryReading').textContent='Оценка от '+dateLabel(snapshot.updated)+'. В целом по рынку появились первые признаки стабилизации найма. Выпускникам и тем, кто ищет первую работу, по-прежнему было труднее. Данных для уверенного вывода о расхождении пока не хватало.';
 $('#recoveryHistory').innerHTML=[...snapshot.broad_market,...snapshot.first_rung].map(recoveryItem).join('');
}
function recoveryItem(d){
 return '<article class="lane-item '+escapeHtml(d.status)+'"><div><h3>'+escapeHtml(d.label)+'</h3><p>'+escapeHtml(d.detail)+'</p>'+(d.when?'<p class="lane-meta">'+escapeHtml(d.when)+' · публикация '+dateLabel(d.source_date)+'</p>':'')+(d.caveat?'<p class="lane-caveat">'+escapeHtml(d.caveat)+'</p>':'')+ext(d.url,'Первоисточник')+'</div><div class="lane-value"><b>'+escapeHtml(d.metric)+'</b><span>'+escapeHtml(d.change)+'</span></div></article>';
}

const percent=v=>signed(v)+'%';
function table(series,unit){
  return `<div class="table-scroll"><table class="stat-table"><thead><tr><th scope="col">Показатель</th><th scope="col">Период</th><th scope="col">Значение</th><th scope="col">Публикация</th></tr></thead><tbody>${series.flatMap(s=>s.points.map(p=>`<tr><th scope="row">${escapeHtml(chartLabel(s.name))}</th><td>${escapeHtml(period(p.label))}</td><td>${escapeHtml(dec(p.value,unit==='000s'?0:1))}${unit==='000s'?' тыс.':'%'}</td><td>${p.url?`<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener">${escapeHtml(dateLabel(p.source_date))}</a>`:escapeHtml(dateLabel(p.source_date))}</td></tr>`)).join('')}</tbody></table></div>`;
}
function renderTrends(){
  const fed=trends.fedGraduates;
  const un=fed.series.find(s=>s.name==='Unemployment').points;
  const under=fed.series.find(s=>s.name==='Underemployment').points;
  $('#fedUnemp').textContent=`${dec(un.at(-1).value)}%`;
  $('#fedUnder').textContent=`${dec(under.at(-1).value)}%`;
  $('#fedUnempMove').textContent=`${dec(un.at(-2).value)}% → ${dec(un.at(-1).value)}% · со II по III квартал`;
  $('#fedUnderMove').textContent=`${dec(under.at(-2).value)}% → ${dec(under.at(-1).value)}% · со II по III квартал`;
  $('#fedNote').textContent='На конец каждого квартала приводится среднее за три месяца с сезонной поправкой. Безработицу считают в процентах от рабочей силы. Долю работающих на местах, где обычно не требуется высшее образование, считают среди занятых выпускников. По этим данным нельзя установить влияние ИИ.';
  $('#fedRevision').textContent='В ноябрьской таблице за I квартал указаны 5,6% и 41,4% против 5,7% и 41,5% на исходном графике. За II квартал значения при данном округлении совпадают. Пересмотр данных за один и тот же период следует отличать от изменения между кварталами. Исходные цифры сохранены в архиве.';
  $('#fedSource').href=fed.url;
  $('#fedTable').innerHTML=table(fed.series,'%');
  $('#fedArchiveTable').innerHTML=table(fed.vintages[0].series,'%');
  const adp=trends.adpYoungEmployment;
  $('#adpHigh').textContent=percent(adp.series[0].points.at(-1).value);
  $('#adpLow').textContent=percent(adp.series[1].points.at(-1).value);
  $('#adpNote').textContent='Во всех пяти группах занятость сократилась. Общее снижение составило 3,1%. Разница в годовых темпах изменения между крайними группами второй месяц подряд составила 2,9 п. п. Значения в этих группах в двух выпусках совпадают с точностью до десятой доли процента.';
  $('#adpVintage').textContent='Для каждого месяца взяты цифры на дату публикации. Более ранние значения могли впоследствии измениться.';
  $('#adpSource').href=adp.url;
  $('#adpTable').innerHTML=table(adp.series,'%');
  const sg=trends.stanfordGap;
  $('#stanfordStart').textContent=`${sg.points[0].value}%`;
  $('#stanfordEnd').textContent=`${sg.points.at(-1).value}%`;
  $('#stanfordNote').textContent='В августовской работе сопоставили две оценки отставания от темпов роста в группе сравнения. В июле 2025 года оно составляло 15%, к июню 2026 года достигло 19%. Отставание накоплено за весь период. Годовые темпы из ежемесячных публикаций ADP нельзя использовать для продолжения этого ряда.';
  $('#stanfordSource').href=sg.url;
  $('#stanfordTable').innerHTML=table([{name:'Накопленное отставание',points:sg.points}],'%');
  const uk=trends.ukVacancies;
  $('#ukVacTitle').textContent='Вакансии в Великобритании';
  $('#ukVacLatest').textContent=`${uk.latest} тыс.`;
  $('#ukVacPeriod').textContent=period(uk.latest_label);
  $('#ukVacDelta').textContent=`${percent(uk.yoy)} за год по данным бюллетеня`;
  $('#ukVacSource').href=uk.url;
  $('#ukVacNote').textContent='По данным ONS, вакансий стало на 3 тыс. меньше, чем в июне–августе. Последняя оценка за три месяца предварительная. Учтены вакансии для соискателей любого возраста и с любым опытом.';
  $('#ukRevision').textContent='В декабре ONS пересмотрело число вакансий за август–октябрь с 690 до 695 тыс. В декабрьской таблице указано 732 тыс. год назад и 704 тыс. сейчас. По округлённым данным снижение составило 28 тыс. (3,8%). В бюллетене указано снижение на 27 тыс. (3,7%). График построен по таблице, годовое изменение над графиком взято из бюллетеня. За квартал оба источника дают снижение на 3 тыс.';
  drawFed();drawUkVacContext();
  drawLines('#adpChart',adp.series,{min:-5,max:1,ticks:[-5,-3,-1,0,1],unit:'%',detail:'#adpChartDetail',title:'Годовое изменение занятости в возрасте 22–25 лет на дату каждой публикации',colors:['#a84b25','#1769aa']});
  const sources=new Map();
  [fed,adp,sg,uk].forEach(d=>{
    sources.set(d.url,`${d.source} · ${dateLabel(d.source_date)}`);
    (d.series||[]).forEach(s=>s.points.forEach(p=>sources.set(p.url,`${d.source} · ${dateLabel(p.source_date)}`)));
    (d.release_observations||[]).forEach(p=>sources.set(p.url,`${d.source} · ${dateLabel(p.source_date)}`));
  });
  [...recovery.broad_market,...recovery.first_rung].forEach(d=>sources.set(d.url,`${d.label} · ${dateLabel(d.source_date)}`));
  $('#statSources').innerHTML=`<ul>${[...sources].map(([url,label])=>`<li><a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(label)}</a></li>`).join('')}</ul>`;
}
function drawFed(){
  const name=$('#fedMeasure').value;
  const series=trends.fedGraduates.series.filter(s=>s.name===name);
  drawLines('#fedChart',series,{min:name==='Unemployment'?0:35,max:name==='Unemployment'?8:45,ticks:name==='Unemployment'?[0,2,4,6,8]:[35,37.5,40,42.5,45],unit:'%',detail:'#fedChartDetail',title:`${chartLabel(name)} на конец квартала по данным за ноябрь 2026 года`,colors:['#1769aa']});
}
function drawUkVacContext(){
  const uk=trends.ukVacancies,mode=$('#ukVintage').value;
  const points=mode==='archive'?uk.vintages[0].points:mode==='nov'?uk.vintages[1].points:uk.points;
  const caption=mode==='archive'?'Августовский график по май–июль 2026 года включительно':mode==='nov'?'Таблица AP2Y от 17 ноября 2026 года по август–октябрь включительно':'Таблица AP2Y от 15 декабря 2026 года по сентябрь–ноябрь включительно. Последняя оценка предварительная.';
  $('#ukVacLatest').textContent=points.at(-1).value+' тыс.';
  $('#ukVacPeriod').textContent=period(points.at(-1).label);
  $('#ukVacDelta').textContent=mode==='archive'?'Архивный ряд':mode==='nov'?'−5,0% за год по ноябрьскому бюллетеню':'−3,7% за год по декабрьскому бюллетеню';
  $('#ukVacNote').textContent=mode==='current'?'По данным ONS, вакансий стало на 3 тыс. меньше, чем в июне–августе. Последняя оценка за три месяца предварительная. Учтены вакансии для соискателей любого возраста и с любым опытом.':'Здесь показаны прежние оценки. Выберите декабрьскую таблицу, чтобы увидеть пересмотренные данные.';
  $('#ukVacSource').href=mode==='current'?uk.url:mode==='nov'?uk.release_observations.find(d=>d.source_date==='2026-11-17').url:uk.vintages[0].url;
  $('#ukVacSource').textContent=mode==='current'?'Ряд AP2Y от ONS':'Ранняя публикация ONS';
  $('#ukVintageCaption').textContent=caption;
  $('#ukTable').innerHTML=table([{name:'Вакансии в Великобритании',points}],'000s');
  drawLines('#ukVacChart',[{name:'Вакансии в Великобритании',points}],{min:650,max:760,ticks:[650,675,700,725,750],unit:'000s',detail:'#ukChartDetail',title:caption,colors:['#1769aa']});
}
function drawLines(selector,series,config){
  const svg=$(selector),W=560,H=240,ml=config.unit==="000s"?77:55,mr=20,mt=24,mb=43;
  const labels=series[0].points.map(p=>p.label),n=labels.length;
  const x=i=>ml+i/(n-1||1)*(W-ml-mr),y=v=>mt+(config.max-v)/(config.max-config.min)*(H-mt-mb);
  const suffix=config.unit==='000s'?' тыс.':'%';
  const grid=config.ticks.map(v=>`<line x1="${ml}" x2="${W-mr}" y1="${y(v)}" y2="${y(v)}" class="chart-grid ${v===0?'zero':''}"/><text x="${ml-9}" y="${y(v)+5}" text-anchor="end">${String(v).replace('.',',').replace('-','−')}${suffix}</text>`).join('');
  const selected=n<=4?labels.map((_,i)=>i):[0,Math.floor((n-1)/2),n-1];
  const axis=selected.map(i=>`<text x="${x(i)}" y="${H-13}" text-anchor="${i===0?'start':i===n-1?'end':'middle'}">${escapeHtml(period(labels[i]))}</text>`).join('');
  const paths=series.map((s,j)=>{
    const color=config.colors[j],path=s.points.map((p,i)=>`${i?'L':'M'}${x(i)},${y(p.value)}`).join(' ');
    return `<path d="${path}" fill="none" stroke="${color}" stroke-width="3" ${j?'stroke-dasharray="7 4"':''}/>`+s.points.map((p,i)=>{
      const value=`${dec(p.value,config.unit==='000s'?0:1)}${suffix}`,desc=`${chartLabel(s.name)} · ${period(p.label)} · ${value} · ${p.source_date?dateLabel(p.source_date):'исходный график'}`;
      return `<circle cx="${x(i)}" cy="${y(p.value)}" r="5" fill="${color}" stroke="white" stroke-width="1.5" tabindex="0" role="button" aria-label="${escapeHtml(desc)}" data-series="${j}" data-point="${i}"><title>${escapeHtml(desc)}</title></circle>`;
    }).join('');
  }).join('');
  svg.setAttribute('aria-label',config.title);
  svg.innerHTML=`<title>${escapeHtml(config.title)}</title>${grid}${axis}${paths}`;
  const describe=(j,i)=>{const s=series[j],p=s.points[i];$(config.detail).textContent=`${chartLabel(s.name)} · ${period(p.label)} · ${dec(p.value,config.unit==='000s'?0:1)}${suffix} · дата публикации · ${p.source_date?dateLabel(p.source_date):'исходный график'}`;};
  svg.querySelectorAll('circle').forEach(c=>{
    const show=()=>describe(+c.dataset.series,+c.dataset.point);
    c.addEventListener('mouseenter',show);c.addEventListener('focus',show);c.addEventListener('click',show);
    c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show();}});
  });
  describe(0,n-1);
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
  console.error(err); $('#statusEvidence').textContent='Не удалось загрузить данные. Вы можете скачать реестр или открыть обзор.';
  const count=$('#evidenceCount'); if(count)count.textContent='Не удалось загрузить данные';
});
