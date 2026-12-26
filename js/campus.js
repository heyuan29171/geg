const Campus = (() => {
  const shapes = {
    battle:'M13 2 4 14h7l-1 8 10-13h-8z',
    rogue:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20z M16 8l-3 6-5 2 3-6z',
    codex:'M12 6C9 4 6 4 2 4v15q5-1 10 1 5-2 10-1V4q-6 0-10 2v14M6 9h2m8 0h2',
    backpack:'M9 5V3q3-2 6 0v2 M4 20V12q0-7 8-7t8 7v8q0 2-2 2H6q-2 0-2-2zM8 21v-7h8v7m-6-11h4',
    achievements:'M6 3h12v5q0 7-6 7T6 8z M6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v5m-5 1h10',
    home:'M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9',
    shop:'M4 10v11h16V10M2 10l2-7h16l2 7q-2 4-5 0-2 4-5 0-3 4-5 0-3 4-5 0zM10 21v-6h4v6',
    settings:'M10 2h4l1 3 3 1 3-1 2 4-3 2v3l2 2-2 3-3-1-2 1-1 3h-4l-1-3-3-1-3 1-2-4 3-2v-3L2 8l2-3 3 1 2-1zM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0',
    clock:'M22 13a10 10 0 1 0-20 0 10 10 0 1 0 20 0M12 7v6l4 2M9 1h6',
    shard:'M2 9l5-6h10l5 6-10 13z M2 9h20M12 22 8 9l4-6 4 6z',
    kills:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
    moon:'M20 15A9 9 0 0 1 9 3a9.5 9.5 0 1 0 11 12z',
    sun:'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
    expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
    chart:'M4 19v-7h3v7zM11 19V4h3v15zM18 19V8h3v11z',
    rate:'M5 19 19 5M9 6a3 3 0 1 0-6 0 3 3 0 1 0 6 0M21 18a3 3 0 1 0-6 0 3 3 0 1 0 6 0'
  };
  const icon = id=>'<svg aria-hidden="true" class="ink-icon i-'+id+'" viewBox="0 0 24 24"><path d="'+shapes[id]+'"/></svg>';
  const buttons=document.querySelectorAll('.tab-btn');
  buttons.forEach(btn=>{
    btn.insertAdjacentHTML('afterbegin',icon(btn.dataset.tab));
    btn.setAttribute('aria-current',btn.classList.contains('active')?'page':'false');
    btn.addEventListener('click',()=>buttons.forEach(b=>b.setAttribute('aria-current',b===btn?'page':'false')));
  });
  document.querySelectorAll('.top-stats .stat').forEach((el,i)=>el.insertAdjacentHTML('afterbegin',icon(['battle','clock','shard','kills'][i])));
  document.querySelectorAll('.side-block h3').forEach((el,i)=>el.insertAdjacentHTML('afterbegin',icon(['backpack','chart','rate'][i])));
  document.querySelectorAll('[data-jump]').forEach(b=>b.addEventListener('click',()=>document.querySelector('[data-tab="'+b.dataset.jump+'"]').click()));
  document.querySelectorAll('.more-filter').forEach(b=>b.addEventListener('click',()=>{
    const area=document.getElementById(b.getAttribute('aria-controls'));
    area.hidden=!area.hidden;
    b.setAttribute('aria-expanded',String(!area.hidden));
    b.textContent=area.hidden?'更多筛选':'收起筛选';
  }));
  document.querySelectorAll('.filter-toolbar').forEach(row=>{
    const area=row.parentElement.querySelector('.advanced');
    const clear=document.createElement('button');
    clear.className='filter-reset';
    clear.textContent='清空筛选';
    clear.hidden=true;
    clear.onclick=()=>{
      if(area.id==='codex-advanced'){
        codexFilter=codexSeries=codexOwned=codexShiny=codexComplete='all';
        codexPowerMin=codexPowerMax=codexQuery='';
        renderCodex();
      }else{
        bagFilter=bagComplete=bagShiny='all';
        bagPowerMin=bagPowerMax=bagQuery='';
        renderBackpack();
      }
    };
    row.appendChild(clear);
  });
  function updateFilters(prefix) {
    const active=prefix==='codex'?
      codexFilter!=='all'||codexSeries!=='all'||codexOwned!=='all'||codexShiny!=='all'||codexComplete!=='all'||codexPowerMin||codexPowerMax||codexQuery:
      bagFilter!=='all'||bagComplete!=='all'||bagShiny!=='all'||bagPowerMin||bagPowerMax||bagQuery;
    document.getElementById(prefix+'-advanced').parentElement.querySelector('.filter-reset').hidden=!active;
  }
  const theme=document.getElementById('theme-shortcut');
  theme.innerHTML=icon('moon')+icon('sun');
  theme.onclick=()=>document.getElementById('btn-theme').click();
  const full=document.getElementById('full-screen');
  full.innerHTML=icon('expand');
  full.hidden=!document.fullscreenEnabled;
  full.onclick=async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { toast('浏览器未开启全屏'); }
  };
  const total=CARDS.filter(c=>!c.hidden).length;
  let last=-1;
  function progress() {
    const n=ownedCardCount();
    if(n===last) return;
    last=n;
    document.getElementById('mobile-shelf').textContent='图鉴 '+n+' / '+total;
    document.getElementById('shelf-count').textContent=n+' / '+total;
    document.getElementById('shelf-fill').style.width=(n/total*100)+'%';
  }
  return {progress,updateFilters};
})();
