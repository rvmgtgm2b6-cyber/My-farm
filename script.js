(function(){
'use strict';
var $=function(s){return document.querySelector(s)};
var KEY='oasis-farm-v1';
var app=$('#app'),grid=$('#grid'),lane=$('#lane');
var ic=function(id,c){return '<svg class="ico '+(c||'')+'" aria-hidden="true"><use href="#'+id+'"/></svg>'};

/* ---------- data ---------- */
var CROPS={
  wheat:{n:'قمح',g:8,c:1,s:3,xp:1,lv:1},
  corn:{n:'ذرة',g:20,c:4,s:9,xp:2,lv:2},
  carrot:{n:'جزر',g:35,c:8,s:19,xp:4,lv:3},
  strawberry:{n:'فراولة',g:60,c:15,s:36,xp:7,lv:5},
  pumpkin:{n:'يقطين',g:100,c:30,s:72,xp:12,lv:7}
};
var ITEM={};
Object.keys(CROPS).forEach(function(k){ITEM[k]={n:CROPS[k].n,icon:'i-'+k,s:CROPS[k].s}});
ITEM.egg={n:'بيض',icon:'i-egg',s:7};
ITEM.milk={n:'حليب',icon:'i-milk',s:18};
ITEM.bread={n:'خبز',icon:'i-bread',s:16};
var PRODS=[
  {id:'coop',n:'خم الدجاج',lv:2,inp:{wheat:2},out:'egg',q:3,t:30,xp:3},
  {id:'bakery',n:'المخبز',lv:3,inp:{wheat:2},out:'bread',q:1,t:20,xp:3},
  {id:'cow',n:'حظيرة الأبقار',lv:4,inp:{corn:2},out:'milk',q:2,t:50,xp:5}
];
var PM={};PRODS.forEach(function(p){PM[p.id]=p});
var PRICES=[40,90,160,260,400,600];
var PACKS={wheat:{q:10,c:12,lv:1},corn:{q:6,c:30,lv:2}};

var SV=function(inner){return '<svg class="bsvg" viewBox="0 0 120 104" aria-hidden="true"><g stroke="#4b2c14" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">'+inner+'</g></svg>'};
var awning='',scal='';
for(var i=0;i<6;i++){var col=i%2?'#fff':'#3f9be0';awning+='<rect x="'+(12+i*16)+'" y="50" width="16" height="14" fill="'+col+'" stroke="none"/>';scal+='<circle cx="'+(20+i*16)+'" cy="64" r="8" fill="'+col+'"/>'}
var ART={
  coop:SV('<rect x="16" y="46" width="88" height="48" rx="4" fill="#e0a45f"/><path d="M34 48v44M52 48v44M70 48v44M88 48v44" fill="none" stroke-width="1.6" opacity=".45"/><path d="M8 52L60 12l52 40z" fill="#e4483a"/><circle cx="60" cy="36" r="6" fill="#fff5d6"/><path d="M44 94V72a16 16 0 0 1 32 0v22z" fill="#5c3516"/><path d="M22 94q4-9 9 0M91 94q4-9 9 0" fill="#f0c94a"/>'),
  bakery:SV('<rect x="84" y="4" width="14" height="26" fill="#9a6a4a"/><rect x="16" y="40" width="88" height="54" rx="4" fill="#fff0c9"/><path d="M10 46L18 18H102L110 46z" fill="#b5653a"/>'+awning+scal+'<path d="M12 50h96" fill="none" stroke-width="2.4"/><rect x="44" y="72" width="32" height="22" rx="4" fill="#7a4a2a"/><path d="M52 84q8-10 16 0" fill="#ffb84a" stroke-width="2"/><rect x="22" y="72" width="16" height="14" rx="2" fill="#bfe9fb"/>'),
  cow:SV('<rect x="14" y="44" width="92" height="50" fill="#d9483b"/><path d="M10 46L26 14h68l16 32z" fill="#8a5a34"/><rect x="48" y="22" width="24" height="14" rx="2" fill="#5c3516"/><rect x="40" y="58" width="40" height="36" fill="#fff5d6"/><path d="M40 58l40 36M80 58L40 94M60 58v36" fill="none" stroke-width="2.6"/>')
};

/* ---------- state ---------- */
function def(){return {coins:60,gems:5,xp:0,lv:1,open:6,plots:Array.from({length:12},function(){return {c:null,t:0}}),inv:{},prod:{coop:{t:0},bakery:{t:0},cow:{t:0}},orders:[],sel:'wheat',snd:true,capB:0,seen:false,gift:''}}
function load(){try{var r=localStorage.getItem(KEY);if(r){var o=JSON.parse(r);return Object.assign(def(),o)}}catch(e){}return def()}
var S=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function need(l){return 8+l*6}
function total(){var t=0;for(var k in S.inv)t+=S.inv[k]||0;return t}
function cap(){return 40+S.lv*8+S.capB}
function price(k){return ITEM[k].s}
function give(k,n){S.inv[k]=(S.inv[k]||0)+n}
function fmt(ms){var s=Math.ceil(ms/1000),m=Math.floor(s/60);return m+':'+String(s%60).padStart(2,'0')}
function today(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}

/* ---------- sound ---------- */
var ac;
function beep(f,d,type,v,when){
  if(!S.snd)return;
  try{
    ac=ac||new (window.AudioContext||window.webkitAudioContext)();
    var o=ac.createOscillator(),g=ac.createGain();
    o.type=type||'sine';o.frequency.value=f;v=v||.05;
    o.connect(g);g.connect(ac.destination);
    var t=ac.currentTime+(when||0);
    g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.start(t);o.stop(t+d+.02);
  }catch(e){}
}
var sfx={
  plant:function(){beep(330,.07,'triangle')},
  harvest:function(){beep(660,.08);beep(880,.1,'sine',.05,.07)},
  coin:function(){beep(988,.07,'square',.025);beep(1319,.12,'square',.025,.07)},
  lvl:function(){[523,659,784,1047].forEach(function(f,i){beep(f,.2,'triangle',.06,i*.12)})},
  err:function(){beep(160,.15,'sawtooth',.035)}
};

/* ---------- ui helpers ---------- */
var toastEl=null,toastT=0;
function toast(m){
  if(toastEl)toastEl.remove();
  toastEl=document.createElement('div');toastEl.className='toast';toastEl.textContent=m;
  app.appendChild(toastEl);clearTimeout(toastT);
  toastT=setTimeout(function(){if(toastEl){toastEl.remove();toastEl=null}},1900);
}
function pop(el,html){
  if(!el)return;
  var r=el.getBoundingClientRect(),d=document.createElement('div');
  d.className='fl';d.innerHTML=html;
  d.style.left=(r.left+r.width/2)+'px';d.style.top=(r.top+r.height/3)+'px';
  document.body.appendChild(d);setTimeout(function(){d.remove()},1000);
}
var cur=null,curKind=null;
function sheet(kind,title,body,opts){
  opts=opts||{};
  if(cur&&curKind===kind){cur.querySelector('.sbody').innerHTML=body;return cur}
  closeModal();
  var o=document.createElement('div');o.className='ovl'+(opts.center?' center':'');
  o.innerHTML='<div class="sheet'+(opts.center?' card':'')+'" role="dialog" aria-modal="true" aria-label="'+title+'"><div class="sh"><span>'+title+'</span><button class="x" data-act="close" aria-label="إغلاق">×</button></div><div class="sbody">'+body+'</div></div>';
  o.addEventListener('pointerdown',function(e){if(e.target===o)closeModal()});
  app.appendChild(o);cur=o;curKind=kind;return o;
}
function closeModal(){if(cur){cur.remove();cur=null;curKind=null}}
function bump(id){var e=$(id);e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump')}

/* ---------- progression ---------- */
var prevCoins=S.coins,prevGems=S.gems;
function hud(){
  $('#lvNum').textContent=S.lv;
  var n=need(S.lv);
  $('#xpFill').style.width=Math.min(100,S.xp/n*100)+'%';
  $('#xpTxt').textContent=S.xp+'/'+n;
  $('#coins').textContent=S.coins;$('#gems').textContent=S.gems;
  if(S.coins>prevCoins)bump('#pCoins');
  if(S.gems>prevGems)bump('#pGems');
  prevCoins=S.coins;prevGems=S.gems;
  $('#snd').classList.toggle('off',!S.snd);
}
function addXp(n){
  S.xp+=n;
  while(S.xp>=need(S.lv)){S.xp-=need(S.lv);S.lv++;S.gems+=2;levelUp()}
}
function levelUp(){
  sfx.lvl();
  var un=[];
  Object.keys(CROPS).forEach(function(k){if(CROPS[k].lv===S.lv)un.push(ic('i-'+k,'big')+' '+CROPS[k].n)});
  PRODS.forEach(function(p){if(p.lv===S.lv)un.push(ic('i-'+p.out,'big')+' '+p.n)});
  sheet('lvl','ترقية!','<div class="ctr lu">'+ic('i-star','huge')+'<h3>المستوى '+S.lv+'</h3><p>+2 '+ic('i-gem')+' جواهر</p>'+(un.length?'<p>جديد في مزرعتك</p><div class="un">'+un.join(' ')+'</div>':'')+'<button class="btn" data-act="close">رائع!</button></div>',{center:true});
  renderSeeds();updateProds();
}
function changed(){hud();updatePlots();updateProds();updateBadge();refresh();save()}

/* ---------- orders ---------- */
function unlockedItems(){
  var a=Object.keys(CROPS).filter(function(k){return CROPS[k].lv<=S.lv});
  PRODS.forEach(function(p){if(p.lv<=S.lv)a.push(p.out)});
  return a;
}
function newOrder(){
  var bag=unlockedItems(),maxL=Math.min(3,bag.length);
  var cnt=1+Math.floor(Math.random()*maxL),lines=[];
  for(var i=0;i<cnt;i++){
    var k=bag.splice(Math.floor(Math.random()*bag.length),1)[0];
    var q=CROPS[k]?2+Math.floor(Math.random()*(3+Math.min(S.lv,5))):Math.min(4,1+Math.floor(Math.random()*2)+Math.floor(S.lv/5));
    lines.push({k:k,q:q});
  }
  var val=lines.reduce(function(a,l){return a+l.q*price(l.k)},0);
  return {lines:lines,coins:Math.round(val*1.35),xp:Math.max(3,Math.round(val/5))};
}
function fillOrders(){while(S.orders.length<3)S.orders.push(newOrder())}
function orderOk(o){return o.lines.every(function(l){return (S.inv[l.k]||0)>=l.q})}
function updateBadge(){
  var n=S.orders.filter(orderOk).length,b=$('#ordBadge');
  b.hidden=!n;b.textContent=n;
}
function ordersHtml(){
  return S.orders.map(function(o,i){
    var ok=orderOk(o);
    return '<div class="ord'+(ok?' ok':'')+'"><div class="lines">'+o.lines.map(function(l){
      var h=S.inv[l.k]||0;
      return '<div class="ln '+(h>=l.q?'y':'n')+'">'+ic(ITEM[l.k].icon,'big')+'<b>'+Math.min(h,l.q)+'/'+l.q+'</b><span>'+ITEM[l.k].n+'</span></div>';
    }).join('')+'</div><div class="rw"><span>'+ic('i-coin')+o.coins+'</span><span>'+ic('i-star')+o.xp+'</span></div><button class="btn" data-act="deliver" data-i="'+i+'"'+(ok?'':' disabled')+'>تسليم الطلب</button></div>';
  }).join('');
}
function deliver(i){
  var o=S.orders[i];if(!o||!orderOk(o))return;
  o.lines.forEach(function(l){S.inv[l.k]-=l.q});
  S.coins+=o.coins;sfx.coin();
  S.orders[i]=newOrder();
  toast('تم التسليم، ربحت '+o.coins+' عملة');
  addXp(o.xp);changed();
}

/* ---------- barn ---------- */
function barnHtml(){
  var keys=Object.keys(ITEM).filter(function(k){return S.inv[k]>0});
  var pct=Math.min(100,total()/cap()*100);
  var h='<div class="cap"><div class="capt"><span>سعة المخزن</span><b>'+total()+'/'+cap()+'</b></div><div class="xpb"><i style="width:'+pct+'%"></i></div></div>';
  if(!keys.length)return h+'<p class="empty">المخزن فارغ. ازرع محصولاً واحصده ليظهر هنا.</p>';
  return h+keys.map(function(k){
    return '<div class="row">'+ic(ITEM[k].icon,'big')+'<div class="rt"><b>'+ITEM[k].n+'</b><small>'+S.inv[k]+' قطعة، سعر القطعة '+ITEM[k].s+'</small></div><button class="btn y sm" data-act="sell" data-k="'+k+'">بيع 1</button><button class="btn sm" data-act="sell" data-k="'+k+'" data-all="1">بيع الكل</button></div>';
  }).join('');
}
function sell(k,all){
  var n=all?(S.inv[k]||0):Math.min(1,S.inv[k]||0);if(!n)return;
  S.inv[k]-=n;S.coins+=n*price(k);sfx.coin();changed();
}

/* ---------- shop ---------- */
function shopRow(icon,t,sub,act,attrs,cost,dis){
  return '<div class="row">'+ic(icon,'big')+'<div class="rt"><b>'+t+'</b><small>'+sub+'</small></div><button class="btn y sm" data-act="'+act+'" '+attrs+(dis?' disabled':'')+'>'+ic('i-coin')+cost+'</button></div>';
}
var resetArm=false;
function shopHtml(){
  var h='';
  if(S.open<12){var p=PRICES[S.open-6];h+=shopRow('i-sprout2','حقل جديد','يزيد عدد الحقول إلى '+(S.open+1),'buyplot','',p,S.coins<p)}
  Object.keys(PACKS).forEach(function(k){
    var pk=PACKS[k];
    if(pk.lv<=S.lv)h+=shopRow('i-'+k,'حزمة '+CROPS[k].n,pk.q+' قطع جاهزة في المخزن','pack','data-k="'+k+'"',pk.c,S.coins<pk.c);
  });
  var cp=120+80*(S.capB/20);
  h+=shopRow('i-crate','توسيع المخزن','يزيد السعة 20 قطعة','cap','',cp,S.coins<cp);
  h+='<div class="ctr"><button class="reset" data-act="reset">'+(resetArm?'اضغط مرة أخرى لمسح التقدم':'ابدأ مزرعة جديدة')+'</button></div>';
  return h;
}
function buyPlot(){
  if(S.open>=12)return;
  var p=PRICES[S.open-6];
  if(S.coins<p){toast('عملات غير كافية');sfx.err();return}
  S.coins-=p;S.open++;sfx.coin();closeModal();changed();toast('تم فتح حقل جديد');
}
function buyPack(k){
  var pk=PACKS[k];
  if(S.coins<pk.c){toast('عملات غير كافية');sfx.err();return}
  if(total()+pk.q>cap()){toast('المخزن ممتلئ');sfx.err();return}
  S.coins-=pk.c;give(k,pk.q);sfx.coin();changed();
}
function buyCap(){
  var cp=120+80*(S.capB/20);
  if(S.coins<cp){toast('عملات غير كافية');sfx.err();return}
  S.coins-=cp;S.capB+=20;sfx.coin();changed();
}
function openUnlock(){
  var p=PRICES[S.open-6];
  sheet('unlock','حقل جديد','<div class="ctr"><p>افتح حقلاً جديداً لتزرع أكثر.</p><button class="btn y" data-act="buyplot"'+(S.coins<p?' disabled':'')+'>'+ic('i-coin')+p+'</button>'+(S.coins<p?'<p class="muted">ينقصك '+(p-S.coins)+' عملة</p>':'')+'</div>',{center:true});
}

/* ---------- speed up ---------- */
var spd=null;
function remMs(){
  if(!spd)return 0;
  if(spd.kind==='plot'){var p=S.plots[spd.id];return p.c?Math.max(0,p.t+CROPS[p.c].g*1000-Date.now()):0}
  var pr=PM[spd.id],s=S.prod[spd.id];return s.t?Math.max(0,s.t+pr.t*1000-Date.now()):0;
}
function speedCost(r){return Math.max(1,Math.ceil(r/40000))}
function openSpeed(kind,id){
  spd={kind:kind,id:id};
  var r=remMs();if(r<=0)return;
  var name=kind==='plot'?CROPS[S.plots[id].c].n:PM[id].n;
  sheet('speed',name,'<div class="ctr"><p>المتبقي <b id="spT">'+fmt(r)+'</b></p><button class="btn b" data-act="speed">تسريع '+ic('i-gem')+'<span id="spC">'+speedCost(r)+'</span></button><p class="muted">لديك '+S.gems+' جواهر</p></div>',{center:true});
}
function speedUp(){
  var r=remMs(),c=speedCost(r);if(r<=0)return;
  if(S.gems<c){toast('جواهر غير كافية');sfx.err();return}
  S.gems-=c;
  if(spd.kind==='plot'){var p=S.plots[spd.id];p.t=Date.now()-CROPS[p.c].g*1000}
  else{S.prod[spd.id].t=Date.now()-PM[spd.id].t*1000}
  sfx.harvest();closeModal();changed();
}
function updateSpeed(){
  if(curKind!=='speed')return;
  var r=remMs();if(r<=0){closeModal();return}
  var a=$('#spT'),b=$('#spC');if(a)a.textContent=fmt(r);if(b)b.textContent=speedCost(r);
}

/* ---------- fields ---------- */
function buildGrid(){
  grid.innerHTML='';
  for(var i=0;i<12;i++){
    var d=document.createElement('div');
    d.className='plot';d.dataset.i=i;d.setAttribute('role','button');d.tabIndex=0;d.setAttribute('aria-label','حقل '+(i+1));
    grid.appendChild(d);
  }
}
function plotState(i){
  var p=S.plots[i];
  if(i>=S.open)return 'locked';
  if(!p.c)return 'empty';
  var pr=(Date.now()-p.t)/(CROPS[p.c].g*1000);
  if(pr>=1)return 'ready';
  return pr<.4?'s1':'s2';
}
function plotHTML(i,st){
  var p=S.plots[i];
  if(st==='locked')return ic('i-lock')+(i===S.open?'<b class="pr">'+ic('i-coin')+PRICES[i-6]+'</b>':'');
  if(st==='empty')return '';
  if(st==='s1')return '<svg class="crop sp"><use href="#i-sprout1"/></svg><div class="pbar"><i></i></div>';
  if(st==='s2')return '<svg class="crop sp"><use href="#i-sprout2"/></svg><div class="pbar"><i></i></div>';
  return '<svg class="crop rd"><use href="#i-'+p.c+'"/></svg>';
}
function updatePlots(){
  for(var i=0;i<12;i++){
    var el=grid.children[i],p=S.plots[i],st=plotState(i);
    var sig=st+(p.c||'')+(i===S.open?'o':'');
    if(el._sig!==sig){
      el._sig=sig;
      el.className='plot '+(st==='ready'?'ready':st==='locked'?'locked'+(i===S.open?' nx':''):'');
      el.innerHTML=plotHTML(i,st);
    }
    if(st==='s1'||st==='s2'){
      var bar=el.querySelector('.pbar i');
      if(bar)bar.style.width=Math.min(100,(Date.now()-p.t)/(CROPS[p.c].g*10))+'%';
    }
  }
}
var warned=0;
function actPlot(i,drag){
  if(i>=S.open){
    if(drag)return;
    if(i===S.open)openUnlock();else toast('افتح الحقول بالترتيب');
    return;
  }
  var p=S.plots[i],el=grid.children[i],st=plotState(i);
  if(st==='empty'){
    var c=CROPS[S.sel];if(!c)return;
    if(S.coins<c.c){if(Date.now()-warned>1200){toast('عملات غير كافية');sfx.err();warned=Date.now()}return}
    S.coins-=c.c;p.c=S.sel;p.t=Date.now();sfx.plant();
    pop(el,'-'+c.c+' '+ic('i-coin'));changed();
  }else if(st==='ready'){
    if(total()>=cap()){if(Date.now()-warned>1200){toast('المخزن ممتلئ، بع بعض المنتجات');sfx.err();warned=Date.now()}return}
    var c2=CROPS[p.c];give(p.c,1);p.c=null;p.t=0;sfx.harvest();
    pop(el,'+1 '+ic('i-'+Object.keys(CROPS).filter(function(k){return CROPS[k]===c2})[0])+' +'+c2.xp+' '+ic('i-star'));
    addXp(c2.xp);changed();
  }else if(!drag){
    openSpeed('plot',i);
  }
}

/* ---------- buildings ---------- */
function buildLane(){
  lane.innerHTML=PRODS.map(function(p){
    return '<button class="bld" data-act="prod" data-id="'+p.id+'" aria-label="'+p.n+'"><div class="bubble" hidden></div>'+ART[p.id]+'<svg class="lk"><use href="#i-lock"/></svg><span class="tag">'+p.n+'</span></button>';
  }).join('');
}
function pState(p){
  var s=S.prod[p.id];
  if(p.lv>S.lv)return 'locked';
  if(!s.t)return 'idle';
  return Date.now()-s.t>=p.t*1000?'ready':'work';
}
function updateProds(){
  PRODS.forEach(function(p,i){
    var el=lane.children[i];if(!el)return;
    var st=pState(p),b=el.querySelector('.bubble');
    el.classList.toggle('locked',st==='locked');
    var html='',cls='bubble';
    if(st==='locked'){html=ic('i-lock')+'م'+p.lv}
    else if(st==='idle'){var k=Object.keys(p.inp)[0];html=ic('i-'+k)+'×'+p.inp[k]}
    else if(st==='work'){html=fmt(p.t*1000-(Date.now()-S.prod[p.id].t))}
    else{cls+=' rd';html=ic(ITEM[p.out].icon)+'×'+p.q}
    if(b._h!==html||b.className!==cls){b._h=html;b.className=cls;b.innerHTML=html}
    b.hidden=false;
  });
}
function tapProd(id){
  var p=PM[id],st=pState(p),el=lane.children[PRODS.indexOf(p)];
  if(st==='locked'){toast('يفتح عند المستوى '+p.lv);return}
  if(st==='idle'){
    for(var k in p.inp){if((S.inv[k]||0)<p.inp[k]){toast('تحتاج '+p.inp[k]+' '+ITEM[k].n);sfx.err();return}}
    for(var k2 in p.inp)S.inv[k2]-=p.inp[k2];
    S.prod[id].t=Date.now();sfx.plant();changed();
  }else if(st==='work'){
    openSpeed('prod',id);
  }else{
    if(total()+p.q>cap()){toast('المخزن ممتلئ، بع بعض المنتجات');sfx.err();return}
    give(p.out,p.q);S.prod[id].t=0;sfx.harvest();
    pop(el,'+'+p.q+' '+ic(ITEM[p.out].icon)+' +'+p.xp+' '+ic('i-star'));
    addXp(p.xp);changed();
  }
}

/* ---------- seeds ---------- */
function renderSeeds(){
  $('#seeds').innerHTML=Object.keys(CROPS).map(function(k){
    var c=CROPS[k],lock=c.lv>S.lv;
    return '<button class="seed'+(S.sel===k?' sel':'')+(lock?' lock':'')+'" data-act="seed" data-k="'+k+'" aria-pressed="'+(S.sel===k)+'">'+ic('i-'+k)+'<span>'+c.n+'</span><small>'+(lock?ic('i-lock')+'م'+c.lv:ic('i-coin')+c.c)+'</small></button>';
  }).join('');
}
function selectSeed(k){
  var c=CROPS[k];
  if(c.lv>S.lv){toast(c.n+' يفتح عند المستوى '+c.lv);sfx.err();return}
  S.sel=k;renderSeeds();save();
}

/* ---------- sheets ---------- */
var BUILD={orders:ordersHtml,barn:barnHtml,shop:shopHtml};
function refresh(){if(cur&&BUILD[curKind])cur.querySelector('.sbody').innerHTML=BUILD[curKind]()}
function openOrders(){sheet('orders','الطلبات',ordersHtml())}
function openBarn(){sheet('barn','المخزن',barnHtml())}
function openShop(){resetArm=false;sheet('shop','المتجر',shopHtml())}
function showWelcome(){
  sheet('welcome','أهلاً بك في مزرعة الواحة','<div class="ctr"><ul class="steps"><li>'+ic('i-wheat','big')+'<span>اختر بذرة من الأسفل واضغط على حقل فارغ. اسحب إصبعك فوق عدة حقول لزراعتها معاً.</span></li><li>'+ic('i-sprout2','big')+'<span>عندما ينضج المحصول، اضغط عليه أو اسحب فوقه لحصاده.</span></li><li>'+ic('i-truck','big')+'<span>سلّم الطلبات لتكسب عملات وخبرة، وافتح الدجاج والمخبز والأبقار مع كل مستوى.</span></li></ul><button class="btn" data-act="close">ابدأ الزراعة</button></div>',{center:true});
}
function showGift(){
  var c=40+S.lv*10;
  sheet('gift','هدية اليوم','<div class="ctr">'+ic('i-crate','huge')+'<p>عدت إلى مزرعتك. خذ هديتك اليومية.</p><p class="big">'+ic('i-coin')+c+' &nbsp; '+ic('i-gem')+'1</p><button class="btn y" data-act="gift">استلم الهدية</button></div>',{center:true});
}
function claimGift(){
  S.coins+=40+S.lv*10;S.gems+=1;S.gift=today();sfx.coin();closeModal();changed();
}
function resetGame(){
  if(!resetArm){resetArm=true;refresh();return}
  resetArm=false;S=def();fillOrders();S.seen=true;S.gift=today();
  prevCoins=S.coins;prevGems=S.gems;
  closeModal();grid.querySelectorAll('.plot').forEach(function(e){e._sig=''});
  renderSeeds();hud();updatePlots();updateProds();updateBadge();save();toast('بدأت مزرعة جديدة');
}

/* ---------- events ---------- */
var A={
  close:closeModal,orders:openOrders,barn:openBarn,shop:openShop,
  seed:function(b){selectSeed(b.dataset.k)},
  prod:function(b){tapProd(b.dataset.id)},
  deliver:function(b){deliver(+b.dataset.i)},
  sell:function(b){sell(b.dataset.k,b.dataset.all==='1')},
  buyplot:buyPlot,pack:function(b){buyPack(b.dataset.k)},cap:buyCap,
  speed:speedUp,gift:claimGift,reset:resetGame,
  snd:function(){S.snd=!S.snd;hud();save();if(S.snd)sfx.plant()}
};
app.addEventListener('click',function(e){
  var b=e.target.closest('[data-act]');
  if(!b||b.disabled)return;
  var f=A[b.dataset.act];if(f)f(b);
});
var dragging=false,lastI=-1;
function hit(i,dr){if(i===lastI)return;lastI=i;actPlot(i,dr)}
grid.addEventListener('pointerdown',function(e){
  var el=e.target.closest('.plot');if(!el)return;
  dragging=true;lastI=-1;hit(+el.dataset.i,false);e.preventDefault();
});
window.addEventListener('pointermove',function(e){
  if(!dragging)return;
  var el=document.elementFromPoint(e.clientX,e.clientY),pl=el&&el.closest&&el.closest('.plot');
  if(pl)hit(+pl.dataset.i,true);
});
function endDrag(){dragging=false}
window.addEventListener('pointerup',endDrag);
window.addEventListener('pointercancel',endDrag);
grid.addEventListener('keydown',function(e){
  if(e.key!=='Enter'&&e.key!==' ')return;
  var el=e.target.closest('.plot');if(!el)return;
  e.preventDefault();lastI=-1;actPlot(+el.dataset.i,false);
});

/* ---------- loop ---------- */
var lastSave=Date.now();
function tick(){
  updatePlots();updateProds();updateBadge();updateSpeed();
  var n=Date.now();if(n-lastSave>5000){save();lastSave=n}
}
setInterval(tick,250);
document.addEventListener('visibilitychange',function(){if(!document.hidden)tick()});

/* ---------- boot ---------- */
fillOrders();buildGrid();buildLane();renderSeeds();hud();tick();
if(!S.seen){S.seen=true;S.gift=today();save();showWelcome()}
else if(S.gift!==today()){showGift()}
})();
