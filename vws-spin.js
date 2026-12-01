/* VWS · Series Spin — pick F1 / F2 / F3 and the tyre spins, the label swaps at edge-on,
   a colour wipe floods out from the button you clicked, the giant word + stat change.
   Self-contained: injects its own section after the Championships cards on Home. */
(function(){
'use strict';
var ORDER=['f1','f2','f3'];
var S={
  f1:{c:'#e8186d',code:'F1',tier:'Pinnacle Series',desc:"Formula 1 is the pinnacle of motorsport, where the world's top drivers compete with sheer speed and technical excellence.",teams:12,drivers:20,rounds:16},
  f2:{c:'#ff6b00',code:'F2',tier:'Elite Development',desc:'The final step before Formula 1 — elite development racing that builds the next generation of VMS champions.',teams:10,drivers:22,rounds:16},
  f3:{c:'#1a56c4',code:'F3',tier:'Rising Stars',desc:'The entry point to VMS open-wheel racing, where rising stars begin their climb up the ladder.',teams:10,drivers:30,rounds:16}
};
var NAME={f1:'Formula 1',f2:'Formula 2',f3:'Formula 3'};
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
var cur='f1',angle=0,busy=false,shown=0,countTok=0,els={};

/* pull live numbers / copy from the rendered Championship cards (falls back to the defaults above) */
function live(){
  document.querySelectorAll('#seriesCards .series-card').forEach(function(card){
    var c=card.querySelector('.code'),k=c&&c.textContent.trim().toLowerCase();
    if(!S[k])return;
    var t=card.querySelector('.tier'),p=card.querySelector('p'),m=card.querySelectorAll('.mini strong');
    if(t&&t.textContent.trim())S[k].tier=t.textContent.trim();
    if(p&&p.textContent.trim())S[k].desc=p.textContent.trim();
    if(m.length>=3){S[k].teams=+m[0].textContent||S[k].teams;S[k].drivers=+m[1].textContent||S[k].drivers;S[k].rounds=+m[2].textContent||S[k].rounds;}
  });
}

/* sidewall artwork — the "label" that swaps */
function face(k,id){
  var s=S[k];
  return '<svg viewBox="0 0 200 200" aria-hidden="true"><defs><path id="'+id+'" d="M100 100 m-82 0 a82 82 0 1 1 164 0 a82 82 0 1 1 -164 0"/></defs>'+
  '<circle cx="100" cy="100" r="100" fill="#0e0e10"/><circle cx="100" cy="100" r="95" fill="none" stroke="#26262a" stroke-width="1.5"/>'+
  '<text font-family="Arial,sans-serif" font-size="9" font-weight="900" fill="#f4efe6" textLength="508" lengthAdjust="spacing"><textPath href="#'+id+'">VENTURI WORLD SERIES • '+s.tier.toUpperCase()+' • VMS '+s.code+' • 2026 •</textPath></text>'+
  '<circle cx="100" cy="100" r="68" fill="none" stroke="'+s.c+'" stroke-width="4.5"/>'+
  '<circle cx="100" cy="100" r="63" fill="#1a1a1d" stroke="#3b3b40" stroke-width="1.5"/>'+
  [0,72,144,216,288].map(function(a){return '<rect x="96" y="44" width="8" height="30" rx="3" fill="#2b2b30" transform="rotate('+a+' 100 100)"/>';}).join('')+
  '<circle cx="100" cy="100" r="42" fill="#f4efe6"/>'+
  '<text x="100" y="80" text-anchor="middle" font-family="Arial,sans-serif" font-size="8.5" font-weight="900" letter-spacing="4" fill="#111">VWS</text>'+
  '<text x="100" y="121" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="42" font-weight="900" font-style="italic" letter-spacing="-2" fill="'+s.c+'">'+s.code+'</text>'+
  '<rect x="78" y="128" width="44" height="3" fill="#111"/>'+
  [0,60,120,180,240,300].map(function(a){return '<circle cx="100" cy="48" r="2.2" fill="#8a8a90" transform="rotate('+a+' 100 100)"/>';}).join('')+
  '</svg>';
}
function paintFaces(k){els.f.innerHTML=face(k,'spArcF');els.b.innerHTML=face(k,'spArcB');}
function paintText(k){
  var s=S[k];
  els.tier.textContent=s.tier;els.name.textContent=NAME[k];els.desc.textContent=s.desc;
  els.meta.textContent=s.teams+' Teams · '+s.rounds+' Rounds';
}
function setSwatches(k){els.sw.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.k===k?'true':'false');});}

