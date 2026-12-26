// Campus adventure. Store IDs, never descriptions or markup from imported saves.
const ENEMIES = [
  ['clock','迟到闹钟','day-001','普通波，留意发光的弱点。'],
  ['slipper','逃跑的拖鞋','day-033','普通波，留意发光的弱点。'],
  ['notes','堆积的作业','day-068','普通波，留意发光的弱点。'],
  ['jam','卡纸打印机','day-117','精英 · 开场有 20% 额外护盾。'],
  ['check','突击检查','day-040','精英 · 本波限时缩短 10%。'],
  ['meeting','临时会议','day-111','精英 · 每四秒的第一秒减伤 30%。'],
  ['math','期末高数','day-010','首领 · 开场有 35% 额外护盾。'],
  ['defense','毕业答辩','day-077','首领 · 半血时进入二轮答辩，回复 25% 生命。'],
  ['monday','周一早八','day-001','首领 · 每四秒的前两秒减伤 40%。'],
  ['office','连续加班','day-119','首领 · 限时缩短 15%，开场有 10% 额外护盾。']
].map(([id,name,card,desc],i)=>({id,name,card,desc,kind:i>=6?'boss':i>=3?'elite':'normal',
  image:i>=6?'img/monsters/'+id+'.jpg':''}));
const SKINS = [
  {id:'paper',name:'方格作业纸',price:1500,desc:'浅色纸边'},
  {id:'mint',name:'薄荷汽水',price:15000,desc:'清凉薄荷绿'},
  {id:'sunset',name:'晚霞跑道',price:120000,desc:'橙红晚霞'},
  {id:'night',name:'晚自习',price:600000,desc:'深蓝与金色'}
];
const WEEK_LEVELS={time:10,damage:10,crit:10,critd:10,weakauto:10};
function expWeek(d=new Date()) {
  return new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+6)%7)).toISOString().slice(0,10);
}
function expEnemy(wave) {
  if (wave%10===0) return ENEMIES[6+(wave/10-1)%4];
  if (wave%5===0) return ENEMIES[3+Math.floor(wave/10)%3];
  return ENEMIES[(wave-1)%3];
}
function expMultiplier(n) {
  if (n<=5) return 1;
  if (n<=10) return 1+(n-5)*0.06;
  if (n<=20) return 1.3+(n-10)*0.05;
  return Math.min(3,1.8+(n-20)*0.04);
}
function expWeeklyStart() { return rogueStart(expWeek()); }
function rogueRandom() {
  const R=S.rogue;
  if (!R?.week) return Math.random();
  R.seed=(Math.imul(1664525,R.seed)+1013904223)>>>0;
  return R.seed/4294967296;
}
function expSkin(id) {
  const book=S.expedition;
  if (!id) { book.skin='';return true; }
  const skin=SKINS.find(s=>s.id===id);
  if (!skin) return false;
  if (!book.skins.includes(id)) {
    if (S.coins<skin.price) return false;
    S.coins-=skin.price;
    book.skins.push(id);
  }
  book.skin=id;
  return true;
}
function expUnique(list,id) {
  if(!list.includes(id)) list.push(id);
}
function expRecordWin(R) {
  if (R.week) return;
  if (R.wave%10===0) expUnique(S.expedition.bosses,expEnemy(R.wave).id);
  if (R.wave===30) {
    const lead=ROGUE_MECH_ORDER.slice().sort((a,b)=>rogueMechLayer(b)-rogueMechLayer(a))[0];
    if (!S.expedition.badges.includes(lead)) {
      R.badges.push(lead);
      S.expedition.badges.push(lead);
    }
  }
}
function expStartEnemy(R) {
  const enemy=expEnemy(R.wave);
  R.phase=0;
  R.waveHpMax*=R.nextHp||1;
  R.nextHp=1;
  R.armor=({jam:0.2,math:0.35,office:0.1})[enemy.id]||0;
  R.waveHpMax=Math.min(1e308,R.waveHpMax*(1+R.armor));
}
function expDamage(R,st) {
  const enemy=expEnemy(R.wave);
  if (enemy.id==='meeting' && R.waveSecs%4<1) st.dmgMult*=0.7;
  if (enemy.id==='monday' && R.waveSecs%4<2) st.dmgMult*=0.6;
}
function expAfterHit(R) {
  if (!R.phase && expEnemy(R.wave).id==='defense' && R.waveHpLeft<=R.waveHpMax/2) {
    R.phase=1;
    R.waveHpLeft=Math.max(0,R.waveHpLeft)+R.waveHpMax*0.25;
  }
  if (R.waveHpLeft<=0) rogueWinWave();
}
function expRelicOffers(R,n) {
  const pool=RELICS.filter(r=>!R.relics.includes(r.id)), opts=[];
  while (pool.length && opts.length<n) {
    const weights=pool.map(r=>[6,3,1][r.tier]);
    let x=rogueRandom()*weights.reduce((a,b)=>a+b,0);
    let i=0;
    while (i<pool.length-1 && (x-=weights[i])>=0) i++;
    opts.push(pool.splice(i,1)[0]);
  }
  return opts;
}
function expGrant(R,relic) {
  if (!relic || R.relics.includes(relic.id)) return;
  R.relics.push(relic.id);
  if (!R.week) expUnique(S.expedition.relics,relic.id);
  traitGain(relic.id);
}
const EXP_EVENTS=[
  ['食堂加餐','免费套餐','豪华套餐','黑暗料理','🍜'],
  ['社团招新','领取传单','预约专场','即兴演出','🎸'],
  ['期末复习','借笔记','一对一辅导','押一道大题','📚'],
  ['周末出游','骑车兜风','包车出行','临时改道','🚲']
];
function expEvent(R,index,target=false) {
  const [title,free,paid,risk,icon]=EXP_EVENTS[index];
  const price=rogueWaveCoins(R.wave-1)*2;
  R.eventTitle=target?'指定队员 · '+price+' 金币':title;
  const gift=index%2===0?'随机队员强化一级':'随机流派增加一层';
  const options=target ? R.team.map((s,i)=>({id:String(i),name:CARD_MAP[s.id].name,icon,desc:'强化三级 · Lv.'+s.lv+' → '+(s.lv+3)})) :
    [{id:'free',icon,name:free,desc:'免费 · '+gift},
     {id:'paid',icon:'🎟️',name:paid,desc:price+' 金币 · 指定队员强化三级',disabled:R.bank<price},
     {id:'risk',icon:'🎲',name:risk,desc:'一半概率获得遗物，否则下一波生命翻倍',disabled:R.relics.length>=RELICS.length}];
  if (target) options.push({id:'back',name:'返回',icon:'↩',desc:'重新选择'});
  return {kind:'event',index,target,price,options};
}
function expSchedule(R,won) {
  if (won%10===0) {
    const options=expRelicOffers(R,3);
    if (options.length) R.special={kind:'relic',options};
  } else if (won%10===6) {
    R.special=expEvent(R,Math.floor(rogueRandom()*EXP_EVENTS.length));
  }
  if (!R.special) return expContinue(R);
  if (S.expAuto) return expChoose(0);
  renderRogue();
}
function expChoose(index) {
  const R=S.rogue, choice=R?.special, opt=choice?.options[index];
  if (!Number.isInteger(index)||!opt||opt.disabled) return false;
  if (choice.kind==='relic') expGrant(R,opt);
  else if (opt.id==='paid'||opt.id==='back') {
    R.special=expEvent(R,choice.index,opt.id==='paid');
    return true;
  } else if (choice.target) {
    if (!R.team[index] || R.bank<choice.price) return false;
    R.bank-=choice.price;
    R.team[index].lv+=3;
  } else if (opt.id==='risk') {
    const relic=rogueRandom()<0.5 && expRelicOffers(R,1)[0];
    if (relic) expGrant(R,relic);
    else R.nextHp=2;
    if (typeof toast==='function') toast(relic?'获得遗物 · '+relic.name:'下一波怪物生命翻倍');
  } else if (choice.index%2===0) R.team[Math.floor(rogueRandom()*R.team.length)].lv++;
  else rogueApplyEvent('layer');
  R.special=null;
  R.eventTitle='';
  expContinue(R);
  return true;
}
function expContinue(R) {
  if (R.awaiting) {
    renderRogue();
    rogueShowGoal();
    return;
  }
  R.offer=rogueRollOptions();
  R.rerollN=0;
  if (S.rogueAuto && R.offer[0]?.kind!=='swap') roguePick(0);
  else renderRogue();
}
function expCleanBook(raw) {
  const ids=(key,valid)=>valid.filter(id=>Array.isArray(raw?.[key])&&raw[key].includes(id));
  const skins=ids('skins',SKINS.map(s=>s.id));
  return {bossArt:raw?.bossArt===true,skins,skin:skins.includes(raw?.skin)?raw.skin:'',
    weekly:{week:raw?.weekly?.week===expWeek()?expWeek():'',best:raw?.weekly?.week===expWeek()?num(raw.weekly.best,0,0,1e5):0},
    relics:ids('relics',RELICS.map(r=>r.id)),badges:ids('badges',ROGUE_MECH_ORDER),
    bosses:ids('bosses',ENEMIES.filter(x=>x.kind==='boss').map(x=>x.id))};
}
function expRestore(R,raw) {
  if (!R) return;
  const valid=ids=>Array.isArray(ids)?[...new Set(ids)].map(id=>RELICS.find(r=>r.id===id)).filter(Boolean):[];
  R.relics=valid(raw.relics).map(r=>r.id);
  R.badges=ROGUE_MECH_ORDER.filter(k=>Array.isArray(raw.badges)&&raw.badges.includes(k));
  R.traits={};
  for (const [key,cap] of Object.entries({swaps:3,upgrades:4,fired:1,keys:19,laps:7,revived:1})) {
    R.traits[key]=num(raw.traits?.[key],0,0,cap);
  }
  R.week=typeof raw.week==='string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.week)?raw.week:'';
  R.seed=num(raw.seed,1,0,4294967295);
  R.phase=num(raw.phase,0,0,1);
  R.nextHp=raw.nextHp===2?2:1;
  R.armor=Number.isFinite(raw.armor)?raw.armor:0;
  R.special=null;
  if (R.team.length && raw.special) {
    if (raw.special.kind==='relic') {
      const options=valid(Array.isArray(raw.special.options)?raw.special.options.map(r=>r?.id):[]).filter(r=>!R.relics.includes(r.id)).slice(0,3);
      if (options.length) R.special={kind:'relic',options};
    } else if (raw.special.kind==='event') R.special=expEvent(R,num(raw.special.index,0,0,EXP_EVENTS.length-1),raw.special.target===true);
    if (R.special) R.offer=null;
    else if (!R.awaiting && !R.offer) R.awaiting=true;
  }
}
function expGoalPreview() {
  const n=Number($id('rogue-goal-input').value);
  const R=S.rogue;
  $id('exp-auto').checked=!!S.expAuto;
  $id('exp-preview').textContent=R && Number.isInteger(n) && n>=4 && n<=99 ?
    '通关第 '+(R.wave+n-1)+' 波兑现 · 基础金币 ×'+Number(expMultiplier(n).toFixed(2))+
    ' · 额外 '+rogueContractBonus(R.wave,n).toLocaleString()+' 金币' : '请输入 4～99 的整数';
  $id('exp-goals').querySelectorAll('button').forEach(b=>b.classList.toggle('primary',Number(b.dataset.length)===n));
}
if (typeof document!=='undefined' && document.getElementById('exp-goals')) {
  const goals=$id('exp-goals');
  goals.innerHTML=[5,10,20,40].map(n=>'<button class="btn" data-length="'+n+'">'+n+' 波<br>×'+expMultiplier(n).toFixed(1)+'</button>').join('');
  goals.addEventListener('click',e=>{
    const b=e.target.closest('[data-length]');
    if (!b) return;
    $id('rogue-goal-input').value=b.dataset.length;
    expGoalPreview();
  });
  $id('rogue-goal-input').addEventListener('input',expGoalPreview);
  $id('exp-auto').addEventListener('change',e=>{
    S.expAuto=e.target.checked;
    Save.write(S);
    renderRogue();
  });
}
