// The playable hero: body sculpt, wardrobe, weapons and facial expression.
import * as THREE from 'three';
import {E,C,B,T,Y,sculpt,mir} from './sdf.js';import {creature} from './mats.js';import {Humanoid,CL,gait} from './rig.js';import {headGeo,HS,PIV} from './head.js';import {clamp,damp,rnd} from './util.js';
export const SKINS=[
 {id:'classic',n:'The Original',d:'White tee, black cargos, taped fists.',cost:0,s:0xd2cdc3,p:0x17181b,g:0x202124,gt:0xff6a13,sh:0xd0ccc3,so:0xe4e0d8,sa:0xff6a13},
 {id:'night',n:'Night Shift',d:'All black, for sneaking past the cat.',cost:300,s:0x1c1e23,p:0x33363d,g:0x111214,gt:0x5ad1ff,sh:0x15161a,so:0x3a3d44,sa:0x5ad1ff},
 {id:'recruit',n:'Toy Recruit',d:'Moulded olive kit with a chest rig.',cost:600,s:0x5d6b34,p:0x434f25,g:0x2b2f1a,gt:0xb9a45a,sh:0x3a2c1c,so:0x201a12,sa:0xb9a45a,armor:'rig',ac:0x39431f,def:.05},
 {id:'thimble',n:'Thimble Knight',d:'Hammered steel plate from the sewing box.',cost:1200,s:0x7a2f24,p:0x2a2422,g:0x9aa0a8,gt:0xd9a441,sh:0x8a9098,so:0x3b3d42,sa:0xd9a441,armor:'plate',ac:0xaeb4bc,am:[.28,1,0,5],def:.12,plume:0xb4261c},
 {id:'leaf',n:'Hedge Runner',d:'Leaf mail, bark guards, zero pesticides.',cost:1000,s:0x5b4630,p:0x32401f,g:0x4a3520,gt:0x9fcf3f,sh:0x4a3520,so:0x2a1d10,sa:0x9fcf3f,armor:'plate',ac:0x4f7a26,am:[.55,0,0,6],def:.08,sta:.15},
 {id:'arcade',n:'High Score',d:'Light-piped suit from Neon Arcade.',cost:1500,s:0x14152a,p:0x101120,g:0x15162a,gt:0x22e6ff,sh:0x191a30,so:0xff2fa0,sa:0xff2fa0,armor:'neon',ac:0x22e6ff,ult:.2},
 {id:'chef',n:'Sous Titan',d:'Kitchen whites. Mostly gravy-proof.',cost:800,s:0xd8d4ca,p:0x4a5058,g:0xf0ede6,gt:0xd23b2e,sh:0x222222,so:0x111111,sa:0xd23b2e,armor:'apron',ac:0xd9d4c8,hp:.08},
 {id:'titan',n:'Titan Prime',d:'Earned, not bought: beat the Shadow Titan.',cost:-1,s:0x17130f,p:0x14110e,g:0xc98a2b,gt:0xffc04d,sh:0xc98a2b,so:0x2a1c0c,sa:0xffc04d,armor:'plate',ac:0xd79a35,am:[.24,1,0,5],def:.15,ult:.25,cape:0x7a1410},
 {id:'shadow',n:'The Shadow',d:'Win the Mirror Match to wear the other you.',cost:-1,s:0x16121f,p:0x0c0a12,g:0x2a1846,gt:0xa04dff,sh:0x120e1a,so:0xa04dff,sa:0xa04dff,armor:'neon',ac:0x8a3dff,dmg:.12,cape:0x140c22}];
export const WEAPONS=[
 {id:'fists',n:'Taped fists',d:'Fast and honest.',cost:0,dmg:1,reach:0,spd:1},
 {id:'pencil',n:'Pencil staff',d:'HB. Long reach, bigger sweeps.',cost:250,dmg:1.15,reach:.9,spd:.94},
 {id:'needle',n:'Needle rapier',d:'Quick, sharp, crits more often.',cost:700,dmg:1.05,reach:.7,spd:1.12,crit:.18},
 {id:'mallet',n:'Eraser mallet',d:'Slow. Rubs problems out.',cost:900,dmg:1.55,reach:.55,spd:.8,kb:1.6},
 {id:'match',n:'Matchstick',d:'Lit end first. Burns on hit.',cost:1200,dmg:1.2,reach:.75,spd:1,burn:1}];
