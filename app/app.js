/* INTRA · app prototipo. Depende de pict.js y de los datos del <script> en index.html */
{
const $=s=>app.querySelector(s), $$=s=>[...app.querySelectorAll(s)];

/* ---------- grafo de recorridos (sendas del modelo) ---------- */
const LOOP=[[504,1245],[511,1216],[517,1179],[515,1148],[501,1116],[472,1091],[442,1062],[423,1024],[422,978],[398,937],[378,894],[379,845],[392,798],[394,749],[388,702],[386,656],[395,613],[403,572],[417,536],[432,504],[444,476],[457,440],[465,410],[481,380],[506,350],[527,326],[554,302],[586,279],[621,255],[661,234],[704,217],[752,209],[801,205],[850,204],[898,215],[945,227],[989,243],[1030,263],[1064,287],[1095,313],[1120,338],[1138,364],[1132,400],[1106,417],[1071,429],[1031,441],[997,449],[960,459],[919,471],[875,481],[828,490],[791,518],[789,566],[804,612],[840,644],[883,662],[926,669],[959,692],[987,715],[1018,718],[1054,708],[1085,711],[1103,733],[1109,775],[1099,808],[1063,823],[1020,819],[983,840],[954,879],[925,918],[880,936],[832,947],[786,953],[743,940],[702,934],[664,940],[633,951],[597,965],[578,992],[586,1027],[598,1077],[605,1107],[613,1139],[621,1173],[629,1209],[638,1247]];
const N=[...ROUTE,...LOOP], E=N.map(()=>[]);
const link=(a,b)=>{const d=Math.hypot(N[a][0]-N[b][0],N[a][1]-N[b][1]);E[a].push([b,d]);E[b].push([a,d])};
for(let i=1;i<ROUTE.length;i++)link(i-1,i);
for(let i=1;i<LOOP.length;i++)link(ROUTE.length+i-1,ROUTE.length+i);
for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const d=Math.hypot(N[i][0]-N[j][0],N[i][1]-N[j][1]);if(d<40&&!E[i].some(e=>e[0]===j))link(i,j)}
const near=p=>N.reduce((b,q,i)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);return d<b[1]?[i,d]:b},[0,1e9])[0];
function path(from,to){
  if(from===TOT['12']&&to===P13.p)return ROUTE.slice();
  const s=near(from),D=N.map(()=>1e12),pr=N.map(()=>-1),done=N.map(()=>0);D[s]=0;
  for(;;){let u=-1,b=1e12;for(let i=0;i<N.length;i++)if(!done[i]&&D[i]<b){b=D[i];u=i}if(u<0)break;done[u]=1;for(const[v,w]of E[u])if(D[u]+w<D[v]){D[v]=D[u]+w;pr[v]=u}}
  let t=0,best=1e12;for(let i=0;i<N.length;i++){const dd=Math.hypot(N[i][0]-to[0],N[i][1]-to[1]);if(dd<170){const c=D[i]+dd*1.6;if(c<best){best=c;t=i}}}
  if(best===1e12)t=near(to);
  const out=[];for(let u=t;u>=0;u=pr[u])out.unshift(N[u]);const lst=out[out.length-1];if(!lst||dist(lst,to)>0.5)out.push(to);return [from,...out];
}
const plen=pts=>pts.slice(1).reduce((s,p,i)=>s+dist(pts[i],p),0);

/* ---------- mapa (pan + zoom) ---------- */
function mapView(el,{pins='',route=null,you=null,zoom=.55,center=null,spots=false,tot=true,pabs='dest',walker=false,compact=false}={}){
  el.innerHTML=`<div class="layer"><img src="a/map.jpg" alt="Plano del Hospital Rivadavia renderizado desde el modelo del proyecto"><svg class="ov" viewBox="0 0 ${MW} ${MH}"></svg><div class="pins"></div></div>`;
  const L=el.querySelector('.layer'),svg=el.querySelector('svg'),P=el.querySelector('.pins');
  let z=zoom,tx=0,ty=0;
  const W=()=>el.clientWidth,H=()=>el.clientHeight;
  const clamp=()=>{const mz=Math.min(W()/MW,H()/MH)*1.1;z=Math.min(1.6,Math.max(mz,z));const ox=W()*.35,oy=H()*.45;tx=Math.min(ox,Math.max(W()-MW*z-ox,tx));ty=Math.min(oy,Math.max(H()-MH*z-oy,ty))};
  const apply=(anim)=>{clamp();L.style.transition=anim?'transform .6s var(--ease)':'none';L.style.transform=`translate(${tx}px,${ty}px) scale(${z})`;P.style.setProperty('--iz',1/z);for(const p of P.children)p.style.transform=`translate(-50%,-50%) scale(${1/z})`};
  const centerOn=(pt,zz=z,anim=true,dy=0)=>{const[x,y]=M(pt);z=zz;tx=W()/2-x*z;ty=H()/2-y*z+dy;apply(anim)};
  // contenido
  let html='';
  if(route){const d=route.map(M).map(p=>p.join(',')).join(' ');
    html+=`<polyline points="${d}" fill="none" stroke="#263C3A" stroke-opacity=".35" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline class="rl" points="${d}" fill="none" stroke="#B9E0C1" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline class="rd" points="${d}" fill="none" stroke="#263C3A" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0 100000"/>`}
  svg.innerHTML=html;
  const add=(pt,inner,cls='pin')=>{const[x,y]=M(pt);const d=document.createElement('div');d.className=cls;d.style.left=x+'px';d.style.top=y+'px';d.innerHTML=inner;P.append(d);return d};
  if(tot)for(const[k,p]of Object.entries(TOT))if(!(you&&p===you))add(p,`<div class="tpin" title="Tótem ${k}">${pict('Estás acá','pic','#263C3A')}</div>`);
  if(spots)SPOTS.forEach(s=>add(s.p,`<button class="spin" data-spot="${s.id}" aria-label="${esc(s.name)}"><span class="spin-c">${pict('Espera','pic').replace('class="pic"','class="pic" style="width:26px;height:26px"')}</span></button>`));
  const list=pabs==='all'?PABS:pabs==='dest'?[st.dest].filter(x=>x&&x.n):[];
  for(const p of list)add(p.p,compact?`<button class="ppin cp" data-pab="${p.n}" aria-label="${esc(p.name)}">${badge(p)}</button>`:`<button class="ppin" data-pab="${p.n}">${badge(p)}<span>${p.n===P13.n?'Odontología':esc(p.name.replace('Pabellón ',''))}</span></button>`);
  if(st.dest&&!st.dest.n)add(st.dest.p,`<div class="ppin" style="background:var(--pausa)">${pict('Espera','pic')}<span>${esc(st.dest.name)}</span></div>`);
  let youEl=null;if(you)youEl=add(you,'<div class="you" aria-label="Estás acá"></div>');
  // gestos
  const pts=new Map();let last=null;
  el.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;el.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);el.classList.add('drag');last=null});
  el.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const prev=pts.get(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
    const sc=el.getBoundingClientRect().width/el.offsetWidth||1;
    if(pts.size===1){tx+=(e.clientX-prev[0])/sc;ty+=(e.clientY-prev[1])/sc;apply()}
    else if(pts.size===2){const[a,b]=[...pts.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(last){const r=el.getBoundingClientRect();const cx=((a[0]+b[0])/2-r.left)/sc,cy=((a[1]+b[1])/2-r.top)/sc;const k=d/last;tx=cx-(cx-tx)*k;ty=cy-(cy-ty)*k;z*=k}last=d;apply()}});
  const up=e=>{pts.delete(e.pointerId);if(!pts.size)el.classList.remove('drag');last=null};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',e=>{e.preventDefault();const r=el.getBoundingClientRect(),sc=r.width/el.offsetWidth||1;const cx=(e.clientX-r.left)/sc,cy=(e.clientY-r.top)/sc;const k=Math.exp(-e.deltaY*.0015);tx=cx-(cx-tx)*k;ty=cy-(cy-ty)*k;z*=k;apply()},{passive:false});
  const api={el,centerOn,zoomBy:k=>{tx=W()/2-(W()/2-tx)*k;ty=H()/2-(H()/2-ty)*k;z*=k;apply(true)},
    fit:(ptsArr,pad=60,dy=0,top=null,bot=null)=>{const q=ptsArr.map(M);const x0=Math.min(...q.map(p=>p[0])),x1=Math.max(...q.map(p=>p[0])),y0=Math.min(...q.map(p=>p[1])),y1=Math.max(...q.map(p=>p[1]));if(top!=null){const h2=bot-top;z=Math.min((W()-pad*2)/(x1-x0||1),(h2-pad*2)/(y1-y0||1),.9);tx=W()/2-(x0+x1)/2*z;ty=top+h2/2-(y0+y1)/2*z;apply(true);return}z=Math.min((W()-pad*2)/(x1-x0||1),(H()-pad*2-Math.abs(dy)*2)/(y1-y0||1),1.1);tx=W()/2-(x0+x1)/2*z;ty=H()/2-(y0+y1)/2*z+dy;apply(true)},
    centerAt:(pt,zz,cy)=>{const[x,y]=M(pt);z=zz;tx=W()/2-x*z;ty=cy-y*z;apply(true)},
    progress:(f)=>{const rd=svg.querySelector('.rd');if(!rd)return;const len=rd.getTotalLength();rd.setAttribute('stroke-dasharray',`${len*f} 100000`)},
    drawIn:()=>{const rl=svg.querySelector('.rl');if(!rl)return;const len=rl.getTotalLength();rl.style.strokeDasharray=len;rl.style.strokeDashoffset=len;rl.getBoundingClientRect();rl.style.transition='stroke-dashoffset 1.4s var(--ease)';rl.style.strokeDashoffset=0},
    moveYou:(pt)=>{if(youEl){const[x,y]=M(pt);youEl.style.left=x+'px';youEl.style.top=y+'px'}}};
  requestAnimationFrame(()=>{center?centerOn(center,zoom,false):centerOn([700,690],zoom,false)});
  return api;
}
const along=(pts,f)=>{const L=plen(pts)*f;let acc=0;for(let i=1;i<pts.length;i++){const d=dist(pts[i-1],pts[i]);if(acc+d>=L){const t=(L-acc)/d;return[pts[i-1][0]+(pts[i][0]-pts[i-1][0])*t,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*t]}acc+=d}return pts[pts.length-1]};

