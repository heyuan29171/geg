const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const src = ['data','save','game','rogue','traits','expedition'].map(name =>
  fs.readFileSync(path.join(root,'js',name+'.js'),'utf8')).join('\n');
const context = { location:{search:''}, URLSearchParams, assert, TextEncoder, TextDecoder, btoa, atob,
  asset: name => fs.readFileSync(path.join(root,'img/cards',name)) };
vm.runInNewContext(src+'\n('+run.toString()+')()',context);
console.log('Day collection checks passed');

function run() {
  S = defaultSave();
  gameInit();
  assert.equal(P0,19.5);
  assert.equal(stampCost(6,46),13);
  assert.equal(stampCost(6,10),7);
  assert.equal(stampCost(6,1),3);
  assert.equal(stampCost(6,0),13);
  assert.equal(stampCost(5,1),18);
  assert.equal(new Set(CONFIG.ACHIEVEMENTS.map(a=>a.id)).size,CONFIG.ACHIEVEMENTS.length);
  const batch=CARDS.filter(c=>c.id.startsWith('day-'));
  assert.equal(batch.length,136);
  const bins=ROGUE_MECH_ORDER.map(m=>batch.filter(c=>rogueMechanic(c)===m).length);
  assert.ok(bins.every(n=>n===17));
  assert.equal(new Set(batch.map(c=>c.set)).size,17);
  for (const c of batch) {
    assert.ok(c.no>=274 && c.no<=409 && c.art.emoji && c.flavor && c.desc);
    assert.ok(!c.hidden && !c.unique && !c.start);
    assert.equal(CARDS.filter(x=>x.id===c.id || x.name===c.name).length,1);
    assert.equal(new Set([c.id,...c.formation]).size,c.formation.length+1);
    assert.ok(c.formation.every(id=>CARD_MAP[id] && !CARD_MAP[id].hidden));
    for (const dir of ['','thumb/']) {
      const bytes=asset(dir+c.id+'.jpg');
      assert.equal(bytes.readUInt16BE(0),0xffd8);
      assert.equal(bytes.readUInt16BE(bytes.length-2),0xffd9);
    }
  }
  for (const r of RARITY_LIST) {
    const max = cards => Math.max(...cards.filter(c=>!c.hidden && c.rarity===r.id).map(c=>formationPowerFull(c.id)));
    assert.ok(max(batch)<=max(CARDS.slice(0,273)),r.id);
  }
  const legacy=defaultSave();
  delete legacy.stamps;
  delete legacy.stars;
  delete legacy.hunt;
  S=sanitize(legacy);
  S.eggUpgraded=true;
  S.shinySeen=true;
  const card=CARD_MAP['day-001'];
  rollRarity=rollNestRarity=()=>RARITY_LIST[0];
  pickCard=pickNestCard=()=>card;
  assert.ok(doDraw().isNew);
  assert.equal(S.stamps.white,0);
  doNestDraw({});
  assert.equal(S.stamps.white,1);
  S.fragments=500000;
  assert.equal(spendAllFragments().draws,50000);
  assert.equal(S.fragments,50000);
  assert.equal(S.stamps.white,50001);
  S.stars[card.id]=true;
  S.hunt='day-002';
  const restored=sanitize(decodeSave(encodeSave(S)));
  assert.equal(restored.stamps.white,50001);
  assert.equal(restored.hunt,'day-002');
  assert.ok(restored.stars[card.id]);
  assert.equal(sanitize({...S,stamps:{white:-1}}).stamps.white,0);
  S=defaultSave();
  assert.equal(ALBUM.length,17);
  const key=ALBUM[0].key;
  S.fragments=200000000;
  assert.equal(albumBuy(key,0),false);
  for (const c of CARDS) if (!c.hidden) S.owned[c.id]=1;
  assert.equal(albumBuy(key,0),true);
  assert.equal(albumBuy(key,0),false);
  assert.equal(albumBuy(key,1),true);
  assert.equal(albumBuy(key,2),true);
  assert.equal(albumBuy(key,3,'egg-rainbow-x'),false);
  assert.equal(albumBuy(key,3,key),true);
  assert.equal(albumBuy(key,4,key),false);
  assert.equal(S.fragments,110000000);
  S.albumReserve=true;
  S=sanitize(decodeSave(encodeSave(S)));
  assert.equal(S.album[key],4);
  assert.equal(S.albumDisplay,key);
  assert.equal(bulkFragments(),60000000);
  S.fragments=50000009;
  assert.equal(spendAllFragments(),null);
  S.fragments++;
  assert.equal(spendAllFragments().draws,1);
  assert.ok(S.fragments>=50000000);
  const prior=defaultSave();
  delete prior.rogueWins;
  prior.rogueBest={wave:84,team:[{id:'egg-fire',lv:0}]};
  assert.equal(sanitize(prior).rogueWins,84);
  prior.achievements['rogue-1000']=1;
  S=sanitize(prior);
  assert.equal(S.rogueWins,1000);
  assert.equal(checkAchievements(),0);
  assert.equal(S.fragments,0);
  const page=ALBUM[0],today=photoDay();
  assert.equal(new Set(PHOTO_CHOICES.map((_,i)=>photoAnswer(page,today+i))).size,56);
  assert.equal(photoSubmit(page,photoAnswer(page,today),today),false);
  for (const answer of PHOTO_CHOICES) {
    let possible=PHOTO_CHOICES;
    let solved=false;
    for (let i=0;i<PHOTO_LIMIT;i++) {
      const guess=photoHint(possible);
      if (guess===answer) { solved=true; break; }
      possible=possible.filter(m=>photoSize(m&guess)===photoSize(answer&guess));
    }
    assert.ok(solved);
  }
  S=defaultSave();
  for (const c of CARDS) if (!c.hidden) S.owned[c.id]=1;
  const answer=photoAnswer(page,today);
  assert.equal(photoSubmit(page,answer,today-1),false);
  assert.equal(photoSubmit(page,answer,today),true);
  assert.equal(photoSubmit(page,answer,today),false);
  S=sanitize(decodeSave(encodeSave(S)));
  assert.equal(photoState(page).won,true);
  assert.equal(photoState(page,today+1).rows.length,0);
  S.fragments=4000000;
  assert.equal(albumBuy(key,0),true);
  assert.equal(S.fragments,0);
  assert.equal(albumOffer(page).price,15000000);
  S.album[key]=3;
  S.fragments=60000000;
  assert.equal(albumBuy(key,3),false);
  for (const c of CARDS) if (!c.hidden) S.stars[c.id]=true;
  assert.equal(albumBuy(key,3),true);
  S=sanitize(decodeSave(encodeSave(S)));
  assert.equal(albumBuy(key,4),false);
  assert.equal(S.fragments,30000000);
  assert.equal(S.photos[key].prints.length,1);
}