export const GEAR=[
 {id:'none',n:'Nothing',d:'Travel light.',cost:0},
 {id:'cap',n:'Bottle-cap shield',d:'Blocking costs 40% less stamina.',cost:300,block:.4},
 {id:'cape',n:'Napkin cape',d:'Longer air time after a jump.',cost:350,cape:0xc8321f,air:.18},
 {id:'goggles',n:'Bead goggles',d:'Shows hidden treasure from further away.',cost:400,see:1},
 {id:'pack',n:'Matchbox pack',d:'Coins fly to you from twice as far.',cost:500,mag:1},
 {id:'phones',n:'Earbud cans',d:'Combo meter lasts 1 second longer.',cost:650,combo:1}];
function body(j,p,S,G){const sk={k:.03,c:0xb98460,m:[.52,0,0,2]},s={k:.035,c:S.s,m:[.9,0,0,1]},pt={k:.03,c:S.p,m:[.82,0,0,4]},gl={k:.018,c:S.g,m:S.armor==='plate'?[.35,.9,0,5]:[.55,0,0,5]},gt={k:.004,c:S.gt,m:[.5,0,S.armor==='neon'?1:0,0]},P=[];
  P.push(C(0,1.28,-.01,0,1.42,-.005,.072,.068,{...sk,b:'chest'}));
  // shirt: chest, lats, belly, loose hem, collar
  P.push(E(0,1.17,.0,.175,.135,.108,{...s,b:'chest'}),...mir(E(.075,1.195,.04,.085,.062,.055,{...s,k:.07,b:'chest'}),E(.115,1.25,-.01,.09,.055,.072,{...s,b:'chest'}),E(.155,1.12,-.02,.045,.10,.07,{...s,b:'chest'})),
    E(0,1.02,.0,.148,.15,.100,{...s,k:.06,b:'spine'}),C(-.055,.93,0,.055,.93,0,.112,.112,{...s,b:'spine'}),B(0,.865,.002,.160,.085,.115,.075,{...s,k:.05,b:'hips'}),
    Y(0,.755,0,.24,.045,.01,{op:'s',k:.008}),T(0,1.345,.004,.072,.013,{...s,k:.012,b:'chest',rot:[14,0,0]}));
  for(let i=0;i<5;i++)P.push(C(-.12+i*.055,.86+.02*(i%2),.105-Math.abs(i-2)*.012,-.09+i*.05,.99,.09-Math.abs(i-2)*.01,.010,.004,{...s,k:.02,b:'spine'}));
  // sleeves
  for(const[n,x]of[['L',1],['R',-1]]){const a=j['arm'+n],f=j['fore'+n],h=j['hand'+n],m=a.clone().lerp(f,.62),d=h.clone().sub(f).normalize(),q=(t,ox=0,oy=0,oz=0)=>{const v=f.clone().lerp(h,t);return[v.x+ox,v.y+oy,v.z+oz]};
    P.push(C(a.x,a.y,a.z,m.x,m.y,m.z,.062,.068,{...s,k:.05,b:'arm'+n}),C(m.x,m.y,m.z,m.x+d.x*.012,m.y+d.y*.012,m.z,.066,.066,{...s,k:.01,b:'arm'+n}));
    P.push(C(a.x,a.y,a.z,f.x,f.y,f.z,.055,.047,{...sk,k:.004,b:'arm'+n}),E(a.x+(f.x-a.x)*.72,a.y+(f.y-a.y)*.72,.02,.052,.05,.048,{...sk,k:.02,b:'arm'+n}),
      C(...q(0),...q(.45),.047,.051,{...sk,k:.02,b:'fore'+n}),C(...q(.45),...q(.95),.051,.036,{...sk,k:.02,b:'fore'+n}));
    // glove: cuff, wrap band, palm, knuckles, thumb
    P.push(C(...q(.55),...q(.92),.053,.046,{...gl,k:.006,b:'fore'+n}),C(...q(.60),...q(.64),.0565,.0565,{...gt,b:'fore'+n}),C(...q(.86),...q(.89),.050,.050,{...gt,b:'fore'+n}));
    const c=q(1.12),kx=d.x*.042,ky=d.y*.042;P.push(E(c[0],c[1],c[2],.056,.054,.058,{...gl,k:.02,b:'hand'+n}));
    for(let i=0;i<4;i++){const z=-.036+i*.024;P.push(C(c[0]+kx-d.y*x*.02,c[1]+ky+d.x*x*.02,z,c[0]+kx*1.15+d.y*x*.022,c[1]+ky*1.15-d.x*x*.022,z,.0165,.0165,{...gl,k:.007,b:'hand'+n}))}
    P.push(C(c[0]+d.y*x*.03,c[1]-d.x*x*.03,.035,c[0]+kx*.8+d.y*x*.045,c[1]+ky*.8-d.x*x*.045,.048,.017,.015,{...gl,k:.008,b:'hand'+n}));
    if(S.armor==='plate')P.push(E(a.x+x*.03,a.y+.03,0,.098,.078,.098,{k:.006,c:S.ac,m:S.am,b:'arm'+n}),E(a.x+x*.055,a.y-.018,0,.092,.05,.09,{k:.006,c:S.ac,m:S.am,b:'arm'+n}),C(...q(.18),...q(.5),.062,.058,{k:.006,c:S.ac,m:S.am,b:'fore'+n}));
    if(S.armor==='neon')P.push(C(a.x,a.y+.074,0,m.x+x*.045,m.y+.06,0,.008,.008,{k:.002,c:S.ac,m:[.3,0,1,0],b:'arm'+n}))}
  // cargo pants with thigh pockets, knee seams, cuffs
  P.push(E(0,.81,-.008,.140,.085,.108,{...pt,k:.012,b:'hips'}));
  for(const[n,x]of[['L',1],['R',-1]]){const l=j['leg'+n],k=j['shin'+n],f=j['foot'+n];
    P.push(C(l.x,l.y-.01,0,k.x,k.y,.004,.088,.068,{...pt,k:.05,b:'leg'+n}),C(k.x,k.y,.004,f.x,f.y+.07,-.004,.068,.062,{...pt,k:.03,b:'shin'+n}),
      E(f.x,f.y+.085,.0,.074,.036,.078,{...pt,k:.012,b:'shin'+n}),E(k.x,k.y+.005,.045,.05,.05,.035,{...pt,k:.02,b:'shin'+n}),
      B(l.x+x*.078,.61,.0,.026,.068,.056,.014,{...pt,k:.008,b:'leg'+n}),B(l.x+x*.086,.665,.0,.025,.022,.062,.010,{...pt,k:.004,b:'leg'+n}));
    for(let i=0;i<3;i++)P.push(T(k.x,k.y-.10-i*.05,.0,.062,.009,{...pt,k:.018,b:'shin'+n,rot:[8-i*9,0,x*(6-i*5)]}));
    // sneakers
    const w={k:.006,c:S.so,m:[.6,0,S.armor==='neon'?.8:0,0],b:'foot'+n},u={k:.02,c:S.sh,m:[.62,0,0,1],b:'foot'+n};
    P.push(C(f.x,.042,-.045,f.x+x*.008,.040,.115,.052,.050,u),E(f.x,.075,-.01,.054,.062,.066,u),E(f.x+x*.006,.052,.105,.052,.042,.062,{...u,k:.012}),
      B(f.x+x*.004,.014,.035,.056,.016,.132,.014,w),C(f.x,.088,.035,f.x+x*.004,.066,.095,.018,.016,{k:.006,c:S.sa,m:[.6,0,0,1],b:'foot'+n}),C(f.x-.03,.082,.055,f.x+.03,.082,.055,.007,.007,{...w,k:.002}),C(f.x-.032,.072,.080,f.x+.032,.072,.080,.007,.007,{...w,k:.002}),E(f.x,.06,-.082,.034,.03,.02,{k:.006,c:S.sa,m:[.6,0,0,0],b:'foot'+n}));
    if(S.armor==='plate')P.push(E(k.x,k.y,.052,.062,.066,.045,{k:.006,c:S.ac,m:S.am,b:'shin'+n}))}
  if(S.armor==='plate')P.push(E(0,1.17,.022,.182,.128,.108,{k:.006,c:S.ac,m:S.am,b:'chest'}),C(0,1.27,.122,0,1.08,.13,.016,.010,{k:.012,c:S.gt,m:[.3,.9,0,5],b:'chest'}),T(0,.94,0,.125,.022,{k:.006,c:0x3a2718,m:[.7,0,0,6],b:'hips'}),B(0,.94,.122,.030,.024,.012,.006,{k:.002,c:S.gt,m:[.3,1,0,5],b:'hips'}));
  if(S.armor==='rig')P.push(B(0,1.13,.10,.12,.075,.03,.02,{k:.006,c:S.ac,m:[.8,0,0,4],b:'chest'}),...mir(C(.09,1.33,.03,.085,1.10,.12,.017,.017,{k:.004,c:S.ac,m:[.8,0,0,4],b:'chest'})),...[-.075,0,.075].map(x=>B(x,1.07,.125,.032,.045,.022,.010,{k:.003,c:S.ac,m:[.8,0,0,4],b:'chest'})),T(0,.93,0,.122,.02,{k:.004,c:S.ac,m:[.8,0,0,4],b:'hips'}));
  if(S.armor==='apron')P.push(B(0,.99,.105,.115,.17,.014,.012,{k:.01,c:S.ac,m:[.9,0,0,1],b:'spine'}),B(0,.75,.112,.125,.11,.012,.01,{k:.01,c:S.ac,m:[.9,0,0,1],b:'hips'}),T(0,.93,0,.118,.014,{k:.004,c:S.ac,m:[.9,0,0,1],b:'hips'}));
  if(S.armor==='neon')P.push(...mir(C(.05,1.29,.085,.03,1.10,.118,.007,.007,{k:.002,c:S.ac,m:[.3,0,1,0],b:'chest'}),C(.03,1.10,.118,.10,.96,.10,.007,.007,{k:.002,c:S.ac,m:[.3,0,1,0],b:'spine'}),C(.165,.80,.03,.16,.5,.03,.007,.007,{k:.002,c:S.ac,m:[.3,0,1,0],b:'legL'})),E(0,1.19,.112,.028,.028,.012,{k:.002,c:S.gt,m:[.3,0,1.2,0],b:'chest'}));
  const cc=G.cape||S.cape;if(cc){const c={k:.03,c:cc,m:[.92,0,0,1]};for(let i=-3;i<=3;i++)P.push(C(i*.035,1.30,-.10-.01*(3-Math.abs(i)),i*.048,1.0,-.15-(i&1)*.012,.018,.018,{...c,b:'capeA'}),C(i*.048,1.0,-.15-(i&1)*.012,i*.062,.52,-.17-(i&1)*.02,.018,.013,{...c,b:'capeB'}));P.push(...mir(C(.10,1.31,-.08,.06,1.33,.075,.016,.014,{...c,k:.01,b:'chest'})))}
  if(G.id==='pack')P.push(B(0,1.13,-.15,.095,.12,.055,.012,{k:.004,c:0xc8402c,m:[.85,0,0,0],b:'chest'}),B(0,1.13,-.15,.099,.05,.058,.010,{k:.002,c:0xe9d9a8,m:[.9,0,0,0],b:'chest'}),...mir(C(.085,1.33,.01,.08,1.08,.11,.012,.012,{k:.003,c:0x7a5a34,m:[.8,0,0,4],b:'chest'})));
  return P}