/* ---------- pantallas ---------- */
const V={};
V.splash=()=>`<section class="v calado" style="background-color:var(--pet);color:#fff;justify-content:center;align-items:center">
 <div class="spx"><svg class="spx-logo" viewBox="0 0 423 424" aria-hidden="true">
  <g class="spx-s" fill="none" stroke-width="66.8" stroke-linecap="round" stroke-linejoin="round">
   <path class="d1" pathLength="1" stroke="#F3F3F3" d="M211.07 40.67L211.07 107.4C211.07 157.5 261.1 207.53 311.2 207.53L377.93 207.53"/>
   <path class="d2" pathLength="1" stroke="#F3F3F3" d="M44.67 208.02L109.98 208.02C160.03 208.02 210.09 258.1 210.09 308.12L210.09 374.88"/>
   <path class="d3" pathLength="1" stroke="#B9E0C1" d="M310.4 296.85L310.4 374.65"/>
   <circle class="d4" cx="310.75" cy="107.12" r="33.76" fill="#B9E0C1" stroke="none"/>
  </g>
  <g class="spx-f"><path fill="#F3F3F3" d="${LOGO_D[1]}"/><path fill="#F3F3F3" d="${LOGO_D[2]}"/><path fill="#B9E0C1" d="${LOGO_D[3]}"/><circle fill="#B9E0C1" cx="310.75" cy="107.12" r="33.76"/></g>
 </svg><div class="spx-w"><span>INTRA</span></div></div>
 <div class="spx-sub">Sistema exterior intrahospitalario · Hospital Rivadavia</div>
 <style>
 .spx{display:flex;align-items:center}
 .spx-logo{width:96px;height:96px;flex:none;overflow:visible}
 .spx-s path{stroke-dasharray:1 2;stroke-dashoffset:1;opacity:0;animation:spxDraw 1.15s cubic-bezier(.5,0,.2,1) forwards,spxOn .15s linear forwards}
 .spx-s .d1,.spx-s .d2{animation-delay:.2s,.2s}
 .spx-s .d3{animation-duration:.65s,.15s;animation-delay:.95s,.95s}
 @keyframes spxDraw{to{stroke-dashoffset:0}}
 .spx-s .d4{transform-box:fill-box;transform-origin:50% 50%;transform:scale(0);animation:spxDot .6s 1.2s cubic-bezier(.34,1.35,.64,1) forwards}
 @keyframes spxDot{to{transform:scale(1)}}
 .spx-f{opacity:0;animation:spxOn .45s 1.6s ease forwards}
 .spx-s{animation:spxOff .01s 2.1s linear forwards}
 @keyframes spxOn{to{opacity:1}}@keyframes spxOff{to{opacity:0}}
 .spx-w{max-width:0;overflow:hidden;white-space:nowrap;animation:spxW 1.15s 1.45s cubic-bezier(.45,0,.15,1) forwards}
 .spx-w span{display:inline-block;padding-left:18px;font-weight:300;font-size:35px;letter-spacing:.3em;opacity:0;animation:spxT 1s 1.75s cubic-bezier(.25,.6,.3,1) forwards}
 @keyframes spxW{to{max-width:200px}}@keyframes spxT{to{opacity:1;letter-spacing:.18em}}
 .spx-sub{position:absolute;left:0;right:0;bottom:64px;text-align:center;font-size:12.5px;color:#BFD0CC;opacity:0;transform:translateY(6px);animation:spxS .9s 2.4s cubic-bezier(.25,.6,.3,1) forwards}
 @keyframes spxS{to{opacity:1;transform:none}}
 .v.outro{transition:opacity .8s cubic-bezier(.4,0,.2,1),transform 1s cubic-bezier(.4,0,.2,1)!important;transform:scale(1.04)!important}
 .v.outro .spx{transition:transform .9s cubic-bezier(.5,0,.2,1),opacity .6s ease;transform:translateY(-30px) scale(.92);opacity:0}
 @media (prefers-reduced-motion:reduce){.spx *,.spx-sub{animation-duration:.01s!important;animation-delay:0s!important}}
 </style></section>`;

V.welcome=()=>`<section class="v wel" style="background:var(--pet);color:#fff">
 <div class="wel-ph" style="position:absolute;inset:0 0 auto;height:66%;background:linear-gradient(rgba(20,35,33,.4),rgba(20,35,33,0) 16%),url(a/r-paseo.jpg) 58% 50%/cover"></div>
 <div style="position:absolute;inset:0 0 auto;height:66%;background:linear-gradient(180deg,#263C3A00 18%,#263C3A99 48%,#263C3Ae6 68%,#263C3A 86%)"></div>
 ${sbar(true)}
 <div class="wel-c" style="margin-top:auto;padding:0 24px 34px;position:relative;display:grid;gap:18px">
  <div class="row" style="gap:10px">${logoSvg('#F3F3F3','#B9E0C1','ic')}<span style="font-weight:300;letter-spacing:.24em">INTRA</span></div>
  <h1 class="t1" style="color:#fff;font-size:calc(32px*var(--fs))">Te acompañamos en cada paso.</h1>
  <p style="margin:0;color:#C6D3D0">Escaneá el código del tótem INTRA más cercano. Hay uno en cada ingreso y en los cruces del recorrido.</p>
  <button class="btn min" data-go="scan">${ic('qr')}Escanear el QR del tótem</button>
  <button class="btn" style="background:#ffffff14;color:#fff" data-go="hosp">Elegir el hospital</button>
 </div></section>`;

V.scan=()=>`<section class="v" style="background:#000;color:#fff">
 <div class="cam" id="camfb" style="position:absolute;inset:0;background:#000"></div>
 <video id="camv" playsinline muted autoplay style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none"></video>
 <style>.vf{position:absolute;left:50%;top:44%;width:236px;height:236px;translate:-50% -50%}
 .vf i{position:absolute;width:46px;height:46px;border:4px solid var(--menta);border-radius:6px}
 .vf i:nth-child(1){left:0;top:0;border-right:0;border-bottom:0;border-radius:18px 0 0 0}.vf i:nth-child(2){right:0;top:0;border-left:0;border-bottom:0;border-radius:0 18px 0 0}.vf i:nth-child(3){left:0;bottom:0;border-right:0;border-top:0;border-radius:0 0 0 18px}.vf i:nth-child(4){right:0;bottom:0;border-left:0;border-top:0;border-radius:0 0 18px 0}
 .vf b{position:absolute;left:14px;right:14px;height:2px;background:var(--menta);box-shadow:0 0 18px var(--menta);top:10%;animation:sc 1.6s ease-in-out infinite alternate}@keyframes sc{to{top:88%}}
 .vf.ok i{border-color:#fff}.vf.ok b{opacity:0}
 .det{position:absolute;left:20px;right:20px;bottom:34px;transform:translateY(150%);transition:transform .5s var(--ease);z-index:6}.det.on{transform:none}
 .camalt{position:absolute;left:20px;right:20px;bottom:34px;display:grid;gap:10px;z-index:5}</style>
 <div style="position:absolute;inset:0;background:radial-gradient(260px 260px at 50% 44%,#0000 60%,#0009 61%);pointer-events:none"></div>
 ${sbar(true)}
 <div class="hdr" style="position:relative"><button class="iconbtn" style="background:#ffffff22;color:#fff;box-shadow:none" data-back aria-label="Volver">${ic('back')}</button><h2 style="color:#fff">Escanear el tótem</h2></div>
 <p id="camtip" style="position:relative;margin:6px 24px 0;color:#D4DEDB;text-align:center">Apuntá al código QR que está en el tótem.</p>
 <div class="vf"><i></i><i></i><i></i><i></i><b></b></div>
 <div class="camalt" id="camalt" style="display:grid;justify-items:center;gap:4px">
  <p style="margin:0 0 6px;color:#9FB0AC;font-size:13px;text-align:center">El código se lee solo, no hace falta tocar nada.</p>
  <label style="cursor:pointer;color:#fff;font-weight:500;font-size:14px;min-height:44px;display:flex;align-items:center;gap:8px">${ic('qr')}¿No lo lee? Sacale una foto<input type="file" accept="image/*" capture="environment" id="camfile" style="position:absolute;width:1px;height:1px;opacity:0"></label>
  <button style="color:#C6D3D0;font-size:14px;min-height:44px" data-go="hosp">Elegir el hospital a mano</button>
  <button class="playonly" id="simScan" style="color:var(--menta);font-size:14px;font-weight:500;min-height:44px">No tengo el QR: simular el escaneo</button></div>
 <div class="det card" style="color:var(--ink);display:grid;gap:14px">
  <div class="row"><div class="tpin" style="width:44px;height:44px;border-radius:50%;box-shadow:none;padding:0;justify-content:center">${pict('Estás acá','pic','#263C3A').replace('class="pic"','class="pic" style="width:22px;height:22px"')}</div><div style="flex:1"><div class="lab" id="detl">Tótem detectado</div><div class="t2" id="dett">Tótem 12 · Ingreso Av. Las Heras</div></div>${ic('check')}</div>
  <button class="btn pri" data-go="home" id="detgo">Continuar</button></div>
</section>`;

V.hosp=()=>`<section class="v">${sbar()}
 <div class="hdr"><button class="iconbtn ghost" data-back aria-label="Volver">${ic('back')}</button><h2>Elegí el hospital</h2></div>
 <div class="pad"><label class="search">${ic('search')}<input id="hq" placeholder="Buscá un hospital" autocomplete="off" aria-label="Buscar hospital"></label></div>
 <div class="scroll" style="padding-top:14px"><div class="pad" style="display:grid;gap:12px">
  <button class="card calado row" data-go="scan" style="color:#fff;text-align:left;padding:16px"><span class="arrow" style="background:var(--menta)">${ic('qr')}</span><span style="flex:1;display:grid;gap:2px"><b style="font-weight:500">¿Ya estás en el hospital?</b><small style="color:#C6D3D0">Escaneá el QR de un tótem: te ubicamos en el hospital y en el ingreso.</small></span></button>
  <div id="hres"></div>
 </div></div></section>`;
const HOSPS=[{k:'rivadavia',n:'Hospital Rivadavia',d:'Av. Las Heras 2670 · 14 pabellones',on:true},{n:'Hospital Fernández'},{n:'Hospital Argerich'},{n:'Hospital Durand'},{n:'Hospital Ramos Mejía'},{n:'Hospital Pirovano'},{n:'Hospital Tornú'},{n:'Hospital Álvarez'},{n:'Hospital Piñero'},{n:'Hospital Santojanni'},{n:'Hospital Penna'},{n:'Hospital Zubizarreta'}];
function renderHosp(q=''){const k=norm(q.trim());const L=HOSPS.filter(h=>!k||norm(h.n).includes(k));
 app.querySelector('#hres').innerHTML=L.length?`<div class="lab" style="margin:6px 4px 10px">${k?'Resultados':'Hospitales de la Ciudad'}</div><div class="list">${L.map(h=>h.on?`<button class="li" data-hosp="${h.k}"><span class="arrow" style="background:var(--pet);color:#fff">${logoSvg('#F3F3F3','#B9E0C1','ic')}</span><span class="tx"><b>${h.n}</b><small>${h.d}</small></span><span style="font-size:12px;font-weight:500;color:var(--pet);background:var(--menta);border-radius:999px;padding:4px 10px;white-space:nowrap">Con INTRA</span></button>`:`<button class="li" data-soon="${esc(h.n)}" style="opacity:.62"><span class="arrow" style="background:var(--hueso);color:#8E9A97">${logoSvg('#A3AEAB','#C5CDCB','ic')}</span><span class="tx"><b style="font-weight:400">${h.n}</b><small>Todavía sin INTRA</small></span></button>`).join('')}</div>
 <p class="note" id="hsoon" style="margin:12px 4px 0">INTRA está funcionando en el Hospital Rivadavia. El sistema está pensado para sumarse a cualquier hospital con pabellones.</p>`:`<p class="t2" style="margin:10px 4px 4px">No encontramos «${esc(q)}».</p><p class="note" style="margin:0 4px">Probá con el nombre corto, por ejemplo: Rivadavia.</p>`}

