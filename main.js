import * as THREE from './libs/three.module.min.js';
import {H,G,RIV,fbm,vn,hash,sm,cl,lerp} from './world.js';
const $=i=>document.getElementById(i),TAU=Math.PI*2,CS=64,NV=24;
const Q={low:{r:2,sh:0,pr:.7,tree:.35,grass:0},med:{r:3,sh:1024,pr:1,tree:.7,grass:45},high:{r:4,sh:2048,pr:Math.min(devicePixelRatio,1.5),tree:1,grass:130}};
let preset='med',started=false,T=0,day=.3;
const R=new THREE.WebGLRenderer({powerPreference:'high-performance'});R.shadowMap.enabled=true;R.outputColorSpace=THREE.SRGBColorSpace;document.body.prepend(R.domElement);
const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(60,1,.5,900);S.fog=new THREE.Fog(0x7fcdf5,60,300);
const hemi=new THREE.HemisphereLight(0xcfe8ff,0x5b6b3a,.7),sun=new THREE.DirectionalLight(0xfff0d0,2);
Object.assign(sun.shadow.camera,{left:-90,right:90,top:90,bottom:-90,far:500});sun.shadow.bias=-.0004;S.add(hemi,sun,sun.target);
/* textures & materials */
const TL=new THREE.TextureLoader();
const tex=(n,s=1,srgb=true)=>{const t=TL.load('assets/textures/'+n+'.png');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(s,s);t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
const mat=(n,s,o={})=>new THREE.MeshStandardMaterial({map:tex(n,s),roughness:.9,...o});
const M={wood:mat('wood',2),roof:mat('roof',2),bark:mat('bark',1),cobble:mat('cobble',3),rock:mat('rock',1,{flatShading:true}),
  leaf:new THREE.MeshStandardMaterial({flatShading:true,roughness:1}),grass:new THREE.MeshLambertMaterial(),plain:c=>new THREE.MeshStandardMaterial({color:c,flatShading:true})};
const tt=['rock','sand','snow'].map(n=>tex(n));
const TM=new THREE.MeshStandardMaterial({map:tex('grass'),vertexColors:true,flatShading:true,roughness:1});
TM.onBeforeCompile=s=>{s.uniforms.tR={value:tt[0]};s.uniforms.tS={value:tt[1]};s.uniforms.tN={value:tt[2]};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 w;varying vec4 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=w;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vW;uniform sampler2D tR,tS,tN;').replace('#include <map_fragment>',
  'diffuseColor*=texture2D(map,vMapUv)*vW.x+texture2D(tR,vMapUv*.7)*vW.y+texture2D(tS,vMapUv)*vW.z+texture2D(tN,vMapUv)*vW.w;')};
/* shared geometry */
const gT=new THREE.CylinderGeometry(.25,.4,3.8,6).translate(0,1.9,0),gP=new THREE.ConeGeometry(2,5,6).translate(0,3.5,0),gR=new THREE.IcosahedronGeometry(2.2,0).translate(0,3.6,0),
  gK=new THREE.IcosahedronGeometry(1,0),gG=new THREE.ConeGeometry(.14,1,3).translate(0,.5,0),D=new THREE.Object3D();