export function weaponMesh(id){let P;const m=(c,r=.5,me=0,e=0,d=0)=>({c,m:[r,me,e,d],k:.004});
  if(id==='pencil')P=[C(0,-.62,0,0,.62,0,.034,.034,m(0xf2a51d,.42,0,0,5)),...[0,1,2].map(i=>B(0,0,0,.036,.62,.0175,.004,{...m(0xf2a51d,.42,0,0,5),rot:[0,i*60,0]})),C(0,.62,0,0,.76,0,.036,.010,m(0xe3bd8a,.85,0,0,6)),C(0,.75,0,0,.80,0,.011,.003,m(0x222226,.4)),C(0,-.62,0,0,-.70,0,.039,.039,m(0xb9bec6,.3,1,0,5)),C(0,-.72,0,0,-.79,0,.036,.036,m(0xe58a86,.9))];
  if(id==='needle')P=[C(0,-.16,0,0,.05,0,.022,.022,m(0x7a2f24,.8,0,0,1)),E(0,.07,0,.075,.02,.075,m(0xd9a441,.3,1,0,5)),C(0,.05,0,0,.98,0,.015,.003,m(0xd6dbe2,.16,1)),T(0,-.20,0,.03,.010,{...m(0xd6dbe2,.16,1),rot:[90,0,0]})];
  if(id==='mallet')P=[C(0,-.42,0,0,.52,0,.026,.026,m(0xb98a52,.6,0,0,6)),B(0,.60,0,.12,.13,.24,.035,m(0xe7e3da,.92,0,0,6)),B(0,.60,-.06,.125,.135,.12,.02,m(0x2f63b8,.8)),B(0,.60,-.06,.127,.137,.05,.02,m(0xe9e6df,.8))];
  if(id==='match')P=[B(0,.12,0,.026,.60,.026,.006,m(0xe0bd86,.9,0,0,6)),E(0,.76,0,.050,.075,.050,m(0xff5a12,.8,0,1.6,6)),C(0,.64,0,0,.70,0,.028,.036,m(0x2a1a12,.95,0,0,6))];
  if(id==='capshield'){P=[Y(0,0,0,.25,.028,.016,m(0xd23b2e,.35,.55,0,5)),Y(0,-.03,0,.215,.03,.008,{op:'s',k:.01}),Y(0,.022,0,.13,.012,.006,m(0xf3efe6,.4,.3,0,5))];for(let i=0;i<21;i++){const a=i/21*6.283;P.push(E(Math.cos(a)*.252,-.012,Math.sin(a)*.252,.024,.036,.024,{...m(0xd23b2e,.35,.55,0,5),k:.012}))}}
  if(!P)return null;const g=sculpt(P,{res:.0085}),x=new THREE.Mesh(g,creature());x.castShadow=true;return x}