V.profile=()=>`<section class="v">${sbar()}
 <div class="hdr"><button class="iconbtn ghost" data-back aria-label="Volver">${ic('back')}</button><h2>Tu perfil</h2></div>
 <div class="scroll"><div class="pad" style="display:grid;gap:14px">
  <div class="card row" style="padding:18px"><span style="width:56px;height:56px;border-radius:50%;background:var(--pet);color:#fff;display:grid;place-items:center;font-weight:300;font-size:24px;flex:none">M</span><div style="flex:1"><div class="t2" style="font-size:calc(20px*var(--fs))">María</div><div class="note">Paciente · Datos de ejemplo</div></div></div>
  <div class="lab" style="margin:4px 4px -4px">Hospital</div>
  <button class="li card" data-go="hosp" style="padding:14px 16px"><span class="arrow" style="width:40px;height:40px;background:var(--pet);color:#fff">${logoSvg('#F3F3F3','#B9E0C1','ic')}</span><span class="tx"><b>Hospital Rivadavia</b><small>Estás en el Ingreso Av. Las Heras · Tótem ${st.from}</small></span><span class="note" style="color:var(--pet);font-weight:500">Cambiar</span></button>
  <div class="lab" style="margin:4px 4px -4px">Tus turnos de hoy</div>
  <button class="li card" data-go="turn" style="padding:14px 16px">${badge(P13)}<span class="tx"><b>Odontología · Box 4</b><small>Pabellón 13 · Turno C-0${st.turn.mine} · te llaman en <span data-eta>${etaMin()} min</span></small></span>${ic('chev','ic chev')}</button>
  <div class="lab" style="margin:4px 4px -4px">Preferencias</div>
  <div class="list">
   <div class="li"><span class="arrow" style="width:40px;height:40px;background:var(--hueso)">${ic('vibrate')}</span><span class="tx"><b>Vibración y sonido</b><small>Para los avisos del turno</small></span><button class="toggle" role="switch" aria-checked="${st.sound}" data-tg="sound" aria-label="Vibración y sonido"></button></div>
   <button class="li" data-go="access"><span class="arrow" style="width:40px;height:40px;background:var(--hueso)">${pict('Accesible','pic')}</span><span class="tx"><b>Accesibilidad</b><small>Texto grande, alto contraste, indicaciones por voz</small></span>${ic('chev','ic chev')}</button>
   <button class="li" data-go="info"><span class="arrow" style="width:40px;height:40px;background:var(--hueso)">${pict('Información','pic')}</span><span class="tx"><b>Info del hospital</b><small>Servicios, horarios y cómo ubicarte</small></span>${ic('chev','ic chev')}</button>
  </div>
  <p class="note" style="margin:0 4px">Tus datos se usan solo para seguir tu turno y guiarte dentro del hospital.</p>
 </div></div>${tabbar('home')}</section>`;

V.home=()=>{const quick=[['route','Cómo llego','Pabellón o servicio',ic('route'),'data-go="route" data-dest="13"'],['wait','Esperar afuera','Puntos INTRA cerca',pict('Espera','pic'),'data-go="wait"'],['turn','Mi turno','Número y avisos',ic('clock'),'data-go="turn"'],['pabs','Pabellones','Conocé el hospital',ic('grid'),'data-go="pabs"']];
return `<section class="v">
 <div class="map" id="hmap"></div>
 <div style="position:absolute;top:0;left:0;right:0;height:120px;background:linear-gradient(#F3F3F3,#F3F3F300);pointer-events:none;z-index:2"></div>
 <div style="position:relative;z-index:5;background:linear-gradient(rgba(243,243,243,.92) 40%,rgba(243,243,243,0));margin-bottom:-14px;padding-bottom:14px">${sbar()}</div>
 <div class="row" style="position:relative;z-index:5;padding:4px 16px 0">
  <button class="search" style="flex:1;box-shadow:var(--e2)" data-go="search">${ic('search')}<span style="color:var(--ink2)">Buscá un pabellón o servicio</span></button>
  <button class="iconbtn" style="width:52px;height:52px;box-shadow:var(--e2)" data-go="profile" aria-label="Tu perfil">${ic('user')}</button></div>
 <div class="mapbtns" id="hbtns" style="top:auto;transition:transform .38s var(--ease)"><button data-act="locate" aria-label="Volver a mi ubicación">${ic('locate')}</button></div>
 <style>
 .hs2{position:absolute;left:0;right:0;top:46px;bottom:88px;background:var(--hueso);border-radius:28px 28px 0 0;z-index:8;display:flex;flex-direction:column;transform:translateY(var(--y,0px));transition:transform .38s var(--ease),border-radius .3s;will-change:transform}
 .hs2.drag{transition:none}
 .hs2.full{border-radius:0}
 .hs2 .hd{touch-action:none;cursor:grab;padding:0 20px 12px;flex:none}
 .hs2 .bd{flex:1;min-height:0;overflow:hidden;padding:0 20px 24px;display:grid;grid-auto-rows:max-content;gap:12px;align-content:start}
 .hs2.full .bd{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;padding-bottom:40px}.hs2.full .bd::-webkit-scrollbar{display:none}
 .mini{display:flex;align-items:center;gap:12px;background:var(--pet);color:#fff;border-radius:16px;padding:10px 12px 10px 14px;margin-top:12px;transition:opacity .25s,height .25s}
 .qg{display:grid;grid-template-columns:1fr 1fr;gap:10px}
 .q{display:grid;gap:10px;align-content:start;padding:14px;border-radius:18px;background:#fff;text-align:left}.q>span:last-child{min-width:0;display:grid;gap:2px}.q b,.q small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25}
 .q .arrow{width:36px;height:36px;flex:none}
 .q b{font-weight:500;font-size:calc(15px*var(--fs))}.q small{display:block;color:var(--ink2);font-size:calc(12.5px*var(--fs))}
 .q.main{background:var(--pet);color:#fff}.q.main small{color:#C6D3D0}.q.main .arrow{background:var(--menta);color:var(--pet)}
 </style>
 <div class="hs2 sheet" id="hsheet" style="bottom:88px;top:46px">
  <div class="hd" id="hhd"><div class="grab"></div>
   <div class="row" style="justify-content:space-between;align-items:flex-end">
    <div><button class="lab row" data-go="hosp" style="gap:4px;min-height:26px;white-space:nowrap">Hospital Rivadavia${ic('chev','ic').replace('class="ic"','class="ic" style="width:14px;height:14px;transform:rotate(90deg)"')}</button>
     <div class="t2" style="font-size:calc(19px*var(--fs))">${st.from==='12'?'Ingreso Av. Las Heras':'Cerca del tótem '+st.from}</div></div>
    <div class="row" style="flex:none;gap:6px;font-size:13px;font-weight:500;color:var(--pet);background:var(--menta);height:32px;border-radius:999px;padding:0 12px;white-space:nowrap">${pict('Estás acá','pic','#263C3A')}Tótem ${st.from}</div></div>
   <button class="mini" id="hmini" data-go="turn" style="width:100%;text-align:left">${badge(P13,'sm inv')}<span style="flex:1;display:grid"><b style="font-weight:500;font-size:14px">Tu turno · Odontología</b><small style="color:#C6D3D0;font-size:12.5px">C-0${st.turn.mine} · llaman al <span data-now>C-0${st.turn.now}</span></small></span><span style="font-weight:300;font-size:22px;font-variant-numeric:tabular-nums" data-etas>${etaMin()} min</span></button>
  </div>
  <div class="bd" id="hbd">
   <button class="card calado" id="hcard" data-go="turn" style="width:100%;text-align:left;color:#fff;padding:18px;display:grid;gap:14px;border-radius:22px">
    <div class="row" style="justify-content:space-between;align-items:flex-start"><div><div style="font-size:13px;color:#C6D3D0;font-weight:500">Tu turno · Odontología · Box 4</div><div class="big" data-eta style="margin-top:6px">${etaMin()}<span style="font-size:22px;letter-spacing:0;margin-left:6px">min</span></div></div>${badge(P13,'lg inv')}</div>
    <div style="height:4px;border-radius:2px;background:#ffffff22;overflow:hidden"><div data-prog style="height:100%;width:${Math.round((1-left()/6)*100)}%;background:var(--menta);border-radius:2px;transition:width .6s"></div></div>
    <div class="row" style="justify-content:space-between;font-size:13px;color:#D4DEDB"><span>Tu número <b style="color:#fff;font-weight:500">C-0${st.turn.mine}</b></span><span>Llaman al <b style="color:#fff;font-weight:500" data-now>C-0${st.turn.now}</b></span></div>
   </button>
   <div class="qg">${quick.map(([k,a,b,i,at],n)=>`<button class="q card" ${at}><span class="arrow" style="background:${['var(--menta)','var(--pausa)','var(--agua)','color-mix(in srgb,var(--noche) 18%,#fff)'][n]}">${i}</span><span><b>${a}</b><small>${b}</small></span></button>`).join('')}</div>
   <div class="lab" style="margin:10px 4px 0">Servicios cerca tuyo</div>
   <div class="list">${SERV.map(sv=>`<button class="li" data-serv="${sv.k}"><span class="arrow" style="width:40px;height:40px;background:var(--hueso)">${pict(sv.p,'pic')}</span><span class="tx"><b>${sv.label||sv.k}</b><small>${esc(sv.where)}</small></span>${sv.to?ic('chev','ic chev'):''}</button>`).join('')}</div>
  </div>
 </div>${tabbar('home')}</section>`};


/* ---------- hoja inferior arrastrable (genérica) ---------- */
function makeSheet(el,{def='half',frac=.5,onSnap}={}){
  const sh=el.querySelector('.ds');if(!sh)return null;const hd=sh.querySelector('.hd'),bd=sh.querySelector('.bd');
  const H=()=>sh.offsetHeight;
  const snaps=()=>{const kids=[...bd.children],last=kids[kids.length-1],ch=last?(last.offsetTop+last.offsetHeight-bd.offsetTop+28):0;const peek=H()-hd.offsetHeight-4,fit=Math.max(0,H()-(hd.offsetHeight+ch));const half=Math.min(peek,Math.max(fit,Math.round(H()*frac)));return{full:fit>0?fit:0,half,peek}};
  let state=def,y=0;
  const paint=(yy,anim=true)=>{y=yy;sh.classList.toggle('drag',!anim);sh.style.setProperty('--y',yy+'px');const S=snaps();sh.classList.toggle('full',yy<=S.full+2&&S.full===0)};
  const snap=(s,anim=true)=>{state=s;const S=snaps();paint(S[s],anim);if(s!=='full')bd.scrollTop=0;onSnap&&setTimeout(()=>onSnap(46+S[s]),40)};
  requestAnimationFrame(()=>snap(state,false));
  let sy=null,y0=0,t0=0,moved=false;
  const sc=()=>el.getBoundingClientRect().height/el.offsetHeight||1;
  hd.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;sy=e.clientY;y0=y;t0=performance.now();moved=false;try{hd.setPointerCapture(e.pointerId)}catch(_){}});
  hd.addEventListener('pointermove',e=>{if(sy==null)return;const dy=(e.clientY-sy)/sc();if(Math.abs(dy)>4)moved=true;if(!moved)return;const S=snaps();paint(Math.max(S.full-20,Math.min(S.peek+20,y0+dy)),false)});
  const up=e=>{if(sy==null)return;const dy=(e.clientY-sy)/sc(),v=dy/Math.max(1,performance.now()-t0);sy=null;
    if(!moved){if(e.target.closest('.grab'))snap(state==='peek'?'half':state==='half'?'full':'half');else sh.classList.remove('drag');return}
    const S=snaps();let best;if(v<-.5)best=y>S.half+2?'half':'full';else if(v>.5)best=y<S.half-2?'half':'peek';else best=Object.entries(S).sort((a,b)=>Math.abs(a[1]-y)-Math.abs(b[1]-y))[0][0];snap(best)};
  hd.addEventListener('pointerup',up);hd.addEventListener('pointercancel',up);
  let by=null;bd.addEventListener('touchstart',e=>{by=e.touches[0].clientY;bd._top=bd.scrollTop<=0},{passive:true});
  bd.addEventListener('touchmove',e=>{if(by==null)return;const d=e.touches[0].clientY-by;if(state!=='full'&&d<-30){by=null;snap('full')}else if(state==='full'&&bd._top&&d>60){by=null;snap('half')}},{passive:true});
  bd.addEventListener('wheel',e=>{if(state!=='full'&&e.deltaY>8)snap('full');else if(state==='full'&&bd.scrollTop<=0&&e.deltaY<-30)snap('half')},{passive:true});
  return{snap};
}

