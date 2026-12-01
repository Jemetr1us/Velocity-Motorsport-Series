/* VWS · Series Spin — the tyre picks the series and the whole Home page follows it.
   Spin to F1 / F2 / F3: label swaps at edge-on, colour wipes out from the button, and the
   Title Fight, Champions and accent colour all become that series. Home = base info + this. */
(function(){
'use strict';
var ORDER=['f1','f2','f3'];
var COL={f1:'#e8186d',f2:'#ff6b00',f3:'#1a56c4'};
var NAME={f1:'Formula 1',f2:'Formula 2',f3:'Formula 3'};
var TIER={f1:'Pinnacle Series',f2:'Elite Development',f3:'Rising Stars'};
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
var cur='f1',angle=0,busy=false,shown=0,countTok=0,els={};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};

/* real data from app.js (its top-level consts are visible to us once it has run) */
function info(k){
  var o={pts:0,lead:'',team:'',gap:'',next:''};
  try{
    var list=D.standings[k].drivers.filter(function(d){return !d.hidden&&d.name&&d.name!=='—';}).sort(function(a,b){return b.pts-a.pts;});
    if(list.length){o.pts=list[0].pts;o.lead=list[0].name;o.team=list[0].team||'';o.gap=list[1]?'+'+(list[0].pts-list[1].pts)+' on P2':'Leader';}
  }catch(e){}
  try{
    var r=real.filter(function(x){return (x.series||[]).indexOf(k)>-1&&x.status!=='completed';})[0];
    if(r)o.next='R'+r.rnd+' · '+r.name+(dates(r)?' · '+dates(r):'');
  }catch(e){}
  return o;
}

/* sidewall artwork — the "label" that swaps */
function face(k,id){
  var c=COL[k],code=k.toUpperCase();
  return '<svg viewBox="0 0 200 200" aria-hidden="true"><defs><path id="'+id+'" d="M100 100 m-82 0 a82 82 0 1 1 164 0 a82 82 0 1 1 -164 0"/></defs>'+
  '<circle cx="100" cy="100" r="100" fill="#0e0e10"/><circle cx="100" cy="100" r="95" fill="none" stroke="#26262a" stroke-width="1.5"/>'+
  '<text font-family="Arial,sans-serif" font-size="9" font-weight="900" fill="#f4efe6" textLength="508" lengthAdjust="spacing"><textPath href="#'+id+'">VENTURI WORLD SERIES • '+TIER[k].toUpperCase()+' • VMS '+code+' • 2026 •</textPath></text>'+
  '<circle cx="100" cy="100" r="68" fill="none" stroke="'+c+'" stroke-width="4.5"/>'+
  '<circle cx="100" cy="100" r="63" fill="#1a1a1d" stroke="#3b3b40" stroke-width="1.5"/>'+
  [0,72,144,216,288].map(function(a){return '<rect x="96" y="44" width="8" height="30" rx="3" fill="#2b2b30" transform="rotate('+a+' 100 100)"/>';}).join('')+
  '<circle cx="100" cy="100" r="42" fill="#f4efe6"/>'+
  '<text x="100" y="80" text-anchor="middle" font-family="Arial,sans-serif" font-size="8.5" font-weight="900" letter-spacing="4" fill="#111">VWS</text>'+
  '<text x="100" y="121" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="42" font-weight="900" font-style="italic" letter-spacing="-2" fill="'+c+'">'+code+'</text>'+
  '<rect x="78" y="128" width="44" height="3" fill="#111"/>'+
  [0,60,120,180,240,300].map(function(a){return '<circle cx="100" cy="48" r="2.2" fill="#8a8a90" transform="rotate('+a+' 100 100)"/>';}).join('')+'</svg>';
}
function paintFaces(k){els.f.innerHTML=face(k,'spArcF');els.b.innerHTML=face(k,'spArcB');}
function paintText(k){
  var o=info(k);
  els.tier.textContent=TIER[k];els.name.textContent=NAME[k];
  els.lead.innerHTML=o.lead?'Leading: <b>'+esc(o.lead)+'</b><br><span>'+esc(o.team)+'</span>':'<span>No standings published yet</span>';
  els.next.textContent=o.next?'Next · '+o.next:'';
  els.meta.textContent=o.lead?o.lead+' · '+o.gap:'';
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
function applySpin(a,s){els.tyre.style.transform='rotateY('+a+'deg) scale('+s+')';}
var ease=function(p){return p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;};

function wipe(k,x,y){
  var st=els.stage,w=st.clientWidth,h=st.clientHeight,R=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))+4;
  els.wipe.style.background=COL[k];els.wipe.style.display='block';
  var a=els.wipe.animate([{clipPath:'circle(0px at '+x+'px '+y+'px)'},{clipPath:'circle('+R+'px at '+x+'px '+y+'px)'}],{duration:reduce?1:950,easing:'cubic-bezier(.65,0,.2,1)',fill:'forwards'});
  a.onfinish=function(){els.bg.style.background=COL[k];st.style.setProperty('--bg',COL[k]);els.wipe.style.display='none';a.cancel();};
}
function swapWord(k){
  var w=els.word,out=w.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-6%) scale(.96)'}],{duration:260,easing:'ease-in',fill:'forwards'});
  out.onfinish=function(){
    w.textContent=k.toUpperCase();
    var inn=w.animate([{opacity:0,transform:'translateY(8%) scale(1.06)'},{opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)'});
    inn.onfinish=function(){out.cancel();};
  };
}
function blip(el){el.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:450,easing:'ease-out'});}

