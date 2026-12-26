// Isolate relic hooks from rendering, event generation, timers, and the combat loop.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = ['data','traits'].map(name=>fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8')).join('\n');
new Function('assert',src+'\n'+test.toString().slice('function test() {'.length,-1))(assert);

function test() {
  const S={rogue:null};
  const ROGUE_MECH_ORDER=Object.keys(CONFIG.ROGUE.MECHANICS);
  let roll=0;
  const rogueRandom=()=>roll;
  const rogueMechanic=c=>c.rarity==='white'?'growth':'delay';
  const rogueBondLevel=k=>S.rogue.team.filter(s=>rogueMechanic(CARD_MAP[s.id])===k).length;
  const rogueMechLayer=k=>S.rogue.bonusLayer?.[k] || 0;
  function setup(...ids) {
    S.rogue={team:[{id:'egg-fire',lv:0},{id:'egg-water',lv:3},{id:'ember',lv:1}],
      wave:10, waveHpLeft:5000, waveSecs:0, smashT:0, relics:ids};
    for(const id of ids) traitGain(id);
    return S.rogue;
  }
  function stats(timeBonus=0) {
    const st={dmgMult:1,atkPerSec:1,hpCut:1,raidCut:1,critMult:2,critRate:0,
      weakAuto:0,smashDmg:0,timeBonus};
    traitStats(st,S.rogue.bonusLayer || {});
    return st;
  }
  assert.deepEqual([0,1,2].map(t=>RELICS.filter(r=>r.tier===t).length),[16,12,8]);
  assert.equal(new Set(RELICS.map(r=>r.name)).size,36);
  assert.equal(new Set(RELICS.map(r=>r.id)).size,36);
  assert.ok(RELICS.every(r=>r.icon && r.desc));
  assert.equal(traitLimit(),5);
  assert.equal(traitRevive(),false);
  assert.deepEqual(activeFusions(),[]);
  let r=setup();
  delete r.relics;
  assert.equal(stats().timeBonus,0);
  assert.equal(stats(140).timeBonus,50);
  assert.equal(stats(140).dmgMult,2.5);
  assert.equal(traitSlot(r.team[0],5),5);
  assert.equal(stats(10).timeBonus,10);
  assert.equal(stats(10).dmgMult,1);
  for(const [id,stat,want] of [
    ['flask','timeBonus',2],['shoes','atkPerSec',1.15],['pencil','critRate',0.06],
    ['ruler','critMult',2.4],['chalk','hpCut',0.88],['eraser','raidCut',0.85],
    ['note','weakAuto',0.2],['toast','dmgMult',1.3],['snack','dmgMult',1.15],
    ['bell','smashDmg',3],['patch','dmgMult',1.05],['glove','hpCut',0.7],
    ['coffee','atkPerSec',2],['coffee','timeBonus',-2],['projector','weakAuto',1],
    ['projector','critMult',2.6]
  ]) {
    setup(id);
    assert.equal(stats()[stat],want,id);
  }
  r=setup('lamp','toast','glove');
  r.wave=11; r.waveSecs=5;
  assert.equal(stats().hpCut,1);
  assert.equal(stats().dmgMult,1.35);
  r=setup('desk','bag','diploma','key');
  assert.equal(traitLimit(),6);
  assert.equal(traitSlot(r.team[1],10),60);
  assert.equal(traitSlot(r.team[2],10),20);
  r=setup('meal','pillow');
  assert.equal(rogueMechLayer(ROGUE_MECH_ORDER[0]),2);
  traitAdded(r.team[1]);
  assert.equal(rogueMechLayer(ROGUE_MECH_ORDER[0]),3);
  assert.equal(r.traits?.swaps || 0,0);
  r.pendingSwap={id:'ember'};
  for(let i=0;i<4;i++)traitAdded(r.team[2]);
  assert.equal(stats().dmgMult,1.6);
  r=setup('exam','stamp');
  for(let i=0;i<5;i++)traitUp(r.team[0]);
  assert.equal(r.team[0].lv,5);
  assert.equal(rogueMechLayer(ROGUE_MECH_ORDER[0]),1);
  roll=0.9;
  traitUp(r.team[0]);
  assert.equal(r.team[0].lv,5);
  roll=0;
  r=setup('rope','whistle','watch','textbook');
  assert.deepEqual(r.bonusLayer,{combo:1,raid:1,delay:1});
  assert.equal(stats().dmgMult,1.45);
  r=setup('ticket','cake','camera');
  assert.deepEqual(r.team.map(s=>s.lv),[5,5,3]);
  assert.deepEqual(r.bonusLayer,{growth:1,delay:1});
  r=setup('bus'); r.waveSecs=30;
  assert.ok(traitRevive());
  assert.equal(r.waveSecs,0);
  assert.equal(r.waveHpLeft,5000);
  assert.ok(!traitRevive());
  for(const [id,n,damage] of [['radio',1,40],['keyboard',20,10],['medal',8,80]]) {
    r=setup(id);
    const st=stats();
    for(let i=0;i<n-1;i++)traitAttack(st,10,false);
    assert.equal(r.waveHpLeft,5000);
    traitBeforeWave();
    traitAttack(st,10,false);
    assert.equal(r.waveHpLeft,5000-damage,id);
    traitAttack(st,10,false);
    assert.equal(r.waveHpLeft,5000-damage);
  }
  r=setup('pen');
  traitAttack(stats(),10,true);
  assert.equal(r.smashT,0.5);
  assert.equal(FUSIONS.length,5);
  for (const f of FUSIONS) {
    r=setup();
    r.bonusLayer={[f.a]:1,[f.b]:2};
    assert.deepEqual(activeFusions(),[]);
    r.bonusLayer[f.a]=2;
    assert.deepEqual(activeFusions(),[f]);
  }
  r=setup('club');
  r.bonusLayer=Object.fromEntries(ROGUE_MECH_ORDER.map(k=>[k,2]));
  assert.equal(activeFusions().length,5);
  assert.equal(stats().raidCut,0.8);
  assert.ok(Math.abs(stats().dmgMult-3.9)<1e-8);
  r.waveSecs=25;
  assert.ok(Math.abs(stats().dmgMult-6.6)<1e-8);
  r.relics=[];r.bonusLayer={smash:2,crit:2,haste:2,combo:2};
  r.smashT=4.9;
  traitAttack(stats(),10,true);
  assert.equal(r.waveHpLeft,4940);
  assert.ok(r.smashT>5);
  console.log('Relic and fusion checks passed');
}