function homeSheet(el,m){
  const sh=el.querySelector('#hsheet'),hd=el.querySelector('#hhd'),bd=el.querySelector('#hbd'),mini=el.querySelector('#hmini'),card=el.querySelector('#hcard'),btns=el.querySelector('#hbtns');
  const H=()=>sh.offsetHeight, halfY=()=>{const q=bd.querySelector('.qg');let h=Math.round(H()*.5);if(q&&q.firstElementChild){const need=q.getBoundingClientRect().top-sh.getBoundingClientRect().top+q.firstElementChild.offsetHeight+18;h=Math.max(90,Math.min(h,H()-need))}return h}, snaps=()=>({full:0,half:halfY(),peek:H()-(hd.offsetHeight+(mini.style.display==='none'?74:0))-4});
  let state=st.homeSheet||'half',y=0;
  const paint=(yy,anim=true)=>{y=yy;sh.classList.toggle('drag',!anim);sh.style.setProperty('--y',yy+'px');
    const S=snaps(),f=Math.max(0,Math.min(1,(yy-S.half)/Math.max(1,S.peek-S.half)));   // 0 en media, 1 abajo
    mini.style.opacity=f;mini.style.pointerEvents=f>.5?'auto':'none';mini.style.display=f<.02?'none':'flex';
    card.style.opacity=1-f;sh.classList.toggle('full',yy<8);
    btns.style.top=(46+yy-56)+'px';btns.style.opacity=yy<S.half*.6?0:1;btns.style.pointerEvents=yy<S.half*.6?'none':'auto'};
  const snap=(s,anim=true)=>{state=s;st.homeSheet=s;paint(snaps()[s],anim);if(s!=='full')bd.scrollTop=0;
    if(m&&s!=='full'){const vis=46+snaps()[s];setTimeout(()=>m.fit([TOT[st.from],P13.p],34,0,112,vis),40)}};
  requestAnimationFrame(()=>snap(state,false));
  let sy=null,y0=0,t0=0,moved=false;
  const down=e=>{if(e.target.closest('button:not(#hmini)')&&e.currentTarget===hd)return;sy=e.clientY;y0=y;t0=performance.now();moved=false;hd.setPointerCapture&&hd.setPointerCapture(e.pointerId)};
  const sc=()=>el.getBoundingClientRect().height/el.offsetHeight||1;
  const move=e=>{if(sy==null)return;const dy=(e.clientY-sy)/sc();if(Math.abs(dy)>4)moved=true;if(!moved)return;const S=snaps();paint(Math.max(S.full-20,Math.min(S.peek+20,y0+dy)),false)};
  const up=e=>{if(sy==null)return;const dy=(e.clientY-sy)/sc(),v=dy/Math.max(1,performance.now()-t0);sy=null;
    if(!moved){if(e.target.closest('.grab'))snap(state==='peek'?'half':state==='half'?'full':'half');else sh.classList.remove('drag');return}
    const S=snaps();let best;
    if(v<-.5)best=y>S.half?'half':'full';else if(v>.5)best=y<S.half?'half':'peek';
    else best=Object.entries(S).sort((a,b)=>Math.abs(a[1]-y)-Math.abs(b[1]-y))[0][0];
    snap(best)};
  hd.addEventListener('pointerdown',down);hd.addEventListener('pointermove',move);hd.addEventListener('pointerup',up);hd.addEventListener('pointercancel',up);
  hd.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault()}},true);
  // en estado completo, arrastrar hacia abajo desde el tope del contenido vuelve a media altura
  let by=null;bd.addEventListener('touchstart',e=>{by=e.touches[0].clientY;bd._top=bd.scrollTop<=0},{passive:true});
  bd.addEventListener('touchmove',e=>{if(by==null)return;const d=e.touches[0].clientY-by;if(state!=='full'&&d<-30){by=null;snap('full')}else if(state==='full'&&bd._top&&d>60){by=null;snap('half')}},{passive:true});
  bd.addEventListener('wheel',e=>{if(state!=='full'&&e.deltaY>8){snap('full')}else if(state==='full'&&bd.scrollTop<=0&&e.deltaY<-30)snap('half')},{passive:true});
  bd.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&state!=='full'){const y1=e.clientY;const mv=ev=>{if(y1-ev.clientY>30){snap('full');bd.removeEventListener('pointermove',mv)}};bd.addEventListener('pointermove',mv);bd.addEventListener('pointerup',()=>bd.removeEventListener('pointermove',mv),{once:true})}});
  return{snap};
}

V.search=()=>`<section class="v">${sbar()}
 <div class="hdr"><button class="iconbtn ghost" data-back aria-label="Volver">${ic('back')}</button><h2>Cómo llego</h2></div>
 <div class="pad"><label class="search" style="box-shadow:inset 0 0 0 1.5px var(--pet)">${ic('search')}<input id="q" placeholder="Pabellón, servicio o especialidad" autocomplete="off" aria-label="Buscar destino"></label></div>
 <div class="scroll" id="sres" style="padding-top:16px"></div>${tabbar('search')}</section>`;
function renderSearch(q=''){
  const k=norm(q.trim()),from=TOT[st.from];
  const ps=PABS.filter(p=>!k||norm(`${p.n} ${p.name} ${p.serv} ${p.tags.join(' ')}`).includes(k)||p.n.replace(/^0/,'')===k);
  const ss=SERV.filter(s=>!k||norm(s.k+' '+(s.label||'')+' '+s.where).includes(k));
  const row=p=>`<button class="li" data-go="route" data-dest="${p.n}">${badge(p)}<span class="tx"><b>${esc(p.name)}</b><small>${esc(p.serv)}</small></span><small style="white-space:nowrap;color:var(--ink2)">${mins(plen(path(from,p.p)))} min</small></button>`;
  $('#sres').innerHTML=`
   ${!k?`<div class="pad"><div class="lab" style="margin-bottom:10px">Tu turno de hoy</div><button class="card calado row" data-go="route" data-dest="13" style="width:100%;text-align:left;color:#fff">${badge(P13,'inv')}<span style="flex:1;display:grid"><b style="font-weight:500">Odontología · Box 4</b><small style="color:#C6D3D0">Pabellón 13 · Turno C-0${st.turn.mine}</small></span><span class="arrow" style="width:40px;height:40px;background:var(--menta)">${ic('right')}</span></button></div>`:''}
   ${ss.length?`<div class="lab pad" style="margin:20px 0 10px">Servicios</div><div class="hs" style="flex-wrap:${k?'wrap':'nowrap'}">${ss.map(s=>`<button class="chip" data-serv="${s.k}">${pict(s.p,'pic')}${s.label||s.k}</button>`).join('')}</div>`:''}
   ${ps.length?`<div class="lab pad" style="margin:20px 0 10px">Pabellones</div><div class="pad"><div class="list">${ps.map(row).join('')}</div></div>`:''}
   ${!ps.length&&!ss.length?`<div class="pad" style="padding-top:30px"><p class="t2">No encontramos «${esc(q)}».</p><p class="note">Probá con el número del pabellón o con una especialidad, por ejemplo: guardia, farmacia, 07.</p></div>`:''}`;
}

V.route=()=>{const p=st.dest;const r=st.route;const m=plen(r);return `<section class="v">
 <div class="map" id="rmap"></div>
 <div id="r3d" style="position:absolute;inset:0;display:none;background:#cfd6d3"><img src="a/ov.jpg" alt="Vista 3D del predio" style="width:100%;height:100%;object-fit:cover"><svg id="r3dsvg" viewBox="0 0 900 1600" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%"></svg></div>
 <div style="position:relative;z-index:5;background:linear-gradient(rgba(243,243,243,.92) 40%,rgba(243,243,243,0));margin-bottom:-14px;padding-bottom:14px">${sbar()}</div>
 <div class="row" style="position:relative;z-index:5;padding:2px 14px;gap:10px"><button class="iconbtn" style="box-shadow:var(--e2)" data-back aria-label="Volver">${ic('back')}</button>
  <div class="card" style="flex:1;padding:10px 14px;box-shadow:var(--e2)"><div class="note">Desde Tótem ${st.from} · Ingreso Av. Las Heras</div><div style="font-weight:500">Hasta ${p.n?'Pabellón '+p.n+' · '+esc(p.n==='13'?'Odontología':p.name.replace('Pabellón ','')):esc(p.name)}</div></div></div>
 <div style="position:absolute;right:14px;top:128px;z-index:6"><div class="seg"><button aria-pressed="${!st.map3d}" data-act="2d">Plano</button><button aria-pressed="${st.map3d}" data-act="3d">3D</button></div></div>
 <div class="ds sheet" style="bottom:88px;top:46px"><div class="hd"><div class="grab"></div>
  <div class="row">${p.n?badge(p,'lg'):`<span class="badge lg" style="--c:var(--pausa)">${pict('Espera','pic')}</span>`}<div style="flex:1"><div class="t2" style="font-size:calc(20px*var(--fs))">${p.n==='13'?'Odontología':esc(p.name)}</div><div class="note">${p.n==='13'?'Pabellón 13 · Consultorios externos · Box 4':esc(p.serv||p.place)}</div></div></div></div>
  <div class="bd"><div style="background:#fff;border-radius:16px;padding:12px 0;display:grid;grid-template-columns:repeat(3,1fr);text-align:center">
   <div style="padding:0 8px"><div class="t2" style="font-variant-numeric:tabular-nums">${mins(m)} min</div><div class="note">a pie</div></div>
   <div style="padding:0 8px;border-left:1px solid var(--line)"><div class="t2" style="font-variant-numeric:tabular-nums">${Math.round(m/10)*10} m</div><div class="note">por la línea menta</div></div>
   <div style="padding:0 8px;border-left:1px solid var(--line);display:grid;justify-items:center"><span style="height:calc(23.4px*var(--fs));display:grid;place-items:center;color:var(--pet)">${pict('Rampa','pic').replace('class="pic"','class="pic" style="width:22px;height:22px"')}</span><div class="note">sin desniveles</div></div></div>
  <button class="btn pri" data-go="nav">${ic('walk')}Iniciar recorrido</button>
 </div></div>${tabbar('search')}</section>`};

