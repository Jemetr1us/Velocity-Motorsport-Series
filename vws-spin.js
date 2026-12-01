/* VWS · Team Spin — pick a team: the tyre spins, the label swaps at edge-on, the stage floods
   with the team's colour (wipe from the swatch you clicked), and shows its lineup + constructor points.
   Reads everything live from app.js (D.info / conFor / openTeam / openDriver). */
(function(){
'use strict';
var SER=['f1','f2','f3'],FULL={f1:'VMS F1',f2:'VMS F2',f3:'VMS F3'};
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
var S={s:'f1',i:0},list=[],angle=0,busy=false,shown=0,countTok=0,els={};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};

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
  els.stage.style.setProperty('--bg',t.color);els.stage.style.setProperty('--fg',fg);
  els.stage.style.setProperty('--wd',fg==='#fff'?'rgba(255,255,255,.17)':'rgba(0,0,0,.12)');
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
  els.staff.innerHTML=t.staff.map(esc).join('<br>');
  els.drv.innerHTML=t.drivers.map(function(d){return '<li data-name="'+esc(d.name)+'"><b><em>'+(d.num&&d.num!=='—'?'#'+esc(d.num):'—')+'</em>'+esc(d.name)+'</b><span>'+esc(d.code||'')+'</span></li>';}).join('')||'<li style="cursor:default"><b>No drivers listed</b></li>';
  els.meta.textContent=t.hasCon?('P'+t.pos+' of '+list.length+' teams'):'No points yet';
}
function paintSwatches(){
  els.sw.innerHTML=list.map(function(t,i){return '<button type="button" data-i="'+i+'" style="--c:'+t.color+'" title="'+esc(t.name)+'" aria-label="'+esc(t.name)+'" aria-pressed="'+(i===S.i)+'"></button>';}).join('');
  els.tabs.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.s===S.s?'true':'false');});
}
function markSwatch(){[].forEach.call(els.sw.children,function(b,i){b.setAttribute('aria-pressed',i===S.i?'true':'false');});}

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

/* go to team i of series s (rebuilds the team list if the series changed) */
function go(s,i,fromEl){
  if(busy||(s===S.s&&i===S.i))return;
  busy=true;
  var seriesChanged=s!==S.s;
  if(seriesChanged){S.s=s;list=teamsOf(s);}
  S.i=i;var t=list[i];
  if(seriesChanged)paintSwatches();else markSwatch();
  var rc=els.stage.getBoundingClientRect(),x=rc.width/2,y=rc.height*.55;
  if(fromEl){var r=fromEl.getBoundingClientRect();x=r.left+r.width/2-rc.left;y=r.top+r.height/2-rc.top;}
  if(reduce){paintFaces(t);paintColors(t);paintWord(t);paintText(t);countTo(t.pts,0);busy=false;return;}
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
  var host=document.getElementById('seriesCards'),sec=host&&host.closest('section');
  if(!sec||document.getElementById('spStage'))return;
  list=teamsOf('f1');if(!list.length)return;
  var layers='';for(var i=0;i<36;i++)layers+='<i class="sp-l" style="--i:'+i+'"></i>';
  var xs=['10%','82%','18%','72%','55%','92%'],ys=['18%','14%','70%','72%','9%','44%'],sz=[22,30,18,26,16,20],kk=[.8,1.4,1,.7,.9,1.2],tt=['6s','7.5s','5.5s','8s','6.8s','7s'],rr=[12,-20,30,-8,18,-30];
  var flags=xs.map(function(x,i){return '<i class="sp-flag" style="--x:'+x+';--y:'+ys[i]+';--s:'+sz[i]+'px;--k:'+kk[i]+';--t:'+tt[i]+';--r:'+rr[i]+'deg"></i>';}).join('');
  var html='<section class="sp-hub" id="spHub"><div class="section-head"><div><div class="title">Meet The <span class="yellow">Teams</span></div><div class="line"></div></div><span class="sub">Spin the tyre · pick a team</span></div>'+
  '<div class="sp-stage" id="spStage" tabindex="0" aria-label="Team picker"><div class="sp-bg" id="spBg"></div><div class="sp-wipe" id="spWipe"></div><div class="sp-word" id="spWord" aria-hidden="true"></div>'+flags+
  '<div class="sp-shadow"></div><div class="sp-tyre-wrap" id="spWrap" title="Click to spin to the next team"><div class="sp-tilt" id="spTilt"><div class="sp-tyre" id="spTyre">'+layers+'<div class="sp-face sp-f" id="spF"></div><div class="sp-face sp-b" id="spB"></div></div></div></div>'+
  '<div class="sp-top" id="spTop"><div class="sp-tier" id="spTier"></div><div class="sp-name" id="spName"></div><div class="sp-staff" id="spStaff"></div><ul class="sp-drv" id="spDrv"></ul><button type="button" class="sp-link" id="spLink">Team results →</button></div>'+
  '<div class="sp-tabs" role="group" aria-label="Series">'+SER.map(function(s){return '<button type="button" data-s="'+s+'" aria-pressed="false">'+s.toUpperCase()+'</button>';}).join('')+'</div>'+
  '<div class="sp-stat" id="spStat"><small>Constructors points</small><span class="sp-num" id="spNum">0</span><div class="sp-meta" id="spMeta"></div></div>'+
  '<div class="sp-sw" id="spSw" role="group" aria-label="Choose a team"></div><div class="sp-hint">Click a team · or the tyre</div></div></section>';
  sec.insertAdjacentHTML('afterend',html);

  var $=function(i){return document.getElementById(i);};
  els={stage:$('spStage'),bg:$('spBg'),wipe:$('spWipe'),word:$('spWord'),tyre:$('spTyre'),tilt:$('spTilt'),wrap:$('spWrap'),f:$('spF'),b:$('spB'),top:$('spTop'),stat:$('spStat'),
       tier:$('spTier'),name:$('spName'),staff:$('spStaff'),drv:$('spDrv'),num:$('spNum'),meta:$('spMeta'),link:$('spLink'),sw:$('spSw'),
       tabs:[].slice.call(document.querySelectorAll('#spStage .sp-tabs button'))};
  var t=list[0];paintFaces(t);paintColors(t);paintWord(t);paintText(t);paintSwatches();applySpin(0,1);

  els.sw.addEventListener('click',function(e){var b=e.target.closest('button[data-i]');if(b)go(S.s,+b.dataset.i,b);});
  els.tabs.forEach(function(b){b.addEventListener('click',function(){go(b.dataset.s,0,b);});});
  els.wrap.addEventListener('click',function(){step(1);});
  els.drv.addEventListener('click',function(e){var li=e.target.closest('li[data-name]');if(li)try{openDriver(S.s,li.dataset.name);}catch(x){}});
  els.link.addEventListener('click',function(){try{openTeam(S.s,list[S.i].name);}catch(x){}});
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
    if(!reduce){var t0=performance.now();(function f(n){var p=Math.min(1,(n-t0)/1300);applySpin(360*ease(p),1+.1*Math.sin(Math.PI*p));if(p<1)requestAnimationFrame(f);else applySpin(0,1);})(t0);}
  },{threshold:.45});io.observe(els.stage);
}
function ready(){try{return !!(D&&D.info&&D.standings&&conFor&&document.getElementById('seriesCards'));}catch(e){return false;}}
var tries=0;(function wait(){if(ready())build();else if(tries++<200)setTimeout(wait,100);})();
})();
