// Humanoid rig: one skinned mesh, flat bones, poses authored as hand/foot targets and solved with two-bone IK.
import * as THREE from 'three';
import {sculpt} from './sdf.js';import {creature} from './mats.js';import {clamp,lerp,ease,TAU} from './util.js';
export const BN=['hips','spine','chest','head','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR','capeA','capeB'];
export const BI=Object.fromEntries(BN.map((n,i)=>[n,i]));
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
export const PROP={hip:.84,spine:.95,chest:1.10,head:1.38,shX:.205,shY:1.265,up:.245,fo:.225,ang:42,legX:.095,th:.37,shin:.37,ank:.085};
const D0={hip:[0,0,0],hr:[0,0,0],sp:[0,0,0],hd:[0,0,0],L:[.12,-.93,.12],R:[-.12,-.93,.12],el:0,er:0,fL:[0,0,0,0],fR:[0,0,0,0]};
export function P(o={},base=D0){const d={...base,...o};return Float32Array.of(...d.hip,...d.hr,...d.sp,...d.hd,...d.L,...d.R,d.el,d.er,...d.fL,...d.fR)}
export const PN=28;
const G={L:[-.10,.02,.62],R:[.08,-.10,.50],hr:[0,-.35,0],sp:[.10,.15,0],hip:[0,-.05,0],hd:[0,.2,0],fL:[.05,0,.18,0],fR:[-.08,0,-.18,.1]};
const g=o=>P(o,{...D0,...G});
export const guard=g();
// clip = {d: seconds, k: [[time 0..1, pose, easing]], hit:[t0,t1]}
const clip=(d,k,o={})=>({d,k,...o});
export const CL={
 idle:clip(2.6,[[0,g()],[.5,g({hip:[0,-.075,0],L:[-.10,-.02,.60],R:[.08,-.14,.49],sp:[.13,.15,0]})],[1,g()]],{loop:1}),
 relax:clip(3.4,[[0,P({sp:[.02,0,0],el:.2,er:.2})],[.5,P({hip:[0,-.012,0],sp:[.05,0,0],hd:[-.03,.1,0],L:[.14,-.92,.10],R:[-.14,-.92,.10]})],[1,P({sp:[.02,0,0],el:.2,er:.2})]],{loop:1}),
 jab:clip(.26,[[0,g()],[.28,g({sp:[.1,.45,0],L:[.0,-.05,.40]})],[.5,g({hip:[0,-.06,.10],hr:[0,-.5,0],sp:[.16,-.5,0],L:[-.28,.05,1.0],R:[.12,-.05,.42]}),'out'],[.68,g({hip:[0,-.06,.10],hr:[0,-.5,0],sp:[.16,-.45,0],L:[-.26,.05,.97],R:[.12,-.05,.42]})],[1,g()]],{hit:[.4,.68]}),
 cross:clip(.32,[[0,g()],[.28,g({hr:[0,-.6,0],sp:[.05,-.35,0],R:[.0,-.12,.22]})],[.5,g({hip:[0,-.08,.16],hr:[0,.45,0],sp:[.22,.75,0],R:[.30,.06,1.02],L:[-.05,-.05,.35],fR:[-.05,.02,-.2,.6]}),'out'],[.7,g({hip:[0,-.08,.16],hr:[0,.45,0],sp:[.22,.7,0],R:[.28,.06,.98],L:[-.05,-.05,.35],fR:[-.05,.02,-.2,.6]})],[1,g()]],{hit:[.4,.7]}),
 hook:clip(.36,[[0,g()],[.3,g({sp:[.05,.7,.1],L:[.55,-.1,.3],el:.9})],[.55,g({hip:[0,-.08,.12],hr:[0,-.7,0],sp:[.15,-.85,-.1],L:[-.55,.05,.75],el:1}),'out'],[.75,g({hip:[0,-.08,.1],hr:[0,-.6,0],sp:[.1,-.8,0],L:[-.6,.0,.6],el:1})],[1,g()]],{hit:[.4,.72]}),
 kick:clip(.46,[[0,g()],[.28,g({hip:[0,-.02,.02],hr:[-.05,-.7,0],sp:[.1,-.2,0],fR:[-.05,.45,.1,.5],fL:[.02,0,.05,0]})],[.5,g({hip:[0,.0,.10],hr:[-.45,.9,.1],sp:[-.15,.1,0],fR:[.12,.95,.95,-.3],fL:[.02,0,.05,0],L:[.3,-.2,.4],R:[-.35,-.4,.1]}),'out'],[.68,g({hip:[0,0,.10],hr:[-.4,1.1,.1],sp:[-.1,.1,0],fR:[.2,.85,.85,-.3],L:[.3,-.2,.4],R:[-.35,-.4,.1]})],[1,g()]],{hit:[.38,.7]}),
 heavy:clip(.62,[[0,g()],[.38,g({hip:[0,-.12,-.12],hr:[0,-.8,0],sp:[-.05,-.6,0],R:[-.35,.15,-.45],L:[-.05,.1,.6],er:.6}),'io'],[.56,g({hip:[0,-.16,.30],hr:[.1,.6,0],sp:[.35,.95,0],R:[.34,.0,1.05],L:[.3,-.4,-.1],fL:[.05,0,.45,0],fR:[-.08,.04,-.35,.8]}),'out'],[.76,g({hip:[0,-.18,.30],hr:[.1,.6,0],sp:[.4,.95,0],R:[.32,-.05,1.0],L:[.3,-.4,-.1],fL:[.05,0,.45,0],fR:[-.08,.04,-.35,.8]})],[1,g()]],{hit:[.48,.72]}),
 upper:clip(.58,[[0,g()],[.3,g({hip:[0,-.32,-.02],hr:[.15,-.5,0],sp:[.35,-.5,0],R:[-.1,-.75,.2],L:[-.1,.05,.55]}),'io'],[.52,g({hip:[0,.10,.12],hr:[-.1,.5,0],sp:[-.35,.6,0],R:[.22,.80,.55],L:[.1,-.4,.2],fR:[-.05,.1,-.1,.8]}),'out'],[.75,g({hip:[0,.08,.12],hr:[-.1,.5,0],sp:[-.35,.55,0],R:[.2,.85,.4],L:[.1,-.4,.2],fR:[-.05,.08,-.1,.8]})],[1,g()]],{hit:[.36,.62]}),
 spin:clip(.62,[[0,g()],[.22,g({hip:[0,-.12,0],hr:[0,-1.1,0],sp:[.1,-.4,0]}),'io'],[.5,g({hip:[0,.12,.15],hr:[-.2,3.4,0],sp:[0,.3,0],fR:[-.1,.85,.95,0],fL:[0,.15,0,.3],L:[.5,-.3,.1],R:[-.5,-.3,.1]}),'out'],[.72,g({hip:[0,.05,.15],hr:[-.1,5.0,0],sp:[.05,.2,0],fR:[-.1,.45,.5,0],L:[.4,-.3,.2],R:[-.4,-.3,.2]})],[1,g({hr:[0,5.933,0]})]],{hit:[.32,.7],spin:1}),
 airL:clip(.34,[[0,g({fL:[0,.25,.1,.4],fR:[0,.35,-.1,.6]})],[.3,g({hr:[-.1,-.6,0],fR:[0,.5,.1,.5],fL:[0,.3,0,.5]})],[.52,g({hr:[-.3,.5,0],sp:[.1,.2,0],fR:[.05,.62,1.0,-.2],fL:[0,.45,-.2,.7]}),'out'],[1,g({fL:[0,.25,.1,.4],fR:[0,.35,-.1,.6]})]],{hit:[.34,.72]}),
 airP:clip(.34,[[0,g({fL:[0,.25,.1,.4],fR:[0,.35,-.1,.6]})],[.3,g({sp:[.1,-.5,0],R:[0,.2,.1]})],[.52,g({sp:[.35,.8,0],R:[.3,-.05,1.02],fL:[0,.3,.1,.4],fR:[0,.45,-.3,.8]}),'out'],[1,g({fL:[0,.25,.1,.4],fR:[0,.35,-.1,.6]})]],{hit:[.34,.72]}),
 slamUp:clip(.28,[[0,g()],[1,g({hip:[0,.05,0],sp:[-.45,0,0],L:[-.35,.85,-.05],R:[.35,.85,-.05],fL:[0,.45,-.15,.8],fR:[0,.45,-.15,.8]}),'out']],{hold:1}),
 slam:clip(.42,[[0,g({hip:[0,-.45,.1],sp:[.8,0,0],hd:[-.4,0,0],L:[-.25,-.85,.55],R:[.25,-.85,.55],fL:[.12,0,.15,0],fR:[-.12,0,-.1,.3]})],[.5,g({hip:[0,-.45,.1],sp:[.8,0,0],hd:[-.4,0,0],L:[-.25,-.85,.55],R:[.25,-.85,.55],fL:[.12,0,.15,0],fR:[-.12,0,-.1,.3]})],[1,g()]],{hit:[0,.2]}),
 block:clip(.12,[[0,g()],[1,g({hip:[0,-.12,0],hr:[0,-.1,0],sp:[.22,0,0],L:[-.32,.12,.52],R:[.32,.12,.52],el:.35,er:.35,fL:[.06,0,.2,0],fR:[-.1,0,-.2,.1]}),'out']],{hold:1}),
 parry:clip(.34,[[0,g({L:[-.3,.1,.5]})],[.3,g({hr:[0,.3,0],sp:[-.05,.5,0],L:[.55,.35,.65],el:.4}),'out'],[1,g()]]),
 hurt:clip(.34,[[0,g()],[.25,g({hip:[0,-.06,-.14],sp:[-.4,.3,.1],hd:[-.35,.2,.1],L:[.3,-.2,.45],R:[-.3,-.3,.45]}),'out'],[1,g()]]),
 hurt2:clip(.34,[[0,g()],[.25,g({hip:[0,-.1,-.1],sp:[.6,-.3,0],hd:[.4,0,0],L:[-.1,-.5,.4],R:[.1,-.5,.45]}),'out'],[1,g()]]),
 fly:clip(.5,[[0,g({hip:[0,0,0],hr:[-.9,0,0],sp:[.4,0,0],hd:[.4,0,0],L:[.4,.2,.7],R:[-.4,.2,.7],fL:[.1,.25,.65,-.2],fR:[-.1,.4,.55,-.2]})]],{hold:1}),
 down:clip(.4,[[0,g({hip:[0,-.86,-.1],hr:[-1.5,0,0],sp:[0,0,0],hd:[.3,0,0],L:[.75,-.45,.0],R:[-.75,-.45,.0],fL:[.15,.02,.95,-1.2],fR:[-.15,.12,.8,-1.0]})]],{hold:1}),
 rise:clip(.5,[[0,g({hip:[0,-.86,-.1],hr:[-1.4,0,0],fL:[.15,.02,.9,-1],fR:[-.15,.1,.8,-1]})],[.5,g({hip:[0,-.55,0],hr:[-.1,0,0],sp:[.7,0,0],L:[.3,-.8,.4],R:[-.2,-.8,.3]}),'io'],[1,g()]]),
 stun:clip(1.1,[[0,g({hip:[-.03,-.12,0],hr:[0,0,.08],sp:[.45,0,.1],hd:[.4,.2,.2],L:[.1,-.85,.3],R:[-.1,-.85,.3]})],[.5,g({hip:[.03,-.14,0],hr:[0,0,-.08],sp:[.5,0,-.1],hd:[.4,-.2,-.2],L:[.1,-.85,.35],R:[-.1,-.85,.35]}),'io'],[1,g({hip:[-.03,-.12,0],hr:[0,0,.08],sp:[.45,0,.1],hd:[.4,.2,.2],L:[.1,-.85,.3],R:[-.1,-.85,.3]}),'io']],{loop:1}),
 cast:clip(.5,[[0,g()],[.4,g({hip:[0,-.18,-.05],sp:[.2,-.5,0],L:[-.1,-.4,.35],R:[-.1,-.5,.0],er:.5}),'io'],[.62,g({hip:[0,-.05,.1],sp:[-.05,.4,0],L:[-.05,.12,.98],R:[.05,.12,.98]}),'out'],[1,g()]]),
 roar:clip(1.3,[[0,g()],[.3,g({hip:[0,-.3,0],sp:[.55,0,0],hd:[.3,0,0],L:[-.2,-.5,.45],R:[.2,-.5,.45]}),'io'],[.5,g({hip:[0,.0,0],sp:[-.42,0,0],hd:[-.4,0,0],L:[.72,.15,.15],R:[-.72,.15,.15],el:.4,er:.4,fL:[.12,0,.1,0],fR:[-.12,0,-.1,0]}),'back'],[.85,g({hip:[0,.0,0],sp:[-.38,0,0],hd:[-.4,0,0],L:[.75,.12,.2],R:[-.75,.12,.2],el:.4,er:.4,fL:[.12,0,.1,0],fR:[-.12,0,-.1,0]})],[1,g()]]),
 throw:clip(.6,[[0,g()],[.42,g({hip:[0,-.05,-.1],sp:[-.2,-.8,0],R:[-.45,.45,-.35],L:[-.1,.2,.7],er:.5}),'io'],[.62,g({hip:[0,-.1,.2],hr:[0,.4,0],sp:[.4,.7,0],R:[.25,.1,.95],L:[.3,-.5,0]}),'out'],[1,g()]],{hit:[.52,.6]}),
 aim:clip(.2,[[0,g()],[1,g({hr:[0,.5,0],sp:[.08,.2,0],R:[.3,.02,.72],L:[-.3,.0,.92],hd:[.05,-.55,.12]}),'out']],{hold:1}),
 over:clip(.8,[[0,g()],[.5,g({hip:[0,.02,-.08],sp:[-.5,0,0],L:[-.35,.92,-.1],R:[.35,.92,-.1],hd:[-.2,0,0]}),'io'],[.64,g({hip:[0,-.32,.2],hr:[.2,0,0],sp:[.85,0,0],hd:[-.5,0,0],L:[-.28,-.55,.8],R:[.28,-.55,.8],fL:[.08,0,.4,0]}),'in'],[.84,g({hip:[0,-.32,.2],hr:[.2,0,0],sp:[.85,0,0],hd:[-.5,0,0],L:[-.28,-.55,.8],R:[.28,-.55,.8],fL:[.08,0,.4,0]})],[1,g()]],{hit:[.58,.74]}),
 sweep:clip(.7,[[0,g()],[.42,g({hip:[0,-.1,-.05],hr:[0,-.7,0],sp:[.05,-.9,0],R:[-.75,.0,-.35],L:[-.1,0,.5],er:.4}),'io'],[.64,g({hip:[0,-.14,.2],hr:[0,.6,0],sp:[.2,1.0,0],R:[.55,-.05,.8],L:[.4,-.4,.0]}),'out'],[.8,g({hip:[0,-.14,.2],hr:[0,.7,0],sp:[.2,1.1,0],R:[.75,-.15,.4],L:[.4,-.4,.0]})],[1,g()]],{hit:[.46,.72]}),
 stab:clip(.6,[[0,g()],[.45,g({hip:[0,-.12,-.18],hr:[0,-.7,0],sp:[.05,-.4,0],R:[-.15,-.1,-.4],L:[-.2,.1,.8]}),'io'],[.62,g({hip:[0,-.25,.5],hr:[.1,.7,0],sp:[.2,.5,0],R:[.25,.08,1.05],L:[.4,-.1,-.4],fL:[.05,0,.7,0],fR:[-.05,.03,-.4,.8]}),'out'],[.82,g({hip:[0,-.25,.5],hr:[.1,.7,0],sp:[.2,.5,0],R:[.25,.08,1.02],L:[.4,-.1,-.4],fL:[.05,0,.7,0],fR:[-.05,.03,-.4,.8]})],[1,g()]],{hit:[.52,.76]}),
 grab:clip(.36,[[0,g()],[.45,g({hip:[0,-.12,.18],sp:[.35,0,0],L:[-.18,-.1,1.0],R:[.18,-.1,1.0]}),'out'],[1,g({sp:[-.1,0,0],L:[-.3,.8,.25],R:[.3,.8,.25]}),'io']]),
 carry:clip(1,[[0,g({hip:[0,-.03,0],hr:[0,0,0],sp:[-.12,0,0],hd:[0,0,0],L:[-.3,.9,.12],R:[.3,.9,.12],fL:[.05,0,.05,0],fR:[-.05,0,-.05,0]})]],{hold:1}),
 toss:clip(.36,[[0,g({sp:[-.35,0,0],L:[-.3,.85,-.15],R:[.3,.85,-.15]})],[.45,g({hip:[0,-.12,.2],sp:[.5,0,0],L:[-.15,.15,1.0],R:[.15,.15,1.0]}),'out'],[1,g()]]),
 win:clip(1.8,[[0,P({sp:[.02,0,0]})],[.3,P({hip:[0,-.2,0],sp:[.4,0,0],R:[-.1,-.7,.4],L:[.3,-.6,.1]}),'io'],[.5,P({hip:[0,.02,0],sp:[-.15,-.1,0],hd:[-.2,0,0],R:[.05,1.0,.1],L:[.4,-.55,.15],el:.8,fL:[.05,0,.05,0],fR:[-.05,0,0,0]}),'back'],[1,P({hip:[0,.0,0],sp:[-.12,-.1,0],hd:[-.15,0,0],R:[.05,.99,.12],L:[.4,-.55,.15],el:.8,fL:[.05,0,.05,0],fR:[-.05,0,0,0]})]],{hold:1}),
 dance:clip(1.2,[[0,P({hip:[-.08,-.1,0],hr:[0,.3,.08],sp:[.05,.2,-.1],L:[.5,.45,.3],R:[-.2,-.3,.6]})],[.25,P({hip:[0,-.02,0],L:[.2,.1,.6],R:[-.2,.1,.6]}),'io'],[.5,P({hip:[.08,-.1,0],hr:[0,-.3,-.08],sp:[.05,-.2,.1],L:[.2,-.3,.6],R:[-.5,.45,.3]}),'io'],[.75,P({hip:[0,-.02,0],L:[.2,.1,.6],R:[-.2,.1,.6]}),'io'],[1,P({hip:[-.08,-.1,0],hr:[0,.3,.08],sp:[.05,.2,-.1],L:[.5,.45,.3],R:[-.2,-.3,.6]}),'io']],{loop:1}),
 stretch:clip(2.8,[[0,P({})],[.25,P({sp:[-.25,0,0],L:[-.25,.97,-.05],R:[.25,.97,-.05],hd:[-.3,0,0]}),'io'],[.45,P({sp:[-.2,0,.3],L:[-.25,.97,-.05],R:[.25,.97,-.05],hd:[-.2,0,.1]}),'io'],[.65,P({sp:[-.2,0,-.3],L:[-.25,.97,-.05],R:[.25,.97,-.05],hd:[-.2,0,-.1]}),'io'],[1,P({}),'io']]),
 lookup:clip(3,[[0,P({})],[.2,P({hd:[-.6,.4,0],sp:[-.12,.2,0],R:[.1,.42,.42],er:.3}),'io'],[.5,P({hd:[-.65,-.5,0],sp:[-.12,-.2,0],R:[.1,.42,.42],er:.3}),'io'],[.8,P({hd:[-.6,.1,0],sp:[-.12,0,0],R:[.1,.42,.42],er:.3}),'io'],[1,P({}),'io']]),
 ride:clip(1,[[0,P({hip:[0,-.42,0],hr:[0,0,0],sp:[.2,0,0],L:[-.05,-.35,.75],R:[.05,-.35,.75],fL:[.1,.18,.5,0],fR:[-.1,.18,.5,0]})]],{hold:1}),
 hang:clip(1,[[0,g({hip:[0,0,0],hr:[.1,0,0],sp:[-.1,0,0],L:[-.3,.97,.05],R:[.3,.97,.05],fL:[0,.12,-.15,.8],fR:[0,.18,-.25,.9]})]],{hold:1}),
};
export function samplePose(c,t,out){t=c.loop?((t/c.d)%1+1)%1:clamp(t/c.d);const k=c.k;if(k.length<2){out.set(k[0][1]);return out}let i=1;while(i<k.length-1&&k[i][0]<t)i++;const a=k[i-1],b=k[i];let f=clamp((t-a[0])/(b[0]-a[0]||1));f=ease[b[2]||'io'](f);for(let j=0;j<PN;j++)out[j]=a[1][j]+(b[1][j]-a[1][j])*f;return out}
// procedural gait: phase in radians, s = 0 walk .. 1 sprint, armed keeps fists up
export function gait(ph,s,armed,out){const st=lerp(.30,.62,s),li=lerp(.12,.34,s),foot=p=>{const c=Math.cos(p),sn=Math.sin(p);return[c*st,Math.max(0,-sn)*li+(s>.5?Math.max(0,-sn)*.08:0),sn<0?lerp(.2,.9,s)*Math.max(0,-c*.8+.2):-.15*Math.max(0,c)]};
  const a=foot(ph),b=foot(ph+Math.PI),sw=Math.cos(ph),bob=Math.abs(Math.sin(ph))*lerp(.03,.09,s);
  const w=lerp(.25,.60,s),ar=armed*(1-s*.75);
  const L=[lerp(.12,-.10,ar)*(1-s*.6),lerp(-.86+.42*s,.0,ar),lerp(.08-sw*w,.60-sw*.08,ar)],Rr=[lerp(-.12,.08,ar)*(1-s*.6),lerp(-.86+.42*s,-.1,ar),lerp(.08+sw*w,.5+sw*.08,ar)];
  out.set([0,bob-lerp(.03,.08,s),0, lerp(.02,.12,s),sw*-.16*(.5+s)-ar*.25,Math.sin(ph)*.04, lerp(.05,.24,s),sw*.28*(.4+s)+ar*.1,0, -lerp(.02,.22,s),ar*.15,0, ...L,...Rr,.1*s,.1*s, 0,a[1],a[0],a[2], 0,b[1],b[0],b[2]]);return out}
