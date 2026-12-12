/* VWS · Team Spin — pick a team: the tyre spins, the label swaps at edge-on, the stage floods
   with the team's colour (wipe from the swatch you clicked), and shows its lineup + constructor points.
   Reads everything live from app.js (D.info / conFor / openTeam / openDriver). */
(function(){
'use strict';
var SER=['f1','f2','f3'],FULL={f1:'VMS F1',f2:'VMS F2',f3:'VMS F3'};
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
var S={s:'f1',i:0},list=[],angle=0,busy=false,shown=0,countTok=0,els={},rvIO=null;
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};

/* ---- cars: livery renders in assets/cars/<livery>-<f1|f2|f3>.webp ----
   Add a team by adding a row: [regex on the team name, [F1 file, F2 file, F3 file]] (null = none for that series).
   If a livery has no render for the team's own series, the nearest series is used. Teams with no row keep the tyre. */
var CARS=[
  [/glitch/i,['glitch-f1','glitch-f2','glitch-f3']],
  [/carti|\bcr7\b/i,['carti-f1','carti-f2','carti-f3']],
  [/nissan|nismo/i,['nissan-f1','nissan-f2','nissan-f3']],
  [/renault/i,['renault-f1','renault-f2','renault-f3']],
  [/bmw/i,['bmw-f1','bmw-f2','bmw-f3']],
  [/hitech|pulse ?eight|brocor/i,['hitech-f1','hitech-f2',null]],
  [/acura|tarigy/i,[null,null,'acura-f3']],
  [/cadillac/i,[null,null,'cadillac-f3']],
  [/alpha ?tauri/i,['alphatauri-f1',null,null]]
];
/* Lineup display: keep the tyre for every team.
   Car renders are intentionally disabled so no team switches to a car image. */
function carFor(t){
  return '';
}
var preCache={};function preCar(u){if(u&&!preCache[u]){preCache[u]=new Image();preCache[u].src=u;}}
function setHero(t){
  var u=carFor(t);
  if(u){
    var c=els.car,tried=0;
    /* if the render can't load (wrong folder / missing file) try the site root, then fall back to the tyre */
    c.onerror=function(){
      if(!tried){tried=1;c.src=u.replace('assets/cars/','');}
      else{els.stage.classList.remove('has-car');}
    };
    c.alt=t.name+' livery';c.src=u;
  }
  els.stage.classList.toggle('has-car',!!u);
}

/* ---- data ---- */
var GEN=/^(team|racing|motorsports?|formula|f[123]|[123]|sport|sports|association|performance|gp|the|scuderia|technologies|juniors|anonymous|corsa)$/i;
function shortName(n){
  var w=String(n).replace(/\(.*?\)/g,' ').split(/[\s\-]+/).map(function(x){return x.replace(/[^A-Za-z0-9]/g,'');}).filter(Boolean);
  var d=w.filter(function(x){return !GEN.test(x);});
  return (d[0]||w[0]||'TEAM').toUpperCase().slice(0,8);
}
function teamsOf(s){
  var arr=D.info[s].map(function(t,i){
    var con=conFor(s,t.name);
    return {s:s,name:t.name,color:t.color||'#e8186d',i:i,pos:con&&con.pos||0,pts:con?(con.pts||0):0,hasCon:!!con,
      staff:String(t.engine||'').split(' · ').map(function(x){return x.trim();}).filter(Boolean),
      drivers:t.drivers.filter(function(d){return d.name&&d.name!=='—';}),short:shortName(t.name)};
  });
  return arr.sort(function(a,b){return (a.pos||99)-(b.pos||99)||a.i-b.i;});
}
function light(hex){
  var m=/^#?([0-9a-f]{6})$/i.exec(hex||'');if(!m)return false;var n=parseInt(m[1],16);
  return (0.299*(n>>16)+0.587*(n>>8&255)+0.114*(n&255))/255>.62;
}
var on=function(c){return light(c)?'#111':'#fff';};

/* ---- tyre sidewall (the label that swaps) ---- */
function face(t,id){
  var fg=on(t.color),ring=t.pos?' • P'+t.pos:'';
  return '<svg viewBox="0 0 200 200" aria-hidden="true"><defs><path id="'+id+'" d="M100 100 m-82 0 a82 82 0 1 1 164 0 a82 82 0 1 1 -164 0"/></defs>'+
  '<circle cx="100" cy="100" r="100" fill="#0e0e10"/><circle cx="100" cy="100" r="95" fill="none" stroke="#26262a" stroke-width="1.5"/>'+
  '<text font-family="Arial,sans-serif" font-size="8.5" font-weight="900" fill="#f4efe6" textLength="508" lengthAdjust="spacingAndGlyphs"><textPath href="#'+id+'">'+esc(t.name.toUpperCase())+' • '+FULL[t.s]+ring+' • 2026 •</textPath></text>'+
  '<circle cx="100" cy="100" r="68" fill="none" stroke="'+t.color+'" stroke-width="4.5"/>'+
  '<circle cx="100" cy="100" r="63" fill="#1a1a1d" stroke="#3b3b40" stroke-width="1.5"/>'+
  [0,72,144,216,288].map(function(a){return '<rect x="96" y="44" width="8" height="30" rx="3" fill="#2b2b30" transform="rotate('+a+' 100 100)"/>';}).join('')+
  '<circle cx="100" cy="100" r="42" fill="'+t.color+'"/>'+
  '<text x="100" y="78" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="900" letter-spacing="4" fill="'+fg+'">VWS</text>'+
  '<text x="100" y="116" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="'+(t.short.length>3?30:38)+'" font-weight="900" font-style="italic" letter-spacing="-2" fill="'+fg+'">'+esc(t.short.slice(0,3))+'</text>'+
  '<rect x="78" y="125" width="44" height="3" fill="'+fg+'"/>'+
  [0,60,120,180,240,300].map(function(a){return '<circle cx="100" cy="48" r="2.2" fill="#8a8a90" transform="rotate('+a+' 100 100)"/>';}).join('')+'</svg>';
}
function paintFaces(t){els.f.innerHTML=face(t,'spArcF');els.b.innerHTML=face(t,'spArcB');}
function paintColors(t){
  var fg=on(t.color);
  els.hub.style.setProperty('--bg',t.color);els.hub.style.setProperty('--fg',fg);
  els.hub.style.setProperty('--wd',fg==='#fff'?'rgba(255,255,255,.17)':'rgba(0,0,0,.12)');
  els.bg.style.background=t.color;
}
function paintWord(t){
  var w=els.stage.clientWidth||1000;
  els.word.textContent=t.short;
  els.word.style.fontSize=Math.min(520,Math.max(120,w*.95/(t.short.length*.56)))+'px';
}
function paintText(t){
  els.tier.textContent=FULL[t.s]+(t.pos?' · P'+t.pos+' Constructors':'');
  els.name.textContent=t.name;
  els.meta.textContent=t.hasCon?('P'+t.pos+' of '+list.length+' teams'):'No points yet';
  paintDetail(t);
  paintHistory(t);
}

/* 2026 season review: calculated directly from the published race-result tables. */
function paintHistory(t){
  if(!els.history)return;
  var keys=teamKeys(t.s,t.name),rounds=0,entries=0,wins=0,pods=0,poles=0,fls=0,best=0;
  (real||[]).forEach(function(r){
    var rows=D.results[rkey(r,t.s)]||[];
    var hits=rows.filter(function(x){return keys.has(teamKey(t.s,x.team));});
    if(!hits.length)return;
    rounds++;entries+=hits.length;
    hits.forEach(function(x){
      var p=+x.pos||0;
      if(p===1)wins++;
      if(p>=1&&p<=3)pods++;
      if(x.pole)poles++;
      if(x.fl)fls++;
      if(p&&(!best||p<best))best=p;
    });
  });
  var engineParts=t.staff.filter(function(x){return /engine|power ?unit|supplier|chassis/i.test(x);});
  var peopleParts=t.staff.filter(function(x){return !/engine|power ?unit|supplier|chassis/i.test(x);});
  var staff=peopleParts.length?peopleParts.join(' · '):'Not listed';
  var engine=engineParts.length?engineParts.join(' · '):'Not listed';
  var drivers=t.drivers.length?t.drivers.map(function(d){return '<span>'+esc(d.name)+(d.code&&d.code!=='—'?' · '+esc(d.code):'')+'</span>';}).join(''):'<span>No drivers listed</span>';
  els.history.innerHTML='<div class="sp-history-head"><div><small>VWS · TEAM PROFILE</small><h2>'+esc(t.name)+'</h2><p>'+esc(FULL[t.s])+' · 2026 season archive</p></div></div>'+
    '<div class="sp-history-block"><small>TEAM INFORMATION</small><div class="sp-history-info"><b>Management / Staff</b><span>'+esc(staff)+'</span><b>Engine / Supplier</b><span>'+esc(engine)+'</span></div></div>'+
    '<div class="sp-history-block"><small>2026 SEASON REVIEW</small><div class="sp-history-stats">'+
    [['P'+(t.pos||'—'),'Constructors'],[(t.pts||0).toLocaleString(),'Points'],[wins,'Wins'],[pods,'Podiums'],[poles,'Pole positions'],[fls,'Fastest laps'],[rounds,'Rounds scored'],[best?'P'+best:'—','Best finish']].map(function(x){return '<div><strong>'+x[0]+'</strong><span>'+x[1]+'</span></div>';}).join('')+
    '</div></div><div class="sp-history-block"><small>DRIVER LINEUP</small><div class="sp-history-drivers">'+drivers+'</div></div>'+
    '<div class="sp-history-foot">Scroll back up to choose another team</div>';
}

/* ---- scroll section: director + CEO together, then the drivers ---- */
var ROLE=/director|principal|ceo|chief|owner|founder|chairman|boss|manager|head|lead/i,CEO=/ceo|chief|owner|founder|chairman/i,DIR=/director|principal|boss|manager|head|lead/i,ENG=/engine|power ?unit|supplier|chassis/i;
function parseStaff(list){
  var dir=null,ceo=null,chips=[],more=[];
  list.forEach(function(raw){
    var role='',name=raw,m,a,b;
    if((m=raw.match(/^([^:]+):\s*(.+)$/))){a=m[1].trim();b=m[2].trim();}
    else if((m=raw.match(/^(.+?)\s*\((.+)\)\s*$/))){a=m[1].trim();b=m[2].trim();}
    else if((m=raw.match(/^(.+?)\s+[-–—|/]\s+(.+)$/))){a=m[1].trim();b=m[2].trim();}
    if(a&&b){if(ROLE.test(a)||ENG.test(a)){role=a;name=b;}else if(ROLE.test(b)||ENG.test(b)){role=b;name=a;}else{role='';name=raw;}}
    if(ENG.test(role)){chips.push(role+': '+name);return;}
    var ex=name.split('|').map(function(x){return x.trim();}).filter(Boolean);name=ex.shift()||name;
    var pm=name.match(/^(.*?)\s*\((.*)\)\s*$/);if(pm&&pm[1]){name=pm[1];ex.unshift(pm[2]);}
    var p={role:role,name:name,sub:ex.join(' · ')};
    if(CEO.test(role)&&!ceo)ceo=p;else if(DIR.test(role)&&!dir)dir=p;else more.push(p);
  });
  if(dir&&!dir.role)dir.role='Team Director';if(ceo&&!ceo.role)ceo.role='CEO';
  return {lead:[ceo,dir].filter(Boolean).concat(more.slice(0,2)),chips:chips};
}
/* driver renders: assets/drivers/full/<slug>.webp, placed inside the avatar circle by assets/drivers/pos.json
   ({slug:[x,y,scale]} = image centre as a fraction of the circle, image height as a multiple of the circle).
   Edit positions visually with driver-editor.html, then replace pos.json. */
var RENDER={bartos:'bartos',piko:'piko',jeffz:'jeffz',fabian:'fabian',peters:'peters',ukkiett:'ukkiett',ageftyg2:'ageftyg2',age:'ageftyg2',
  clamzyro:'clamzyro',clamzy:'clamzyro',jamie:'jamie',lory:'lory',nick:'nick',theo:'theo',theodorable:'theo',vitality:'vitality',juantoes:'juantoes',juan:'juantoes'};
var POS={"bartos":[0.52,1.441,2.779],"piko":[0.535,1.474,2.784],"jeffz":[0.472,1.49,2.779],"fabian":[0.385,1.53,2.778],"peters":[0.565,1.499,2.778],"ukkiett":[0.424,1.49,2.779],"ageftyg2":[0.299,1.487,2.634],"clamzyro":[0.453,1.392,2.784],"jamie":[0.442,1.339,2.778],"lory":[0.462,1.375,2.784],"nick":[0.425,0.962,1.923],"theo":[0.378,1.35,2.779],"vitality":[0.365,1.442,2.785],"juantoes":[0.62,1.4,2.778]};
function renderKey(n){
  var k=String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\(.*?\)/g,'').replace(/[^a-z0-9]/g,'');
  return RENDER[k]||k;
}
/* a driver shows their render only if pos.json has an entry for them (pos.json is the list of who has one) */
function renderOf(n){var k=renderKey(n);return k&&POS[k]?'assets/drivers/full/'+k+'.webp':'';}
function renderStyle(n){var k=renderKey(n),p=k&&POS[k]||[.5,.5,1];return '--x:'+p[0]+';--y:'+p[1]+';--s:'+p[2];}
try{fetch('assets/drivers/pos.json',{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(j){
  if(j&&typeof j==='object'){for(var k in j)POS[k]=j[k];try{if(els&&els.detail&&list[S.i])paintDetail(list[S.i]);}catch(e){}}
}).catch(function(){});}catch(e){}
function initials(n){var w=String(n).replace(/[^\w\s'.-]/g,'').trim().split(/\s+/);return ((w[0]||'')[0]||'')+(w.length>1?w[w.length-1][0]:'');}
function standing(s,name){
  try{var c=canon(s,name),l=D.standings[s].drivers;for(var i=0;i<l.length;i++)if(canon(s,l[i].name)===c)return l[i];}catch(e){}
  return null;
}
function paintDetail(t){
  var st=parseStaff(t.staff);
  var duo=st.lead.length?'<div class="sp-duo">'+st.lead.map(function(p){
    return '<div class="sp-per sp-rv"><div class="sp-av">'+esc(initials(p.name).toUpperCase())+'</div><div class="sp-role">'+esc(p.role||'Staff')+'</div><div class="sp-pn">'+esc(p.name)+'</div>'+(p.sub?'<div class="sp-ps">'+esc(p.sub)+'</div>':'')+'</div>';
  }).join('')+'</div>':'<div class="sp-empty sp-rv">Leadership not listed yet.</div>';
  var chips=st.chips.length?'<div class="sp-chips sp-rv">'+st.chips.map(function(c){return '<span>'+esc(c)+'</span>';}).join('')+'</div>':'';
  var drv=t.drivers.map(function(d){
    var x=standing(t.s,d.name),meta=x&&(x.pts||x.pts===0)?(x.pos?'P'+x.pos+' · ':'')+x.pts+' pts':'';
    var num=d.num&&d.num!=='—'?String(d.num):initials(d.name).toUpperCase();
    var rp=renderOf(d.name);
    var av=rp?'<div class="sp-av rd"><img style="'+renderStyle(d.name)+'" src="'+rp+'" alt="'+esc(d.name)+'" loading="lazy" decoding="async" onerror="var p=this.parentNode;p.classList.remove(\'rd\');p.textContent=\''+esc(num)+'\'"></div>':'<div class="sp-av'+(num.length>2?' sm':'')+'">'+esc(num)+'</div>';
    return '<div class="sp-per sp-drvp sp-rv" data-name="'+esc(d.name)+'">'+av+'<div class="sp-role">'+esc(d.code||'Driver')+'</div><div class="sp-pn">'+esc(d.name)+'</div>'+(meta?'<div class="sp-ps">'+esc(meta)+'</div>':'')+'</div>';
  }).join('');
  drv=drv?'<div class="sp-duo'+(t.drivers.length>3?' sp-wrap':'')+'">'+drv+'</div>':'<div class="sp-empty sp-rv">No drivers listed yet.</div>';
  els.detail.innerHTML='<div class="sp-h sp-rv"><span>01</span>Leadership</div>'+duo+chips+
    '<div class="sp-h sp-h2 sp-rv"><span>02</span>Drivers</div>'+drv;
  armReveal();
}
function armReveal(){
  [].forEach.call(els.detail.querySelectorAll('.sp-rv'),function(e,i){
    e.classList.remove('in');e.style.transitionDelay=(i%5)*80+'ms';
    if(reduce)e.classList.add('in');else if(rvIO)rvIO.observe(e);
  });
}
function paintSwatches(){
  els.sw.innerHTML=list.map(function(t,i){return '<button type="button" data-i="'+i+'" style="--c:'+t.color+'" title="'+esc(t.name)+'" aria-label="'+esc(t.name)+'" aria-pressed="'+(i===S.i)+'"></button>';}).join('');
  els.tabs.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.s===S.s?'true':'false');});
}
function markSwatch(){[].forEach.call(els.sw.children,function(b,i){b.setAttribute('aria-pressed',i===S.i?'true':'false');});}

function openHistory(){
  if(els.history)els.history.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
}
function closeHistory(){
  if(els.stage)els.stage.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
}

/* ---- motion ---- */
function countTo(to,dur){
  var from=shown,tok=++countTok,t0=performance.now();
  if(reduce||dur<=0){shown=to;els.num.textContent=to.toLocaleString();return;}
  (function f(n){if(tok!==countTok)return;var p=Math.min(1,(n-t0)/dur),e=1-Math.pow(1-p,3);shown=Math.round(from+(to-from)*e);els.num.textContent=shown.toLocaleString();if(p<1)requestAnimationFrame(f);})(t0);
}
function applySpin(a,s){els.tyre.style.transform='rotateY('+a+'deg) scale('+s+')';}
var ease=function(p){return p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;};
function wipe(color,x,y){
  var st=els.stage,w=st.clientWidth,h=st.clientHeight,R=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))+4;
  els.wipe.style.background=color;els.wipe.style.display='block';
  var a=els.wipe.animate([{clipPath:'circle(0px at '+x+'px '+y+'px)'},{clipPath:'circle('+R+'px at '+x+'px '+y+'px)'}],{duration:reduce?1:950,easing:'cubic-bezier(.65,0,.2,1)',fill:'forwards'});
  a.onfinish=function(){els.wipe.style.display='none';a.cancel();};
}
function swapWord(t){
  var w=els.word,out=w.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-6%) scale(.96)'}],{duration:240,easing:'ease-in',fill:'forwards'});
  out.onfinish=function(){paintWord(t);var inn=w.animate([{opacity:0,transform:'translateY(8%) scale(1.06)'},{opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)'});inn.onfinish=function(){out.cancel();};};
}
function blip(el){el.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:450,easing:'ease-out'});}

