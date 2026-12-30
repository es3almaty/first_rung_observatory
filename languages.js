// Both editions work without this enhancement. Preserve section and observation links.
(() => {
 const link=document.querySelector('.language-switch');
 if (!link || !document.querySelector('#overview')) return;
 const base=link.getAttribute('href');
 const sync=()=>{
   const h=location.hash;
   link.setAttribute('href',base+((h==='#december-ledger'||(document.getElementById(h.slice(1))&&h!=='#briefing'))?h:''));
 };
 sync();
 window.addEventListener('hashchange',sync);
 // Tables, charts and the ledger increase the height above deep links after loading.
 const initial=location.hash;
 const section=document.getElementById(initial.slice(1));
 const checks=document.getElementById('checks');
 if(section&&checks&&!section.closest('#previous')){
   const align=()=>requestAnimationFrame(()=>{
     if(initial===location.hash) section.scrollIntoView({behavior:'instant',block:'start'});
   });
   if(checks.childElementCount)align();
   else{
     const ready=new MutationObserver(()=>{ready.disconnect();align()});
     ready.observe(checks,{childList:true});
   }
 }
 if(document.documentElement.lang!=='en')return;
 const content=document.getElementById('dialogContent');
 let current='';
 const remember=e=>{
   const row=e.target.closest('[data-id],[data-entry]');
   if(row)current=row.dataset.id||row.dataset.entry;
 };
 const fromURL=()=>{current=location.hash.startsWith('#record-')?location.hash.slice(8):''};
 fromURL();
 window.addEventListener('hashchange',fromURL,true);
 document.addEventListener('click',remember,true);
 document.addEventListener('keydown',remember,true);
 new MutationObserver(()=>{
   const top=content.querySelector('.topline');
   if(!top||!current||top.querySelector('.version-link'))return;
   const ru=document.createElement('a');
   ru.href=base+'#record-'+encodeURIComponent(current);
   ru.className='version-link';
   ru.lang=ru.hreflang='ru';
   ru.textContent='Запись на русском';
   top.append(ru);
 }).observe(content,{childList:true});
})();