/* make the whole Home page "be" the chosen series */
function syncBoard(k){
  try{tf.series=k;renderTitleFight();}catch(e){}
  try{ /* champions: only this series' champions */
    var cards=document.querySelectorAll('#champBoard .champ');
    S1_CHAMPS.forEach(function(c,i){if(cards[i])cards[i].style.display=c.series===k?'':'none';});
  }catch(e){}
  var home=document.getElementById('view-home');if(home)home.style.setProperty('--sp-c',COL[k]);
  var a=document.querySelector('#titleFight .sub'),b=document.querySelector('#champions .sub');
  if(a)a.textContent=NAME[k]+' · Top of the table';if(b)b.textContent=NAME[k]+' · VMS Season One';
  var t=document.querySelector('#titleFight .title');if(t)t.innerHTML=NAME[k]+' <span class="yellow">Title Fight</span>';
}

function spin(k,fromEl){
  if(busy||k===cur)return;
  busy=true;cur=k;setSwatches(k);
  var st=els.stage.getBoundingClientRect(),x=st.width/2,y=st.height*.55;
  if(fromEl){var r=fromEl.getBoundingClientRect();x=r.left+r.width/2-st.left;y=r.top+r.height/2-st.top;}
  var target=info(k).pts;
  if(reduce){paintFaces(k);paintText(k);els.word.textContent=k.toUpperCase();els.bg.style.background=COL[k];els.stage.style.setProperty('--bg',COL[k]);countTo(target,0);syncBoard(k);busy=false;return;}
  var dur=1600,from=angle,to=angle+720,t0=performance.now(),swapped=false;
  wipe(k,x,y);countTo(target,dur*.85);
  (function tick(n){
    var p=Math.min(1,(n-t0)/dur),a=from+(to-from)*ease(p);
    applySpin(a,1+.14*Math.sin(Math.PI*p));
    if(!swapped&&a-from>=450){swapped=true;paintFaces(k);swapWord(k);paintText(k);blip(els.top);blip(els.stat);syncBoard(k);} /* 450° = edge-on */
    if(p<1)requestAnimationFrame(tick);else{angle=to%360;applySpin(angle,1);busy=false;}
  })(t0);
}

