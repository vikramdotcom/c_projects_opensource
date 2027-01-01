// Signed-distance sculpting. Characters are described as blended organic volumes
// and meshed once with surface nets, so nothing in the cast is built from raw primitives.
import * as THREE from 'three';
const DEG=Math.PI/180,_c=new THREE.Color();
const inv=rot=>{if(!rot)return null;const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0]*DEG,rot[1]*DEG,rot[2]*DEG)).transpose().elements;
  return[m[0],m[4],m[8],m[1],m[5],m[9],m[2],m[6],m[10]]};
function mk(t,x,y,z,a,o={}){
  _c.set(o.c??0x888888);
  return{t,x,y,z,a,k:o.k??.02,op:o.op||'u',q:inv(o.rot),col:o.c===undefined&&o.op==='s'?null:[_c.r,_c.g,_c.b],m:o.m||[.6,0,0,0],b:o.b??0,e:o.e,x0:0}}
export const E=(x,y,z,rx,ry,rz,o)=>mk(0,x,y,z,[rx,ry,rz],o);                 // ellipsoid
export const C=(ax,ay,az,bx,by,bz,ra,rb,o)=>mk(1,ax,ay,az,[bx-ax,by-ay,bz-az,ra,rb],o); // tapered capsule
export const B=(x,y,z,hx,hy,hz,r,o)=>mk(2,x,y,z,[hx-r,hy-r,hz-r,r],o);           // rounded box
export const T=(x,y,z,R,r,o)=>mk(3,x,y,z,[R,r],o);                             // torus (axis y)
export const Y=(x,y,z,R,h,r,o)=>mk(4,x,y,z,[R-r,h-r,r],o);                     // rounded cylinder (axis y)
export const mir=(...ps)=>{const out=[];for(const p of ps){out.push(p);const q={...p,a:[...p.a],x:-p.x};
  if(p.t===1)q.a[0]=-p.a[0];
  if(p.q){const m=p.q;q.q=[m[0],-m[1],-m[2],-m[3],m[4],m[5],-m[6],m[7],m[8]]}
  if(typeof p.b==='string'&&/[LR]$/.test(p.b))q.b=p.b.slice(0,-1)+(p.b.endsWith('L')?'R':'L');out.push(q)}return out};
function D(p,x,y,z){
  x-=p.x;y-=p.y;z-=p.z;const q=p.q,a=p.a;
  if(q){const X=q[0]*x+q[3]*y+q[6]*z,Yy=q[1]*x+q[4]*y+q[7]*z,Z=q[2]*x+q[5]*y+q[8]*z;x=X;y=Yy;z=Z}
  switch(p.t){
    case 0:{const u=x/a[0],v=y/a[1],w=z/a[2],k0=Math.sqrt(u*u+v*v+w*w),U=u/a[0],V=v/a[1],W=w/a[2],k1=Math.sqrt(U*U+V*V+W*W);
      return k1<1e-6?-Math.min(a[0],a[1],a[2]):k0*(k0-1)/k1}
    case 1:{const h=Math.max(0,Math.min(1,(x*a[0]+y*a[1]+z*a[2])/(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]||1)));
      const X=x-a[0]*h,Yy=y-a[1]*h,Z=z-a[2]*h;return Math.sqrt(X*X+Yy*Yy+Z*Z)-(a[3]+(a[4]-a[3])*h)}
    case 2:{const X=Math.abs(x)-a[0],Yy=Math.abs(y)-a[1],Z=Math.abs(z)-a[2],mx=Math.max(X,0),my=Math.max(Yy,0),mz=Math.max(Z,0);
      return Math.sqrt(mx*mx+my*my+mz*mz)+Math.min(Math.max(X,Yy,Z),0)-a[3]}
    case 3:{const r=Math.sqrt(x*x+z*z)-a[0];return Math.sqrt(r*r+y*y)-a[1]}
    default:{const X=Math.sqrt(x*x+z*z)-a[0],Yy=Math.abs(y)-a[1],mx=Math.max(X,0),my=Math.max(Yy,0);
      return Math.sqrt(mx*mx+my*my)+Math.min(Math.max(X,Yy),0)-a[2]}}
}
function field(ps,x,y,z){let d=1e9;for(let i=0;i<ps.length;i++){const p=ps[i];if(p.op==='p')continue;const e=D(p,x,y,z),k=p.k;
  if(p.op==='u'){if(d>1e8){d=e;continue}const h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}
  else{const h=Math.max(k-Math.abs(d+e),0)/k;d=Math.max(d,-e)+h*h*k*.25}}return d}
