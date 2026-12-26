const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['data','save','game','rogue','traits','expedition'].map(n=>fs.readFileSync(path.join(__dirname,'../js',n+'.js'),'utf8')).join('\n');
new Function('assert','location',src+'\n('+test.toString()+')()')(assert,{search:''});
function test(){
  rogueShowGoal=rogueHideGoal=renderRogue=renderRoguePick=()=>{};
  S=defaultSave(); gameInit();
  const load=()=>{ S=sanitize(decodeSave(encodeSave(S)));rogueResume(); };
  const legacy=defaultSave();
  delete legacy.expedition;
  assert.equal(sanitize(legacy).expedition.relics.length,0);
  const values=[4,8,12,16,24,48].map(n=>{
    let coins=0;
    for(let i=1;i<=48;i+=n) coins+=rogueContractBonus(i,n);
    return coins;
  });
  console.log('Contract extras through wave 48',values);
  assert.ok(values.every((n,i)=>!i || n>values[i-1]));
  assert.equal(expWeek(new Date(2026,11,27)),'2026-12-21');
  assert.equal(expWeek(new Date(2026,11,28)),'2026-12-28');
  const initial=JSON.stringify(CARDS.map(c=>S.owned[c.id]||0));
  for(let j=0;j<2;j++){
    assert.ok(expWeeklyStart());
    assert.equal(roguePool().length,136);
    assert.ok(rogueChooseGoal(10));
    const offer=JSON.stringify(S.rogue.offer);
    if(!j) legacy.first=offer;
    else assert.equal(offer,legacy.first);
    assert.ok(roguePick(0));
    S.rogue.wave=10;
    rogueWinWave();
    assert.equal(S.rogue.special.kind,'relic');
    const options=JSON.stringify(S.rogue.special);
    load();
    assert.equal(JSON.stringify(S.rogue.special),options);
    assert.ok(!rogueChooseGoal(5));
    assert.ok(expChoose(0));
    assert.ok(!expChoose(0));
    assert.ok(rogueCancelRun());
    assert.equal(S.expedition.weekly.best,10);
    assert.equal(S.rogueWins,0);
    assert.equal(S.coins+S.fragments,0);
    assert.equal(S.expedition.relics.length+S.expedition.bosses.length,0);
    assert.equal(JSON.stringify(CARDS.map(c=>S.owned[c.id]||0)),initial);
  }
  for(const c of CARDS.slice(2,20)) S.owned[c.id]=3;
  rogueStart();rogueChooseGoal(10);roguePick(0);
  const r=S.rogue;
  r.wave=6;r.bank=100;
  rogueWinWave();
  assert.equal(r.special.kind,'event');
  const coins=r.bank;
  assert.ok(expChoose(1));
  load();
  assert.ok(S.rogue.special.target);
  const price=S.rogue.special.price;
  assert.ok(expChoose(0));
  assert.equal(S.rogue.bank,coins-price);
  assert.equal(S.rogue.team[0].lv,3);
  assert.ok(!expChoose(0));
  S.rogue.offer=null;
  for(const w of [10,20,30,40]){
    S.rogue.wave=w;
    rogueBeginWave();
    if (w===20) {
      S.rogue.waveHpLeft=0;
      expAfterHit(S.rogue);
      assert.ok(S.rogue.waveHpLeft>0);
      assert.equal(S.rogue.phase,1);
    }
    rogueWinWave();
    const spec=S.rogue.special;
    assert.equal(new Set(spec.options.map(x=>x.id)).size,3);
    assert.ok(S.rogue.awaiting);
    load();expChoose(1);
    assert.ok(S.rogue.awaiting);
    assert.ok(rogueChooseGoal(10));
    roguePick(0);
  }
  assert.equal(S.expedition.bosses.length,4);
  assert.equal(S.expedition.badges.length,1);
  assert.equal(S.expedition.relics.length,4);
  const locked=S.rogue.bank;
  S.rogue.bank+=99;
  assert.equal(rogueRetreat().coins,locked);
  const skin=SKINS[0];
  S.coins=skin.price;
  assert.ok(expSkin(skin.id));assert.ok(expSkin(''));assert.ok(expSkin(skin.id));
  assert.equal(S.coins,0);
  load();assert.equal(S.expedition.skin,skin.id);
  console.log('Expedition checks passed');
}
