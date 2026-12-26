// Run-only relics. Effects read the current lineup, so swaps update them immediately.
const RELICS = [
  ['meal', '过期饭卡', '获得时每名白卡队员为随机流派加 1 层，以后白卡入队也生效。', '🍚', 0],
  ['flask', '保温杯', '每波多 2 秒。', '🍵', 0],
  ['shoes', '运动鞋', '攻击频率提高 15%。', '👟', 0],
  ['pencil', '自动铅笔', '暴击率增加 6 个百分点，最高 90%。', '✏️', 0],
  ['ruler', '钢尺', '暴击伤害提高 20%。', '📏', 0],
  ['chalk', '半截粉笔', '怪物血量上限降低 12%。', '🖍️', 0],
  ['eraser', '橡皮擦', '开场先抹掉怪物 15% 的剩余血量。', '🧽', 0],
  ['note', '小抄', '弱点自动命中率增加 20 个百分点。', '📝', 0],
  ['toast', '烤面包', '每波前 4 秒伤害提高 30%。', '🍞', 0],
  ['snack', '能量棒', '全队伤害提高 15%。', '🍫', 0],
  ['bell', '下课铃', '定时重击多打 2 次普通伤害。', '🔔', 0],
  ['patch', '校徽', '每名超进化队员使全队伤害提高 5%。', '🏷️', 0],
  ['bag', '帆布袋', '白卡和绿卡的个人战力翻倍。', '👜', 0],
  ['lamp', '小台灯', '每波满 5 秒后，伤害提高 35%。', '💡', 0],
  ['whistle', '口哨', '突袭加 1 层。', '📯', 0],
  ['rope', '跳绳', '连击加 1 层。', '➰', 0],

  ['keyboard', '机械键盘', '每累计 20 次主攻击，追加一次重击，可跨波累积。', '⌨️', 1],
  ['coffee', '熬夜咖啡', '攻击频率翻倍，每波限时缩短 20%。', '☕', 1],
  ['textbook', '高数课本', '每有一种生效的流派，全队伤害提高 15%。', '📚', 1],
  ['exam', '满分试卷', '每次选强化有 25% 概率让该队员再升一级。', '💯', 1],
  ['radio', '校园广播', '每波第一次主攻击额外造成 2 倍暴击伤害。', '📻', 1],
  ['desk', '同桌', '同流派至少有两名队员时，他们的个人战力提高 50%。', '🪑', 1],
  ['watch', '电子表', '时延加 1 层。', '⌚', 1],
  ['stamp', '集章本', '每累计选择 5 次强化，随机流派加 1 层。', '📔', 1],
  ['pillow', '午睡枕', '每次换人使全队伤害提高 20%，最多 3 次。', '🛌', 1],
  ['glove', '守门手套', '首领血量上限降低 30%。', '🧤', 1],
  ['pen', '红笔', '每次主攻击暴击，给下次定时重击充能 0.5 秒。', '🖊️', 1],
  ['ticket', '电影票', '入手时给等级最低的队员连升三级，同级选最先入队者。', '🎫', 1],

  ['key', '宿管钥匙', '队伍可上阵 6 人。', '🔑', 2],
  ['bus', '最后一班校车', '首次超时，保留怪物剩余血量并重新计时。', '🚌', 2],
  ['diploma', '毕业证书', '所有超进化队员再次进化，个人战力翻倍。', '🎓', 2],
  ['projector', '投影仪', '每次弱点开启时自动命中。暴击伤害再提高 30%。', '📽️', 2],
  ['medal', '接力金牌', '每累计 8 次主攻击，追加 4 倍暴击伤害，可跨波累积。', '🏅', 2],
  ['club', '社团联票', '每激活一组流派融合，全队伤害提高 40%。', '🎟️', 2],
  ['camera', '毕业相机', '入手时，队员中每种不同的流派各加 1 层。', '📷', 2],
  ['cake', '生日蛋糕', '入手时全体队员各升 2 级。', '🎂', 2],
].map(([id,name,desc,icon,tier])=>({id,name,desc,icon,tier}));

// Fusion requirements include permanent bonus layers earned during this run.
const FUSIONS = [
  { name:'暴风骤雨', a:'crit', b:'combo', desc:'主攻击暴击后有 40% 概率追加一次等额暴击。' },
  { name:'蓄力过载', a:'haste', b:'smash', desc:'每次主攻击给定时重击充能 0.15 秒。' },
  { name:'厚积薄发', a:'delay', b:'growth', desc:'每波每过一秒伤害提高 6%，最多提高 120%。' },
  { name:'先发制人', a:'raid', b:'press', desc:'开场再削去 20% 剩余血量，前 3 秒伤害提高 30%。' },
  { name:'致命一击', a:'crit', b:'smash', desc:'定时重击额外造成 2 倍暴击伤害。' }
];

function hasTrait(id) {
  return !!S?.rogue?.relics?.includes(id);
}

function activeFusions() {
  if (!S?.rogue) return [];
  return FUSIONS.filter(f=>rogueMechLayer(f.a)>=2 && rogueMechLayer(f.b)>=2);
}

function traitLimit() {
  return CONFIG.ROGUE.TEAM_LIMIT + (hasTrait('key') ? 1 : 0);
}

function traitSlot(slot,p) {
  const c=CARD_MAP[slot.id];
  if (hasTrait('diploma') && slot.lv>=CONFIG.ROGUE.EVO_LV) p*=2;
  if (hasTrait('bag') && (c.rarity==='white' || c.rarity==='green')) p*=2;
  if (hasTrait('desk') && rogueBondLevel(rogueMechanic(c))>=2) p*=1.5;
  return p;
}

