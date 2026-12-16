(function(){
  const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const css=document.createElement('style');
  css.textContent=`#bf-b{position:fixed;right:16px;bottom:16px;z-index:999;font-size:28px;width:56px;height:56px;border-radius:50%;border:1px solid #7df;background:#0d1226;cursor:pointer}
#bf-b span{display:block;animation:bf 1.6s ease-in-out infinite}@keyframes bf{50%{transform:scaleX(.35)}}
@media(prefers-reduced-motion:reduce){#bf-b span{animation:none}}
#bf{width:min(620px,94vw);max-height:85vh;background:#0d1226;color:#fff;border:1px solid #7df;border-radius:14px}
#bf select,#bf button{padding:8px;margin:4px 4px 4px 0;max-width:100%;color:#fff;background:#1b2342;border:1px solid #556;border-radius:6px}
#bf table{width:100%;text-align:left;margin-top:10px}`;
  document.head.appendChild(css);
  const b=document.createElement('button');b.id='bf-b';b.innerHTML='<span>🦋</span>';b.setAttribute('aria-label','Open the Butterfly Button');
  const d=document.createElement('dialog');d.id='bf';
  d.innerHTML=`<h2>Change one moment</h2><p>Rewrite one finish and see the championship that might have been. Nothing real changes.</p>
  <select id="bf-s">${SERIES.map(s=>`<option value="${s}">${s.toUpperCase()}</option>`).join('')}</select><select id="bf-r"></select><select id="bf-n"></select><select id="bf-p"></select><div id="bf-o"></div><button id="bf-x">Close</button>`;
  document.body.append(b,d);
  const $=id=>d.querySelector('#bf-'+id), opt=(v,t)=>`<option value="${h(v)}">${h(t)}</option>`;
  const rows=()=>{const r=real[$('r').value];return r?D.results[rkey(r,$('s').value)]||[]:[]};
  function races(){
    const s=$('s').value, list=real.map((r,i)=>[r,i]).filter(([r])=>D.results[rkey(r,s)]);
    $('r').innerHTML=list.map(([r,i])=>opt(i,'R'+r.rnd+' '+r.name)).join('');drivers();
  }
  function drivers(){
    const l=rows();
    $('n').innerHTML=l.map((x,i)=>opt(i,x.name+' (P'+x.pos+(x.note?', '+x.note:'')+')')).join('');
    $('p').innerHTML=l.map((x,i)=>opt(i,'should have been P'+(i+1))).join('');run();
  }
  function run(){
    const s=$('s').value,l=rows();
    if(!l.length){$('o').textContent='No results for this series yet. Come back after a race.';return}
    const moved=[...l],[m]=moved.splice(+$('n').value,1);moved.splice(+$('p').value,0,m);
    const slot=l.map(x=>Number(x.pts)||0), diff={};
    moved.forEach((x,i)=>{const k=canon(s,x.name);diff[k]=(diff[k]||0)+slot[i]-(Number(x.pts)||0)});
    const was=D.standings[s].drivers.filter(x=>!x.hidden&&x.name&&x.name!=='—').map(x=>({name:x.name,pts:Number(x.pts)||0,k:canon(s,x.name)})).sort((a,c)=>c.pts-a.pts);
    const now=was.map((x,i)=>({...x,old:i,new:x.pts+(diff[x.k]||0)})).sort((a,c)=>c.new-a.new||a.old-c.old);
    if(!now.length){$('o').textContent='No standings yet.';return}
    const head=now[0].old?`👑 ${h(now[0].name)} steals the lead!`:`${h(now[0].name)} still leads.`;
    $('o').innerHTML=`<h3>${head}</h3><table><tr><th>Pos</th><th>Driver</th><th>Points</th><th>Change</th></tr>${now.map((x,i)=>`<tr><td>${i+1}</td><td>${h(x.name)}</td><td>${x.new}</td><td>${i<x.old?'▲'+(x.old-i):i>x.old?'▼'+(i-x.old):'–'}</td></tr>`).join('')}</table>`;
  }
  b.onclick=()=>{races();d.showModal()};$('x').onclick=()=>d.close();
  $('s').onchange=races;$('r').onchange=drivers;$('n').onchange=$('p').onchange=run;
})();