/* streamed chunks: terrain splat + trees, rocks, grass & flowers */
const chunks=new Map();
function mk(cx,cz){
  const q=Q[preset],g=new THREE.PlaneGeometry(CS,CS,NV,NV).rotateX(-Math.PI/2),p=g.attributes.position,uv=g.attributes.uv,n=p.count,
    col=new Float32Array(n*3),w=new Float32Array(n*4),ox=cx*CS+CS/2,oz=cz*CS+CS/2,c=new THREE.Color();
  for(let i=0;i<n;i++){const x=p.getX(i)+ox,z=p.getZ(i)+oz,h=H(x,z),s=Math.abs(H(x+2,z)-h)+Math.abs(H(x,z+2)-h);
    p.setY(i,h);uv.setXY(i,x*.12,z*.12);
    const rk=cl((s-1.3)/1.2),sn=h>85?cl((h-85)/15):0,sd=h<2.4?cl(1-(h-.6)/1.8):0,gw=Math.max(0,1-rk-sn-sd);w.set([gw,rk,sd,sn],i*4);
    const b=fbm(x*.002+40,z*.002);c.setHSL(b>.6?.93:b<.37?.1:.26,.55,.6+.12*vn(x*.1,z*.1));
    col.set([1+(c.r-1)*gw,1+(c.g-1)*gw,1+(c.b-1)*gw],i*3)}
  g.setAttribute('w',new THREE.BufferAttribute(w,4));g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const grp=new THREE.Group(),t=new THREE.Mesh(g,TM);t.position.set(ox,0,oz);t.receiveShadow=true;grp.add(t);
  const rnd=k=>hash(cx*17.3+k*3.1,cz*29.7+k*1.7),tr=[],pn=[],ro=[],gr=[];
  const pt=(k,a)=>{const x=ox+(rnd(k)-.5)*CS,z=oz+(rnd(k+99)-.5)*CS;return{x,z,h:H(x,z),k,a}};
  for(let k=0;k<70*q.tree;k++){const o=pt(k);if(o.h<2.6||o.h>80||Math.hypot(o.x,o.z)<70||(fbm(o.x*.01,o.z*.01)<.42&&k%4))continue;
    const s=.8+rnd(k+7)*.8,cc=new THREE.Color().setHSL(fbm(o.x*.002+40,o.z*.002)>.6?.92:fbm(o.x*.002+40,o.z*.002)<.37?.09:.27,.6,.3+rnd(k+5)*.2);
    (o.h>35||rnd(k+3)>.65?pn:tr).push({x:o.x,y:o.h,z:o.z,sx:s,sy:s,r:rnd(k+4)*TAU,c:cc});}
  for(let k=200;k<206;k++){const o=pt(k);if(o.h<1||Math.hypot(o.x,o.z)<60)continue;const s=.6+rnd(k+8)*1.6;ro.push({x:o.x,y:o.h-.3,z:o.z,sx:s,sy:s*.7,r:rnd(k+4)*TAU})}
  const pal=[0xff7aa8,0xffffff,0xff5040,0x6aa0ff,0xffd84a];
  for(let k=300;k<300+q.grass;k++){const o=pt(k);if(o.h<2.8||o.h>70||Math.hypot(o.x,o.z)<18)continue;const f=rnd(k+6)>.85;
    gr.push({x:o.x,y:o.h,z:o.z,sx:f?.6:.9+rnd(k+2),sy:f?.5:.8+rnd(k+1)*1.2,r:0,c:f?new THREE.Color(pal[k%5]):new THREE.Color().setHSL(.22+rnd(k)*.08,.6,.4+rnd(k+3)*.15)})}
  const add=(geo,m,L,sh)=>{if(!L.length)return;const im=new THREE.InstancedMesh(geo,m,L.length);L.forEach((a,i)=>{D.position.set(a.x,a.y,a.z);D.scale.set(a.sx,a.sy,a.sx);D.rotation.set(0,a.r,0);D.updateMatrix();im.setMatrixAt(i,D.matrix);if(a.c)im.setColorAt(i,a.c)});im.castShadow=sh;im.receiveShadow=true;grp.add(im)};
  add(gT,M.bark,tr.concat(pn),true);add(gR,M.leaf,tr,true);add(gP,M.leaf,pn,true);add(gK,M.rock,ro,true);add(gG,M.grass,gr,false);
  S.add(grp);return grp}
const kill=g=>{S.remove(g);g.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.geometry)o.geometry.dispose()})};
function stream(px,pz,budget=2){const r=Q[preset].r,cx=Math.floor(px/CS),cz=Math.floor(pz/CS),need=new Set();
  for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(i*i+j*j<=r*r+1)need.add((cx+i)+','+(cz+j));
  for(const[k,g]of chunks)if(!need.has(k)){kill(g);chunks.delete(k)}
  for(const k of need){if(budget<=0)break;if(!chunks.has(k)){const[a,b]=k.split(',').map(Number);chunks.set(k,mk(a,b));budget--}}}