function traitStats(st,lv) {
  const r=S?.rogue;
  if (!r) return;
  const secs=r.waveSecs || 0;
  // Derive proc flags here once, never recalculate the team for each combo hit.
  st.rain=lv.crit>=2 && lv.combo>=2;
  st.overload=lv.haste>=2 && lv.smash>=2;
  st.fatal=lv.crit>=2 && lv.smash>=2;
  const patience=lv.delay>=2 && lv.growth>=2;
  const ambush=lv.raid>=2 && lv.press>=2;
  if (patience) st.dmgMult*=1+0.06*Math.min(20,Math.floor(secs));
  if (ambush) {
    st.raidCut*=0.8;
    if (secs<3) st.dmgMult*=1.3;
  }
  for (const id of r.relics || []) {
    switch (id) {
      case 'flask': st.timeBonus+=2; break;
      case 'shoes': st.atkPerSec*=1.15; break;
      case 'pencil': st.critRate=Math.min(0.9,st.critRate+0.06); break;
      case 'ruler': st.critMult*=1.2; break;
      case 'chalk': st.hpCut*=0.88; break;
      case 'eraser': st.raidCut*=0.85; break;
      case 'note': st.weakAuto=Math.min(1,st.weakAuto+0.2); break;
      case 'toast': if (secs<4) st.dmgMult*=1.3; break;
      case 'snack': st.dmgMult*=1.15; break;
      case 'bell': st.smashDmg=Math.max(1,st.smashDmg)+2; break;
      case 'patch': st.dmgMult*=1+0.05*r.team.filter(s=>s.lv>=CONFIG.ROGUE.EVO_LV).length; break;
      case 'lamp': if (secs>=5) st.dmgMult*=1.35; break;
      case 'coffee': st.atkPerSec*=2; break;
      case 'textbook': st.dmgMult*=1+0.15*ROGUE_MECH_ORDER.filter(k=>lv[k]>0).length; break;
      case 'pillow': st.dmgMult*=1+0.2*(r.traits?.swaps || 0); break;
      case 'glove': if (r.wave%10===0) st.hpCut*=0.7; break;
      case 'projector': st.weakAuto=1; st.critMult*=1.3; break;
      case 'club': st.dmgMult*=1+0.4*(+st.rain + +st.overload + +st.fatal + +patience + +ambush); break;
    }
  }
  const base=CONFIG.ROGUE.WAVE_TIMEOUT;
  const duration=(base+st.timeBonus)*(hasTrait('coffee') ? 0.8 : 1);
  if (duration>60) st.dmgMult*=duration/60;
  st.timeBonus=Math.min(duration,60)-base;
}

function traitLayer(key) {
  const r=S.rogue;
  const layers=r.bonusLayer ||= {};
  const k=key || ROGUE_MECH_ORDER[Math.floor(rogueRandom()*ROGUE_MECH_ORDER.length)];
  layers[k]=(layers[k] || 0)+1;
}

function traitAdded(slot) {
  const r=S?.rogue;
  if (!r || !slot) return;
  if (hasTrait('meal') && CARD_MAP[slot.id].rarity==='white') traitLayer();
  if (hasTrait('pillow') && r.pendingSwap) {
    const t=r.traits ||= {};
    t.swaps=Math.min(3,(t.swaps || 0)+1);
  }
}

function traitUp(slot) {
  const r=S?.rogue;
  if (!r || !slot) return;
  if (hasTrait('exam') && rogueRandom()<0.25) slot.lv++;
  if (hasTrait('stamp')) {
    const t=r.traits ||= {};
    t.upgrades=((t.upgrades || 0)+1)%5;
    if (!t.upgrades) traitLayer();
  }
}

function traitBeforeWave() {
  const r=S?.rogue;
  if (r) (r.traits ||= {}).fired=0;
}

function traitAttack(st,power,crit) {
  const r=S?.rogue;
  if (!r) return;
  const t=r.traits ||= {};
  const hit=power*st.dmgMult;
  if (hasTrait('radio') && !t.fired) {
    r.waveHpLeft-=2*hit*st.critMult;
    t.fired=1;
  }
  if (hasTrait('keyboard')) {
    t.keys=((t.keys || 0)+1)%20;
    if (!t.keys) r.waveHpLeft-=hit*Math.max(1,st.smashDmg);
  }
  if (hasTrait('medal')) {
    t.laps=((t.laps || 0)+1)%8;
    if (!t.laps) r.waveHpLeft-=4*hit*st.critMult;
  }
  if (crit && st.rain && rogueRandom()<0.4) r.waveHpLeft-=hit*st.critMult;
  if (st.overload) r.smashT+=0.15;
  if (crit && hasTrait('pen')) r.smashT+=0.5;
  if (st.fatal && r.smashT>=5) r.waveHpLeft-=2*hit*st.critMult;
}

function traitRevive() {
  const r=S?.rogue;
  if (!r || !hasTrait('bus') || r.traits?.revived) return false;
  (r.traits ||= {}).revived=1;
  r.waveSecs=0;
  return true;
}

function traitGain(id) {
  const r=S?.rogue;
  if (!r) return;
  switch (id) {
    case 'meal':
      for (const s of r.team) if (CARD_MAP[s.id].rarity==='white') traitLayer();
      break;
    case 'whistle': traitLayer('raid'); break;
    case 'rope': traitLayer('combo'); break;
    case 'watch': traitLayer('delay'); break;
    case 'camera':
      for (const k of new Set(r.team.map(s=>rogueMechanic(CARD_MAP[s.id])))) traitLayer(k);
      break;
    case 'ticket':
      if (r.team.length) r.team.reduce((a,b)=>a.lv<=b.lv?a:b).lv+=3;
      break;
    case 'cake': for (const slot of r.team) slot.lv+=2; break;
  }
}
