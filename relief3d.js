// Relief 3D d'un pays pour l'écran de voyage (Irlande, Japon…) : terrain en relief low-poly,
// routes, épingles dont les étiquettes ne se chevauchent jamais, filtre par jour ou par itinéraire,
// voiture qui suit la route, petit décor (moutons, châteaux, pubs, torii…) et météo animée.
// window.Relief3D(conteneur, {D, DIR, dem, jours, pick(id), etat()}) -> {maj(), vise(id), el} ou null sans WebGL.
(()=>{
const CSS=`
.r3{position:absolute;inset:0;overflow:hidden;background:#cfe6ee;font-family:Inter,system-ui,sans-serif}
.r3 canvas{display:block;width:100%;height:100%;cursor:grab}
.r3lab{position:absolute;inset:0;pointer-events:none}
.r3p{position:absolute;left:0;top:0;display:none;align-items:center;gap:6px;max-width:220px;padding:3px 10px 3px 3px;border:0;border-radius:999px;background:#fff;box-shadow:0 2px 8px #0002;font:600 12.5px Inter,system-ui,sans-serif;color:#12323c;cursor:pointer;pointer-events:auto;white-space:nowrap;border-left:4px solid var(--c)}
.r3p.on{display:flex}.r3p i{flex:none;width:24px;height:24px;border-radius:50%;background:#ddd center/cover}
.r3p b{overflow:hidden;text-overflow:ellipsis}.r3p.sel{background:#d3222a;color:#fff;z-index:2}
.r3v{position:absolute;left:0;top:0;font:700 11px Inter,system-ui,sans-serif;letter-spacing:.14em;color:#12323c99;pointer-events:none;width:80px;text-align:center}
.r3ui{position:absolute;inset:0;pointer-events:none}
.r3ui button{pointer-events:auto;cursor:pointer;font:600 13px Inter,system-ui,sans-serif;color:#12323c}
.r3j{position:absolute;left:50%;bottom:58px;transform:translateX(-50%);display:flex;gap:6px;flex-wrap:wrap;justify-content:center;width:calc(100% - 140px)}
.r3j button{border:0;border-radius:999px;background:#fffaf0;padding:8px 13px;box-shadow:0 2px 8px #0002;border-bottom:3px solid var(--c,#12323c)}
.r3j button[aria-pressed="true"]{background:#12323c;color:#fff}
.r3b{position:absolute;left:50%;bottom:104px;transform:translateX(-50%);display:flex;gap:8px;align-items:center;white-space:nowrap}
.r3b [data-a="jouer"]{border:0;border-radius:999px;background:#d3222a;color:#fff!important;padding:9px 16px;box-shadow:0 2px 10px #0003}
.r3n{font:600 13px Inter,system-ui,sans-serif;color:#12323c;background:#fffaf0cc;border-radius:999px;padding:4px 10px}.r3n:empty{display:none}
.r3m{position:absolute;right:16px;top:84px;display:flex;flex-direction:column;align-items:flex-end;gap:6px;max-width:260px}
.r3m button{border:0;border-radius:999px;background:#fffaf0;padding:8px 13px;box-shadow:0 2px 8px #0002}
.r3m button[aria-pressed="true"]{background:#12323c;color:#fff}
.r3m p{margin:0;background:#fffaf0e6;border-radius:12px;padding:7px 10px;font:500 12.5px/1.35 Inter,system-ui,sans-serif;color:#12323c;box-shadow:0 2px 8px #0001;text-align:right}.r3m p:empty{display:none}
.r3z{position:absolute;right:16px;bottom:58px;display:flex;flex-direction:column;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px #0002}
.r3z button{border:0;background:#fff;width:42px;height:40px;font-size:20px}
.r3h{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);margin:0;background:#12323ccc;color:#fff;border-radius:999px;padding:7px 14px;font:500 12px Inter,system-ui,sans-serif;white-space:nowrap;pointer-events:none}
@media(max-width:700px){.r3j{bottom:54px;width:calc(100% - 70px)}.r3j button{padding:6px 10px;font-size:12px}.r3h{display:none}.r3b{bottom:130px}.r3m{top:auto;bottom:180px}}
#jp.r3on .zm,#jp.r3on .aide{display:none}
#jp.r3on:not([hidden]){animation:r3in .7s ease}@keyframes r3in{from{opacity:0;transform:scale(1.04)}to{opacity:1;transform:none}}`;
window.r3Nuages=()=>{let d=document.getElementById('r3tr');if(!d){d=document.createElement('div');d.id='r3tr';d.innerHTML=Array.from({length:9},(_,i)=>`<i style="left:${[8,30,55,78,18,66,42,88,2][i]}%;top:${[20,8,25,12,62,58,45,70,80][i]}%;--s:${[1,1.4,.9,1.2,1.3,1,1.6,.8,1.1][i]};--d:${i*35}ms"></i>`).join('');document.body.append(d);
  const st=document.createElement('style');st.textContent=`#r3tr{position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden;opacity:0}#r3tr.go{animation:r3f 1.3s ease forwards}#r3tr i{position:absolute;width:34vmax;height:21vmax;margin:-10.5vmax 0 0 -17vmax;border-radius:50%;background:radial-gradient(closest-side,#fff 0,#fff 42%,#eef5f8 58%,#eef5f800 74%);filter:drop-shadow(0 1.2vmax 1.5vmax #8fb8c855);transform:scale(calc(var(--s)*.4))}#r3tr.go i{animation:r3n 1.3s cubic-bezier(.3,.6,.4,1) var(--d) forwards}@keyframes r3f{0%{opacity:0}30%{opacity:.95}60%{opacity:.95}100%{opacity:0}}@keyframes r3n{0%{transform:scale(calc(var(--s)*.4))}100%{transform:scale(calc(var(--s)*2.6))}}`;document.head.append(st)}
  d.classList.remove('go');void d.offsetWidth;d.classList.add('go')};
window.Relief3D=(box,o)=>{
 const T=window.THREE;if(!T||!o.dem)return null;
 let R;try{R=new T.WebGLRenderer({antialias:true,alpha:false})}catch(e){return null}
 if(!document.getElementById('r3-css')){const st=document.createElement('style');st.id='r3-css';st.textContent=CSS;document.head.append(st)}
 const D=o.D,DEM=o.dem,DIR=o.DIR||'';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 // ---------- projection : 1 unité = 10 km
 const LC=(DEM.L0+DEM.L1)/2,AC=(DEM.A0+DEM.A1)/2,KX=Math.cos(AC*Math.PI/180)*11.1,KZ=11.1,EX=D.reliefEx||7;
 const X=lon=>(lon-LC)*KX,Zc=lat=>-(lat-AC)*KZ;
 const H=(lon,lat)=>{const fx=(lon-DEM.L0)/(DEM.L1-DEM.L0)*(DEM.W-1),fy=(DEM.A1-lat)/(DEM.A1-DEM.A0)*(DEM.H-1);
  if(fx<0||fy<0||fx>DEM.W-1||fy>DEM.H-1)return -100;
  const x=Math.max(0,Math.min(DEM.W-2,Math.floor(fx))),y=Math.max(0,Math.min(DEM.H-2,Math.floor(fy))),u=Math.min(1,Math.max(0,fx-x)),v=Math.min(1,Math.max(0,fy-y)),d=DEM.data,W=DEM.W;
  return d[y*W+x]*(1-u)*(1-v)+d[y*W+x+1]*u*(1-v)+d[(y+1)*W+x]*(1-u)*v+d[(y+1)*W+x+1]*u*v};
 const Y=m=>m<=0?0:.03+m/10000*EX;
 let yAt=(lon,lat)=>Y(H(lon,lat));
 const TAILLE=Math.max((DEM.L1-DEM.L0)*KX,(DEM.A1-DEM.A0)*KZ),D0=D.vue3d?D.vue3d[2]:TAILLE*1.25,DMAX=D0*1.6;
 const petit=e=>!!(D.okiPetit&&e.oki);
 // ---------- groupes de la barre du bas : jours (Irlande) ou itinéraires (Japon)
 const PAL=['#d3222a','#1c7a4a','#0b5c74','#b0611c','#6b4fa0'];
 let GR=[];const jourDe={};
 if(o.jours&&o.jours.length){const itp=(D.iti||[])[0];if(itp){let d=1;itp.e.forEach(([id,n])=>{if(jourDe[id]==null)jourDe[id]=d;d+=n})}
  D.lieux.forEach(l=>{if(petit(l))jourDe[l.id]=o.jours.find(x=>x.petits)?.j??jourDe[l.id]});
  GR=o.jours.map(x=>({...x,ids:new Set(Object.keys(jourDe).filter(k=>jourDe[k]===x.j))}))}
 else GR=(D.iti||[]).map((r,i)=>({j:i+1,lab:r.n,c:r.c||PAL[i%5],ids:new Set(r.e.map(e=>e[0])),seq:r.e.map(e=>e[0]),txt:r.ch||''}));
 const coulDe=e=>{if(e.t==='fete')return'#e08a2e';if(e.t)return'#12323c';const j=jourDe[e.id];const g=GR.find(x=>x.j===j&&x.c);return g?g.c:'#d3222a'};
 // ---------- scène
 const el=document.createElement('div');el.className='r3';box.append(el);
 R.setPixelRatio(Math.min(devicePixelRatio,2));R.outputEncoding=T.sRGBEncoding;el.append(R.domElement);
 const S=new T.Scene();S.background=new T.Color('#bfe3ec');S.fog=new T.Fog('#bfe3ec',D0*1.2,D0*2.8);
 const cam=new T.PerspectiveCamera(36,1,.02,D0*6);
 S.add(new T.HemisphereLight('#ffffff','#8fc3cc',.8));const sun=new T.DirectionalLight('#fff3d8',.85);sun.position.set(-TAILLE*.5,TAILLE*.8,TAILLE*.35);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{left:-TAILLE*.62,right:TAILLE*.62,top:TAILLE*.62,bottom:-TAILLE*.62,near:1,far:TAILLE*3});sun.shadow.normalBias=TAILLE/1500;sun.shadow.bias=-.0004;S.add(sun,sun.target);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
 const lin=c=>new T.Color(c).convertSRGBToLinear();
 const MAT={};const mat=(c,x)=>MAT[c+(x||'')]??=new T.MeshStandardMaterial({color:lin(c),flatShading:true,roughness:.85});
 const mer=new T.Mesh(new T.PlaneGeometry(TAILLE*5,TAILLE*5),new T.MeshStandardMaterial({color:lin('#8cc9da'),roughness:.9}));mer.rotation.x=-Math.PI/2;mer.position.y=-.01;S.add(mer);
 // terrain façon planète : un plateau vert posé sur l'eau, bords de falaise, et le relief en petites montagnes
 const PL=TAILLE/150,PB=PL*.25;// hauteur du plateau, et légère ondulation selon l'altitude
 const NX=Math.min(220,DEM.W-1),NZ=Math.round(NX*(DEM.A1-DEM.A0)*KZ/((DEM.L1-DEM.L0)*KX)),g=new T.PlaneGeometry((DEM.L1-DEM.L0)*KX,(DEM.A1-DEM.A0)*KZ,NX,NZ);g.rotateX(-Math.PI/2);
 const p=g.attributes.position,cols=new Float32Array(p.count*3);
 const CV=[lin('#a8d07c'),lin('#8fc162'),lin('#79ad5e'),lin('#6fa356')],CF=lin('#c9b48a'),tmp=new T.Color();
 const hc=D.reliefNeige||600,HM=D.reliefMax||hc*1.6;
 const plat=h=>h<=0?-PL*1.4:PL+Math.min(1,h/HM)*PB;
 for(let i=0;i<p.count;i++){const lon=p.getX(i)/KX+LC,lat=-p.getZ(i)/KZ+AC,h=H(lon,lat);p.setY(i,plat(h));
  if(h<=0)tmp.copy(CF);else tmp.copy(CV[1]).lerp(CV[3],Math.min(1,h/HM)*.35);cols[i*3]=tmp.r;cols[i*3+1]=tmp.g;cols[i*3+2]=tmp.b}
 g.setAttribute('color',new T.BufferAttribute(cols,3));
 const terre=new T.Mesh(g.toNonIndexed(),new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.9}));terre.geometry.computeVertexNormals();terre.receiveShadow=true;S.add(terre);
 mer.position.y=PL*.25;mer.receiveShadow=true;
 yAt=(lon,lat)=>Math.max(PL*.25,plat(H(lon,lat)));
 const hc2=hc;
 // ---------- routes
 const routes=[];
 const drape=(l,dz=.05,ciel)=>{const pts=[];for(let i=0;i<l.length-1;i++){const[a,b]=l[i],[a2,b2]=l[i+1],km=Math.hypot((a2-a)*KX,(b2-b)*KZ),n=Math.max(1,Math.ceil(Math.hypot(a2-a,b2-b)/.02));
  const vol=ciel&&km>40;for(let k=0;k<n;k++){const t=k/n,lo=a+(a2-a)*t,la=b+(b2-b)*t;pts.push(new T.Vector3(X(lo),Math.max(yAt(lo,la),0)+dz+(vol?Math.sin(t*Math.PI)*km*.12:0),Zc(la)))}}
  const[a,b]=l[l.length-1];pts.push(new T.Vector3(X(a),Math.max(yAt(a,b),0)+dz,Zc(b)));return pts};
 const tube=(pts,c,r)=>{const cu=new T.CatmullRomCurve3(pts),m=new T.Mesh(new T.TubeGeometry(cu,Math.min(2000,pts.length*2),r,6,false),new T.MeshStandardMaterial({color:lin(c),roughness:.6,transparent:true}));S.add(m);return{m,cu}};
 const RT=TAILLE/1100;// épaisseur des routes selon la taille du pays
 (D.traces||[]).forEach(([c,l])=>{const g2=GR.find(x=>x.trace===c);routes.push({...tube(drape(l),c,Math.max(.05,RT)),j:g2&&g2.j})});
 const ent=id=>D.lieux.find(l=>l.id===id)||(D.reperes||[]).find(l=>l.id===id);
 GR.filter(x=>x.seq).forEach(x=>{const l=x.seq.map(ent).filter(Boolean).map(e=>[e.lon,e.lat]);if(l.length>1){routes.push({...tube(drape(l,.08,true),x.c,Math.max(.05,RT*1.2)),j:x.j});x.trace=true}});
 // ---------- épingles
 const pins=[],lab=document.createElement('div');lab.className='r3lab';el.append(lab);
 const geoP=new T.CylinderGeometry(.018,.018,1,6),geoB=new T.SphereGeometry(.1,14,10);
 const tous=()=>{const s=o.etat(),cq=s.cq||{};return[...(cq.lieux!==0?D.lieux:[]),...(D.reperes||[]).filter(r=>r.t==='fete'?cq.fetes:cq.reperes!==0)]};
 const fait=new Set();
 const ajoutePin=e=>{if(fait.has(e.id))return;fait.add(e.id);const c=coulDe(e),y=Math.max(0,yAt(e.lon,e.lat)),haut=petit(e)?.25:.55;
  const grp=new T.Group();grp.position.set(X(e.lon),y,Zc(e.lat));
  const pole=new T.Mesh(geoP,new T.MeshStandardMaterial({color:lin('#12323c'),transparent:true}));pole.scale.y=haut;pole.position.y=haut/2;grp.add(pole);
  const bou=new T.Mesh(geoB,new T.MeshStandardMaterial({color:lin(c),roughness:.4,transparent:true}));bou.position.y=haut;bou.userData.id=e.id;grp.add(bou);
  if(petit(e))bou.scale.setScalar(.45),pole.scale.x=pole.scale.z=.5;
  S.add(grp);const f=(e.ph&&e.ph[0])||e.img;
  const b=document.createElement('button');b.className='r3p';b.dataset.id=e.id;b.innerHTML=`${f?`<i style="background-image:url(${DIR}${esc(f)}.jpg)"></i>`:''}<b>${esc(e.n)}</b>`;b.style.setProperty('--c',c);lab.append(b);
  b.addEventListener('click',ev=>{ev.stopPropagation();o.pick(e.id)});b.addEventListener('pointerenter',()=>{survol=e.id;dess()});b.addEventListener('pointerleave',()=>{if(survol===e.id)survol=null;dess()});
  pins.push({e,grp,bou,pole,b,top:new T.Vector3(),w:0,h:0})};
 tous().forEach(ajoutePin);
 const vil=(D.villes||[]).map(([n,lo,la])=>{const s=document.createElement('span');s.className='r3v';s.textContent=n.toUpperCase();lab.append(s);return{s,v:new T.Vector3(X(lo),Math.max(0,yAt(lo,la))+.1,Zc(la))}});
 (D.rivieres||[]).forEach(([n,l])=>{const pts=drape(l,.012);S.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),pts.length*3,.012,5,false),new T.MeshStandardMaterial({color:lin('#6fb6cf'),roughness:.5})))});
 // ---------- décor, avec les mêmes briques que la planète (montagnes, maisons, arbres, buissons)
 const DECO=new T.Group();S.add(DECO);const DK=D.decorTaille||TAILLE/45;
 const piece=(gr,geo,c,x,y,z,ry=0)=>{const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;gr.add(m);return m};
 const BO=(w,h,d)=>new T.BoxGeometry(w,h,d),CO=(r,h,n=7)=>new T.ConeGeometry(r,h,n),CY=(a,b,h,n=8)=>new T.CylinderGeometry(a,b,h,n);
 const NEIGE=new T.MeshStandardMaterial({color:lin('#ffffff'),flatShading:true,roughness:.85,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
 const mo=(g,x,z,h,r,c,n='#fff')=>{piece(g,CO(r,h,6),c,x,h/2,z);if(n){const k=new T.Mesh(CO(r*.47,h*.44,6),NEIGE);k.position.set(x,h*.785,z);g.add(k)}};
 const ma=(g,x,z,c,sz=.22,t='#5b3a2a')=>{piece(g,BO(sz,sz*.8,sz*1.2),c,x,sz*.4,z);piece(g,CO(sz*.95,sz*.6,4),t,x,sz*1.1,z,Math.PI/4)};
 const pi=(g,x,z,c,w=.2,h=.36,t='#b5482f')=>{piece(g,BO(w,h,.2),c,x,h/2,z);piece(g,CO(w*.8,.14,4),t,x,h+.07,z,Math.PI/4)};
 const ar=(g,x,z,h=.42,c='#2f7d4d')=>{piece(g,CY(.025,.03,.12,6),'#6b4226',x,.06,z);piece(g,CO(.12,h),c,x,.1+h/2,z)};
 const bu=(g,x,z,c='#4f8f4a',r=.15)=>{piece(g,CY(.03,.04,.16,6),'#6b4226',x,.08,z);piece(g,new T.IcosahedronGeometry(r),c,x,.14+r,z)};
 const MOD={
  chateau:g=>{piece(g,CY(.42,.55,.25,7),'#6d6660',0,.12,0);piece(g,BO(.6,.3,.38),'#a89a86',0,.4,0);for(const x of[-.3,.3])piece(g,CY(.11,.11,.5,10),'#b7a994',x,.5,.15);piece(g,CY(.09,.09,.65,10),'#9c8f7c',.05,.57,-.12)},
  abbaye:g=>{piece(g,BO(.62,.32,.3),'#a7a08f',0,.16,0);piece(g,CO(.36,.2,4),'#7d7466',0,.42,0,Math.PI/4).scale.set(1.2,1,.6);piece(g,CY(.09,.1,.75,6),'#b3ac9b',.38,.37,0);piece(g,CO(.1,.18,6),'#7d7466',.38,.84,0)},
  pub:g=>{pi(g,-.14,0,'#f3ecd8',.26,.34,'#3b3b3b');pi(g,.14,0,'#1f5c3a',.24,.3,'#3b3b3b');piece(g,BO(.1,.06,.01),'#e0b44a',-.14,.22,.105)},
  phare:g=>{piece(g,CY(.08,.12,.7,8),'#fff',0,.35,0);piece(g,CY(.125,.125,.12,8),'#d3222a',0,.3,0);piece(g,CO(.11,.14,8),'#d3222a',0,.77,0)},
  torii:g=>{piece(g,CY(.035,.035,.55,6),'#d3222a',-.22,.27,0);piece(g,CY(.035,.035,.55,6),'#d3222a',.22,.27,0);piece(g,BO(.62,.06,.08),'#1b1b1b',0,.57,0);piece(g,BO(.52,.04,.06),'#d3222a',0,.45,0)},
  pagode:g=>{for(let i=0;i<4;i++){piece(g,BO(.28-.045*i,.14,.28-.045*i),'#c64a3a',0,.07+i*.19,0);piece(g,CO(.27-.04*i,.1,4),'#3b3b3b',0,.19+i*.19,0,Math.PI/4)}},
  chateaujp:g=>{piece(g,BO(.5,.2,.44),'#9a9184',0,.1,0);for(let i=0;i<3;i++){piece(g,BO(.38-.09*i,.16,.32-.08*i),'#fff',0,.28+i*.19,0);piece(g,CO(.32-.08*i,.1,4),'#3f6e78',0,.41+i*.19,0,Math.PI/4)}},
  ville:g=>{[['#e2533d',-.25,0,.4],['#f0b63f',0,-.08,.55],['#3f8fb0',.25,0,.36],['#f3ead7',.05,.22,.3]].forEach(([c,x,z,h])=>pi(g,x,z,c,.22,h))}};
 const pose=(g2,lon,lat,sc,ry)=>{g2.position.set(X(lon),yAt(lon,lat),Zc(lat));g2.scale.setScalar(sc);g2.rotation.y=ry||0;DECO.add(g2);return g2};
 // le décor des étapes, juste à côté de l'épingle
 Object.entries(D.decor||{}).forEach(([id,t])=>{const e=ent(id),f=MOD[t];if(!e||!f)return;const g2=new T.Group();f(g2);const a=(id.length*1.7)%6.28,o2=(petit(e)?.006:.05)*TAILLE/46;
  pose(g2,e.lon+Math.cos(a)*o2/KX*11.1,e.lat+Math.sin(a)*o2/KZ*11.1,DK*(petit(e)?.35:1.1),a).userData.etape=petit(e)?'petit':1});
 // le relief : les vrais sommets deviennent des montagnes de la planète
 {const pics=[],W2=DEM.W,d=DEM.data,R2=Math.max(3,Math.round(DEM.W/28)),seuil=D.reliefSeuil||hc*.55;
  for(let y=R2;y<DEM.H-R2;y+=2)for(let x=R2;x<W2-R2;x+=2){const h=d[y*W2+x];if(h<seuil)continue;let maxi=true;for(let dy=-R2;dy<=R2&&maxi;dy+=2)for(let dx=-R2;dx<=R2;dx+=2)if(d[(y+dy)*W2+x+dx]>h){maxi=false;break}
   if(maxi)pics.push({h,lon:DEM.L0+x/(W2-1)*(DEM.L1-DEM.L0),lat:DEM.A1-y/(DEM.H-1)*(DEM.A1-DEM.A0)})}
  pics.sort((a,b)=>b.h-a.h).slice(0,D.reliefPics||30).forEach((q,i)=>{const g2=new T.Group(),hh=(.55+1.1*Math.min(1,q.h/HM))*(D.montagneTaille||1),gris=(D.montagneCouleurs||['#6f7c8b','#5f6c7b','#7a8796'])[i%3];
   mo(g2,0,0,hh,hh*.42,gris,q.h>hc?'#fff':null);if(i%2)mo(g2,hh*.38,hh*.2,hh*.6,hh*.3,gris,q.h*.7>hc?'#fff':null);pose(g2,q.lon,q.lat,DK,(i*1.3)%6.28)})}
 // arbres, buissons, maisons isolées et moutons dans les champs
 {let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;let n=0,nm=0;const NB=D.arbres||110;
  for(let k=0;k<6000&&n<NB;k++){const lon=DEM.L0+rnd()*(DEM.L1-DEM.L0),lat=DEM.A0+rnd()*(DEM.A1-DEM.A0),h=H(lon,lat);if(h<15||h>hc*.6)continue;
   const g2=new T.Group(),r=rnd();if(r<.5)ar(g2,0,0,.38+rnd()*.2,rnd()<.5?'#2f7d4d':'#3d7d6a');else if(r<.85)bu(g2,0,0,rnd()<.5?'#4f8f4a':'#5d9a48',.13+rnd()*.06);else ma(g2,0,0,['#f3ecd8','#e9dcc2','#d9c7a5'][n%3],.2);
   pose(g2,lon,lat,DK*.8,rnd()*6);n++}
  if(D.moutons){const corps=new T.SphereGeometry(.07,7,5),tete=new T.SphereGeometry(.032,6,4);
   for(let k=0;k<6000&&nm<(D.moutons|0);k++){const lon=DEM.L0+rnd()*(DEM.L1-DEM.L0),lat=DEM.A0+rnd()*(DEM.A1-DEM.A0),h=H(lon,lat);if(h<30||h>380)continue;
    const g2=new T.Group(),nb=2+Math.floor(rnd()*3);for(let i=0;i<nb;i++){const m=piece(g2,corps,'#f7f4ec',(rnd()-.5)*.3,.06,(rnd()-.5)*.3);m.scale.set(1,.8,1.3);piece(g2,tete,'#2a2522',m.position.x,.08,m.position.z+.09)}
    pose(g2,lon,lat,DK*.8,rnd()*6);nm++}}}
 // repères en plus (phares…) et véhicules qui circulent : train, bateau
 (D.extras||[]).forEach(x=>{const f=MOD[x.t];if(!f)return;const g2=new T.Group();f(g2);pose(g2,x.lon,x.lat,DK*1.1,x.r||0)});
 const VEH=[];
 (D.vehicules||[]).forEach(x=>{const pts=x.l.map(([lo,la])=>new T.Vector3(X(lo),x.t==='bateau'?PL*.25:yAt(lo,la)+.02,Zc(la)));const cu=new T.CatmullRomCurve3(pts);const g2=new T.Group();
  if(x.t==='train'){for(let i=0;i<4;i++){const w=new T.Group();piece(w,BO(.14,.12,.4),'#f4f6f8',0,.08,0);piece(w,BO(.145,.03,.41),x.c||'#2f63c9',0,.06,0);if(!i)piece(w,CO(.07,.14,4),'#f4f6f8',0,.08,.26,Math.PI/4).rotation.x=Math.PI/2;w.userData.k=i;g2.add(w)}}
  else{piece(g2,BO(.24,.1,.6),x.c||'#1b2a4a',0,.05,0);piece(g2,BO(.2,.12,.3),'#fff',0,.16,-.05);piece(g2,CY(.04,.04,.12,8),'#d3222a',0,.28,-.1)}
  const sc=DK*(x.t==='train'?1.2:1.4);if(x.t==='train')g2.children.forEach(w=>w.scale.setScalar(sc));else g2.scale.setScalar(sc);S.add(g2);VEH.push({x,g:g2,cu,L:cu.getLength(),t:Math.random(),dir:1,sc})});
 const roule=dt=>{VEH.forEach(v2=>{const sp=(v2.x.t==='train'?TAILLE/25:TAILLE/90)/v2.L;v2.t+=v2.dir*sp*dt/1000;if(v2.t>1){v2.t=1;v2.dir=-1}if(v2.t<0){v2.t=0;v2.dir=1}
   if(v2.x.t==='train'){v2.g.children.forEach(w=>{const tt=Math.min(1,Math.max(0,v2.t-v2.dir*w.userData.k*.42*v2.sc/v2.L)),q=v2.cu.getPointAt(tt),q2=v2.cu.getPointAt(Math.min(1,Math.max(0,tt+v2.dir*.002)));w.position.copy(q);w.lookAt(q2)})}
   else{const q=v2.cu.getPointAt(v2.t),q2=v2.cu.getPointAt(Math.min(1,Math.max(0,v2.t+v2.dir*.003)));v2.g.position.copy(q);v2.g.lookAt(q2.x,q.y,q2.z)}})};
 // ---------- météo : nuages, pluie ou neige. En direct (open-meteo) quand le réseau le permet, sinon la météo habituelle
 const CIEL=new T.Group();S.add(CIEL);let nuages=[];const ZN=TAILLE/45;
 const geoN=new T.IcosahedronGeometry(1,0),mN=new T.MeshStandardMaterial({color:lin('#ffffff'),flatShading:true,roughness:1,transparent:true,opacity:.85}),mG=new T.MeshStandardMaterial({color:lin('#c9cfd4'),flatShading:true,roughness:1,transparent:true,opacity:.92});
 let vent={x:.3,z:0};
 const faitNuages=liste=>{CIEL.clear();nuages=[];let s3=11;const rnd=()=>(s3=(s3*16807)%2147483647)/2147483647;
  liste.forEach(q=>{const gN=new T.Group(),n=2+Math.round(q.cover/100*3),gris=q.rain||q.snow;for(let k=0;k<n;k++){const m=new T.Mesh(geoN,gris?mG:mN);const t=ZN*(.6+q.cover/100*.7);m.scale.set(t*(.7+rnd()*.6),t*(.45+rnd()*.3),t*(.6+rnd()*.5));m.position.set((k-n/2)*ZN*.9,rnd()*ZN*.3,(rnd()-.5)*ZN);gN.add(m)}
   let drops=null;if(q.rain||q.snow){const N=q.snow?50:Math.min(120,40+q.rain*40),pos=new Float32Array(N*6),geo=new T.BufferGeometry(),lg=q.snow?.06:.25;for(let k=0;k<N;k++){const x=(rnd()-.5)*ZN*2.6,z=(rnd()-.5)*ZN*1.6,y=-rnd()*ZN*4;pos.set([x,y,z,x,y-ZN*lg,z],k*6)}geo.setAttribute('position',new T.BufferAttribute(pos,3));drops=new T.LineSegments(geo,new T.LineBasicMaterial({color:q.snow?'#ffffff':'#7fa8c4',transparent:true,opacity:.75}));drops.userData={lg,snow:!!q.snow};gN.add(drops)}
   gN.position.set(q.x,ZN*4.5+rnd()*ZN*1.2,q.z);gN.userData.o=gN.position.clone();CIEL.add(gN);nuages.push({g:gN,drops,v:.6+rnd()*.4})})};
 // météo habituelle : nuages au hasard
 {let s4=5;const rnd=()=>(s4=(s4*16807)%2147483647)/2147483647;faitNuages(Array.from({length:Math.round(D.nuages||18)},()=>({x:(rnd()-.5)*TAILLE*1.1,z:(rnd()-.5)*TAILLE*1.1,cover:60+rnd()*40,rain:rnd()<(D.pluie??.45)?1:0})))}
 let meteoOn=D.meteo!==false;CIEL.visible=meteoOn;
 // ---------- caméra
 const v=(t,d,yaw,pit)=>({t:t.clone(),d,yaw,pit});
 const VC=D.vue3d||[LC,AC];const centre=new T.Vector3(X(VC[0]),0,Zc(VC[1]));
 let cur=v(centre,D0,0,.95),but=v(centre,D0,0,.95);
 const place=()=>{cam.position.set(cur.t.x+Math.sin(cur.yaw)*Math.cos(cur.pit)*cur.d,cur.t.y+Math.sin(cur.pit)*cur.d,cur.t.z+Math.cos(cur.yaw)*Math.cos(cur.pit)*cur.d);cam.lookAt(cur.t)};
 // ---------- interface
 const ui=document.createElement('div');ui.className='r3ui';el.append(ui);
 let jour=0,lect=null,survol=null;
 const clim=()=>{const c=D.climat&&Object.values(D.climat)[0];const dep=(o.etat().depart)||D.depart;if(!c||!dep)return'';const d=new Date(dep+'T12:00:00');if(isNaN(d))return'';const m=c.m[d.getMonth()],MO=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  return`En ${MO[d.getMonth()]}, d’habitude : ${m[0]}° / ${m[1]}°, pluie ≈ ${m[2]} j par mois.`};
 ui.innerHTML=`<div class="r3j" role="group" aria-label="Choisir"><button data-j="0" aria-pressed="true">${GR.some(x=>x.seq)?'Tous les lieux':'Tout le voyage'}</button>${GR.filter(x=>x.lab).map(x=>`<button data-j="${x.j}" aria-pressed="false" style="--c:${x.c}">${esc(x.lab)}</button>`).join('')}</div>
 <div class="r3b"><button data-a="jouer" hidden>▶ Suivre la route</button><span class="r3n"></span></div>
 <div class="r3m"><button data-a="meteo" aria-pressed="${meteoOn}">☁ Météo en direct</button><p class="r3w"></p></div>
 <div class="r3z"><button data-a="+" aria-label="Zoomer">+</button><button data-a="-" aria-label="Dézoomer">−</button><button data-a="o" aria-label="Revenir à la vue d’ensemble">⟲</button></div>
 <p class="r3h">Glisse pour te déplacer · clic droit ou deux doigts pour tourner · molette ou pince pour zoomer</p>`;
 const note=ui.querySelector('.r3n'),bj=ui.querySelector('[data-a="jouer"]'),wtx=ui.querySelector('.r3w');
 // ---------- météo en direct
 const CODE=c=>c===0?'ciel dégagé':c<=2?'quelques nuages':c===3?'couvert':c<=48?'brouillard':c<=57?'bruine':c<=67?'pluie':c<=77?'neige':c<=82?'averses':c<=86?'averses de neige':'orage';
 const direct={ok:false,txt:'',t:0};
 const chargeDirect=async()=>{if(Date.now()-direct.t<15*60*1000&&direct.ok)return;
  const pts=[...D.lieux.filter(l=>!petit(l)),...(D.reperes||[]).filter(r=>r.t==='lieu')].filter(e=>H(e.lon,e.lat)>-50);
  const pick=[];[...(D.villes||[]).filter(v=>v[3]).map(([n,lon,lat])=>({n,lon,lat})),...pts,...(D.villes||[]).map(([n,lon,lat])=>({n,lon,lat}))].forEach(e=>{if(H(e.lon,e.lat)>-50&&!pick.some(q=>Math.hypot((q.lon-e.lon)*KX,(q.lat-e.lat)*KZ)<TAILLE/9))pick.push(e)});
  const P=pick.slice(0,24);if(!P.length)return;
  try{const ctl=new AbortController();setTimeout(()=>ctl.abort(),8000);
   const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${P.map(e=>e.lat.toFixed(3)).join(',')}&longitude=${P.map(e=>e.lon.toFixed(3)).join(',')}&current=temperature_2m,precipitation,cloud_cover,weather_code,wind_speed_10m,wind_direction_10m&timezone=auto`,{signal:ctl.signal});
   let x=await r.json();if(!Array.isArray(x))x=[x];if(!x[0]||!x[0].current)throw 0;
   const L=x.map((y,i)=>({e:P[i],c:y.current}));
   faitNuages(L.filter(q=>q.c.cloud_cover>=35||q.c.precipitation>0).map(q=>{const w=q.c.weather_code;return{x:X(q.e.lon),z:Zc(q.e.lat),cover:q.c.cloud_cover,rain:(q.c.precipitation>0||(w>=51&&w<=67)||(w>=80&&w<=82)||w>=95)&&!(w>=71&&w<=77)&&w!==85&&w!==86?Math.min(3,q.c.precipitation||1):0,snow:(w>=71&&w<=77)||w===85||w===86}}));
   const wd=L.reduce((a,q)=>a+q.c.wind_direction_10m,0)/L.length,ws=L.reduce((a,q)=>a+q.c.wind_speed_10m,0)/L.length,ang=(wd+180)*Math.PI/180;vent={x:Math.sin(ang)*ws/30,z:-Math.cos(ang)*ws/30};
   const ref=L.find(q=>/^(dublin|tokyo)$/i.test(q.e.n))||L.find(q=>/dublin|tokyo/i.test(q.e.n))||L[0],c=ref.c,tmin=Math.round(Math.min(...L.map(q=>q.c.temperature_2m))),tmax=Math.round(Math.max(...L.map(q=>q.c.temperature_2m)));
   const pl=L.filter(q=>q.c.precipitation>0).length;
   direct.txt=`${ref.e.n.split(/[·,(]/)[0].trim()} maintenant : ${Math.round(c.temperature_2m)}°, ${CODE(c.weather_code)}, vent ${Math.round(c.wind_speed_10m)} km/h. Ailleurs : ${tmin}° à ${tmax}°${pl?`, pluie ou neige à ${pl} endroit${pl>1?'s':''}`:''}. Mis à jour à ${new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}.`;
   direct.ok=true;direct.t=Date.now()}catch(e){direct.ok=false;direct.t=Date.now();direct.txt=''}
  majTexte();anime()};
 const majTexte=()=>{wtx.innerHTML=meteoOn?`${direct.ok?`<b>${esc(direct.txt)}</b><br>`:'Météo en direct indisponible ici.<br>'}<small>${esc(clim())}</small>`:''};
 setInterval(()=>{if(meteoOn&&visible())chargeDirect()},5*60*1000);
 const cadre=(ids,extra=[])=>{const pts=[...ids.map(ent).filter(Boolean).map(e=>new T.Vector3(X(e.lon),0,Zc(e.lat))),...extra];if(!pts.length)return;
  const bb=new T.Box3().setFromPoints(pts),c=bb.getCenter(new T.Vector3()),s=bb.getSize(new T.Vector3()),r=Math.max(s.x,s.z*1.25,.35);
  const a=el.clientWidth/Math.max(1,el.clientHeight);but=v(c,Math.min(DMAX,Math.max(1.1,r*1.55/Math.min(1,a))),but.yaw,.92);anime()};
 const grDe=j=>GR.find(x=>x.j===j);
 const choisitJour=j=>{jour=j;stop();ui.querySelectorAll('[data-j]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.j===j));
  const G=grDe(j);bj.hidden=!(G&&G.trace);note.textContent=G?G.txt||'':'';
  if(!j){but=v(centre,D0,0,.95);anime()}else{const ids=[...G.ids],ex=[];routes.filter(r=>r.j===j).forEach(r=>{for(let i=0;i<=20;i++)ex.push(r.cu.getPoint(i/20))});cadre(ids,ex)}
  dess()};
 const stop=()=>{if(lect){lect=null;auto.visible=false;bj.textContent='▶ Suivre la route'}};
 const jouer=()=>{if(lect){stop();dess();return}const r=routes.find(x=>x.j===jour);if(!r)return;lect={r,t:0,L:r.cu.getLength()};auto.visible=true;bj.textContent='■ Arrêter';anime()};
 ui.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();
  if(b.dataset.j!=null)choisitJour(+b.dataset.j);
  else if(b.dataset.a==='jouer')jouer();
  else if(b.dataset.a==='meteo'){meteoOn=!meteoOn;CIEL.visible=meteoOn;b.setAttribute('aria-pressed',meteoOn);majTexte();if(meteoOn)chargeDirect();anime()}
  else if(b.dataset.a==='+'){but.d=Math.max(.5,but.d/1.6);anime()}else if(b.dataset.a==='-'){but.d=Math.min(DMAX,but.d*1.6);anime()}else if(b.dataset.a==='o')choisitJour(0)});
 // voiture (et avion pour les grands sauts)
 const auto=new T.Group();{const m=(geo,c,x,y,z)=>{const k=new T.Mesh(geo,mat(c));k.position.set(x,y,z);auto.add(k)};
  m(BO(.16,.07,.3),'#d3222a',0,.06,0);m(BO(.13,.06,.16),'#fff7ec',0,.12,-.02);[[-.08,.11],[.08,.11],[-.08,-.1],[.08,-.1]].forEach(([x,z])=>m(new T.CylinderGeometry(.03,.03,.03,8).rotateZ(Math.PI/2),'#1b2a4a',x,.03,z))}
 auto.visible=false;S.add(auto);
 // ---------- gestes
 const ray=new T.Raycaster(),sol=new T.Plane(new T.Vector3(0,1,0),0),nd=new T.Vector2();
 const auSol=(cx,cy)=>{const r=R.domElement.getBoundingClientRect();nd.set((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1);ray.setFromCamera(nd,cam);const q=new T.Vector3();return ray.ray.intersectPlane(sol,q)?q:null};
 const ptr=new Map();let glis=null,bouge=0;
 const cv=R.domElement;cv.style.touchAction='none';
 const coupe=e=>{e.stopPropagation()};
 cv.addEventListener('contextmenu',e=>e.preventDefault());
 cv.addEventListener('pointerdown',e=>{coupe(e);cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});bouge=0;stop();
  if(ptr.size===1)glis={x:e.clientX,y:e.clientY,tour:e.button===2||e.shiftKey,s:auSol(e.clientX,e.clientY)};else glis=null});
 cv.addEventListener('pointermove',e=>{coupe(e);const a=ptr.get(e.pointerId);
  if(!a){survolPin(e);return}
  const dx=e.clientX-a.x,dy=e.clientY-a.y;bouge+=Math.abs(dx)+Math.abs(dy);
  if(ptr.size===2){const[q1,q2]=[...ptr.values()],d0=Math.hypot(q1.x-q2.x,q1.y-q2.y),m0=[(q1.x+q2.x)/2,(q1.y+q2.y)/2];a.x=e.clientX;a.y=e.clientY;const[r1,r2]=[...ptr.values()],d1=Math.hypot(r1.x-r2.x,r1.y-r2.y),m1=[(r1.x+r2.x)/2,(r1.y+r2.y)/2];
   but.d=cur.d=Math.min(DMAX,Math.max(.5,cur.d*d0/Math.max(1,d1)));but.yaw=cur.yaw-=(m1[0]-m0[0])*.006;but.pit=cur.pit=Math.min(1.45,Math.max(.35,cur.pit+(m1[1]-m0[1])*.004));dess();return}
  a.x=e.clientX;a.y=e.clientY;
  if(glis&&glis.tour){but.yaw=cur.yaw-=dx*.006;but.pit=cur.pit=Math.min(1.45,Math.max(.35,cur.pit+dy*.004));dess();return}
  if(glis&&glis.s){place();const q=auSol(e.clientX,e.clientY);if(q){const d=glis.s.clone().sub(q);cur.t.add(d);but.t.copy(cur.t);dess()}}});
 const fin=e=>{coupe(e);ptr.delete(e.pointerId);if(!ptr.size){if(bouge<6)clic(e);glis=null}};
 cv.addEventListener('pointerup',fin);cv.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);glis=null});
 cv.addEventListener('wheel',e=>{e.preventDefault();coupe(e);stop();const f=Math.exp((e.ctrlKey?e.deltaY*3:e.deltaY)*.0016);const q=auSol(e.clientX,e.clientY);const nd2=Math.min(DMAX,Math.max(.5,but.d*f));if(q&&f<1){but.t.lerp(q,1-nd2/but.d)}but.d=nd2;anime()},{passive:false});
 cv.addEventListener('dblclick',e=>{coupe(e);const q=auSol(e.clientX,e.clientY);if(q){but.t.copy(q);but.d=Math.max(.5,but.d/2);anime()}});
 const boules=()=>pins.filter(p=>p.grp.visible).map(p=>p.bou);
 const touche=e=>{const r=cv.getBoundingClientRect();nd.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(nd,cam);const h=ray.intersectObjects(boules())[0];return h&&h.object.userData.id};
 const clic=e=>{const id=touche(e);if(id)o.pick(id)};
 const survolPin=e=>{const id=touche(e);cv.style.cursor=id?'pointer':'grab';if(id!==survol){survol=id;dess()}};
 // ---------- boucle
 let raf=0,der=0;const anime=()=>{if(!raf)raf=requestAnimationFrame(pas)};
 const visible=()=>!document.hidden&&el.isConnected&&el.offsetParent!==null;
 const pas=t=>{raf=0;let actif=false;const dt=Math.min(100,der?t-der:16);der=t;
  if(lect){const sp=Math.max(.9,lect.L/14);lect.t=Math.min(1,lect.t+sp*dt/1000/lect.L);const q=lect.r.cu.getPointAt(lect.t),q2=lect.r.cu.getPointAt(Math.min(1,lect.t+.004));auto.position.copy(q);auto.lookAt(q2.x,q2.y,q2.z);
   const sca=Math.max(1,Math.min(40,cur.d/6));auto.scale.setScalar(1.6*sca);
   but.t.copy(q);but.d=Math.min(but.d,Math.max(9,lect.L/8));const G=grDe(jour),proche=pins.filter(p=>G&&G.ids.has(p.e.id)&&!petit(p.e)).sort((a,b)=>a.grp.position.distanceTo(q)-b.grp.position.distanceTo(q))[0];note.textContent=proche&&proche.grp.position.distanceTo(q)<Math.max(1.2,lect.L/40)?'Près de '+proche.e.n:'';
   if(lect.t>=1){lect=null;bj.textContent='↺ Rejouer'}actif=true}
  if(VEH.length&&visible()){roule(dt);actif=true}
  if(meteoOn&&visible()){nuages.forEach(n=>{const g=n.g,o2=g.userData.o;g.position.x+=vent.x*n.v*ZN*dt/1000*.5;g.position.z+=vent.z*n.v*ZN*dt/1000*.5;if(Math.hypot(g.position.x-o2.x,g.position.z-o2.z)>ZN*3)g.position.set(o2.x-vent.x*ZN*2,g.position.y,o2.z-vent.z*ZN*2);if(n.drops){const a=n.drops.geometry.attributes.position,u=n.drops.userData,sp=u.snow?.5:2.2;for(let i=0;i<a.count;i+=2){let y=a.getY(i)-ZN*dt/1000*sp;if(y<-ZN*4)y+=ZN*4;a.setY(i,y);a.setY(i+1,y-ZN*u.lg)}a.needsUpdate=true}});
   // les nuages s'effacent quand on est tout près du sol
   const op=Math.max(0,Math.min(.92,(cur.d-D0*.3)/(D0*.35)));CIEL.children.forEach(gN=>gN.children.forEach(m=>{if(m.material)m.material.opacity=m.isLineSegments?Math.max(.5,op*.75):op}));actif=true}
  const k=1-Math.pow(.0001,dt/1000);cur.t.lerp(but.t,k);cur.d+=(but.d-cur.d)*k;cur.yaw+=(but.yaw-cur.yaw)*k;cur.pit+=(but.pit-cur.pit)*k;
  if(cur.t.distanceTo(but.t)>.002||Math.abs(cur.d-but.d)>.002*cur.d||Math.abs(cur.yaw-but.yaw)>.001||Math.abs(cur.pit-but.pit)>.001)actif=true;
  if(finDecol){actif=true;const sec=el.closest('#jp')||el;sec.style.opacity=String(Math.max(0,1-(performance.now()-finDecol.t0)/900));if(performance.now()-finDecol.t0>900){const f=finDecol.cb;finDecol=null;f();sec.style.opacity=''}}
  dess();if(actif)anime();else der=0};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)anime()});
 const pv=new T.Vector3();
 const dess=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;place();const s=o.etat(),sel=s.sel;const G=grDe(jour);
  const sc=Math.max(.035,Math.min(TAILLE/30,cur.d/20));
  pins.forEach(p=>{const dans=!jour||(G&&G.ids.has(p.e.id))||p.e.id===sel;const op=dans?1:.18;p.bou.material.opacity=op;p.pole.material.opacity=op;
   p.grp.scale.setScalar(sc*(petit(p.e)?1.6:1));p.bou.scale.setScalar((petit(p.e)?.45:1)*(p.e.id===sel||p.e.id===survol?1.5:1));p.dans=dans});
  routes.forEach(r=>{r.m.material.opacity=!jour||r.j===jour?1:.15});
  const fz=Math.min(1,cur.d/(D0*.22));DECO.children.forEach(g2=>{g2.visible=!(g2.userData.etape==='petit'&&cur.d>D0*.2);const b=g2.userData.b??=g2.scale.x;g2.scale.setScalar(b*Math.max(.12,fz))});
  {const et=Math.max(2,Math.min(TAILLE*.62,cur.d*.85)),oc=sun.shadow.camera;if(Math.abs(oc.right-et)>et*.02){oc.left=oc.bottom=-et;oc.right=oc.top=et;oc.updateProjectionMatrix();sun.shadow.normalBias=et/700}
   sun.target.position.copy(cur.t);sun.position.set(cur.t.x-et*.8,cur.t.y+et*1.3,cur.t.z+et*.55);oc.near=.1;oc.far=et*5;oc.updateProjectionMatrix()}
  R.render(S,cam);
  const pris=[];const ordre=[...pins].sort((a,b)=>rang(b,sel,G)-rang(a,sel,G));
  ordre.forEach(p=>{pv.copy(p.grp.position);pv.y+=p.bou.position.y*p.grp.scale.y;pv.project(cam);
   const x=(pv.x+1)/2*w,y=(1-pv.y)/2*h,b=p.b;
   let ok=p.grp.visible&&pv.z<1&&x>-20&&x<w+20&&y>-10&&y<h+10&&(p.dans||p.e.id===sel||p.e.id===survol);
   if(ok&&!(p.e.id===sel||p.e.id===survol)&&petit(p.e)&&cur.d>9)ok=false;
   if(ok){p.w=p.w||b.offsetWidth||140;p.h=p.h||b.offsetHeight||30;const r=[x+8,y-p.h/2,x+8+p.w,y+p.h/2];
    if(!(p.e.id===sel||p.e.id===survol)&&pris.some(q=>r[0]<q[2]+4&&r[2]>q[0]-4&&r[1]<q[3]+3&&r[3]>q[1]-3))ok=false;else pris.push(r)}
   b.classList.toggle('on',ok);b.classList.toggle('sel',p.e.id===sel);if(ok)b.style.transform=`translate(${Math.round(x+8)}px,${Math.round(y-p.h/2)}px)`});
  vil.forEach(c=>{pv.copy(c.v).project(cam);const x=(pv.x+1)/2*w,y=(1-pv.y)/2*h,ok=pv.z<1&&cur.d>D0*.12&&!pris.some(q=>x>q[0]-50&&x<q[2]+50&&y>q[1]-14&&y<q[3]+14);c.s.style.display=ok?'':'none';if(ok)c.s.style.transform=`translate(${Math.round(x-40)}px,${Math.round(y)}px)`})};
 const rang=(p,sel,G)=>(p.e.id===sel?100:0)+(p.e.id===survol?90:0)+(p.dans?10:0)+(G&&G.ids.has(p.e.id)?5:0)+(p.e.t==='fete'?-3:p.e.t?-1:0)+(petit(p.e)?-2:0);
 const ro=new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();pins.forEach(p=>p.w=0);anime()});ro.observe(el);
 majTexte();if(meteoOn)chargeDirect();
 let finDecol=null;const decolle=cb=>{stop();finDecol={cb,t0:performance.now()};but=v(cur.t,Math.min(D0*2.6,DMAX*1.6),cur.yaw-.7,1.4);anime()};
 const arrivee=()=>{finDecol=null;cur=v(but.t,Math.min(D0*2.4,DMAX*1.5),but.yaw+.7,1.38);anime()};arrivee();
 anime();
 return{el,arrivee,decolle,
  maj:()=>{tous().forEach(ajoutePin);const ids=new Set(tous().map(e=>e.id));pins.forEach(p=>{const v2=ids.has(p.e.id);p.grp.visible=v2;p.b.hidden=!v2});pins.forEach(p=>p.w=0);majTexte();dess()},
  vise:id=>{const p=pins.find(q=>q.e.id===id);if(!p)return;stop();but.t.copy(p.grp.position);but.d=petit(p.e)?1.2:Math.min(but.d,Math.max(7,TAILLE/12));anime()},
  jour:choisitJour};
};
})();