/* water */
const wn=tex('water_n',60,false),W=new THREE.Mesh(new THREE.PlaneGeometry(1500,1500).rotateX(-Math.PI/2),
  new THREE.MeshStandardMaterial({color:0x2aa9c8,transparent:true,opacity:.82,roughness:.12,metalness:.1,normalMap:wn}));S.add(W);
/* village at origin: plaza, houses, windmill, tower, bridge */
const V=new THREE.Group();S.add(V);const add=(m,x,y,z,r=0)=>{m.position.set(x,y,z);m.rotation.y=r;m.castShadow=m.receiveShadow=true;V.add(m);return m};
add(new THREE.Mesh(new THREE.CircleGeometry(14,24).rotateX(-Math.PI/2),M.cobble),0,5.05,0).castShadow=false;
for(let i=0;i<9;i++){if(i==3)continue;const a=i/9*TAU,x=Math.cos(a)*30,z=Math.sin(a)*30,h=add(new THREE.Mesh(new THREE.BoxGeometry(6,4,5),M.wood),x,7,z,-a+Math.PI/2);
  const rf=new THREE.Mesh(new THREE.ConeGeometry(5.2,3,4),M.roof);rf.rotation.y=Math.PI/4;rf.position.y=3.5;rf.scale.set(1.15,1,1);h.add(rf)}
const wm=add(new THREE.Mesh(new THREE.CylinderGeometry(2.2,3.4,11,8),M.plain(0xe0c694)),Math.cos(TAU/3)*34,10.5,Math.sin(TAU/3)*34);
const rc=new THREE.Mesh(new THREE.ConeGeometry(3,3,8),M.plain(0x3a52a8));rc.position.y=7;wm.add(rc);
const bl=new THREE.Group();bl.position.set(0,5,3.4);for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(1.6,9,.2),M.plain(0xf0e2c0));b.position.y=4.5;const p=new THREE.Group();p.rotation.z=i*Math.PI/2;p.add(b);bl.add(p)}wm.add(bl);
add(new THREE.Mesh(new THREE.CylinderGeometry(2.8,3.2,20,10),M.rock),-34,15,-36);add(new THREE.Mesh(new THREE.ConeGeometry(3.8,6,10),M.plain(0xd9607d)),-34,28,-36);
add(new THREE.Mesh(new THREE.BoxGeometry(44,.4,5),M.wood),RIV(0),1.3,0);
/* clouds */
const cloud=[];const cm=new THREE.MeshBasicMaterial({color:0xffffff,fog:false,transparent:true,opacity:.9});
for(let i=0;i<26;i++){const g=new THREE.Group();for(let j=0;j<4;j++){const s=new THREE.Mesh(gK,cm);s.scale.set(18+j*5,7,12+j*3);s.position.set(j*16-24,j%2*3,0);g.add(s)}
  g.userData={x:hash(i,1)*1200,z:hash(i,2)*1200,y:140+hash(i,3)*50};S.add(g);cloud.push(g)}