/* car transition: the current car drives off to the right, the next one rolls in from the left */
function slideGo(t,x,y){
  var dur=1400,w=els.wrap,off=Math.max(window.innerWidth*.55,520);
  preCar(carFor(t));wipe(t.color,x,y);countTo(t.pts,dur*.85);
  var out=w.animate([{transform:'translateX(0)',opacity:1},{transform:'translateX('+off+'px)',opacity:0}],{duration:420,easing:'cubic-bezier(.5,0,.9,.4)',fill:'forwards'});
  out.onfinish=function(){
    paintFaces(t);setHero(t);paintColors(t);swapWord(t);paintText(t);blip(els.top);blip(els.stat);
    var inn=w.animate([{transform:'translateX('+(-off)+'px)',opacity:0},{transform:'translateX(-14px)',opacity:1,offset:.78},{transform:'translateX(0)',opacity:1}],{duration:900,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'});
    inn.onfinish=function(){inn.cancel();out.cancel();busy=false;};
  };
}

/* go to team i of series s (rebuilds the team list if the series changed) */
function go(s,i,fromEl){
  if(busy||(s===S.s&&i===S.i))return;
  busy=true;
  var seriesChanged=s!==S.s;
  if(seriesChanged){S.s=s;list=teamsOf(s);try{tm.series=s;renderTeams();}catch(e){}}
  S.i=i;var t=list[i];
  if(seriesChanged)paintSwatches();else markSwatch();
  var rc=els.stage.getBoundingClientRect(),x=rc.width/2,y=rc.height*.55;
  if(fromEl){var r=fromEl.getBoundingClientRect();x=r.left+r.width/2-rc.left;y=r.top+r.height/2-rc.top;}
  if(reduce){paintFaces(t);setHero(t);paintColors(t);paintWord(t);paintText(t);countTo(t.pts,0);busy=false;return;}
  if(els.stage.classList.contains('has-car')||carFor(t)){slideGo(t,x,y);return;}
  var dur=1600,from=angle,to=angle+720,t0=performance.now(),swapped=false;
  wipe(t.color,x,y);countTo(t.pts,dur*.85);
  (function tick(n){
    var p=Math.min(1,(n-t0)/dur),a=from+(to-from)*ease(p);
    applySpin(a,1+.14*Math.sin(Math.PI*p));
    if(!swapped&&a-from>=450){swapped=true;paintFaces(t);paintColors(t);swapWord(t);paintText(t);blip(els.top);blip(els.stat);} /* edge-on: swap unseen */
    if(p<1)requestAnimationFrame(tick);else{angle=to%360;applySpin(angle,1);busy=false;}
  })(t0);
}
var step=function(d){go(S.s,(S.i+d+list.length)%list.length,els.sw.children[(S.i+d+list.length)%list.length]);};

function build(){
  var anchor=document.getElementById('tmSeries');
  if(!anchor||document.getElementById('spStage'))return;
  var s0='f1';try{if(SER.indexOf(tm.series)>-1)s0=tm.series;}catch(e){}
  S.s=s0;list=teamsOf(s0);if(!list.length)return;
  var layers='';for(var i=0;i<36;i++)layers+='<i class="sp-l" style="--i:'+i+'"></i>';
  var xs=['10%','82%','18%','72%','55%','92%'],ys=['18%','14%','70%','72%','9%','44%'],sz=[22,30,18,26,16,20],kk=[.8,1.4,1,.7,.9,1.2],tt=['6s','7.5s','5.5s','8s','6.8s','7s'],rr=[12,-20,30,-8,18,-30];
  var flags=xs.map(function(x,i){return '<i class="sp-flag" style="--x:'+x+';--y:'+ys[i]+';--s:'+sz[i]+'px;--k:'+kk[i]+';--t:'+tt[i]+';--r:'+rr[i]+'deg"></i>';}).join('');
  var html='<div class="sp-hub" id="spHub">'+
  '<div class="sp-stage" id="spStage" tabindex="0" aria-label="Team picker"><div class="sp-bg" id="spBg"></div><div class="sp-wipe" id="spWipe"></div><div class="sp-word" id="spWord" aria-hidden="true"></div>'+flags+
  '<div class="sp-shadow"></div><div class="sp-tyre-wrap" id="spWrap" title="Click to spin to the next team"><div class="sp-tilt" id="spTilt"><div class="sp-tyre" id="spTyre">'+layers+'<div class="sp-face sp-f" id="spF"></div><div class="sp-face sp-b" id="spB"></div></div></div><img class="sp-car" id="spCar" alt="" decoding="async" draggable="false"></div>'+
  '<div class="sp-top" id="spTop"><div class="sp-tier" id="spTier"></div><div class="sp-name" id="spName"></div><button type="button" class="sp-link" id="spLink">Team results →</button></div>'+
  '<div class="sp-tabs" role="group" aria-label="Series">'+SER.map(function(s){return '<button type="button" data-s="'+s+'" aria-pressed="false">'+s.toUpperCase()+'</button>';}).join('')+'</div>'+
  '<div class="sp-stat" id="spStat"><small>Constructors points</small><span class="sp-num" id="spNum">0</span><div class="sp-meta" id="spMeta"></div></div>'+
  '<div class="sp-sw" id="spSw" role="group" aria-label="Choose a team"></div><div class="sp-hint">SCROLL DOWN FOR TEAM INFO &amp; 2026 STATS ↓</div></div>'+
  '<div class="sp-detail" id="spDetail"></div><section class="sp-history" id="spHistory" aria-label="Team information and 2026 season statistics"></section></div>';
  anchor.insertAdjacentHTML('beforebegin',html);   /* top of the Teams tab, above the team cards */

  var $=function(i){return document.getElementById(i);};
  els={hub:$('spHub'),detail:$('spDetail'),stage:$('spStage'),bg:$('spBg'),wipe:$('spWipe'),word:$('spWord'),tyre:$('spTyre'),tilt:$('spTilt'),wrap:$('spWrap'),f:$('spF'),b:$('spB'),car:$('spCar'),top:$('spTop'),stat:$('spStat'),
       tier:$('spTier'),name:$('spName'),num:$('spNum'),meta:$('spMeta'),link:$('spLink'),sw:$('spSw'),history:$('spHistory'),
       tabs:[].slice.call(document.querySelectorAll('#spStage .sp-tabs button'))};
  rvIO=new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');rvIO.unobserve(e.target);}});},{threshold:.2,rootMargin:'0px 0px -6% 0px'});
  var t=list[0];paintFaces(t);setHero(t);paintColors(t);paintWord(t);paintText(t);paintSwatches();applySpin(0,1);
  setTimeout(function(){SER.forEach(function(s){teamsOf(s).forEach(function(x){preCar(carFor(x));});});},1200);

  els.sw.addEventListener('click',function(e){var b=e.target.closest('button[data-i]');if(b)go(S.s,+b.dataset.i,b);});
  els.tabs.forEach(function(b){b.addEventListener('click',function(){go(b.dataset.s,0,b);});});
  els.wrap.addEventListener('click',function(){step(1);});
  /* Team profile is directly below the picker and driver cards; use normal page scrolling. */
  els.stage.addEventListener('keydown',function(e){if(e.key==='ArrowRight')step(1);else if(e.key==='ArrowLeft')step(-1);});
  if(!reduce)els.stage.addEventListener('mousemove',function(e){
    var r=els.stage.getBoundingClientRect(),mx=(e.clientX-r.left)/r.width-.5,my=(e.clientY-r.top)/r.height-.5;
    els.tilt.style.setProperty('--ry',(-20+mx*34)+'deg');els.tilt.style.setProperty('--rx',(-8-my*22)+'deg');
    els.stage.style.setProperty('--px',(mx*-40)+'px');els.stage.style.setProperty('--py',(my*-40)+'px');});
  els.stage.addEventListener('mouseleave',function(){els.tilt.style.removeProperty('--ry');els.tilt.style.removeProperty('--rx');els.stage.style.setProperty('--px','0px');els.stage.style.setProperty('--py','0px');});
  window.addEventListener('resize',function(){paintWord(list[S.i]);});

  var seen=false,io=new IntersectionObserver(function(en){
    if(!en[0].isIntersecting||seen)return;seen=true;io.disconnect();
    paintWord(list[S.i]);countTo(list[S.i].pts,1400);
    if(!reduce){if(els.stage.classList.contains('has-car')){els.wrap.animate([{transform:'translateX(-60vw)',opacity:0},{transform:'translateX(0)',opacity:1}],{duration:1100,easing:'cubic-bezier(.2,.8,.2,1)'});}else{var t0=performance.now();(function f(n){var p=Math.min(1,(n-t0)/1300);applySpin(360*ease(p),1+.1*Math.sin(Math.PI*p));if(p<1)requestAnimationFrame(f);else applySpin(0,1);})(t0);}}
  },{threshold:.45});io.observe(els.stage);
}
function ready(){try{return !!(D&&D.info&&D.standings&&conFor&&tm&&document.getElementById('tmSeries'));}catch(e){return false;}}
/* make sure the nav actually has a visible Teams link (the theme/other scripts can hide it) */
function ensureNav(){
  try{
    var nav=document.querySelector('header nav');if(!nav)return;
    var a=nav.querySelector('a[data-v="teams"]');
    if(!a){
      a=document.createElement('a');a.href='#teams';a.dataset.v='teams';a.textContent='Teams';
      var after=nav.querySelector('a[data-v="results"]');
      if(after)after.after(a);else nav.insertBefore(a,nav.firstChild);
    }
    if(!window.matchMedia('(max-width:800px)').matches){
      var cs=getComputedStyle(a);
      if(cs.display==='none'||cs.visibility==='hidden'||cs.opacity==='0'||a.offsetWidth===0){
        a.style.setProperty('display','inline-block','important');a.style.setProperty('visibility','visible','important');a.style.setProperty('opacity','1','important');
      }
    }
  }catch(e){}
}
var navMO=null;
function watchNav(){
  ensureNav();
  var nav=document.querySelector('header nav');
  if(nav&&!navMO&&window.MutationObserver){var busy=false;navMO=new MutationObserver(function(){if(busy)return;busy=true;setTimeout(function(){ensureNav();busy=false;},50);});navMO.observe(nav,{childList:true,attributes:true,subtree:true,attributeFilter:['style','class','hidden']});}
}
var tries=0;(function wait(){if(ready()){watchNav();build();}else if(tries++<200)setTimeout(wait,100);})();
})();