function headGear(S,G){const P=[],px=k=>k;if(S.plume){const c={k:8,c:S.ac,m:S.am};P.push(E(2,74,-28,96,66,96,c),E(0,28,30,90,48,140,{op:'s',k:6}),Y(2,58,-26,101,7,5,{...c,k:4}));for(let i=0;i<7;i++)P.push(C(2,140-Math.abs(i-2)*5,30-i*24,2,166-(i-2)**2*5,22-i*28,10,7,{k:10,c:S.plume,m:[.9,0,0,3]}))}
  if(S.armor==='rig')P.push(E(2,80,-28,99,70,100,{k:8,c:S.ac,m:[.5,0,0,5]}),E(0,16,30,120,58,160,{op:'s',k:6}),Y(2,66,-24,108,5,4,{k:10,c:S.ac,m:[.5,0,0,5]}));
  if(S.armor==='apron'){for(let i=0;i<9;i++){const a=i/9*6.283;P.push(E(2+Math.cos(a)*52,162,-28+Math.sin(a)*52,40,36,40,{k:14,c:0xf7f5f0,m:[.95,0,0,1]}))}P.push(E(2,170,-28,50,36,50,{k:14,c:0xf7f5f0,m:[.95,0,0,1]}),Y(2,122,-24,82,26,8,{k:5,c:0xf7f5f0,m:[.95,0,0,1]}))}
  if(S.id==='shadow'||S.id==='night')P.push(T(0,64,-18,82,8,{k:4,c:S.gt,m:[.5,0,S.id==='shadow'?1:0,1],rot:[-8,0,0]}));
  if(S.id==='titan')P.push(T(0,66,-18,84,7,{k:3,c:S.ac,m:S.am,rot:[-8,0,0]}),...[-2,-1,0,1,2].map(i=>C(i*20,72,62-i*i*7,i*23,104-Math.abs(i)*9,66-i*i*7,7,2,{k:4,c:S.ac,m:S.am})));
  if(S.id==='leaf')P.push(T(0,64,-18,82,5,{k:3,c:0x5b4630,m:[.8,0,0,6],rot:[-8,0,0]}),...mir(E(72,82,-10,8,34,18,{k:3,c:0x6f9a2e,m:[.5,0,0,6],rot:[-30,10,-24]})));
  if(G.id==='goggles')P.push(T(0,72,-18,85,6,{k:3,c:0x3a2718,m:[.8,0,0,4],rot:[-14,0,0]}),...mir(T(30,72,70,22,7,{k:3,c:0xc98a2b,m:[.3,1,0,5],rot:[70,14,0]}),E(30,72,70,20,20,6,{k:2,c:0x2fb7c9,m:[.05,.2,.25,0],rot:[-20,14,0]})));
  if(G.id==='phones')P.push(...mir(E(92,-22,-6,15,34,32,{k:6,c:0x1b1d22,m:[.4,0,0,0]}),E(103,-22,-6,6,20,19,{k:3,c:0xff6a13,m:[.4,0,.6,0]})),...Array.from({length:12},(_,i)=>{const a=i/12*Math.PI,b=(i+1)/12*Math.PI;return C(Math.cos(a)*94,-4+Math.sin(a)*146,-20,Math.cos(b)*94,-4+Math.sin(b)*146,-20,8,8,{k:5,c:0x1b1d22,m:[.4,0,0,0]})}));
  return P.length?sculpt(P,{res:4.2,cs:1.2}):null}