function build(){
  var sec=document.getElementById('titleFight'),champs=document.getElementById('champions');
  if(!sec||document.getElementById('spStage'))return;
  try{if(tf&&ORDER.indexOf(tf.series)>-1)cur=tf.series;}catch(e){}
  var layers='';for(var i=0;i<36;i++)layers+='<i class="sp-l" style="--i:'+i+'"></i>';
  var xs=['10%','82%','18%','72%','55%','92%'],ys=['18%','14%','70%','72%','9%','44%'],sz=[22,30,18,26,16,20],kk=[.8,1.4,1,.7,.9,1.2],tt=['6s','7.5s','5.5s','8s','6.8s','7s'],rr=[12,-20,30,-8,18,-30];
  var flags=xs.map(function(x,i){return '<i class="sp-flag" style="--x:'+x+';--y:'+ys[i]+';--s:'+sz[i]+'px;--k:'+kk[i]+';--t:'+tt[i]+';--r:'+rr[i]+'deg"></i>';}).join('');
  var html='<div class="sp-stage" id="spStage" tabindex="0" aria-label="Series picker"><div class="sp-bg" id="spBg"></div><div class="sp-wipe" id="spWipe"></div><div class="sp-word" id="spWord" aria-hidden="true"></div>'+flags+
  '<div class="sp-shadow"></div><div class="sp-tyre-wrap" id="spWrap" title="Click to spin to the next series"><div class="sp-tilt" id="spTilt"><div class="sp-tyre" id="spTyre">'+layers+'<div class="sp-face sp-f" id="spF"></div><div class="sp-face sp-b" id="spB"></div></div></div></div>'+
  '<div class="sp-top" id="spTop"><div class="sp-tier" id="spTier"></div><div class="sp-name" id="spName"></div><p class="sp-lead" id="spLead"></p><p class="sp-next" id="spNext"></p><button type="button" class="sp-link" id="spLink">Full standings →</button></div>'+
  '<div class="sp-stat" id="spStat"><small>Championship leader · pts</small><span class="sp-num" id="spNum">0</span><div class="sp-meta" id="spMeta"></div></div>'+
  '<div class="sp-sw" role="group" aria-label="Choose a series">'+ORDER.map(function(k){return '<button type="button" data-k="'+k+'" style="--c:'+COL[k]+'" aria-label="'+NAME[k]+'" aria-pressed="false">'+k.toUpperCase()+'</button>';}).join('')+'</div>'+
  '<div class="sp-hint">Spin to switch series</div></div>';
  sec.insertAdjacentHTML('beforebegin','<section class="sp-hub" id="spHub"><div class="section-head"><div><div class="title">Choose Your <span class="yellow">Series</span></div><div class="line"></div></div><span class="sub">Spin the tyre · the whole page follows</span></div>'+html+'</section>');
  if(champs)sec.after(champs);                                     /* Title Fight first, then Champions */
  var cardsSec=document.getElementById('seriesCards');cardsSec=cardsSec&&cardsSec.closest('section');
  if(cardsSec)cardsSec.style.display='none';                        /* the tyre replaces the all-series cards */

  var $=function(i){return document.getElementById(i);};
  els={stage:$('spStage'),bg:$('spBg'),wipe:$('spWipe'),word:$('spWord'),tyre:$('spTyre'),tilt:$('spTilt'),wrap:$('spWrap'),f:$('spF'),b:$('spB'),
       top:$('spTop'),stat:$('spStat'),tier:$('spTier'),name:$('spName'),lead:$('spLead'),next:$('spNext'),num:$('spNum'),meta:$('spMeta'),link:$('spLink'),
       sw:[].slice.call(document.querySelectorAll('#spStage .sp-sw button'))};
  els.bg.style.background=COL[cur];els.stage.style.setProperty('--bg',COL[cur]);
  els.word.textContent=cur.toUpperCase();paintFaces(cur);paintText(cur);setSwatches(cur);applySpin(0,1);syncBoard(cur);

  els.sw.forEach(function(b){b.addEventListener('click',function(){spin(b.dataset.k,b);});});
  els.wrap.addEventListener('click',function(){var n=(ORDER.indexOf(cur)+1)%3;spin(ORDER[n],els.sw[n]);});
  els.link.addEventListener('click',function(){try{st.series=cur;renderStandings();}catch(e){}try{go('standings');}catch(e){location.hash='#standings';}});
  els.stage.addEventListener('keydown',function(e){var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;var n=(ORDER.indexOf(cur)+d+3)%3;spin(ORDER[n],els.sw[n]);});
  if(!reduce)els.stage.addEventListener('mousemove',function(e){
    var r=els.stage.getBoundingClientRect(),mx=(e.clientX-r.left)/r.width-.5,my=(e.clientY-r.top)/r.height-.5;
    els.tilt.style.setProperty('--ry',(-20+mx*34)+'deg');els.tilt.style.setProperty('--rx',(-8-my*22)+'deg');
    els.stage.style.setProperty('--px',(mx*-40)+'px');els.stage.style.setProperty('--py',(my*-40)+'px');
  });
  els.stage.addEventListener('mouseleave',function(){els.tilt.style.removeProperty('--ry');els.tilt.style.removeProperty('--rx');els.stage.style.setProperty('--px','0px');els.stage.style.setProperty('--py','0px');});

  var seen=false,io=new IntersectionObserver(function(en){
    if(!en[0].isIntersecting||seen)return;seen=true;io.disconnect();
    countTo(info(cur).pts,1400);
    if(!reduce){var t0=performance.now();(function t(n){var p=Math.min(1,(n-t0)/1300);applySpin(360*ease(p),1+.1*Math.sin(Math.PI*p));if(p<1)requestAnimationFrame(t);else applySpin(0,1);})(t0);}
  },{threshold:.45});
  io.observe(els.stage);
}

/* app.js is loaded after its data files, so wait until it has run */
function ready(){try{return !!(D&&D.standings&&real&&tf&&document.getElementById('titleFight'));}catch(e){return false;}}
var tries=0;(function wait(){if(ready())build();else if(tries++<200)setTimeout(wait,100);})();
})();