function countTo(to,dur){
  var from=shown,tok=++countTok,t0=performance.now();
  if(reduce||dur<=0){shown=to;els.num.textContent=to.toLocaleString();return;}
  (function f(n){
    if(tok!==countTok)return;
    var p=Math.min(1,(n-t0)/dur),e=1-Math.pow(1-p,3);
    shown=Math.round(from+(to-from)*e);els.num.textContent=shown.toLocaleString();
    if(p<1)requestAnimationFrame(f);
  })(t0);
}

function applySpin(a,scale){els.tyre.style.transform='rotateY('+a+'deg) scale('+scale+')';}
var ease=function(p){return p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;};

function wipe(k,x,y){
  var st=els.stage,w=st.clientWidth,h=st.clientHeight,R=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))+4;
  els.wipe.style.background=S[k].c;els.wipe.style.display='block';
  var a=els.wipe.animate([{clipPath:'circle(0px at '+x+'px '+y+'px)'},{clipPath:'circle('+R+'px at '+x+'px '+y+'px)'}],{duration:reduce?1:950,easing:'cubic-bezier(.65,0,.2,1)',fill:'forwards'});
  a.onfinish=function(){els.bg.style.background=S[k].c;st.style.setProperty('--bg',S[k].c);els.wipe.style.display='none';a.cancel();};
}
function swapWord(k){
  var w=els.word;
  var out=w.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-6%) scale(.96)'}],{duration:260,easing:'ease-in',fill:'forwards'});
  out.onfinish=function(){
    w.textContent=S[k].code;
    var inn=w.animate([{opacity:0,transform:'translateY(8%) scale(1.06)'},{opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)'});
    inn.onfinish=function(){out.cancel();};
  };
}
function blip(el){el.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:450,easing:'ease-out'});}

function go(k,fromEl,quick){
  if(busy||k===cur)return;
  busy=true;cur=k;setSwatches(k);
  var st=els.stage.getBoundingClientRect(),x=st.width/2,y=st.height*.55;
  if(fromEl){var r=fromEl.getBoundingClientRect();x=r.left+r.width/2-st.left;y=r.top+r.height/2-st.top;}
  if(reduce){paintFaces(k);paintText(k);els.word.textContent=S[k].code;els.bg.style.background=S[k].c;els.stage.style.setProperty('--bg',S[k].c);countTo(S[k].drivers,0);busy=false;return;}
  var dur=quick?1100:1600,from=angle,to=angle+720,t0=performance.now(),swapped=false;
  wipe(k,x,y);countTo(S[k].drivers,dur*.85);
  (function tick(n){
    var p=Math.min(1,(n-t0)/dur),a=from+(to-from)*ease(p);
    applySpin(a,1+.14*Math.sin(Math.PI*p));
    if(!swapped&&a-from>=450){ /* 450° = edge-on: swap the label where nobody can see it */
      swapped=true;paintFaces(k);swapWord(k);paintText(k);blip(els.top);blip(els.stat);
    }
    if(p<1)requestAnimationFrame(tick);
    else{angle=to%360;applySpin(angle,1);busy=false;}
  })(t0);
}

