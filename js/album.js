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
  function display() {
    const page = ALBUM.find(p=>p.key===S.albumDisplay);
    let html = '';
    if (page) {
      const n=S.album[page.key];
      html='<button class="album-strip edition-'+Math.min(n,3)+'"><b>'+page.title+' · '+label(n)+'</b>'+
        page.cards.slice(-3).map(portrait).join('')+'</button>';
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
    const next=q.level>=3?'巡展':'装订'+editions[q.level+1];
    const gold=offers.filter(o=>o.level>=3).length;
    const eligible=q.level>=3 ? CARDS.filter(c=>!c.hidden && S.owned[c.id] && !S.stars[c.id]) : [];
    if (!eligible.some(c=>c.id===chosen)) chosen='';
    const reason=q.held<page.cards.length?'还缺本组 '+(page.cards.length-q.held)+' 张卡':
      !q.ready?'图鉴收集 '+count+' / '+q.required+' 张':q.level>=3&&!eligible.length?'全图鉴星标已集齐':
      S.fragments<q.price?'还差 '+fmtBig(q.price-S.fragments)+' 碎片':'';
    const options=ALBUM.map((p,i)=>'<option value="'+p.key+'" '+(p===page?'selected':'')+'>'+p.title+'　'+offers[i].held+'/'+p.cards.length+' · '+label(offers[i].level)+'</option>').join('');
    const selector=q.level<3||!eligible.length?'':'<select aria-label="巡展星标" id="album-star"><option value="">选择巡展后获得星标的卡</option>'+
      eligible.map(c=>'<option value="'+c.id+'" '+(c.id===chosen?'selected':'')+'>'+effName(c)+' · '+RARITIES[effRarity(c)].name+'</option>').join('')+'</select>';
    const html='<div class="album-line"><h3>主题纪念册</h3><b>已装订 '+Object.keys(S.album).length+' / '+ALBUM.length+'　金版 '+gold+' / '+ALBUM.length+'</b></div>'+
      '<label class="album-reserve"><input id="album-reserve" type="checkbox" '+(S.albumReserve?'checked':'')+'> 连抽预留 5000 万碎片</label>'+
      '<p>集齐一组 8 张卡，图鉴达到 360 张可装订初版，390 张可升银版，集齐全图鉴可升金版。每次金版巡展给一张自选卡加星标。</p>'+
      '<div class="album-line"><select id="album-theme" aria-label="选择主题">'+options+'</select>'+
      (q.level?'<button class="btn" data-album="display">'+(S.albumDisplay===selected?'撤下展示':'展示在战斗页')+'</button>':'')+'</div>'+
      '<div class="album-sheet edition-'+Math.min(q.level,3)+'">'+page.cards.map(portrait).join('')+'</div>'+
      '<div class="album-line">'+selector+'<button class="btn primary" data-album="buy" data-level="'+q.level+'" '+(reason||q.level>=3&&!chosen?'disabled':'')+'>'+next+' · '+fmtBig(q.price)+' 碎片</button>'+
      '<span class="hint" id="album-status"></span></div>';
    if (last!==html) { root.innerHTML=html; last=html; }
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
    const btn=e.target.closest('[data-album]');
    if (!btn || btn.disabled || e.detail>1) return;
    const page=ALBUM.find(p=>p.key===selected);
    if (!page) return;
    if (btn.dataset.album==='display' && S.album[selected]) {
      S.albumDisplay=S.albumDisplay===selected?'':selected;
    } else {
      const q=albumOffer(page);
      if (+btn.dataset.level!==q.level) return;
      if (q.level>=3 && !CARD_MAP[chosen]) return;
      const action=q.level<3?'装订「'+page.title+'」'+editions[q.level+1]:'举办「'+page.title+'」巡展，给'+effName(CARD_MAP[chosen])+'加星标';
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
