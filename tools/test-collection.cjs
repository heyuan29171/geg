const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const src = ['data','save','game','rogue'].map(name =>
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
}