/* proyección 3D (vistas renderizadas en Blender) */
const proj=(Mx,pt)=>{const x=-1+(pt[0]/1400-.5)*235,y=1+(.5-pt[1]/1400)*235,z=.3;const v=[Mx[0][0]*x+Mx[0][1]*y+Mx[0][2]*z+Mx[0][3],Mx[1][0]*x+Mx[1][1]*y+Mx[1][2]*z+Mx[1][3],Mx[3][0]*x+Mx[3][1]*y+Mx[3][2]*z+Mx[3][3]];return[(v[0]/v[2]*.5+.5)*900,(1-(v[1]/v[2]*.5+.5))*1600,v[2]]};
function draw3d(svg,mx,pts,prog=null,you=null){
  const q=pts.map(p=>proj(mx,p)).filter(p=>p[2]>0).map(p=>p.slice(0,2).map(n=>n.toFixed(1)).join(',')).join(' ');
  let h=`<polyline points="${q}" fill="none" stroke="#263C3A" stroke-opacity=".35" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${q}" fill="none" stroke="#B9E0C1" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`;
  if(prog!=null){h+=`<polyline id="done3" points="${q}" fill="none" stroke="#263C3A" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0 99999"/>`}
  const end=proj(mx,pts[pts.length-1]);
  if(st.dest&&st.dest.n)h+=`<g transform="translate(${end[0]},${end[1]})"><circle r="26" fill="#fff"/><circle r="21" fill="#263C3A"/><text y="7" text-anchor="middle" font-family="Manrope" font-weight="500" font-size="19" fill="#fff">${st.dest.n}</text></g>`;
  if(you){const y=proj(mx,you);h+=`<g id="you3" transform="translate(${y[0]},${y[1]})"><circle r="30" fill="#B0DBDC" opacity=".55"/><circle r="15" fill="#B0DBDC" stroke="#fff" stroke-width="5"/></g>`}
  svg.innerHTML=h;
}

/* navegación paso a paso */
const STEPS=[
 {to:3,view:'nav1',dir:'up',t:'Seguí la línea menta por la senda',s:'Pasás junto a los tótems 09 y 07, entre los canteros.'},
 {to:6,view:'nav2',dir:'up',t:'Seguí derecho hacia el norte',s:'En el tótem 04 vas a doblar a la derecha.'},
 {to:8,view:'nav3',dir:'right',t:'En el tótem 04, doblá a la derecha',s:'Cruzá la calle interna por la senda marcada.'},
 {to:11,view:'nav4',dir:'up',t:'El Pabellón 13 está adelante',s:'Entrá por el frente, junto a los bancos calados.'}];
