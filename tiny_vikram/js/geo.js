// Static world geometry: bevelled boxes, lathes, tubes and discs with world-scale UVs, merged per material and chunk.
import * as THREE from 'three';
import {mat,glowMat} from './mats.js';
const _m=new THREE.Matrix4(),_n=new THREE.Matrix3(),_v=new THREE.Vector3(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new THREE.Vector3(1,1,1),_c=new THREE.Color();
const mkg=(p,n,u,i)=>({p,n,u,i});
export function rbox(w,h,d,r=.1,s=2){r=Math.min(r,w/2.01,h/2.01,d/2.01);const H=[w/2,h/2,d/2],p=[],n=[],u=[],ix=[];
  const line=a=>{const o=[];for(let i=0;i<=s;i++)o.push(-(a-r)-r*Math.tan((1-i/s)*Math.PI/4));for(let i=s;i>=0;i--)o.push(-o[i]);return o};
  for(let ax=0;ax<3;ax++)for(const sg of[1,-1]){const a=(ax+1)%3,b=(ax+2)%3,A=line(H[a]),B=line(H[b]),st=p.length/3,N=A.length;
    for(const y of B)for(const x of A){const q=[0,0,0];q[ax]=sg*H[ax];q[a]=x;q[b]=y;const c=q.map((v,k)=>Math.max(-(H[k]-r),Math.min(H[k]-r,v))),dl=q.map((v,k)=>v-c[k]),l=Math.hypot(...dl)||1;
      for(let k=0;k<3;k++){p.push(c[k]+dl[k]/l*r);n.push(dl[k]/l)}
      ax===1?u.push(q[0]+w*.37,q[2]+d*.21):ax===0?u.push(q[2]+w,q[1]):u.push(q[0],q[1]+d)}
    for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const k=st+j*N+i;sg>0?ix.push(k,k+1,k+N+1,k,k+N+1,k+N):ix.push(k,k+N+1,k+1,k,k+N,k+N+1)}}
  return mkg(p,n,u,ix)}
// profile = [[radius,y],...] revolved round y
export function lathe(pr,seg=32,arc=Math.PI*2){const p=[],n=[],u=[],ix=[];let L=[0];for(let i=1;i<pr.length;i++)L.push(L[i-1]+Math.hypot(pr[i][0]-pr[i-1][0],pr[i][1]-pr[i-1][1]));
  // split hard corners by duplicating rings
  const rings=[];for(let i=0;i<pr.length-1;i++){const dx=pr[i+1][0]-pr[i][0],dy=pr[i+1][1]-pr[i][1],l=Math.hypot(dx,dy)||1,N=[dy/l,-dx/l];rings.push([pr[i],N,L[i]],[pr[i+1],N,L[i+1]])}
  for(let i=1;i<rings.length-1;i+=2){const a=rings[i][1],b=rings[i+1][1],d=a[0]*b[0]+a[1]*b[1];if(d>.6){const l=Math.hypot(a[0]+b[0],a[1]+b[1]),m=[(a[0]+b[0])/l,(a[1]+b[1])/l];rings[i][1]=rings[i+1][1]=m;rings[i]=[rings[i][0],m,rings[i][2]];rings[i+1]=[rings[i+1][0],m,rings[i+1][2]]}}
  const R=Math.max(...pr.map(q=>q[0]));
  for(const[[r,y],N,l]of rings)for(let i=0;i<=seg;i++){const a=i/seg*arc,c=Math.cos(a),s=Math.sin(a);p.push(r*c,y,-r*s);n.push(N[0]*c,N[1],-N[0]*s);Math.abs(N[1])>.85?u.push(r*c,r*s):u.push(i/seg*R*6.283,l)}
  for(let j=0;j<rings.length;j+=2)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,b=a+seg+1;ix.push(a,a+1,b+1,a,b+1,b)}return mkg(p,n,u,ix)}