function bounds(ps){let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of ps){if(p.op!=='u')continue;const a=p.a;let r,pts=[[p.x,p.y,p.z]];
  if(p.t===0)r=p.q?[Math.max(...a),Math.max(...a),Math.max(...a)]:a;
  else if(p.t===1){r=Math.max(a[3],a[4]);r=[r,r,r];pts.push([p.x+a[0],p.y+a[1],p.z+a[2]])}
  else if(p.t===2){r=[a[0]+a[3],a[1]+a[3],a[2]+a[3]];if(p.q){const l=Math.hypot(...r);r=[l,l,l]}}
  else if(p.t===3)r=p.q?[a[0]+a[1],a[0]+a[1],a[0]+a[1]]:[a[0]+a[1],a[1],a[0]+a[1]];
  else{r=[a[0]+a[2],a[1]+a[2],a[0]+a[2]];if(p.q){const l=Math.hypot(r[0],r[1]);r=[l,l,l]}}
  for(const q of pts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],q[i]-r[i]-p.k*.3);hi[i]=Math.max(hi[i],q[i]+r[i]+p.k*.3)}}return[lo,hi]}
// opts: res = cell size, cs = colour sharpness, ws = skin-weight softness, bones = {name:index}
export function sculpt(prims,{res=.02,cs=res*.35,ws=.05,bones=null}={}){
  const ps=prims.flat(Infinity),[lo,hi]=bounds(ps),B8=6;
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/res)+4),[nx,ny,nz]=n,ox=lo[0]-res*1.7,oy=lo[1]-res*1.7,oz=lo[2]-res*1.7;
  const G=new Float32Array(nx*ny*nz).fill(1),id=(x,y,z)=>x+nx*(y+ny*z),bd=B8*res*.5*1.75,blocks=[];
  const mk=Math.max(...ps.map(p=>p.k)),marg=Math.max(mk,bones?ws*2.6:0);
  for(let bz=0;bz<nz;bz+=B8)for(let by=0;by<ny;by+=B8)for(let bx=0;bx<nx;bx+=B8){
    const cx=ox+(bx+B8/2)*res,cy=oy+(by+B8/2)*res,cz=oz+(bz+B8/2)*res;let mn=1e9;const ds=ps.map(p=>D(p,cx,cy,cz));
    ps.forEach((p,i)=>{if(p.op==='u'&&ds[i]<mn)mn=ds[i]});
    const ex=Math.min(bx+B8,nx),ey=Math.min(by+B8,ny),ez=Math.min(bz+B8,nz);
    if(mn>bd*1.6+mk){continue}
    const act=ps.filter((p,i)=>p.op==='u'?ds[i]<mn+2*bd+marg:ds[i]<bd+p.k+res*2);
    const f=field(act,cx,cy,cz);
    if(f<-bd*2.2-mk){for(let z=bz;z<ez;z++)for(let y=by;y<ey;y++)for(let x=bx;x<ex;x++)G[id(x,y,z)]=-1;continue}
    for(let z=bz;z<ez;z++)for(let y=by;y<ey;y++)for(let x=bx;x<ex;x++)G[id(x,y,z)]=field(act,ox+x*res,oy+y*res,oz+z*res);
    blocks.push([bx,by,bz,ex,ey,ez,act]);
  }
  const pos=[],nor=[],col=[],mat=[],si=[],sw=[],ix=[],V=new Int32Array(nx*ny*nz).fill(-1),W=new Float64Array(64);
  const eg=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]],v=new Float64Array(8);
  for(const[bx,by,bz,ex,ey,ez,act]of blocks)for(let z=bz;z<Math.min(ez,nz-1);z++)for(let y=by;y<Math.min(ey,ny-1);y++)for(let x=bx;x<Math.min(ex,nx-1);x++){
    let s=0;for(let i=0;i<8;i++){v[i]=G[id(x+(i&1),y+(i>>1&1),z+(i>>2))];if(v[i]<0)s|=1<<i}
    if(s===0||s===255)continue;
    let X=0,Yy=0,Z=0,c=0;for(const[a,b]of eg){if((v[a]<0)===(v[b]<0))continue;const t=v[a]/(v[a]-v[b]);
      X+=(a&1)+((b&1)-(a&1))*t;Yy+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;Z+=(a>>2)+((b>>2)-(a>>2))*t;c++}
    let px=ox+(x+X/c)*res,py=oy+(y+Yy/c)*res,pz=oz+(z+Z/c)*res;const h=res*.45;let gx,gy,gz;
    for(let it=0;it<2;it++){const a=field(act,px+h,py-h,pz-h),b=field(act,px-h,py-h,pz+h),q=field(act,px-h,py+h,pz-h),d=field(act,px+h,py+h,pz+h);
      gx=a-b-q+d;gy=-a-b+q+d;gz=-a+b-q+d;const l=Math.hypot(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;
      if(!it){const f=Math.max(-res*.5,Math.min(res*.5,field(act,px,py,pz)));px-=gx*f;py-=gy*f;pz-=gz*f}}
    V[id(x,y,z)]=pos.length/3;pos.push(px,py,pz);nor.push(gx,gy,gz);
    // colour + material by nearest volume, then paint layers
    let mn=1e9;const ds=act.map(p=>{const d=p.op==='s'?1e9:D(p,px,py,pz);if(p.op==='u'&&d<mn)mn=d;return d});
    let R=0,Gg=0,Bb=0,M0=0,M1=0,M2=0,M3=0,w=0,best=0;
    if(bones)W.fill(0);
    act.forEach((p,i)=>{if(p.op!=='u')return;const e=Math.exp(-(ds[i]-mn)/cs);w+=e;R+=p.col[0]*e;Gg+=p.col[1]*e;Bb+=p.col[2]*e;M0+=p.m[0]*e;M1+=p.m[1]*e;M2+=p.m[2]*e;if(e>best){best=e;M3=p.m[3]||0}
      if(bones){const bw=Math.exp(-Math.max(ds[i],0)/ws*2);W[bones[p.b]??0]+=bw}});
    R/=w;Gg/=w;Bb/=w;M0/=w;M1/=w;M2/=w;
    for(let i=0;i<act.length;i++){const p=act[i];if(p.op==='u')continue;const d=p.op==='p'?ds[i]:Math.abs(D(p,px,py,pz))-res*.3;if(!p.col)continue;const e=p.e??res*.8,t=Math.max(0,Math.min(1,.5-d/e*.5));
      if(t>0){R+=(p.col[0]-R)*t;Gg+=(p.col[1]-Gg)*t;Bb+=(p.col[2]-Bb)*t;M0+=(p.m[0]-M0)*t;M1+=(p.m[1]-M1)*t;M2+=(p.m[2]-M2)*t;if(t>.5)M3=p.m[3]||0}}
    col.push(R,Gg,Bb);mat.push(M0,M1,M2,M3);
    if(bones){const I=[0,0,0,0],S=[0,0,0,0];for(let k=0;k<4;k++){let bi=0,bv=-1;for(let j=0;j<64;j++)if(W[j]>bv){bv=W[j];bi=j}I[k]=bi;S[k]=Math.max(bv,0);W[bi]=-1}
      const t=S[0]+S[1]+S[2]+S[3]||1;si.push(...I);sw.push(S[0]/t,S[1]/t,S[2]/t,S[3]/t)}
  }
  const quad=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?ix.push(a,b,c,a,c,d):ix.push(a,c,b,a,d,c)};
  for(const[bx,by,bz,ex,ey,ez]of blocks)for(let z=Math.max(bz,1);z<ez;z++)for(let y=Math.max(by,1);y<ey;y++)for(let x=Math.max(bx,1);x<ex;x++){
    const g=G[id(x,y,z)]<0;
    if(x<nx-1&&g!==(G[id(x+1,y,z)]<0))quad(V[id(x,y-1,z-1)],V[id(x,y,z-1)],V[id(x,y,z)],V[id(x,y-1,z)],g);
    if(y<ny-1&&g!==(G[id(x,y+1,z)]<0))quad(V[id(x-1,y,z-1)],V[id(x-1,y,z)],V[id(x,y,z)],V[id(x,y,z-1)],g);
    if(z<nz-1&&g!==(G[id(x,y,z+1)]<0))quad(V[id(x-1,y-1,z)],V[id(x,y-1,z)],V[id(x,y,z)],V[id(x-1,y,z)],g);
  }
  const g=new THREE.BufferGeometry(),A=(a,s)=>new THREE.BufferAttribute(new Float32Array(a),s);
  g.setAttribute('position',A(pos,3));g.setAttribute('normal',A(nor,3));g.setAttribute('color',A(col,3));g.setAttribute('aMat',A(mat,4));
  if(bones){g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(si),4));g.setAttribute('skinWeight',A(sw,4))}
  g.setIndex(ix);g.computeBoundingSphere();return g;
}