V.nav=()=>{const main=st.routeIsMain;return `<section class="v" style="background:#cfd6d3">
 ${main?`<div id="navimgs" style="position:absolute;inset:0">${STEPS.map((s,i)=>`<img src="a/${s.view}.jpg" alt="" data-i="${i}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:${i?0:1};transition:opacity .7s var(--ease)">`).join('')}<div style="position:absolute;inset:0 0 auto;height:240px;background:linear-gradient(#1E2F2D66,#1E2F2D00);pointer-events:none"></div><div style="position:absolute;inset:auto 0 0;height:260px;background:linear-gradient(#1E2F2D00,#1E2F2D40);pointer-events:none"></div><svg id="navsvg" viewBox="0 0 900 1600" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%"></svg></div>`:`<div class="map" id="nmap"></div>`}
 <div style="position:relative;z-index:5">${sbar(main)}</div>
 <div class="calado" id="instr" style="position:relative;z-index:5;margin:0 12px;border-radius:24px;padding:16px;color:#fff;display:flex;gap:14px;align-items:center;box-shadow:var(--e3)">
  <span class="arrow" id="iarrow" style="width:56px;height:56px;background:var(--menta)">${ic('up','ic',2.2)}</span>
  <div style="flex:1"><div id="idist" style="font-weight:300;font-size:calc(28px*var(--fs));line-height:1;font-variant-numeric:tabular-nums">— m</div><div id="it" style="font-weight:500;margin-top:6px;line-height:1.3">—</div><div id="is" style="font-size:13px;color:#C6D3D0;margin-top:3px">—</div></div></div>
 ${main?`<div class="card" id="mini" style="position:absolute;right:12px;top:212px;width:104px;height:132px;padding:0;overflow:hidden;z-index:5;box-shadow:var(--e3);border:3px solid #fff"><div class="map" id="mmap" style="pointer-events:none"></div></div>`:''}
 <div class="card" style="position:absolute;left:12px;right:12px;bottom:28px;z-index:5;display:grid;gap:12px;box-shadow:var(--e3)">
  <div class="row" style="justify-content:space-between"><div><div class="lab" id="nstep" style="color:var(--pet)">Paso 1</div><div class="t2" id="nrem" style="font-variant-numeric:tabular-nums">—</div><div class="note" id="nsub">—</div></div><button class="btn" style="width:auto;height:44px;padding:0 18px;background:var(--hueso);color:var(--alert)" data-go="home">Salir</button></div>
  <div style="height:4px;border-radius:2px;background:var(--light);overflow:hidden"><div id="nbar" style="height:100%;width:0;background:var(--pet)"></div></div>
  <div style="display:grid;grid-template-columns:52px 1fr 52px;gap:8px"><button class="btn sec" style="height:46px" data-act="stepback" aria-label="Paso anterior">${ic('back')}</button><button class="btn min" style="height:46px" data-act="walk" id="wbtn">${ic('walk')}Caminar</button><button class="btn sec" style="height:46px" data-act="stepnext" aria-label="Paso siguiente">${ic('chev')}</button></div>
 </div></section>`};

V.arrived=()=>{const p=st.dest;const isSpot=!p.n;return `<section class="v" style="background:${isSpot?'var(--pausa)':'var(--menta)'}">
 ${sbar()}
 <style>.arr{position:relative;animation:arrIn .6s var(--ease) both}.arr::after{content:"";position:absolute;inset:0;border-radius:50%;animation:arrRing 1.6s .55s ease-out 2}.arr path{stroke-dasharray:1;stroke-dashoffset:1;animation:arrCk .5s .4s var(--ease) forwards}.arrhd>h1,.arrhd>p{animation:arrUp .6s var(--ease) both}.arrhd>h1{animation-delay:.45s}.arrhd>p{animation-delay:.58s}.arrsh{animation:arrSh .7s .5s var(--ease) both}@keyframes arrIn{from{opacity:0;transform:scale(.6)}70%{transform:scale(1.06)}to{opacity:1;transform:none}}@keyframes arrRing{from{box-shadow:0 0 0 0 #263C3A40}to{box-shadow:0 0 0 26px #263C3A00}}@keyframes arrCk{to{stroke-dashoffset:0}}@keyframes arrUp{from{opacity:0;transform:translateY(10px)}}@keyframes arrSh{from{opacity:0;transform:translateY(40px)}}</style>
 <div class="arrhd" style="position:relative;display:grid;justify-items:center;text-align:center;gap:14px;padding:64px 32px 0">
  <span class="arrow arr" style="width:88px;height:88px;background:var(--pet);color:var(--menta);box-shadow:none;margin-bottom:10px">${ic('check','ic',2.4).replace('class="ic"','class="ic" style="width:44px;height:44px"').replace('<path','<path pathLength="1"')}</span>
  <h1 class="t1" style="color:var(--pet)">${isSpot?'Llegaste a '+esc(p.name):'Llegaste al Pabellón '+p.n}</h1>
  <p style="margin:0;color:#2c4a46;max-width:290px;font-size:calc(16px*var(--fs));line-height:1.5;text-wrap:pretty">${isSpot?'Te avisamos cuando falten '+st.notifyAt+' números para que vuelvas al Pabellón 13.':p.n==='13'?'Odontología está en planta baja. Presentate en el Box 4 cuando te llamen.':esc(p.name)+'. '+esc(p.serv)+'.'}</p></div>
 <div class="sheet arrsh" style="bottom:88px;padding:18px 20px 18px;display:grid;gap:10px">
  <div class="card row" style="justify-content:space-between"><div><div class="note">Te llaman en</div><div class="big" data-eta style="font-size:44px">${etaMin()}<span style="font-size:20px;margin-left:5px">min</span></div></div><div style="text-align:right"><div class="note">Tu número</div><div class="t2" style="font-size:22px;font-weight:400">C-0${st.turn.mine}</div><div class="note">llaman al <span data-now>C-0${st.turn.now}</span></div></div></div>
  ${isSpot?`<button class="btn pri" data-go="turn">Ver mi turno</button><button class="btn sec" data-go="home">Ir al inicio</button>`:`<p class="note" style="margin:0 4px">Te sobra tiempo: podés esperar al aire libre, a pocos pasos.</p><button class="btn pri" data-go="wait">${pict('Espera','pic','#B9E0C1')}Esperar afuera</button><button class="btn sec" data-go="turn">Ver mi turno</button>`}
 </div>${tabbar('home')}</section>`};

const natTxt=()=>`Cuando falten ${st.notifyAt} ${st.notifyAt===1?'número':'números'}`;
const atClock=()=>{const d=new Date(Date.now()+etaMin()*60000);return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')};
V.turn=()=>{const n=st.turn;return `<section class="v">${sbar()}
 <div class="hdr"><button class="iconbtn ghost" data-back aria-label="Volver">${ic('back')}</button><h2>Mi turno</h2></div>
 <div class="scroll"><div class="pad" style="display:grid;gap:12px">
  <div class="calado" style="border-radius:24px;padding:22px;color:#fff;display:grid;gap:18px">
   <div class="row" style="justify-content:space-between;align-items:flex-start"><div><div style="font-size:13px;color:#C6D3D0;font-weight:500">Tu número</div><div style="font-weight:300;font-size:calc(64px*var(--fs));line-height:1;letter-spacing:-.03em;margin-top:6px">C-0${n.mine}</div></div>${badge(P13,'lg inv')}</div>
   <div><div class="row" style="justify-content:space-between;font-size:13px;color:#C6D3D0"><span>Llamando ahora</span><span><span data-left>${left()}</span> antes que vos</span></div>
    <div id="queue" style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:10px">${Array.from({length:7},(_,i)=>{const k=41+i;const c=k<n.now?'#ffffff22':k===n.now?'var(--menta)':k===n.mine?'var(--pausa)':'#ffffff10';return `<div style="height:40px;border-radius:10px;background:${c};display:grid;place-items:center;font-size:12.5px;font-weight:500;color:${k===n.now||k===n.mine?'var(--pet)':'#C6D3D0'}">${k}</div>`}).join('')}</div></div>
   <div class="row" style="justify-content:space-between"><div><div style="font-size:13px;color:#C6D3D0">Te llaman en</div><div style="font-weight:300;font-size:30px" data-eta>${etaMin()} min</div><div style="font-size:13px;color:#C6D3D0;margin-top:2px">Cerca de las <span data-clock>${atClock()}</span></div></div><div style="text-align:right;font-size:13px;color:#C6D3D0">Odontología · Box 4<br>Pabellón 13</div></div>
  </div>
  <div class="card" style="padding:16px;display:grid;gap:12px">
   <b style="font-weight:600">Cuando te llamen</b>
   <div class="row" style="gap:12px;align-items:flex-start">${badge(P13)}<span class="tx" style="display:grid;gap:2px"><span>Box 4, planta baja del Pabellón 13</span><small style="color:var(--ink2)">Entrá por la puerta principal y seguí los carteles de Odontología</small></span></div>
   <div class="row" style="gap:12px;align-items:flex-start"><span class="arrow" style="width:40px;height:40px;background:var(--menta)">${ic('walk')}</span><span class="tx" style="display:grid;gap:2px"><span>${mins(plen(path(st.arrivedAt||TOT[st.from],P13.p)))} min caminando hasta el Box 4</span><small style="color:var(--ink2)">Desde ${st.arrivedAt?'donde estás esperando':'el Tótem '+st.from}</small></span></div>
   <div class="row" style="gap:12px;align-items:flex-start"><span class="arrow" style="width:40px;height:40px;background:var(--hueso)">${pict('Información','pic')}</span><span class="tx" style="display:grid;gap:2px"><span>Tené a mano tu DNI</span><small style="color:var(--ink2)">Te lo piden en el box antes de atenderte</small></span></div>
  </div>
  <div class="list">
   <div class="li"><span class="arrow" style="width:40px;height:40px;background:var(--pausa)">${ic('bell')}</span><span class="tx"><b>Aviso previo</b><small id="natx">${natTxt()}</small></span>
    <div class="row" style="gap:6px"><button class="iconbtn" style="width:36px;height:36px;background:var(--hueso)" data-act="nless" aria-label="Menos">${ic('minus')}</button><b style="width:18px;text-align:center;font-variant-numeric:tabular-nums" id="nat">${st.notifyAt}</b><button class="iconbtn" style="width:36px;height:36px;background:var(--hueso)" data-act="nmore" aria-label="Más">${ic('plus')}</button></div></div>
   <div class="li"><span class="arrow" style="width:40px;height:40px;background:var(--hueso)">${ic('vibrate')}</span><span class="tx"><b>Vibración y sonido</b><small>También con el teléfono bloqueado</small></span><button class="toggle" role="switch" aria-checked="${st.sound}" data-tg="sound" aria-label="Vibración y sonido"></button></div>
  </div>
  <button class="li card" data-go="wait" style="padding:14px 16px"><span class="arrow" style="width:40px;height:40px;background:var(--pausa)">${pict('Espera','pic')}</span><span class="tx"><b>Esperar afuera</b><small>Puntos INTRA a menos de 3 min del Pabellón 13</small></span>${ic('chev','ic chev')}</button>
  <button class="btn sec" data-go="route" data-dest="13">${ic('route')}Cómo llego al Box 4</button>
 </div></div>${tabbar('home')}</section>`};

V.wait=()=>{const from=st.arrivedAt||P13.p;const list=SPOTS.map(s=>({...s,m:plen(path(from,s.p))})).sort((a,b)=>a.m-b.m);return `<section class="v">
 <div class="map" id="wmap"></div>
 <div style="position:relative;z-index:5;background:linear-gradient(rgba(243,243,243,.92) 40%,rgba(243,243,243,0));margin-bottom:-14px;padding-bottom:14px">${sbar()}</div>
 <div class="row" style="position:relative;z-index:5;padding:2px 14px"><button class="iconbtn" style="box-shadow:var(--e2)" data-back aria-label="Volver">${ic('back')}</button></div>
 <div class="ds sheet" style="bottom:88px;top:46px"><div class="hd"><div class="grab"></div>
   <div><h1 class="t1" style="font-size:calc(26px*var(--fs))">Esperar afuera</h1><p class="note" style="margin:4px 0 0">Puntos de espera INTRA cerca de tu pabellón. El turno se actualiza solo.</p></div></div>
  <div class="bd">
   <div class="row" style="background:var(--pausa);border-radius:14px;padding:10px 14px;font-size:13.5px;font-weight:500;color:var(--pet)">${ic('bell')}<span>Faltan <span data-left>${left()}</span> números · te avisamos cuando falten ${st.notifyAt}</span></div>
   ${list.map(s=>`<button class="card" data-spot="${s.id}" style="padding:0;overflow:hidden;text-align:left;display:grid;grid-template-columns:104px 1fr">
     <div style="background:url(a/${s.photo}.jpg) center/cover;min-height:112px"></div>
     <div style="padding:12px 14px;display:grid;gap:6px;align-content:start"><div class="row" style="justify-content:space-between"><b style="font-weight:500">${esc(s.name)}</b><small style="white-space:nowrap;color:var(--pet);font-weight:500">${mins(s.m)} min</small></div>
     <small class="note">${esc(s.place)} · ${Math.round(s.m/10)*10} m</small>
     <div class="row" style="gap:6px;flex-wrap:wrap">${s.tags.map(t=>`<span class="row" style="gap:4px;font-size:12px;color:var(--ink2);background:var(--hueso);border-radius:999px;padding:3px 9px 3px 5px">${pict(t==='Bancos'?'Espera':t==='Sombra'?'Espacio verde':t==='Cesto'?'Información':t,'pic').replace('class="pic"','class="pic" style="width:16px;height:16px"')}${t}</span>`).join('')}</div></div></button>`).join('')}
  </div></div>${tabbar('home')}</section>`};

V.called=()=>`<section class="v" style="background:var(--pausa)">
 <div style="position:absolute;inset:0;background-image:radial-gradient(circle,#263C3A18 1.6px,transparent 2px);background-size:13px 13px"></div>${sbar()}
 <div class="hdr" style="position:relative"><button class="iconbtn" data-go="home" aria-label="Cerrar e ir al inicio">${ic('close')}</button></div>
 <div style="position:relative;display:grid;justify-items:center;text-align:center;gap:10px;padding:30px 24px 0">
  <span class="arrow ring" style="width:92px;height:92px;background:var(--pet);color:var(--pausa)">${ic('bell','ic',2).replace('class="ic"','class="ic" style="width:42px;height:42px"')}</span>
  <style>.ring{animation:rg 1.2s ease-in-out infinite}@keyframes rg{0%,100%{box-shadow:0 0 0 0 #263C3A40}50%{box-shadow:0 0 0 18px #263C3A00}}</style>
  <div class="lab" style="color:var(--pet);margin-top:10px">Es tu turno</div>
  <div style="font-weight:300;font-size:calc(80px*var(--fs));line-height:.95;letter-spacing:-.04em;color:var(--pet)">C-0${st.turn.mine}</div>
  <p style="margin:6px 0 0;color:#3d4f2a;font-size:16px">Presentate en el Box 4 del Pabellón 13.</p></div>
 <div class="sheet" style="padding:20px 20px 34px;display:grid;gap:12px">
  <div class="card row">${badge(P13)}<div style="flex:1"><div class="t2">${mins(plen(st.backRoute||ROUTE.slice(-3)))} min · ${Math.round(plen(st.backRoute||ROUTE.slice(-3))/10)*10} m</div><div class="note">Desde ${esc(st.spot?st.spot.name:'tu ubicación')} hasta el Box 4</div></div></div>
  <button class="btn pri" data-act="goback">${ic('route')}Llevame al Box 4</button>
  <button class="btn sec" data-go="turn">Ya estoy llegando</button>
  <p class="note" style="text-align:center;margin:0">¿Vas a demorar? Avisá en informes del Pabellón 13.</p></div></section>`;

V.pabs=()=>`<section class="v">${sbar()}
 <div class="pad" style="padding-top:8px;padding-bottom:12px"><h1 class="t1">Pabellones</h1><p class="note" style="margin:6px 0 14px">Cada pabellón se identifica con su número, el mismo que vas a ver en los tótems y en los carteles.</p>
 <div class="seg" style="box-shadow:none;background:var(--light)"><button aria-pressed="${!st.pabMap}" data-act="plist">Lista</button><button aria-pressed="${!!st.pabMap}" data-act="pmap">Mapa</button></div></div>
 ${st.pabMap?`<div style="flex:1;min-height:0;display:flex;flex-direction:column;padding:0 20px 100px"><div style="position:relative;flex:1;min-height:0;border-radius:24px;overflow:hidden;box-shadow:var(--hair),var(--e2)"><div class="map" id="pmapv" style="background:#3A3E3D"></div></div><p class="note" style="margin:10px 4px 0;text-align:center">Tocá un número para ver el pabellón. Podés mover y acercar el mapa.</p></div>`:`<div class="scroll"><div class="pad"><div class="list">${PABS.map(p=>`<button class="li" data-pab="${p.n}">${badge(p)}<span class="tx"><b>${esc(p.name)}</b><small>${esc(p.serv)}</small></span>${ic('chev','ic chev')}</button>`).join('')}</div>
 <p class="note" style="margin:14px 4px">Fuente: relevamiento del predio, bitácora INTRA.</p></div></div>`}
 ${tabbar('pabs')}</section>`;

V.pab=()=>{const p=st.pab;const m=plen(path(TOT[st.from],p.p));return `<section class="v">
 <div class="map" id="pdmap"></div>
 <div style="position:relative;z-index:5;background:linear-gradient(rgba(243,243,243,.92) 40%,rgba(243,243,243,0));margin-bottom:-14px;padding-bottom:14px">${sbar()}</div>
 <div class="row" style="position:relative;z-index:5;padding:2px 14px"><button class="iconbtn" style="box-shadow:var(--e2)" data-back aria-label="Volver">${ic('back')}</button></div>
 <div class="ds sheet" style="bottom:88px;top:46px"><div class="hd"><div class="grab"></div>
  <div class="row" style="align-items:flex-start">${badge(p,'lg')}<div style="flex:1"><div class="lab">Pabellón ${p.n}</div><h1 class="t1" style="font-size:calc(26px*var(--fs))">${esc(p.name)}</h1></div></div></div>
 <div class="bd">
  <div class="list">${p.serv.split(' · ').map(s=>`<div class="li" style="min-height:52px"><span style="width:30px;height:30px;display:grid;place-items:center;flex:none" aria-hidden="true"><span style="width:8px;height:8px;border-radius:50%;background:var(--pet)"></span></span><span class="tx"><b style="font-weight:400">${esc(s)}</b></span></div>`).join('')}</div>
  <div class="row" style="background:#fff;border-radius:16px;padding:12px 16px;justify-content:space-between"><div><div class="t2">${mins(m)} min</div><div class="note">desde el tótem ${st.from}</div></div><div><div class="t2">${Math.round(m/10)*10} m</div><div class="note">sin desniveles</div></div></div>
  <button class="btn pri" data-go="route" data-dest="${p.n}">${ic('route')}Cómo llego</button>
 </div></div>${tabbar('pabs')}</section>`};

V.info=()=>`<section class="v">${sbar()}
 <div class="scroll"><div class="pad" style="display:grid;gap:14px;padding-top:8px">
  <h1 class="t1">Info del hospital</h1>
  <div class="list">${SERV.map(s=>`<button class="li" data-serv="${s.k}">${`<span class="arrow" style="width:44px;height:44px;background:var(--hueso)">${pict(s.p,'pic')}</span>`}<span class="tx"><b>${s.label||s.k}</b><small>${esc(s.where)}</small></span>${s.to?ic('chev','ic chev'):''}</button>`).join('')}</div>
  <button class="card calado row" data-go="scan" style="color:#fff;text-align:left;padding:18px"><span class="arrow" style="background:var(--menta)">${ic('qr')}</span><span style="flex:1;display:grid;gap:2px"><b style="font-weight:500">¿No sabés dónde estás?</b><small style="color:#C6D3D0">Escaneá el QR de cualquier tótem INTRA y te ubicamos en el mapa.</small></span></button>
  <button class="li card" data-go="access" style="padding:14px 16px"><span class="arrow" style="width:44px;height:44px;background:var(--agua)">${pict('Accesible','pic')}</span><span class="tx"><b>Accesibilidad</b><small>Texto grande, alto contraste, indicaciones por voz</small></span>${ic('chev','ic chev')}</button>
  <div class="row" style="gap:10px;padding:8px 4px;color:var(--ink2)">${logoSvg('#263C3A','#B9E0C1','ic')}<span class="note">INTRA · Sistema exterior intrahospitalario · Hospital Rivadavia</span></div>
 </div></div>${tabbar('info')}</section>`;

V.access=()=>`<section class="v">${sbar()}
 <div class="hdr"><button class="iconbtn ghost" data-back aria-label="Volver">${ic('back')}</button><h2>Accesibilidad</h2></div>
 <div class="scroll"><div class="pad" style="display:grid;gap:14px">
  <div class="card" style="display:grid;gap:12px"><div class="row" style="justify-content:space-between"><b style="font-weight:500">Tamaño del texto</b><span class="note" id="fsv">${Math.round(st.fs*100)}%</span></div>
   <div class="row"><span style="font-size:13px">A</span><input type="range" id="fs" min="0.9" max="1.3" step="0.05" value="${st.fs}" style="flex:1;accent-color:var(--pet)" aria-label="Tamaño del texto"><span style="font-size:22px">A</span></div></div>
  <div class="list">
   ${[['contrast','contrast','Alto contraste','Bordes y textos más marcados'],['voice','volume','Indicaciones por voz','Te dice cada giro en voz alta'],['sound','vibrate','Vibrar en cada giro','Y al llegar a destino']].map(([k,i,a,b])=>`<div class="li"><span class="arrow" style="width:40px;height:40px;background:var(--hueso)">${ic(i)}</span><span class="tx"><b>${a}</b><small>${b}</small></span><button class="toggle" role="switch" aria-checked="${!!st[k]}" data-tg="${k}" aria-label="${a}"></button></div>`).join('')}
  </div>
  <div class="card row" style="align-items:flex-start"><span class="arrow" style="width:40px;height:40px;background:var(--agua);flex:none">${pict('Rampa','pic')}</span><div><b style="font-weight:500">Rutas sin desniveles</b><p class="note" style="margin:4px 0 0">El recorrido INTRA es un solado continuo, sin escalones entre pabellones. Todas las rutas de la app lo usan.</p></div></div>
 </div></div>${tabbar('info')}</section>`;

/* ---------- router ---------- */
const order=['splash','welcome','scan','home','search','route','nav','arrived','turn','wait','called','pabs','pab','info','access'];
const FLOW=[['welcome','Bienvenida'],['scan','Escanear el tótem'],['hosp','Elegir hospital'],['home','Inicio'],['search','Buscar destino'],['route','Ruta'],['nav','Navegación 3D'],['arrived','Llegaste'],['turn','Mi turno'],['wait','Esperar afuera'],['called','Es tu turno'],['pabs','Pabellones'],['info','Info'],['access','Accesibilidad'],['profile','Perfil']];
const flowEl=document.getElementById('flow');
flowEl.innerHTML=FLOW.map(([v,l],i)=>`<li><button data-jump="${v}"><i>${i+1}</i>${l}</button></li>`).join('');
let cur=null,timer=null,walkRAF=null;
function setDest(d){if(typeof d==='string')d=PABS.find(p=>p.n===d)||P13;st.dest=d;st.route=path(TOT[st.from],d.p);st.routeIsMain=(d===P13&&st.from==='12')}
setDest(P13);
function go(v,{back=false,push=true,intro=false}={}){
  stopCam();
  if(walkRAF){cancelAnimationFrame(walkRAF);walkRAF=null;st.walking=false}
  if(push&&cur&&cur!==v&&!back)st.hist.push(cur);
  const olds=[...app.querySelectorAll('.v')];
  const w=document.createElement('div');w.innerHTML=V[v]();const el=w.firstElementChild;app.append(el);
  if(back)el.classList.add('back');
  if(intro){el.classList.add('intro');for(const o of app.querySelectorAll('.v'))if(o!==el)o.classList.add('outro')}
  requestAnimationFrame(()=>{el.classList.add('on');el.classList.remove('back')});
  for(const o of olds){if(!intro)o.classList.add(back?'leaving-b':'leaving');o.classList.remove('on');o.style.pointerEvents='none';clearTimeout(o._rm);o._rm=setTimeout(()=>o.remove(),intro?1300:400)}
  cur=v;mount(v,el);
  for(const b of flowEl.querySelectorAll('button'))b.setAttribute('aria-current',b.dataset.jump===v||(v==='pab'&&b.dataset.jump==='pabs'));
  app.classList.toggle('hc',st.contrast);
}
function back(){const v=st.hist.pop();if(v)go(v,{back:true,push:false})}
let maps={};
function mount(v,el){
  clearTimeout(timer);
  if(v==='splash')timer=setTimeout(()=>go('welcome',{push:false,intro:true}),3700);
  if(v==='scan'){startCam(el);const b=el.querySelector('#simScan');if(b)b.onclick=()=>handleCode(el,'https://intra.ar/t/rivadavia/12')}
  if(v==='hosp'){renderHosp('');const q=el.querySelector('#hq');q.addEventListener('input',()=>renderHosp(q.value))}
  if(v==='home'){const m=mapView(el.querySelector('#hmap'),{you:TOT[st.from],zoom:.5,center:TOT[st.from],pabs:'dest'});maps.home=m;maps.homeSheet=homeSheet(el,m)}
  if(v==='search'){renderSearch('');const q=el.querySelector('#q');q.addEventListener('input',()=>renderSearch(q.value))}
  if(v==='route'){const m=mapView(el.querySelector('#rmap'),{route:st.route,you:TOT[st.from],zoom:.5,center:st.route[0],pabs:'dest'});maps.route=m;
    let drawn=false;makeSheet(el,{frac:0,onSnap:vis=>{m.fit(st.route,34,0,176,vis);if(!drawn){drawn=true;setTimeout(()=>m.drawIn(),350)}}});
    if(window.VIEWS&&VIEWS.ov)draw3d(el.querySelector('#r3dsvg'),VIEWS.ov.m,st.route,null,TOT[st.from]);
    show3d(el,st.map3d)}
  if(v==='nav')startNav(el);
  if(v==='wait'){const m=mapView(el.querySelector('#wmap'),{spots:true,zoom:.5,pabs:'dest',tot:false});makeSheet(el,{frac:.52,onSnap:vis=>m.fit([...SPOTS.map(s=>s.p),P13.p],40,0,104,vis)})}
  if(v==='pabs'&&st.pabMap){const m=mapView(el.querySelector('#pmapv'),{pabs:'all',tot:false,you:TOT[st.from],compact:true});setTimeout(()=>m.fit(PABS.map(p=>p.p),22),60)}
  if(v==='pab'){const m=mapView(el.querySelector('#pdmap'),{pabs:'none',tot:false});const d=document.createElement('div');m.el.querySelector('.pins').append(d);const[x,y]=M(st.pab.p);d.className='pin';d.style.left=x+'px';d.style.top=y+'px';d.innerHTML=`<div class="ppin">${badge(st.pab)}<span>${esc(st.pab.name)}</span></div>`;makeSheet(el,{frac:.5,onSnap:vis=>m.centerAt(st.pab.p,.45,(104+vis)/2)})}
  if(v==='access'){const r=el.querySelector('#fs');r.addEventListener('input',()=>{st.fs=+r.value;app.style.setProperty('--fs',st.fs);el.querySelector('#fsv').textContent=Math.round(st.fs*100)+'%'})}
}
function show3d(el,on){const r=el.querySelector('#r3d');if(!r)return;r.style.display=on?'block':'none';for(const b of el.querySelectorAll('[data-act="2d"],[data-act="3d"]'))b.setAttribute('aria-pressed',(b.dataset.act==='3d')===on)}


/* ---------- cámara y lectura de QR ---------- */
let camStream=null,camLoop=null,detector=null,jsqrP=null;
function stopCam(){if(camLoop){clearTimeout(camLoop);camLoop=null}if(camStream){camStream.getTracks().forEach(t=>t.stop());camStream=null}}
const loadJsQR=()=>jsqrP||(jsqrP=new Promise(r=>{if(window.jsQR)return r(window.jsQR);const sc=document.createElement('script');sc.src='https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';sc.onload=()=>r(window.jsQR||null);sc.onerror=()=>r(null);document.head.append(sc)}));
async function decodeFrom(src,w,h){
  try{if('BarcodeDetector' in window){detector=detector||new BarcodeDetector({formats:['qr_code']});const r=await detector.detect(src);if(r[0])return r[0].rawValue}}catch(e){}
  const J=await loadJsQR();if(!J)return null;const c=new OffscreenCanvas(w,h);const x=c.getContext('2d');x.drawImage(src,0,0,w,h);const d=x.getImageData(0,0,w,h);const r=J(d.data,w,h);return r?r.data:null}
function handleCode(el,txt){
  const m=/intra\.ar\/t\/([a-z]+)\/(\d+)/i.exec(txt||'');
  const tip=el.querySelector('#camtip');
  if(!m){tip.textContent='Ese código no es de un tótem INTRA. Probá con el QR que está en el tótem.';return false}
  const n=m[2].padStart(2,'0');if(m[1]!=='rivadavia'||!TOT[n]){tip.textContent='Este tótem no está en el Hospital Rivadavia.';return false}
  stopCam();st.from=n;tip.textContent='Listo: te ubicamos en el mapa.';el.querySelector('.vf').classList.add('ok');el.querySelector('#camalt').style.visibility='hidden';
  el.querySelector('#dett').textContent=n==='12'?'Tótem 12 · Ingreso Av. Las Heras':`Tótem ${n} · Hospital Rivadavia`;
  el.querySelector('.det').classList.add('on');buzz([30,40,30]);return true}
async function startCam(el){
  const tip=el.querySelector('#camtip'),v=el.querySelector('#camv'),alt=el.querySelector('#camalt');
  el.querySelector('#camfile').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;tip.textContent='Leyendo el código…';
    try{const bm=await createImageBitmap(f);const s=Math.min(1,1200/Math.max(bm.width,bm.height));const code=await decodeFrom(bm,Math.round(bm.width*s),Math.round(bm.height*s));if(!code){tip.textContent='No encontramos un código QR en la foto. Probá de nuevo, más cerca del tótem.';return}handleCode(el,code)}catch(err){tip.textContent='No pudimos leer la foto.'}});
  try{
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('sin cámara');
    camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    if(cur!=='scan'){stopCam();return}
    v.srcObject=camStream;v.style.display='block';
    const tick=async()=>{if(!camStream)return;if(v.readyState>=2){const w=480,h=Math.round(480*v.videoHeight/v.videoWidth)||640;const code=await decodeFrom(v,w,h);if(code&&handleCode(el,code))return}camLoop=setTimeout(tick,280)};tick();
  }catch(e){
    /* sin cámara en vivo: la pantalla queda en negro con el visor, como cuando la cámara recién abre */
  }
}

/* ---------- navegación ---------- */
let navState=null;
function startNav(el){
  const r=st.route,total=plen(r),main=st.routeIsMain;
  const cum=[0];for(let i=1;i<r.length;i++)cum.push(cum[i-1]+dist(r[i-1],r[i]));
  let steps;
  if(main)steps=STEPS.map((s,i)=>({...s,end:cum[s.to]}));
  else{steps=[];for(let i=1;i<r.length-1;i++){const a=r[i-1],b=r[i],c=r[i+1];const t1=Math.atan2(b[1]-a[1],b[0]-a[0]),t2=Math.atan2(c[1]-b[1],c[0]-b[0]);let d=((t2-t1+Math.PI*3)%(Math.PI*2))-Math.PI;if(Math.abs(d)>.6&&cum[i]-(steps.length?steps[steps.length-1].end:0)>12)steps.push({end:cum[i],dir:d>0?'right':'left',t:d>0?'Doblá a la derecha':'Doblá a la izquierda',s:'Seguí la línea menta del solado.'})}
    steps.push({end:total,dir:'up',t:st.dest.n?'Llegás al Pabellón '+st.dest.n:'Llegás a '+st.dest.name,s:'Tu destino queda adelante.'})}
  const nm=main?null:mapView(el.querySelector('#nmap'),{route:r,you:r[0],zoom:.9,center:r[0]});
  const mm=main?mapView(el.querySelector('#mmap'),{route:r,you:r[0],zoom:.16,center:r[0],tot:false,pabs:'none'}):null;
  if(mm)setTimeout(()=>mm.fit(r,8),80);
  navState={s:0,total,steps,cum,r,el,nm,mm,main,lastStep:-1};
  renderNav();
}
function renderNav(){
  const n=navState;if(!n)return;const{el,total,steps,r}=n;const s=Math.min(n.s,total);
  const k=steps.findIndex(x=>s<x.end-0.01);const si=k<0?steps.length-1:k;const step=steps[si];
  const toTurn=Math.max(0,step.end-s);
  el.querySelector('#idist').textContent=k<0?'Llegaste':Math.round(toTurn/5)*5+' m';
  el.querySelector('#it').textContent=step.t;el.querySelector('#is').textContent=step.s;
  el.querySelector('#iarrow').innerHTML=ic(k<0?'check':step.dir==='right'?'right':step.dir==='left'?'left':'up','ic',2.2);
  const rem=total-s;el.querySelector('#nrem').textContent=k<0?'Llegaste':`${mins(rem)} min · ${Math.round(rem/5)*5} m`;
  el.querySelector('#nsub').textContent=st.dest.n?`Pabellón ${st.dest.n} · ${st.dest.n==='13'?'Odontología':st.dest.name}`:st.dest.name;
  el.querySelector('#nbar').style.width=(s/total*100)+'%';el.querySelector('#nstep').textContent=k<0?'Recorrido completo':`Paso ${si+1} de ${steps.length}`;
  const pos=along(r,s/total);
  if(n.main){
    if(si!==n.lastStep){for(const im of el.querySelectorAll('#navimgs img'))im.style.opacity=+im.dataset.i===si?1:0;n.lastStep=si;if(st.voice)say(step.t);if(st.sound)buzz(25)}
    const view=STEPS[si].view;if(window.VIEWS&&VIEWS[view]){const svg=el.querySelector('#navsvg');draw3d(svg,VIEWS[view].m,r,1,pos);
      const done=svg.querySelector('#done3');const pts=r.map(p=>proj(VIEWS[view].m,p)).filter(p=>p[2]>0);let L=0,tot=0;const cut=s;for(let i=1;i<r.length;i++){const a=proj(VIEWS[view].m,r[i-1]),b=proj(VIEWS[view].m,r[i]);const seg=Math.hypot(b[0]-a[0],b[1]-a[1]);const real=dist(r[i-1],r[i]);if(n.cum[i]<=cut)L+=seg;else if(n.cum[i-1]<cut)L+=seg*(cut-n.cum[i-1])/real;}
      done&&done.setAttribute('stroke-dasharray',`${L} 99999`)}
    n.mm&&(n.mm.moveYou(pos),n.mm.progress(s/total));
  }else{n.nm.moveYou(pos);n.nm.progress(s/total);n.nm.centerOn(pos,.95,false,60)}
  if(k<0&&!n.doneFlag){n.doneFlag=true;st.arrivedAt=st.dest.p;if(st.voice)say('Llegaste');buzz([60,60,60]);setTimeout(()=>{if(cur==='nav')go('arrived')},900)}
}
function walk(){const n=navState;if(!n)return;if(st.walking){st.walking=false;cancelAnimationFrame(walkRAF);walkRAF=null;n.el.querySelector('#wbtn').innerHTML=ic('walk')+'Caminar';return}
  st.walking=true;n.el.querySelector('#wbtn').innerHTML=ic('minus')+'Pausar';let t0=performance.now();
  const f=t=>{const dt=(t-t0)/1000;t0=t;n.s=Math.min(n.total,n.s+dt*14);renderNav();if(n.s<n.total&&st.walking)walkRAF=requestAnimationFrame(f);else{st.walking=false}};walkRAF=requestAnimationFrame(f)}
function stepJump(d){const n=navState;if(!n)return;const ends=[0,...n.steps.map(s=>s.end)];let i=ends.findIndex(e=>e>n.s+0.5);if(i<0)i=ends.length;n.s=d>0?ends[Math.min(i,ends.length-1)]:ends[Math.max(0,i-2)];if(n.s>=n.total)n.s=n.total;renderNav()}

/* ---------- turno ---------- */
function updTurn(){for(const e of $$('[data-eta]'))e.innerHTML=e.closest('.calado')&&cur==='home'?`${etaMin()}<span style="font-size:22px;letter-spacing:0;margin-left:6px">min</span>`:cur==='arrived'?`${etaMin()}<span style="font-size:20px;margin-left:5px">min</span>`:`${etaMin()} min`;
  for(const e of $$('[data-etas]'))e.textContent=etaMin()+' min';for(const e of $$('[data-clock]'))e.textContent=atClock();for(const e of $$('[data-now]'))e.textContent='C-0'+st.turn.now;for(const e of $$('[data-left]'))e.textContent=left();for(const e of $$('[data-prog]'))e.style.width=Math.round((1-left()/6)*100)+'%';
  if(cur==='turn')go('turn',{push:false});
  if(st.notify&&left()===st.notifyAt&&!st.notified){st.notified=true;toast(`Faltan ${left()} números`,`Es momento de volver al Pabellón 13. Estás a ${mins(plen(backPath()))} min.`)}
  if(left()===0&&!st.called){st.called=true;buzz([200,100,200,100,300]);st.backRoute=backPath();go('called')}}
function backPath(){const from=st.spot?st.spot.p:(st.arrivedAt||TOT[st.from]);return path(from,P13.p)}
function advance(){if(st.turn.now<st.turn.mine){st.turn.now++;updTurn()}}
const T=document.createElement('div');T.className='toast';app.append(T);
function toast(a,b){T.innerHTML=`<button class="in" data-go="turn"><span class="appic">${logoSvg('#F3F3F3','#B9E0C1','ic')}</span><span style="flex:1;display:grid;gap:1px"><span class="row" style="justify-content:space-between"><b style="font-weight:600;font-size:14px">INTRA</b><small style="color:#7d8784">ahora</small></span><b style="font-weight:500;font-size:14px">${esc(a)}</b><span style="font-size:13.5px;color:#3a4442;line-height:1.35">${esc(b)}</span></span></button>`;T.classList.add('on');buzz([80,60,80]);clearTimeout(T._t);T._t=setTimeout(()=>T.classList.remove('on'),5200)}
function buzz(p){if(!st.sound)return;try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
function say(t){try{const u=new SpeechSynthesisUtterance(t);u.lang='es-AR';speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
setInterval(()=>{if(Math.random()<.5&&cur!=='splash'&&!st.called&&left()>st.notifyAt+1)advance()},26000);

/* ---------- eventos ---------- */
app.addEventListener('click',e=>{
  const t=e.target.closest('button,[data-go]');if(!t)return;
  if(t.closest('.toast'))T.classList.remove('on');
  if(t.hasAttribute('data-back'))return back();
  if(t.dataset.from)st.from=t.dataset.from;
  if(t.dataset.dest)setDest(t.dataset.dest);
  if(t.dataset.serv){const s=SERV.find(x=>x.k===t.dataset.serv);if(s&&s.to){setDest(s.to);return go('route')}return}
  if(t.dataset.pab){st.pab=PABS.find(p=>p.n===t.dataset.pab);return go('pab')}
  if(t.dataset.spot){const s=SPOTS.find(x=>x.id===t.dataset.spot);st.spot=s;const from=st.arrivedAt||P13.p;st.dest={name:s.name,place:s.place,p:s.p};st.route=path(from,s.p);st.routeIsMain=false;return go('route')}
  if(t.dataset.tg){const k=t.dataset.tg;st[k]=!st[k];t.setAttribute('aria-checked',st[k]);if(k==='contrast')app.classList.toggle('hc',st.contrast);if(k==='voice'&&st.voice)say('Indicaciones por voz activadas');return}
  if(t.dataset.hosp){st.hosp=t.dataset.hosp;return go('home')}
  if(t.dataset.soon){const n=app.querySelector('#hsoon');if(n)n.textContent=t.dataset.soon+' todavía no tiene INTRA. Por ahora la app funciona en el Hospital Rivadavia.';return}
  const a=t.dataset.act;
  if(a==='demoscan'){const el=app.querySelector('.v.on');handleCode(el,'https://intra.ar/t/rivadavia/12');return}
  if(a==='locate'&&maps.home){const scr=app.getBoundingClientRect(),sh=app.querySelector('#hsheet'),k=scr.height/app.offsetHeight||1;const bot=sh?(sh.getBoundingClientRect().top-scr.top)/k:app.offsetHeight*.5;const cy=46+(bot-46)/2;maps.home.centerAt(TOT[st.from],.42,cy);const y=app.querySelector('#hmap .you');if(y){y.classList.remove('ping');void y.offsetWidth;y.classList.add('ping')}}
  if(a==='2d'||a==='3d'){st.map3d=a==='3d';show3d(app.querySelector('.v.on'),st.map3d)}
  if(a==='walk')walk();if(a==='stepnext')stepJump(1);if(a==='stepback')stepJump(-1);
  if(a==='nless'){st.notifyAt=Math.max(1,st.notifyAt-1);app.querySelector('#nat').textContent=st.notifyAt;app.querySelector('#natx').textContent=natTxt()}
  if(a==='nmore'){st.notifyAt=Math.min(10,st.notifyAt+1);app.querySelector('#nat').textContent=st.notifyAt;app.querySelector('#natx').textContent=natTxt()}
  if(a==='plist'||a==='pmap'){st.pabMap=a==='pmap';go('pabs',{push:false})}
  if(a==='goback'){st.dest=P13;st.route=st.backRoute;st.routeIsMain=false;return go('nav')}
  if(t.dataset.go){if(t.dataset.go===cur)return;go(t.dataset.go)}
});
flowEl.addEventListener('click',e=>{const b=e.target.closest('[data-jump]');if(!b)return;const v=b.dataset.jump;
  if(['route','nav'].includes(v))setDest(P13);if(v==='arrived'){st.dest=P13;st.arrivedAt=P13.p}
  if(v==='called'){st.turn.now=st.turn.mine;st.called=true;st.backRoute=backPath()}
  if(v==='pab'){st.pab=P13}
  go(v)});
document.getElementById('dAdv').onclick=advance;
const dS=document.getElementById('dScan');if(dS)dS.onclick=()=>{if(cur!=='scan')go('scan');setTimeout(()=>handleCode(app.querySelector('.v.on'),'https://intra.ar/t/rivadavia/12'),cur==='scan'?50:700)};
document.getElementById('dCall').onclick=()=>{st.turn.now=st.turn.mine-1;advance()};
document.getElementById('dWalk').onclick=()=>{if(cur!=='nav'){setDest(P13);go('nav')}setTimeout(()=>{if(!st.walking)walk()},400)};
document.getElementById('dReset').onclick=()=>{Object.assign(st,{hist:[],turn:{mine:47,now:41},notified:false,called:false,spot:null,arrivedAt:null,from:'12'});setDest(P13);go('splash',{push:false})};
addEventListener('keydown',e=>{if(e.key==='Escape')back()});
go('splash',{push:false});
}

/* modo uso (link para compartir): teléfono solo, ajustado a la ventana */
(()=>{if(!document.body.classList.contains('play'))return;const ph=document.querySelector('.phone');
const fit=()=>{if(innerWidth<=600){ph.style.transform='';return}const k=Math.min((innerHeight-32)/866,(innerWidth-32)/412,1);ph.style.transform=`scale(${k})`};
addEventListener('resize',fit);fit()})();
