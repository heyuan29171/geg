const AlbumUI = (() => {
  const root = document.getElementById('album');
  const strip = document.getElementById('album-display');
  const editions = ['未装订','初版','银版','金版'];
  const label = n => editions[Math.min(n,3)] + (n>3 ? ' · 巡展 '+(n-3)+' 次' : '');
  let selected = '', chosen = '', last = '', previous = '';
  function portrait(c) {
    const hidden = !S.owned[c.id] && RARITIES[c.rarity].order>=4;
    const name = hidden ? RARITIES[c.rarity].name : effName(c);
    return '<span class="album-item'+(S.owned[c.id]?'':' missing')+'"><span class="album-art">'+
      (hidden?'？':artHTML(c))+'</span>'+name+'</span>';
  }
let picked=0, roundKey='', explanation='';
  function photoPanel(page,q) {
    const heading='<div class="album-line"><b>今日合照</b>';
    if (q.held!==8) return '<div class="photo-game">'+heading+'<span>还差 '+(8-q.held)+' 张解锁</span></div></div>';
    const st=photoState(page);
    const rec=S.photos[page.key];
    const key=page.key+'-'+st.day;
    if (roundKey!==key) { picked=0; explanation=''; roundKey=key; }
    const names=mask=>page.cards.filter((_,i)=>mask&(1<<i)).map(effName).join('、');
    const history=st.rows.map(({mask,hits},i)=>
      '<div class="photo-row"><span>'+(i+1)+'　'+names(mask)+'</span><b>猜中 '+hits+' 张</b></div>').join('');
    const badge=rec?.coupon?'本组下次消费八折':'累计猜对 '+(rec?.wins||0)+' 次';
    const top='<div class="photo-game">'+heading+'<span>'+badge+'</span></div>';
    if (st.done) return top+'<p class="photo-answer">'+(st.won?'第 '+st.rows.length+' 次猜对了！':'本轮结束。')+
      '合照里有'+names(st.answer)+'。</p><p>明天零点换题 · 本组累计猜对 '+(rec?.wins||0)+' 次</p>'+history+'</div>';
    const fits=st.possible.some(mask=>(mask&picked)===picked);
    const note=!fits?'这组选择和之前的线索冲突，点选已选卡可以撤回。':explanation||'选中 '+photoSize(picked)+' / 3 张';
    return top+'<p>从上面选出合照里的 3 张卡，最多猜 '+PHOTO_LIMIT+' 次。猜对后本组下次装订或巡展打八折，折扣可跨天保留，最多存一次。</p>'+
      '<div class="album-line"><b>还有 '+st.possible.length+' 种组合</b><span>剩余 '+(PHOTO_LIMIT-st.rows.length)+' 次</span></div>'+
      history+'<div class="photo-note" aria-live="polite">'+note+'</div>'+
      '<div class="album-line"><button class="btn" data-photo="hint">帮我选一组</button>'+
      '<button class="btn primary" data-photo="submit" data-day="'+st.day+'" '+(photoSize(picked)===3&&fits?'':'disabled')+'>猜一次</button></div></div>';
  }
  function sheet(page,q) {
    const st=q.held===8 && photoState(page);
    if (!st || st.done) return page.cards.map(portrait).join('');
    return page.cards.map((c,i)=>{
      const bit=1<<i;
      const chosen=!!(picked&bit);
      const out=!(st.allowed&bit);
      const sure=!!(st.certain&bit);
      const tag=out?'排除':sure?'确定':chosen?'已选':'';
      return '<button class="photo-card" data-photo="pick" data-index="'+i+'" aria-pressed="'+chosen+'" '+
        (out?'disabled':'')+'>'+portrait(c)+'<small>'+tag+'</small></button>';
    }).join('');
  }
  root.addEventListener('click',e=>{
    const btn=e.target.closest('[data-photo]');
    if (!btn || btn.disabled) return;
    const page=ALBUM.find(p=>p.key===selected);
    const st=photoState(page);
    if (st.done || roundKey!==page.key+'-'+st.day) { render(); return; }
    explanation='';
    if (btn.dataset.photo==='pick') {
      const bit=1<<Number(btn.dataset.index);
      if (picked&bit || photoSize(picked)<3) picked^=bit;
      else explanation='已经选了 3 张，先取消一张再换。';
    } else if (btn.dataset.photo==='hint') {
      picked=photoHint(st.possible);
      explanation='已选出一组能缩小范围的卡，点「猜一次」提交。';
    } else if (photoSubmit(page,picked,Number(btn.dataset.day))) {
      picked=0;
      Save.write(S);
      display();
    }
    render();
  });

  function display() {
    const page = ALBUM.find(p=>p.key===S.albumDisplay);
    let html = '';
    if (page) {
      const n=S.album[page.key];
      html='<button class="album-strip edition-'+Math.min(n,3)+'"><b>'+page.title+' · '+label(n)+'</b>'+
        (S.photos[page.key]?.cover?page.cards.filter((_,i)=>(S.photos[page.key].pinned || S.photos[page.key].cover)&(1<<i)):page.cards.slice(-3)).map(portrait).join('')+'</button>';
    } else if (S.albumReserve || ownedCardCount()>=360) {
      html='<button class="album-strip">打开主题纪念册　'+Object.keys(S.album).length+' / '+ALBUM.length+'　›</button>';
    }
    if (html!==previous) { strip.innerHTML=html; previous=html; }
  }
  function render() {
    const count=ownedCardCount();
    const offers=ALBUM.map(p=>albumOffer(p,count));
    const page=ALBUM.find(p=>p.key===selected) || ALBUM.find((p,i)=>offers[i].ready && offers[i].level<3) || ALBUM[0];
    selected=page.key;
    const q=offers[ALBUM.indexOf(page)];
    const next=(S.photos[page.key]?.coupon?'八折 · ':'')+(q.level>=3?'巡展':'装订'+editions[q.level+1]);
    const gold=offers.filter(o=>o.level>=3).length;
    const eligible=q.level>=3 ? CARDS.filter(c=>!c.hidden && S.owned[c.id] && !S.stars[c.id]) : [];
    if (!eligible.some(c=>c.id===chosen)) chosen='';
    const printing=q.level>=3 && !eligible.length;
    const rec=S.photos[page.key];
    const prints=rec?.prints||[];
    const coverName=mask=>page.cards.filter((c,i)=>mask&(1<<i)).map(effName).join('、');
    const history=!prints.length?'':'<details class="print-book"><summary>巡展合照 '+prints.length+' / 56 · 选择战斗页封面</summary><div class="photo-history">'+
      prints.map(m=>'<button class="btn'+((rec.pinned||rec.cover)===m?' primary':'')+'" data-cover="'+m+'">'+coverName(m)+'</button>').join('')+'</div></details>';
    const reason=q.held<page.cards.length?'还缺本组 '+(page.cards.length-q.held)+' 张卡':
      !q.ready?'图鉴收集 '+count+' / '+q.required+' 张':printing&&!albumPrintReady(page)?(rec?.cover?'这张合照已收藏，换个主题或明天再来。':'猜对合照后可永久收藏。'):
      S.fragments<q.price?'还差 '+fmtBig(q.price-S.fragments)+' 碎片':'';
    const options=ALBUM.map((p,i)=>'<option value="'+p.key+'" '+(p===page?'selected':'')+'>'+p.title+'　'+offers[i].held+'/'+p.cards.length+' · '+label(offers[i].level)+'</option>').join('');
    const selector=q.level<3||!eligible.length?'':'<select aria-label="巡展星标" id="album-star"><option value="">选择巡展后获得星标的卡</option>'+
      eligible.map(c=>'<option value="'+c.id+'" '+(c.id===chosen?'selected':'')+'>'+effName(c)+' · '+RARITIES[effRarity(c)].name+'</option>').join('')+'</select>';
    const game=photoPanel(page,q);
    const html='<div class="album-line"><h3>主题纪念册</h3><b>已装订 '+Object.keys(S.album).length+' / '+ALBUM.length+'　金版 '+gold+' / '+ALBUM.length+'</b></div>'+
      '<label class="album-reserve"><input id="album-reserve" type="checkbox" '+(S.albumReserve?'checked':'')+'> 连抽预留 5000 万碎片</label>'+
      '<p>集齐一组 8 张卡，图鉴达到 360 张可装订初版，390 张可升银版，集齐全图鉴可升金版。金版巡展可自选一张卡加星标。集齐全部星标后，可巡展收藏不同的合照。</p>'+
      '<div class="album-line"><select id="album-theme" aria-label="选择主题">'+options+'</select>'+
      (q.level?'<button class="btn" data-album="display">'+(S.albumDisplay===selected?'撤下展示':'展示在战斗页')+'</button>':'')+'</div>'+
      '<div class="album-sheet edition-'+Math.min(q.level,3)+'">'+sheet(page,q)+'</div>'+game+history+
      '<div class="album-line">'+selector+'<button class="btn primary" data-album="buy" data-level="'+q.level+'" '+(reason||q.level>=3&&!printing&&!chosen?'disabled':'')+'>'+(printing?(rec?.coupon?'八折 · ':'')+'收藏合照':next)+' · '+fmtBig(q.price)+' 碎片</button>'+
      '<span class="hint" id="album-status"></span></div>';
    if (last!==html) {
      const open=root.querySelector('.print-book')?.open;
      root.innerHTML=html;
      if (open && root.querySelector('.print-book')) root.querySelector('.print-book').open=true;
      last=html;
    }
    root.querySelector('#album-status').textContent=reason||'持有 '+fmtBig(S.fragments)+' 碎片';
  }
  root.addEventListener('change',e=>{
    if (e.target.id==='album-reserve') {
      S.albumReserve=e.target.checked;
      Save.write(S);
      renderTopbar();
    }
    if (e.target.id==='album-theme') { selected=e.target.value; chosen=''; }
    if (e.target.id==='album-star') chosen=e.target.value;
    render();
  });
  root.addEventListener('click',e=>{
    const cover=e.target.closest('[data-cover]');
    if (cover) {
      const rec=S.photos[selected];
      const mask=Number(cover.dataset.cover);
      if (rec?.prints.includes(mask)) {
        rec.pinned=mask;
        S.albumDisplay=selected;
        Save.write(S);
        render();
        display();
      }
      return;
    }
    const btn=e.target.closest('[data-album]');
    if (!btn || btn.disabled || e.detail>1) return;
    const page=ALBUM.find(p=>p.key===selected);
    if (!page) return;
    if (btn.dataset.album==='display' && S.album[selected]) {
      S.albumDisplay=S.albumDisplay===selected?'':selected;
    } else {
      const q=albumOffer(page);
      if (+btn.dataset.level!==q.level) return;
      const printing=q.level>=3 && albumPrintReady(page);
      if (q.level>=3 && !printing && !CARD_MAP[chosen]) return;
      const action=printing?'永久收藏「'+page.title+'」的本次合照':q.level<3?'装订「'+page.title+'」'+editions[q.level+1]:'举办「'+page.title+'」巡展，给'+effName(CARD_MAP[chosen])+'加星标';
      if (!confirm('花费 '+fmtBig(q.price)+' 碎片'+action+'？')) return;
      if (!albumBuy(selected,q.level,chosen)) return;
      toast('「'+page.title+'」'+label(q.level+1)+' · 已展示');
      chosen='';
    }
    Save.write(S);
    renderShop();
    renderTopbar();
    display();
  });
  strip.addEventListener('click',()=>{
    selected=S.albumDisplay;
    document.querySelector('[data-tab="shop"]').click();
    render();
    root.scrollIntoView({block:'center'});
  });
  return {render,display};
})();