function build(){
  var host=document.getElementById('seriesCards'),sec=host&&host.closest('section');
  if(!sec||document.getElementById('spStage'))return false;
  live();
  var layers='';for(var i=0;i<36;i++)layers+='<i class="sp-l" style="--i:'+i+'"></i>';
  var flags=[[8,'14%','-',22,'6s',12],[14,'78%','12%',30,'7.5s',-20],[10,'24%','74%',18,'5.5s',30],[7,'70%','70%',26,'8s',-8],[9,'44%','8%',16,'6.8s',18],[12,'90%','46%',20,'7s',-30]]
    .map(function(f,i){var xs=['10%','82%','18%','72%','55%','92%'][i],ys=['18%','14%','70%','72%','9%','44%'][i];
      return '<i class="sp-flag" style="--x:'+xs+';--y:'+ys+';--s:'+f[3]+'px;--k:'+(f[0]/10)+';--t:'+f[4]+';--r:'+f[5]+'deg"></i>';}).join('');
  var html='<section class="sp-sec" id="spinSection"><div class="section-head"><div><div class="title">Pick Your <span class="yellow">Series</span></div><div class="line"></div></div><span class="sub">Spin the tyre</span></div>'+
  '<div class="sp-stage" id="spStage"><div class="sp-bg" id="spBg"></div><div class="sp-wipe" id="spWipe"></div><div class="sp-word" id="spWord" aria-hidden="true"></div>'+flags+
  '<div class="sp-shadow"></div><div class="sp-tyre-wrap" id="spWrap" title="Click to spin to the next series"><div class="sp-tilt" id="spTilt"><div class="sp-tyre" id="spTyre">'+layers+'<div class="sp-face sp-f" id="spF"></div><div class="sp-face sp-b" id="spB"></div></div></div></div>'+
  '<div class="sp-top" id="spTop"><div class="sp-tier" id="spTier"></div><div class="sp-name" id="spName"></div><p class="sp-desc" id="spDesc"></p></div>'+
  '<div class="sp-stat" id="spStat"><small>Drivers</small><span class="sp-num" id="spNum">0</span><div class="sp-meta" id="spMeta"></div></div>'+
  '<div class="sp-sw" role="group" aria-label="Choose a series">'+ORDER.map(function(k){return '<button type="button" data-k="'+k+'" style="--c:'+S[k].c+'" aria-label="'+NAME[k]+'" aria-pressed="false">'+S[k].code+'</button>';}).join('')+'</div>'+
  '<div class="sp-hint">Click a series · or the tyre</div></div></section>';
  sec.insertAdjacentHTML('afterend',html);

  var $=function(i){return document.getElementById(i);};
  els={stage:$('spStage'),bg:$('spBg'),wipe:$('spWipe'),word:$('spWord'),tyre:$('spTyre'),tilt:$('spTilt'),wrap:$('spWrap'),f:$('spF'),b:$('spB'),
       top:$('spTop'),stat:$('spStat'),tier:$('spTier'),name:$('spName'),desc:$('spDesc'),num:$('spNum'),meta:$('spMeta'),sw:[].slice.call(document.querySelectorAll('#spStage .sp-sw button'))};
  els.bg.style.background=S.f1.c;els.stage.style.setProperty('--bg',S.f1.c);
  els.word.textContent='F1';paintFaces('f1');paintText('f1');setSwatches('f1');applySpin(0,1);

  els.sw.forEach(function(b){b.addEventListener('click',function(){go(b.dataset.k,b);});});
  els.wrap.addEventListener('click',function(){go(ORDER[(ORDER.indexOf(cur)+1)%3],els.sw[(ORDER.indexOf(cur)+1)%3]);});
  els.stage.addEventListener('keydown',function(e){
    var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;
    var n=(ORDER.indexOf(cur)+d+3)%3;go(ORDER[n],els.sw[n]);
  });
  /* mouse parallax: tyre tilts toward the cursor, tiles drift */
  if(!reduce)els.stage.addEventListener('mousemove',function(e){
    var r=els.stage.getBoundingClientRect(),mx=(e.clientX-r.left)/r.width-.5,my=(e.clientY-r.top)/r.height-.5;
    els.tilt.style.setProperty('--ry',(-20+mx*34)+'deg');els.tilt.style.setProperty('--rx',(-8-my*22)+'deg');
    els.stage.style.setProperty('--px',(mx*-40)+'px');els.stage.style.setProperty('--py',(my*-40)+'px');
  });
  els.stage.addEventListener('mouseleave',function(){els.tilt.style.removeProperty('--ry');els.tilt.style.removeProperty('--rx');els.stage.style.setProperty('--px','0px');els.stage.style.setProperty('--py','0px');});

  /* first time it scrolls into view: count up + a welcome spin */
  var seen=false,io=new IntersectionObserver(function(en){
    if(!en[0].isIntersecting||seen)return;seen=true;io.disconnect();
    countTo(S.f1.drivers,1400);
    if(!reduce){var t0=performance.now();(function t(n){var p=Math.min(1,(n-t0)/1300);applySpin(360*ease(p),1+.1*Math.sin(Math.PI*p));if(p<1)requestAnimationFrame(t);else applySpin(0,1);})(t0);}
  },{threshold:.45});
  io.observe(els.stage);

  /* if the Championship cards finish rendering after us, refresh the numbers */
  new MutationObserver(function(){live();paintText(cur);if(!busy)countTo(S[cur].drivers,600);}).observe(host,{childList:true});
  return true;
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
})();
