const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const code=['data','save','game','rogue','traits','expedition'].map(n=>fs.readFileSync(path.join(__dirname,'../js',n+'.js'),'utf8')).join('\n');
new Function('assert','location',code+'\n('+test.toString()+')()')(assert,{search:''});
function test(){
  const rng=Math.random;
  try {
    S=defaultSave(); gameInit();
    assert.equal(offlineFragments(89,10),0);
    assert.equal(offlineFragments(90,10),3000);
    assert.equal(offlineFragments(28800,110),6240000);
    assert.equal(offlineFragments(54000,110),6240000);
    assert.equal(offlineFragments(28800,0.1),9600);
    assert.equal(rogueExpectedFrag(),expectedDuplicate());
    for(const key of PITY_TIERS){
      const cost=pityCost(key),r=RARITIES[key];
      const pool=RARITY_LIST.slice(r.order);
      const refund=pool.reduce((s,c)=>s+c.weight*c.frag,0)/pool.reduce((s,c)=>s+c.weight,0);
      assert.ok(cost>refund);
      S.fragments=cost-1;
      assert.ok(!buyPity(key));
      S.fragments++;
      assert.ok(buyPity(key));
      assert.equal(S.fragments,0);
      S.pityBought[key]=1e6;
      assert.equal(pityCost(key),Math.round(cost*1.5));
    }
    Math.random=()=>0.01;
    const pair=tier=>CARDS.filter(c=>!c.hidden&&!c.unique&&c.rarity===tier).slice(0,2);
    for(const tier of RARITY_LIST){
      const [a,b]=pair(tier.id);
      const nest={a:a.id,b:b.id};
      const min=[2,2,3,3,4,5,6,6][tier.order];
      assert.equal(rollNestRarity(nest).order,min);
    }
    S.homeNest={a:'egg-fire',b:'egg-water',ready:true};
    const egg=hatchEgg(0);
    assert.equal(egg.bonus,Math.floor(120*expectedDuplicate()/10));
    assert.equal(S.nestHatches,1);
    assert.equal(S.pityStock.black,1);
    assert.equal(doDraw().r.id,'black');
    assert.equal(doDraw().r.id,'gold');
    assert.equal(doDraw().r.id,'purple');
    S.totalPulls=CONFIG.SHINY_STEP-CONFIG.HATCH_CREDIT;
    assert.equal(shinyCredits(),1);
    assert.equal(redeemShiny('egg-rainbow'),false);
    const rare=pair('rainbow')[0];
    assert.equal(redeemShiny(rare.id),false);
    S.owned[rare.id]=1;
    assert.ok(redeemShiny(rare.id));
    S=sanitize(decodeSave(encodeSave(S)));
    assert.equal(shinyCredits(),0);
    assert.equal(basePowerOf(rare),2*RARITIES.rainbow.basePower);
    S.totalPulls+=CONFIG.SHINY_STEP;
    assert.equal(redeemShiny(rare.id),false);
    assert.equal(shinyCredits(),1);
    rogueShowGoal=rogueHideGoal=renderRogue=renderRoguePick=()=>{};
    S=defaultSave(); gameInit();
    assert.equal(rogueStart(),false);
    const c=CARDS.find(c=>!c.hidden&&!c.unique&&rogueMechanic(c)==='growth');
    S.owned[c.id]=2;
    assert.ok(rogueStart());
    assert.ok(rogueChooseGoal(99));
    S=sanitize(decodeSave(encodeSave(S)));
    assert.equal(S.rogue.goal,99);
    S.rogue.offer=[{kind:'event',eventId:'gold'}];
    assert.equal(roguePick(0),false);
    rogueResume();
    assert.equal(S.rogue.offer[0].kind,'new');
    assert.ok(roguePick(0));
    assert.equal(rogueTimeout(),10);
    assert.equal(rogueRollOptions()[0].kind,'up');
    S.rogue.wave=20;
    const hp=rogueMonsterHp(20),power=rogueTeamPower();
    S.rogue.offer=rogueRollOptions();
    assert.ok(roguePick(0));
    assert.equal(rogueTeamPower(),power*1.25);
    assert.equal(rogueMonsterHp(20),hp);
    S.rogue.bonusLayer={delay:1};
    assert.equal(rogueTimeout(),15);
    S.rogue.bonusLayer={delay:2};
    assert.equal(rogueTimeout(),17.5);
    S=defaultSave();
    for(const card of CARDS.slice(1,12)) S.owned[card.id]=3;
    rogueStart();
    for(let n=0;n<500;n++){
      Math.random=()=>n/500;
      assert.ok(rogueRollOptions().every(o=>o.kind==='new'));
    }
    console.log('Economy checks passed');
  } finally {Math.random=rng;}
}