let faceTex=null;const heads={},bodies={};
export async function loadFace(){faceTex=await new THREE.TextureLoader().loadAsync('face.png');faceTex.colorSpace=THREE.SRGBColorSpace;faceTex.anisotropy=8;faceTex.generateMipmaps=true}
export class Hero extends Humanoid{
  constructor(o={}){const S=SKINS.find(s=>s.id===o.skin)||SKINS[0],G=GEAR.find(s=>s.id===o.gear)||GEAR[0],key=S.id+G.id,ex=bodies[key];
    super((j,p)=>body(j,p,S,G),{},{res:o.res||.0125,geo:ex,ws:.04});bodies[key]=this.geo;this.skin=S;this.gear=G;
    const hg=heads[0]||(heads[0]=headGeo({}));this.headMat=creature({face:faceTex,scale:HS});const h=this.head=new THREE.Mesh(hg,this.headMat);h.castShadow=h.receiveShadow=true;h.scale.setScalar(HS);h.position.set(-PIV[0]*HS,-PIV[1]*HS-.012,-PIV[2]*HS+.004);h.frustumCulled=false;this.b.head.add(h);
    const gg=heads['g'+key]!==undefined?heads['g'+key]:(heads['g'+key]=headGear(S,G));this.mats=[this.mat,this.headMat];if(gg){const m=creature({scale:HS}),x=new THREE.Mesh(gg,m);x.castShadow=true;x.frustumCulled=false;h.add(x);this.mats.push(m)}
    if(S.id==='shadow'||o.shadow){this.headMat.userData.u.uTint.value.set(.42,.30,.62,.55)}
    if(o.shadow)this.mat.userData.u.uTint.value.set(.42,.30,.62,.35);
    if(G.id==='cap'){const s=weaponMesh('capshield');s.position.set(.06,.03,0);s.rotation.set(0,0,-Math.PI/2-.7);this.b.foreL.add(s);s.position.set(.10,-.02,0);this.shield=s}
    this.setWeapon(o.weapon||'fists');this.blink=0;this.nb=2;this.ex={mouth:0,brow:0,smile:0};this.exT={mouth:0,brow:0,smile:0};this.hold=0}
  setWeapon(id){this.wm?.removeFromParent();this.weapon=WEAPONS.find(w=>w.id===id)||WEAPONS[0];this.wm=weaponMesh(this.weapon.id);if(this.wm){const b=this.b.handR,a=this.p.ang*Math.PI/180;this.wm.rotation.set(Math.PI/2-.12,0,0);this.wm.position.set(-Math.cos(a)*.055,-Math.sin(a)*.055,.05);if(this.weapon.id==='pencil')this.wm.position.z=.28;b.add(this.wm)}}
  face(m){Object.assign(this.exT,{mouth:0,brow:0,smile:0},m)}
  express(dt){this.nb-=dt;if(this.nb<0){this.blink=1;this.nb=rnd(1.8,4.5)}this.blink=Math.max(0,this.blink-dt*7);const e=this.ex,t=this.exT,u=this.headMat.userData.u;for(const k in e)e[k]=damp(e[k],t[k],16,dt);
    u.uBlink.value=Math.max(Math.sin(clamp(this.blink)*Math.PI),this.shut||0);u.uMouth.value=e.mouth;u.uBrow.value=e.brow;u.uSmile.value=e.smile}
  update(dt,k){super.update(dt,k);this.express(dt)}
  each(f){for(const m of this.mats)f(m.userData.u)}
}
