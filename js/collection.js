// Duplicate rewards are tracked separately from fragments and rarity statistics.
const CollectionDesk = (() => {
  const costs = [];
  const scenes = [['原野',0],['晴空',3],['落霞',12],['极光',40],['星海',100]];
  const pool = CARDS.filter(c=>!c.hidden);
  const tiers = RARITY_LIST.map(r=>pool.filter(c=>c.rarity===r.id && !c.start));
  const starPool = RARITY_LIST.map(r=>pool.filter(c=>c.rarity===r.id));
  const root = document.getElementById('collection-desk');
  let page='', tier=0, cache='', data, previous, reveal=null;
  const counter = i=>'<span data-stamps="'+i+'"></span>';
  const count = i=>S.stamps[RARITY_LIST[i].id] || 0;
  const button = (action,text,cls='',disabled=false)=>
    `<button type="button" class="cd-btn ${cls}" data-desk="${action}" ${disabled?'disabled':''}>${text}</button>`;
  const speed = p=>fmtInterval(intervalForPower(p));
  const known = c=>S.owned[c.id] || RARITIES[c.rarity].order<4;
  const name = c=>known(c)?effName(c):RARITIES[c.rarity].name+' · ？';
  const art = c=>`<span class="cd-art">${artHTML(c)}</span>`;
  function snapshot() {
    const key=[ownedCardCount(),S.eggUpgraded,shinyCountOf(),S.activeCenter].join('/');
    if (data && previous===S && key===data.key) return data;
    previous=S;
    const missing=tiers.map(cards=>cards.filter(c=>!S.owned[c.id]));
    missing.forEach((list,i)=>{ costs[i]=stampCost(i,list.length); });
    const teams=pool.filter(c=>c.formation.length && S.owned[c.id]).map(c=>({
      c, need:formationCardsOf(c.id).filter(m=>!S.owned[m.id]), full:formationPowerFull(c.id)
    }));
    const complete=teams.filter(t=>!t.need.length).length;
    const near=teams.filter(t=>t.need.length).sort((a,b)=>a.need.length-b.need.length || b.full-a.full);
    const priority=new Set(near.filter(t=>t.need.length===1).map(t=>t.need[0].id));
    const best=CARD_MAP[strongestCard()];
    data={key,missing,complete,near,best,priority};
    return data;
  }
  function exchange(i,id) {
    const r=RARITY_LIST[i];
    if (!r || count(i)<costs[i]) return false;
    const cards=tiers[i].filter(c=>!S.owned[c.id]);
    if (!cards.length) return false;
    const c=i>=4 ? cards[Math.floor(Math.random()*cards.length)] : cards.find(x=>x.id===id);
    if (!c) return false;
    S.stamps[r.id]-=costs[i];
    S.owned[c.id]=1;
    S.ownedAt[c.id]=Date.now();
    if (S.hunt===c.id) S.hunt='';
    S.log.unshift({t:Date.now(),cardId:c.id,isNew:true,frag:0});
    S.log.length=Math.min(S.log.length,12);
    reveal=c;
    checkAchievements();
    toast('寻卡成功 · '+effName(c),'rc-'+r.id,4000);
    return true;
  }
  function huntPanel(d,target) {
    const list=d.missing[tier];
    const tabs=RARITY_LIST.map((r,i)=>button('tier:'+i,
      r.name+(d.missing[i].length?(count(i)>=costs[i]?' ✓':''):' · 齐'),tier===i?'selected':'')).join('');
    const options=list.slice().sort((a,b)=>Number(d.priority.has(b.id))-Number(d.priority.has(a.id)));
    const selected=options.find(c=>c===target);
    const ready=count(tier)>=costs[tier];
    const intro='<p>抽卡或开蛋时，每张重复卡额外给 1 枚同色印记。白至紫可点选，金及以上随机补一张缺卡。黑卡缺得越少，补卡越便宜，最低 3 枚。</p>';
    let html=intro+'<div class="cd-tabs">'+tabs+'</div>';
    if (!list.length) {
      const cards=starPool[tier].filter(c=>S.owned[c.id]);
      const left=cards.filter(c=>!S.stars[c.id]);
      const cost=costs[tier];
      html+='<p>本档已集齐 · 星标 '+(cards.length-left.length)+' / '+cards.length+' · 现有 '+counter(tier)+' 枚印记</p>';
      if (!left.length) return html+'<strong>本档星标已集齐 ★</strong>';
      return html+'<p>点选消耗 '+cost+' 枚印记，给卡片加上永久星标。</p><div class="cd-list">'+
        left.map(c=>button('star:'+c.id,art(c)+effName(c),'',count(tier)<cost)).join('')+'</div>';
    }
    const label=tier>=4?'揭晓新卡':selected?'换取'+effName(selected):'先选一张卡';
    html+=`<div class="cd-line"><strong>${RARITY_LIST[tier].name}印记 ${counter(tier)} / ${costs[tier]}</strong>
      <span>还差 ${list.length} 张</span>${button('claim:'+tier+':'+(selected?.id||''),label,'selected',!ready||(!selected&&tier<4))}</div>`;
    if (tier<4) html+='<div class="cd-list">'+options.map(c=>button('pin:'+c.id,
      art(c)+'<span>'+effName(c)+(d.priority.has(c.id)?'<small>可补齐编队</small>':'')+'</span>',c===selected?'chosen':'')).join('')+'</div>';
    return html;
  }
  function teamPanel(d) {
    if (!d.near.length) return '<p>已拥有的中心卡都已集齐队员。</p>';
    return '<p>优先显示缺卡最少的队伍。点选白至紫卡可追踪寻卡进度。</p><div class="cd-list cd-teams">'+d.near.map(({c,need,full})=>
      `<div><strong>${effName(c)}</strong> · 缺 ${need.length} 张<br>战力 ${fmtBig(formationPowerOf(c.id))} → ${fmtBig(full)} · 集齐后 ${speed(full)}
       <div class="cd-tabs">${need.map(m=>known(m)?button('track:'+m.id,name(m)):'<span>'+name(m)+'</span>').join('')}</div></div>`).join('')+'</div>';
  }
  function render() {
    const d=snapshot();
    const target=S.hunt && !S.owned[S.hunt] ? CARD_MAP[S.hunt] : null;
    const ready=d.missing.findIndex((a,i)=>a.length && count(i)>=costs[i]);
    const focus=target?RARITIES[target.rarity].order:ready>=0?ready:d.missing.findIndex(a=>a.length);
    const scene=d.complete>=scenes[S.landscape][1]?S.landscape:0;
    const box=document.querySelector('.monster-box');
    if (box.dataset.scene!==String(scene)) box.dataset.scene=scene;
    const best=formationPowerOf(d.best.id);
    const next=scenes.find(x=>x[1]>d.complete);
    const summary=focus<0?'全图鉴 · ★ '+Object.keys(S.stars).length+' / '+pool.length:(target?effName(target):RARITY_LIST[focus].name+'寻卡')+' · '+counter(focus)+' / '+costs[focus];
    const banner=reveal?`<div class="cd-line cd-reveal">${art(reveal)}<strong>新伙伴 · ${effName(reveal)}</strong>${button('dismiss','收下')}</div>`:'';
    const upgrade=best>activePower()? `<div class="cd-line cd-up"><span>${effName(d.best)}队 · ${speed(activePower())} → ${speed(best)}</span>${button('equip:'+d.best.id,'换上最强队')}</div>`:'';
    const html=banner+upgrade+`<div class="cd-line"><div><strong>${summary}</strong>
      <small>已集齐 ${d.complete} 支编队${next?' · 再集齐 '+(next[1]-d.complete)+' 支解锁「'+next[0]+'」':' · 全部风景已解锁'}</small></div>
      <div class="cd-tabs">${['寻卡','编队','风景'].map((t,i)=>button('page:'+i,t+(i===0&&ready>=0?' ●':''),page===String(i)?'selected':'')).join('')}</div></div>`+
      (page==='0'?huntPanel(d,target):page==='1'?teamPanel(d):page==='2'?'<div class="cd-tabs">'+scenes.map(([title,n],i)=>button('scene:'+i,title+(n>d.complete?' · '+n+' 队':''),scene===i?'selected':'',n>d.complete)).join('')+'</div>':'');
    if (html!==cache) {
      const top=root.querySelector('.cd-list')?.scrollTop || 0;
      cache=html;
      root.innerHTML=html;
      if (top && root.querySelector('.cd-list')) root.querySelector('.cd-list').scrollTop=top;
    }
    root.querySelectorAll('[data-stamps]').forEach(el=>{
      const value=fmtBig(count(+el.dataset.stamps));
      if (el.textContent!==value) el.textContent=value;
    });
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-desk]');
    if (!b || b.disabled || e.detail>1) return;
    const [action,id,card]=b.dataset.desk.split(':');
    const d=snapshot();
    if (action==='page') {
      page=page===id?'':id;
      if (page==='0') {
        const ready=d.missing.findIndex((a,i)=>a.length && count(i)>=costs[i]);
        const first=d.missing.findIndex(a=>a.length);
        tier=S.hunt && !S.owned[S.hunt]?RARITIES[CARD_MAP[S.hunt].rarity].order:ready>=0?ready:Math.max(0,first);
      }
    } else if (action==='tier') {
      tier=Number(id);
      const list=root.querySelector('.cd-list');
      if (list) list.scrollTop=0;
    } else if (action==='pin' || action==='track') {
      if (!pool.some(c=>c.id===id && !S.owned[id] && known(c))) return;
      S.hunt=action==='pin' && S.hunt===id?'':id;
      page='0';
      tier=RARITIES[CARD_MAP[id].rarity].order;
    } else if (action==='claim') {
      if (!exchange(Number(id),card)) return;
      page='';
    } else if (action==='star') {
      if (d.missing[tier].length || !starPool[tier].some(c=>c.id===id) || !S.owned[id] ||
          S.stars[id] || count(tier)<costs[tier]) return;
      S.stamps[RARITY_LIST[tier].id]-=costs[tier];
      S.stars[id]=true;
      toast('★ '+effName(CARD_MAP[id])+' 获得星标');
    } else if (action==='equip') {
      if (id!==d.best.id || formationPowerOf(id)<=activePower()) return;
      if (allNests().some(n=>n.a===id||n.b===id) && !confirm('该卡正在家园孵蛋。换上后会重置对应蛋窝，继续吗？')) return;
      setActiveCard(id);
    } else if (action==='scene' && scenes[id]?.[1]<=d.complete) S.landscape=Number(id);
    else if (action==='dismiss') reveal=null;
    Save.write(S);
    renderAll();
  });
  return {render};
})();