const X=V(1),Yv=V(0,1),e=new THREE.Euler(0,0,0,'YXZ'),t1=V(),t2=V(),t3=V(),t4=V(),t5=V(),qa=Q(),qb=Q(),qc=Q(),qi=Q(),mA=new THREE.Matrix4(),mB=new THREE.Matrix4(),bx=V(),by=V(),bz=V();
const basis=(d,p,q)=>{by.copy(d);bx.copy(by).cross(p).normalize();bz.copy(bx).cross(by);mA.makeBasis(bx,by,bz);return q.setFromRotationMatrix(mA)};
export class Humanoid{
  constructor(prims,prop={},{res=.0135,scale=1,mat,cs,ws=.045,geo,outer}={}){
    const p=this.p={...PROP,...prop};this.scale=scale;this.root=new THREE.Group();this.inner=new THREE.Group();this.inner.scale.setScalar(scale);this.root.add(this.inner);
    const a=p.ang*Math.PI/180,j=this.j={};j.hips=V(0,p.hip);j.spine=V(0,p.spine);j.chest=V(0,p.chest);j.head=V(0,p.head,p.headZ||0);
    for(const[s,x]of[['L',1],['R',-1]]){const d=V(x*Math.cos(a),-Math.sin(a));j['arm'+s]=V(x*p.shX,p.shY,p.shZ||0);j['fore'+s]=j['arm'+s].clone().addScaledVector(d,p.up);j['hand'+s]=j['fore'+s].clone().addScaledVector(d,p.fo);
      j['leg'+s]=V(x*p.legX,p.ank+p.th+p.shin);j['shin'+s]=V(x*p.legX*1.05,p.ank+p.shin);j['foot'+s]=V(x*p.legX*1.05,p.ank)}
    j.capeA=V(0,p.shY,-.12);j.capeB=V(0,p.shY-.35,-.16);
    this.bones=BN.map(n=>{const b=new THREE.Bone();b.name=n;b.position.copy(j[n]);this.inner.add(b);return b});this.b=Object.fromEntries(BN.map((n,i)=>[n,this.bones[i]]));
    this.geo=geo||sculpt(typeof prims==='function'?prims(j,p):prims,{res,cs:cs??res*.35,ws,bones:BI});this.mat=mat||creature();this.mesh=new THREE.SkinnedMesh(this.geo,this.mat);this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;
    this.inner.add(this.mesh);this.inner.updateMatrixWorld(true);const inv=this.bones.map(b=>new THREE.Matrix4().makeTranslation(-b.position.x,-b.position.y,-b.position.z));this.mesh.bind(new THREE.Skeleton(this.bones,inv),new THREE.Matrix4());
    this.pose=Float32Array.from(guard);this.tgt=Float32Array.from(guard);this.leg=p.th+p.shin;this.arm=p.up+p.fo;this.look=0;this.lookP=0;this.cv=0;this.ct=0;this.lean=0;
    this.bq={};for(const s of['L','R']){this.bq['a'+s]=basis(t1.copy(j['fore'+s]).sub(j['arm'+s]).normalize(),V(0,0,-1),Q()).invert();this.bq['l'+s]=basis(V(0,-1,0),V(0,0,1),Q()).invert()}
  }
  play(c,rate=1,k=26){this.c=typeof c==='string'?CL[c]:c;this.cn=c;this.t=0;this.rate=rate;this.k=k}
  get done(){return!this.c||(!this.c.loop&&this.t>=this.c.d)}
  hitting(){const h=this.c?.hit;if(!h)return false;const f=this.t/this.c.d;return f>=h[0]&&f<=h[1]}
  // clip pose if one is active, otherwise gait/idle supplied by the caller through tgt
  update(dt,k=14){if(this.c){this.t+=dt*this.rate;samplePose(this.c,this.t,this.tgt);k=this.k;if(this.done&&!this.c.hold&&!this.c.loop){if(this.c.spin){this.pose[4]-=TAU;this.tgt[4]-=TAU}this.c=null}}
    const f=1-Math.exp(-k*dt);for(let i=0;i<PN;i++)this.pose[i]+=(this.tgt[i]-this.pose[i])*f;this.solve(dt)}
  solve(dt=0){const o=this.pose,j=this.j,b=this.b,L=this.leg,A=this.arm;
    const qh=qa.setFromEuler(e.set(o[3],o[4],o[5]));b.hips.quaternion.copy(qh);b.hips.position.set(o[0]*L,j.hips.y+o[1]*L,o[2]*L);
    qi.setFromEuler(e.set(o[6]*.5,o[7]*.5,o[8]*.5));
    b.spine.position.copy(j.spine).sub(j.hips).applyQuaternion(qh).add(b.hips.position);b.spine.quaternion.copy(qh).multiply(qi);
    b.chest.position.copy(j.chest).sub(j.spine).applyQuaternion(b.spine.quaternion).add(b.spine.position);b.chest.quaternion.copy(b.spine.quaternion).multiply(qi);const qC=b.chest.quaternion;
    b.head.position.copy(j.head).sub(j.chest).applyQuaternion(qC).add(b.chest.position);
    // head mostly counter-rotates the torso so the face stays on target
    qb.setFromEuler(e.set(o[9]+o[3]+o[6]*.35+this.lookP,o[10]+(Math.abs(o[4])<1.6?o[4]*.45+o[7]*.45:o[4])+this.look,o[11]));b.head.quaternion.copy(qb);
    for(const[s,i,x]of[['L',12,1],['R',15,-1]]){
      const S=t1.copy(j['arm'+s]).sub(j.chest).applyQuaternion(qC).add(b.chest.position);b['arm'+s].position.copy(S);
      const T=t2.set(o[i]*A,o[i+1]*A,o[i+2]*A).applyQuaternion(qC);const el=o[x>0?18:19];
      t3.set(x*(.35+el*1.4),-1+el*.7,-.35).applyQuaternion(qC);this.ik(S,T,t3,this.p.up,this.p.fo,b['arm'+s],b['fore'+s],b['hand'+s],this.bq['a'+s])}
    for(const[s,i,x]of[['L',20,1],['R',24,-1]]){
      const S=t1.copy(j['leg'+s]).sub(j.hips).applyQuaternion(qh).add(b.hips.position);b['leg'+s].position.copy(S);
      const yaw=o[4]*.55;t4.set(j['foot'+s].x+o[i]*L,0,o[i+2]*L);if(Math.abs(o[4])>1.6||Math.abs(o[4])<.01||Math.abs(o[3])>.6)t4.applyAxisAngle(Yv,o[4]>1.6?o[4]:0);
      const T=t2.set(t4.x,j['foot'+s].y+o[i+1]*L,t4.z).sub(S);if(Math.abs(o[3])>.8&&o[1]>-.3){}
      t3.set(x*.12,0,1).applyAxisAngle(Yv,Math.abs(o[4])>1.6?o[4]:yaw*.6);if(o[3]<-.8)t3.set(x*.2,1,.2);
      this.ik(S,T,t3,this.p.th,this.p.shin,b['leg'+s],b['shin'+s],b['foot'+s],this.bq['l'+s]);
      b['foot'+s].quaternion.setFromEuler(e.set(o[i+3],Math.abs(o[4])>1.6?o[4]:yaw*.5+x*.12,0))}
    // cape follows with lag
    this.cv=lerp(this.cv,clamp(this.lean,0,1)*1.0+.08+Math.sin(performance.now()*.004)*.04,Math.min(1,dt*6));
    for(const n of['capeA','capeB']){const d=n==='capeA'?1:1.5;b[n].quaternion.copy(qC).multiply(qi.setFromEuler(e.set(this.cv*d,0,0)))}
    b.capeA.position.copy(j.capeA).sub(j.chest).applyQuaternion(qC).add(b.chest.position);b.capeB.position.copy(j.capeB).sub(j.capeA).applyQuaternion(b.capeA.quaternion).add(b.capeA.position)}
  ik(S,T,pole,l1,l2,b1,b2,b3,inv){let d=T.length();const mx=(l1+l2)*.999;if(d>mx){T.multiplyScalar(mx/d);d=mx}if(d<.02){T.set(0,-.02,.0);d=.02}
    const dir=t4.copy(T).divideScalar(d),pl=t5.copy(pole).addScaledVector(dir,-pole.dot(dir));if(pl.lengthSq()<1e-5)pl.set(0,0,-1).addScaledVector(dir,dir.z);pl.normalize();
    const ca=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),sa=Math.sqrt(1-ca*ca);const K=bzz.copy(dir).multiplyScalar(ca*l1).addScaledVector(pl,sa*l1);
    b2.position.copy(S).add(K);b3.position.copy(S).add(T);
    basis(byy.copy(K).normalize(),pl,qc);b1.quaternion.copy(qc).multiply(inv);basis(byy.copy(T).sub(K).normalize(),pl,qc);b2.quaternion.copy(qc).multiply(inv);b3.quaternion.copy(b2.quaternion)}
  bonePos(n,out){return this.b[n].getWorldPosition(out)}
  dispose(){this.root.removeFromParent()}
}
const bzz=V(),byy=V();