export const cyl=(r1,r2,h,seg=28,bv=.06)=>lathe([[0,0],[r1-bv,0],[r1,bv],[r2,h-bv],[r2-bv,h],[0,h]],seg);
export const ball=(r,seg=28,sy=1)=>{const a=[];for(let i=0;i<=seg/2;i++){const t=-Math.PI/2+i/(seg/2)*Math.PI;a.push([Math.max(0,Math.cos(t)*r),Math.sin(t)*r*sy])}return lathe(a,seg)};
export const torus=(R,r,seg=32,s2=12,arc=Math.PI*2)=>conv(new THREE.TorusGeometry(R,r,s2,seg,arc).rotateX(-Math.PI/2),R*6.28,r*6.28);
export function conv(g,su=1,sv=1){const u=Array.from(g.attributes.uv.array);for(let i=0;i<u.length;i+=2){u[i]*=su;u[i+1]*=sv}return mkg(Array.from(g.attributes.position.array),Array.from(g.attributes.normal.array),u,g.index?Array.from(g.index.array):Array.from({length:g.attributes.position.count},(_,i)=>i))}
export function tube(pts,r,seg=48,rs=10,closed=false){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),closed),L=c.getLength();return conv(new THREE.TubeGeometry(c,seg,r,rs,closed),L,r*6.28)}
export function disc(r,seg=48){return lathe([[r,0],[0,0]],seg)}
export function plane(w,d,sx=1,sz=1,f){const p=[],n=[],u=[],ix=[];for(let j=0;j<=sz;j++)for(let i=0;i<=sx;i++){const x=(i/sx-.5)*w,z=(j/sz-.5)*d;p.push(x,f?f(x,z):0,z);n.push(0,1,0);u.push(x,-z)}
  for(let j=0;j<sz;j++)for(let i=0;i<sx;i++){const a=j*(sx+1)+i,b=a+sx+1;ix.push(a,b,a+1,a+1,b,b+1)}const g=mkg(p,n,u,ix);if(f)renorm(g);return g}
export function renorm(g){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));G.setIndex(g.i);G.computeVertexNormals();g.n=Array.from(G.attributes.normal.array);return g}
export function prism(shape,h,bv=.08){const s=new THREE.Shape(shape.map(p=>new THREE.Vector2(...p)));const g=new THREE.ExtrudeGeometry(s,{depth:h-bv*2,bevelEnabled:bv>0,bevelSize:bv,bevelThickness:bv,bevelSegments:2,curveSegments:16});g.translate(0,0,bv).rotateX(-Math.PI/2);return conv(g)}
export const fromGeo=g=>{const o=conv0(g);return o};
const conv0=g=>{const pos=Array.from(g.attributes.position.array);return mkg(pos,Array.from(g.attributes.normal.array),g.attributes.uv?Array.from(g.attributes.uv.array):pos.filter((_,i)=>i%3!==1),Array.from(g.index.array))};
export const M=(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),Array.isArray(s)?new THREE.Vector3(...s):new THREE.Vector3(s,s,s));
export class Batch{
  constructor(chunk=48){this.b=new Map();this.chunk=chunk;this.stack=[new THREE.Matrix4()]}
  push(m){this.stack.push(this.stack.at(-1).clone().multiply(m));return this}pop(){this.stack.pop()}
  // mt: material name, or [name, options]; tint multiplies the baked albedo
  add(g,mt,m,tint=0xffffff,o={}){const M4=_m.copy(this.stack.at(-1));if(m)M4.multiply(m);const nm=Array.isArray(mt)?mt[0]:mt,op=Array.isArray(mt)?mt[1]:null,e=M4.elements,k=nm+'|'+(op?JSON.stringify(op):'')+'|'+Math.round(e[14]/this.chunk)+(o.sh===false?'n':'');
    let b=this.b.get(k);if(!b)this.b.set(k,b={nm,op,p:[],n:[],u:[],c:[],s:[],i:[],sh:o.sh!==false});_n.getNormalMatrix(M4);if(tint?.isColor)_c.copy(tint);else _c.set(tint);if(o.gain)_c.multiplyScalar(o.gain);const st=b.p.length/3,flip=M4.determinant()<0;
    for(let i=0;i<g.p.length;i+=3){_v.set(g.p[i],g.p[i+1],g.p[i+2]).applyMatrix4(M4);b.p.push(_v.x,_v.y,_v.z);_v.set(g.n[i],g.n[i+1],g.n[i+2]).applyMatrix3(_n).normalize();b.n.push(_v.x,_v.y,_v.z);b.c.push(_c.r,_c.g,_c.b);if(op?.sway)b.s.push(g.p[i+1]*(o.sw??.1))}
    const os=o.uv||1;for(let i=0;i<g.u.length;i++)b.u.push(g.u[i]*os);
    for(let i=0;i<g.i.length;i+=3)flip?b.i.push(st+g.i[i],st+g.i[i+2],st+g.i[i+1]):b.i.push(st+g.i[i],st+g.i[i+1],st+g.i[i+2]);return this}
  build(parent){const out=[];for(const b of this.b.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));if(b.s.length)g.setAttribute('aSway',new THREE.Float32BufferAttribute(b.s,1));g.setIndex(b.i);
    const m=new THREE.Mesh(g,b.nm==='glow'?glowMat():mat(b.nm,b.op||{}));m.castShadow=b.sh&&b.nm!=='glow';m.receiveShadow=b.nm!=='glow';parent.add(m);out.push(m)}this.b.clear();return out}
}
// one-off mesh from the same parts (moving props)
export function mesh(parts){const b=new Batch(1e9),g=new THREE.Group();for(const[ge,mt,m,t,o]of parts)b.add(ge,mt,m,t,o);b.build(g);return g}