/* player */
const hero=new THREE.Group(),sk=M.plain(0xf2c8a0);
[[new THREE.CapsuleGeometry(.4,.8,4,8),M.plain(0x3b6fd1),.95],[new THREE.IcosahedronGeometry(.32,1),sk,1.8],[new THREE.ConeGeometry(.42,.6,6),M.plain(0xcc3333),2.2]].forEach(([g,m,y])=>{const o=new THREE.Mesh(g,m);o.position.y=y;o.castShadow=true;hero.add(o)});S.add(hero);
const P={x:0,y:5,z:60,vy:0,yaw:0};let cy=0,cp=.35,run=false,jumpReq=false,fps=60,fAcc=0,fN=0,low=0;
/* input */
const keys={};addEventListener('keydown',e=>{keys[e.code]=1;if(e.code=='Space')jumpReq=true});addEventListener('keyup',e=>keys[e.code]=0);
let joy=null,look=null;const jr=$('jr'),jk=$('jk'),show=(el,x,y,on)=>{el.style.display=on?'block':'none';el.style.left=x+'px';el.style.top=y+'px'};
addEventListener('pointerdown',e=>{if(!started||e.target.closest('button'))return;if(e.clientX<innerWidth/2&&!joy){joy={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};show(jr,e.clientX,e.clientY,1);show(jk,e.clientX,e.clientY,1)}else if(!look)look={id:e.pointerId,x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{if(joy&&e.pointerId==joy.id){joy.dx=cl((e.clientX-joy.x)/55,-1,1);joy.dy=cl((e.clientY-joy.y)/55,-1,1);show(jk,joy.x+joy.dx*40,joy.y+joy.dy*40,1)}
  if(look&&e.pointerId==look.id){cy-=(e.clientX-look.x)*.006;cp=cl(cp+(e.clientY-look.y)*.005,-.1,1.3);look.x=e.clientX;look.y=e.clientY}});
const up=e=>{if(joy&&e.pointerId==joy.id){joy=null;show(jr,0,0,0);show(jk,0,0,0)}if(look&&e.pointerId==look.id)look=null};addEventListener('pointerup',up);addEventListener('pointercancel',up);
$('jump').onclick=()=>jumpReq=true;$('run').onclick=e=>{run=!run;e.target.classList.toggle('on',run)};
/* audio (starts on first tap) */
const A={};['wind','river','birds','night','pad'].forEach(n=>{const a=new Audio('assets/audio/'+n+'.wav');a.loop=true;a.volume=0;A[n]=a});
/* presets, save/load */
const toast=t=>{$('toast').textContent=t;setTimeout(()=>$('toast').textContent='',2500)};
function setQ(n){preset=n;const q=Q[n];R.setPixelRatio(q.pr);R.setSize(innerWidth,innerHeight);sun.castShadow=!!q.sh;if(q.sh){sun.shadow.mapSize.set(q.sh,q.sh);sun.shadow.map?.dispose();sun.shadow.map=null}
  S.fog.far=q.r*CS*.95;S.fog.near=S.fog.far*.25;chunks.forEach(kill);chunks.clear();
  document.querySelectorAll('[data-q]').forEach(b=>b.classList.toggle('on',b.dataset.q==n))}
document.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>setQ(b.dataset.q));
const save=()=>{try{localStorage.setItem('aethera.save',JSON.stringify({x:P.x,z:P.z,yaw:P.yaw,day,preset}))}catch(e){}};
$('save').onclick=()=>{save();toast('Game saved')};
let sv=null;try{sv=JSON.parse(localStorage.getItem('aethera.save'))}catch(e){}if(sv)$('cont').style.display='';
const begin=l=>{if(l&&sv){P.x=sv.x;P.z=sv.z;P.yaw=sv.yaw;day=sv.day;setQ(sv.preset)}P.y=G(P.x,P.z);started=true;$('menu').style.display='none';Object.values(A).forEach(a=>a.play().catch(()=>{}))};
$('play').onclick=()=>begin(0);$('cont').onclick=()=>begin(1);
addEventListener('resize',()=>{R.setSize(innerWidth,innerHeight);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()});
/* loop */
const sky=new THREE.Color(),dayC=new THREE.Color(0x7fcdf5),duskC=new THREE.Color(0xff8f5e),nightC=new THREE.Color(0x060a22),clock=new THREE.Clock();
setQ(preset);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix();stream(P.x,P.z,99);
function tick(){requestAnimationFrame(tick);const dt=Math.min(clock.getDelta(),.05);T+=dt;
  if(started){day=(day+dt/480)%1;
    let jx=(keys.KeyD?1:0)-(keys.KeyA?1:0),jy=(keys.KeyS?1:0)-(keys.KeyW?1:0);if(joy){jx=joy.dx;jy=joy.dy}
    const m=Math.hypot(jx,jy);if(m>.1){const s=Math.sin(cy),c=Math.cos(cy),dx=s*jy+c*jx,dz=c*jy-s*jx,sp=((run||keys.ShiftLeft)?11:6)*Math.min(1,m)*(G(P.x,P.z)<.3?.5:1);
      const tx=P.x+dx/m*sp*dt,tz=P.z+dz/m*sp*dt,cur=G(P.x,P.z);
      if(G(tx,tz)-cur<sp*dt*1.4){P.x=tx;P.z=tz}else if(G(tx,P.z)-cur<sp*dt*1.4)P.x=tx;else if(G(P.x,tz)-cur<sp*dt*1.4)P.z=tz;
      const ty=Math.atan2(dx,dz);let d=ty-P.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));P.yaw+=d*Math.min(1,dt*12)}
    const fl=Math.max(G(P.x,P.z),-.4);P.vy-=25*dt;P.y+=P.vy*dt;if(P.y<=fl){P.y=fl;P.vy=0;if(jumpReq)P.vy=9}jumpReq=false;
    hero.position.set(P.x,P.y,P.z);hero.rotation.y=P.yaw;hero.scale.y=1+(m>.1&&P.vy==0?Math.sin(T*14)*.04:0);
    const tg=new THREE.Vector3(P.x,P.y+1.6,P.z),cd=7*Math.cos(cp);C.position.set(tg.x+Math.sin(cy)*cd,tg.y+Math.sin(cp)*7,tg.z+Math.cos(cy)*cd);
    C.position.y=Math.max(C.position.y,G(C.position.x,C.position.z)+1);C.lookAt(tg);stream(P.x,P.z)}
  /* sky, light, water, village, clouds */
  const ang=(day-.25)*TAU,k=Math.sin(ang);sun.position.set(P.x+Math.cos(ang)*200,P.y+k*200+20,P.z+60);sun.target.position.set(P.x,P.y,P.z);
  sun.intensity=Math.max(0,k)*2.4+.05;hemi.intensity=.12+.6*sm(cl((k+.1)/.5));
  sky.copy(nightC).lerp(dayC,sm(cl((k+.12)/.45))).lerp(duskC,Math.max(0,1-Math.abs(k)*5)*.55);S.background=sky;S.fog.color.copy(sky);cm.color.setScalar(.25+.75*sm(cl((k+.1)/.4)));
  W.position.set(P.x,0,P.z);wn.offset.set(P.x/25+T*.01,-P.z/25+T*.006);bl.rotation.z=T*.5;
  cloud.forEach(c=>{const u=c.userData;c.position.set(P.x+((u.x+T*3-P.x)%1200+1800)%1200-600,u.y,P.z+((u.z-P.z)%1200+1800)%1200-600)});
  /* audio mix */
  const dr=Math.abs(P.x-RIV(P.z)),dy=sm(cl((k+.1)/.4));A.wind.volume=cl(.1+P.y/220,0,.6);A.river.volume=cl(1-dr/110,0,.8);A.birds.volume=.45*dy;A.night.volume=.5*(1-dy);A.pad.volume=.2;
  R.render(S,C);
  fAcc+=dt;fN++;if(fAcc>1){fps=Math.round(fN/fAcc);fAcc=fN=0;
    low=fps<24&&started?low+1:0;if(low>=3&&preset!='low'){setQ(preset=='high'?'med':'low');toast('Graphics lowered for smooth play');low=0}
    const hh=Math.floor(day*24),mm=Math.floor(day*1440%60),a=P.y<0?'River / Lake':P.y>85?'Snow peaks':P.y>40?'Highlands':'Meadows';
    $('info').innerHTML=`${a}<br>${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')} &nbsp; ${fps} FPS &nbsp; ${preset}`;if(started&&Math.floor(T)%5==0)save()}}
tick();
