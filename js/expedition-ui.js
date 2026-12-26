// Unlike the battle timer, the notebook and choice controls update only on actions.
const ExpeditionUI = (() => {
  let section = 'training';
  const tiers = ['普通','稀有','传说'];
  const mechanism = key => CONFIG.ROGUE.MECHANICS[key].label;
  const tierTag = tier => '<span class="ex-tier tier-'+tier+'">'+tiers[tier]+'</span>';
  const strip = (label,value) => '<div class="ex-between"><span>'+label+'</span><b>'+value+'</b></div>';
  const progress = (now,max) => '<div class="ex-track"><i style="width:'+Math.max(0,Math.min(100,now/max*100))+'%"></i></div>';
  const bossList = () => ENEMIES.filter(e=>e.kind==='boss');
  const picture = e => e.image ? '<img class="art-img" src="'+e.image+'" alt="">' : artHTML(CARD_MAP[e.card]);
  const badge = key => '<span class="ex-badge">✦ '+mechanism(key)+'</span>';
  function relicInfo(item) {
    return '<span class="ex-relic-icon">'+item.icon+'</span><span class="ex-copy"><b>'+item.name+'</b> '+tierTag(item.tier)+'<small>'+item.desc+'</small></span>';
  }
  function relicBag(ids) {
    const items=ids.map(id=>RELICS.find(r=>r.id===id)).filter(Boolean);
    return items.length ? '<details class="ex-kit"><summary>本局遗物 · '+items.length+' 件　'+items.map(r=>r.icon).join(' ')+'</summary><div class="ex-catalog">'+
      items.map(r=>'<div class="ex-item">'+relicInfo(r)+'</div>').join('')+'</div></details>' : '';
  }
  function guide() {
    return '<details class="rogue-help"><summary>玩法与融合配方</summary>'+
      '<p>每段立约 4～99 波。完成后锁定本段金币，长约提高本段基础金币倍率。超时或中途撤退会失去本段未锁定的收入。</p>'+
      '<p>普通冒险每通关一波，按开局抽速折算 '+CONFIG.ROGUE.FRAG_WAVE_SECS*CONFIG.ROGUE.FRAG_EQUIV_MULT+' 秒的平均重复卡碎片收益。每 10 波另奖里程碑碎片。</p>'+
      '<p>上阵和换入各消耗一份卡片，保留最后一份，结算后不返还。队员每升 3 级给所属流派加一层，首次升到 3 级时超进化。</p>'+
      '<p>点击亮起的敌人能命中弱点。每 10 波遇到首领，击败后挑选本局遗物。离开浏览器标签页时冒险暂停。</p>'+
      '<p>以下两种流派各达到 2 层，即可触发对应融合效果。</p>'+
      '<p>配方中的两个流派各达到 2 层时自动融合。单波时限超过 60 秒的部分按比例转为伤害。</p>'+fusionList(FUSIONS,true)+'</details>';
  }
  function fusionList(items,showKeys=false) {
    return items.map(f=>'<div class="ex-combo"><b>'+f.name+'</b> '+(showKeys?mechanism(f.a)+' ＋ '+mechanism(f.b)+' · ':'')+f.desc+'</div>').join('');
  }
  function catalog() {
    const book=S.expedition;
    const bosses=bossList();
    return '<div class="panel ex-book">'+
      '<h3>流派徽章 · '+book.badges.length+' / 8</h3><p>普通冒险通过第 30 波时，获得当前层数最高的流派徽章。</p>'+
      '<div class="ex-badges">'+ROGUE_MECH_ORDER.map(k=>book.badges.includes(k)?badge(k):'<span class="ex-unearned">◇ '+mechanism(k)+'</span>').join('')+'</div>'+
      '<h3>首领图鉴 · '+book.bosses.length+' / '+bosses.length+'</h3><div class="ex-catalog">'+bosses.map(e=>{
        const done=book.bosses.includes(e.id);
        return '<div class="ex-item"><div class="ex-thumb">'+picture(e)+'</div><span class="ex-copy"><b>'+e.name+'</b> <small class="ex-ink">'+(done?'已击败':'待挑战')+'</small><small>'+e.desc+'</small></span></div>';
      }).join('')+'</div>'+
      '<h3>遗物图鉴 · '+book.relics.length+' / '+RELICS.length+'</h3><div class="ex-catalog">'+
      RELICS.map(r=>'<div class="ex-item '+(book.relics.includes(r.id)?'ex-found':'')+'">'+relicInfo(r)+'<span class="ex-mark">'+(book.relics.includes(r.id)?'已收集':'待收集')+'</span></div>').join('')+'</div></div>';
  }
  function wardrobe() {
    const book=S.expedition;
    return '<div class="panel ex-book">'+strip('<b>冒险队员卡框</b>','余额 '+fmtSci(S.coins)+' 金币')+
      '<div class="ex-actions"><button class="btn" data-exp-art>首领卡面 · '+(book.bossArt?'开':'关')+'</button></div>'+
      '<p>击败首领后，冒险队伍中的对应卡可使用首领立绘。'+bossList().map(e=>CARD_MAP[e.card].name+' → '+e.name).join('、')+'。</p>'+
      '<p>购买后自动装备，可随时换回原貌。</p><div class="ex-catalog">'+
      [{id:'',name:'原貌',price:0,desc:'初始卡框'},...SKINS].map(item=>{
        const owned=!item.id||book.skins.includes(item.id);
        const using=book.skin===item.id;
        return '<div class="ex-item"><div class="ex-thumb skin-'+item.id+'">'+artHTML(CARD_MAP['day-001'])+'</div>'+
          '<div class="ex-copy"><b>'+item.name+'</b><small>'+item.desc+'</small></div>'+
          '<button class="btn" data-exp-skin="'+item.id+'" '+(using||!owned&&S.coins<item.price?'disabled':'')+'>'+
          (using?'已装备':owned?'装备':fmtSci(item.price)+' 金币')+'</button></div>';
      }).join('')+'</div></div>';
  }
  function notebook() {
    const nav=[['training','局外养成'],['book','冒险图鉴'],['looks','卡框商店'],['record','最高纪录']];
    return '<div class="ex-nav">'+nav.map(([id,title])=>'<button class="chip '+(section===id?'active':'')+'" data-exp-tab="'+id+'" aria-pressed="'+(section===id)+'">'+title+'</button>').join('')+'</div>'+
      (section==='book'?catalog():section==='looks'?wardrobe():section==='record'?
        rogueBestHTML()||'<div class="panel">完成一次普通冒险，就能在这里查看成绩。</div>':rogueUpgradesHTML());
  }
  function autoButton() {
    return '<button class="btn" data-exp-auto aria-pressed="'+!!S.expAuto+'" title="自动挑第一件遗物和免费事件">自动选遗物和事件 · '+(S.expAuto?'开':'关')+'</button>';
  }
  function home() {
    const week=expWeek(),record=S.expedition.weekly;
    const count=roguePool().length;
    return '<div class="ex-home"><div class="panel ex-hero">'+
      '<div class="ex-eyebrow">普通冒险</div><h3>校园远征</h3>'+
      '<p>集结队员，击败首领，挑选遗物。上阵消耗一张卡，背包至少保留一张。</p>'+
      strip('千波远征',S.rogueWins>=1000?'已达成 · '+S.rogueWins+' 波':S.rogueWins+' / 1000 波')+
      progress(S.rogueWins,1000)+'<div class="ex-actions"><button class="btn primary" data-rogue="start">开始冒险</button>'+
      '<small>'+(count?'可出战 '+count+' 种卡':'先收集两张相同的卡')+'</small></div>'+
      '<div class="ex-actions">'+autoButton()+'<small>开启后选第一件遗物和免费选项</small></div>'+guide()+'</div><div class="panel ex-week"><div class="ex-eyebrow">每周挑战 · '+week+'</div>'+
      '<h3>本周最佳 '+(record?.week===week?record.best:0)+' 波</h3>'+
      '<p>本周使用相同的随机种子，从 136 张日常卡里选队员，五项养成均为 10 级。</p>'+
      '<p>不扣背包卡。金币仅限本局使用，撤退或超时只记录本周最佳波数。</p>'+
      '<button class="btn" data-exp-week>挑战本周</button></div></div>'+notebook();
  }
  function special(R) {
    const s=R.special, isRelic=s.kind==='relic';
    return '<div class="panel ex-special"><div class="ex-eyebrow">'+(R.week?'每周挑战':'普通冒险')+' · 已过 '+(R.wave-1)+' 波</div>'+
      '<h3>'+(isRelic?'挑一件本局遗物':esc(R.eventTitle||'校园奇遇'))+'</h3>'+
      '<div class="ex-choices">'+s.options.map((o,i)=>{
        const r=isRelic&&RELICS.find(v=>v.id===o.id);
        return '<button data-exp-choice="'+i+'" '+(o.disabled?'disabled':'')+' class="ex-choice">'+
          '<span class="ex-relic-icon">'+o.icon+'</span><b>'+esc(o.name)+'</b>'+(r?tierTag(r.tier):'')+'<small>'+esc(o.desc)+'</small></button>';
      }).join('')+'</div><div class="ex-actions"><small>选择期间暂停计时 · 本局金币 '+fmtSci(R.bank)+'</small>'+
      '<button class="btn danger" data-rogue="retreat">'+(R.week?'结束挑战':'撤退结算')+'</button></div></div>';
  }
  function roster(R) {
    const effects=ROGUE_MECH_ORDER.map(m=>{
      const n=rogueMechLayer(m);
      return n?'<div class="ex-effect"><b>'+mechanism(m)+' ×'+n+'</b><span>'+rogueMechEffect(m,n)+'</span></div>':'';
    }).join('');
    const fusions=activeFusions();
    return '<div class="panel ex-team">'+strip('<b>本局队伍 '+R.team.length+' / '+traitLimit()+'</b>','战力 '+rogueFmt(rogueTeamPower()))+
      '<div class="rogue-team skin-'+S.expedition.skin+'">'+(R.team.length?R.team.map(rogueCardHTML).join(''):'请先选择队员')+'</div>'+
      fusionList(fusions)+'<div class="ex-effects">'+effects+'</div>'+relicBag(R.relics||[])+'</div>';
  }
  function run() {
    const R=S.rogue;
    if (R.special) return special(R)+roster(R);
    const e=expEnemy(R.wave),goal=R.goal||0;
    const done=Math.max(0,R.wave-R.segStartWave);
    return '<div class="ex-battle"><div class="panel ex-arena ex-'+e.kind+'">'+
      strip('<b>'+(R.week?'每周挑战':'普通冒险')+' · 第 '+R.wave+' 波</b>', '契约 '+done+' / '+goal+' 波 · 金币 ×'+Number(expMultiplier(goal).toFixed(2)))+
      progress(done,goal)+
      '<div class="rogue-monster-box"><button class="rogue-monster-wrap" id="rogue-monster-click" data-rogue="weak" aria-label="命中弱点">'+
      picture(e)+'<span class="rogue-weak-ring"></span><span class="rogue-weak-flash" id="rogue-weak-flash"></span></button>'+
      '<h3>'+({normal:'',elite:'精英 · ',boss:'首领 · '}[e.kind]||'')+e.name+'</h3>'+
      '<p>'+e.desc+'</p><div class="hpbar"><div class="hpbar-fill" id="rogue-hp-fill"></div></div>'+
      '<div class="rogue-timer" id="rogue-hp-text"></div><small>亮起时点击卡面，命中弱点</small></div>'+
      '<div class="rogue-bank" id="rogue-bank-text"></div>'+
      '<div class="ex-actions"><button class="btn" id="rogue-run-auto" data-rogue="autotoggle">自动选强化：'+(S.rogueAuto?'开':'关')+'</button>'+
      autoButton()+'<button class="btn danger" data-rogue="retreat">'+(R.week?'结束挑战':'撤退结算')+'</button></div></div>'+roster(R)+'</div>';
  }
  function result() {
    const r=rogueLastResult;
    const badges=(r.badges||[]).map(badge).join('');
    return '<div class="panel ex-results"><div class="ex-eyebrow">'+(r.week?'每周挑战 · '+r.week:'普通冒险')+' · '+(r.timedOut?'时间到':'已结束')+'</div>'+
      '<h3>通过 '+r.wins+' 波'+(r.isBest?' · 新纪录！':'')+'</h3>'+
      strip('战斗时长',r.secs>=60?(r.secs/60).toFixed(1)+' 分钟':r.secs+' 秒')+
      (r.week?'<p>周挑战仅记录最佳波数，局内金币不带回背包。</p>':
        strip('碎片收益','+'+fmtSci(r.frags))+
        (r.msFrag?'<p>基础 '+fmtSci(r.baseFrags)+' · 里程碑 '+fmtSci(r.msFrag)+'</p>':'')+
        (r.penalty?strip('本段失约扣除',fmtSci(r.penalty)+' 金币'):'')+strip('带回金币','+'+fmtSci(r.coins)))+
      (badges?'<div class="ex-badges">新徽章 '+badges+'</div>':'')+relicBag(r.relics||[])+
      '<div class="ex-actions"><button class="btn primary" '+(r.week?'data-exp-week':'data-rogue="start"')+'>再来一局</button>'+
      '<button class="btn" data-exp-back>返回冒险首页</button></div></div>'+notebook();
  }
  function click(e) {
    const btn=e.target.closest('[data-exp-art],[data-exp-tab],[data-exp-skin],[data-exp-choice],[data-exp-week],[data-exp-back],[data-exp-auto]');
    if (!btn || btn.disabled || e.detail>1) return;
    const d=btn.dataset;
    if ('expTab' in d) { section=d.expTab; renderRogue(); return; }
    if ('expBack' in d) { rogueLastResult=null; section='training'; renderRogue(); return; }
    if ('expArt' in d) S.expedition.bossArt=!S.expedition.bossArt;
    else if ('expAuto' in d) {
      S.expAuto=!S.expAuto;
      const checkbox=document.getElementById('exp-auto');
      if (checkbox) checkbox.checked=S.expAuto;
    } else if ('expSkin' in d) {
      const item=SKINS.find(s=>s.id===d.expSkin);
      if (item && !S.expedition.skins.includes(item.id) && !confirm('花费 '+item.price.toLocaleString()+' 金币购买「'+item.name+'」卡框？')) return;
      if (!expSkin(d.expSkin)) return;
    } else if ('expWeek' in d) {
      if (!expWeeklyStart()) return;
    } else if (!expChoose(Number(d.expChoice))) return;
    Save.write(S);
    renderRogue();
    renderTopbar();
  }
  if (typeof document!=='undefined') document.getElementById('rogue-view')?.addEventListener('click',click);
  return {home,run,result};
})();
function expeditionHome(){ return ExpeditionUI.home(); }
function expeditionRun(){ return ExpeditionUI.run(); }
function expeditionResult(){ return ExpeditionUI.result(); }
