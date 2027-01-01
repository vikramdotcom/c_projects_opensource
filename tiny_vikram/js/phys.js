// Kinematic collision world: yawed boxes, ramps and cylinders in a spatial hash.
import {clamp} from './util.js';
const CELL=8;
export class Phys{
  constructor(){this.h=new Map();this.dyn=[];this.all=[];this.st=0}
  // box: centre x,z, base y, half extents; ramp:[h at -z, h at +z] measured from base
  box(x,y,z,w,h,d,o={}){return this.add({t:0,x,y,z,hx:w/2,hz:d/2,h,yaw:o.yaw||0,...o})}
  cyl(x,y,z,r,h,o={}){return this.add({t:1,x,y,z,r,hx:r,hz:r,h,yaw:0,...o})}
  add(c){c.on=true;c.c=Math.cos(c.yaw);c.s=Math.sin(c.yaw);c.vx=c.vy=c.vz=c.vr=0;this.all.push(c);if(c.dyn){this.dyn.push(c);return c}
    const R=c.t?c.r:Math.hypot(c.hx,c.hz),big=R>90;if(big){this.dyn.push(c);return c}const ex=c.t?c.r:Math.abs(c.hx*c.c)+Math.abs(c.hz*c.s),ez=c.t?c.r:Math.abs(c.hx*c.s)+Math.abs(c.hz*c.c);
    for(let i=Math.floor((c.x-ex-1)/CELL);i<=Math.floor((c.x+ex+1)/CELL);i++)for(let j=Math.floor((c.z-ez-1)/CELL);j<=Math.floor((c.z+ez+1)/CELL);j++){const k=i*4096+j;let a=this.h.get(k);if(!a)this.h.set(k,a=[]);a.push(c)}return c}
  remove(c){c.on=false}
  near(x,z){return this.h.get(Math.floor(x/CELL)*4096+Math.floor(z/CELL))}
  each(x,z,f){const a=this.near(x,z);if(a)for(const c of a)if(c.on)f(c);for(const c of this.dyn)if(c.on)f(c)}
  loc(c,x,z){const dx=x-c.x,dz=z-c.z;return[dx*c.c-dz*c.s,dx*c.s+dz*c.c]}
  topAt(c,lx,lz){return c.ramp?c.y+c.ramp[0]+(c.ramp[1]-c.ramp[0])*clamp((lz+c.hz)/(2*c.hz)):c.y+c.h}
  ground(x,z,yMax,r=.12){let best=-1e9,bc=null;this.each(x,z,c=>{if(c.wall)return;let t;if(c.t){if(Math.hypot(x-c.x,z-c.z)>c.r+r)return;t=c.y+c.h}else{const[lx,lz]=this.loc(c,x,z);if(Math.abs(lx)>c.hx+r||Math.abs(lz)>c.hz+r)return;t=this.topAt(c,lx,lz)}if(t<=yMax&&t>best){best=t;bc=c}});this.gc=bc;return best}
  // push a vertical capsule out of anything it overlaps between feet+step and head
  push(p,r,step,height){let hit=null;for(let it=0;it<2;it++)this.each(p.x,p.z,c=>{if(c.thin)return;const y0=p.y+step,y1=p.y+height;if(c.y>y1)return;
      if(c.t){if(c.y+c.h<=y0)return;const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),R=c.r+r;if(d<R){const k=d<1e-4?1:(R-d)/d;p.x+=(dx||.01)*k;p.z+=dz*k;hit=c}return}
      const[lx,lz]=this.loc(c,p.x,p.z);if(this.topAt(c,lx,lz)<=y0)return;const cx=clamp(lx,-c.hx,c.hx),cz=clamp(lz,-c.hz,c.hz);let dx=lx-cx,dz=lz-cz,d=Math.hypot(dx,dz);if(d>=r)return;let ox,oz;
      if(d>1e-5){const k=(r-d)/d;ox=dx*k;oz=dz*k}else{const a=c.hx-Math.abs(lx)+r,b=c.hz-Math.abs(lz)+r;a<b?(ox=Math.sign(lx||1)*a,oz=0):(ox=0,oz=Math.sign(lz||1)*b)}
      p.x+=ox*c.c+oz*c.s;p.z+=-ox*c.s+oz*c.c;hit=c});return hit}
  // distance along a ray, for camera and projectiles
  ray(o,d,max,skip){let best=max,bc=null;const seen=++this.st,test=c=>{if(!c.on||c.s_===seen||c.nocam||skip?.(c))return;c.s_=seen;const oy=o.y,dy=d.y;let t0=0,t1=best;
      const slab=(o,d,a,b)=>{if(Math.abs(d)<1e-7)return o>=a&&o<=b;let u=(a-o)/d,v=(b-o)/d;if(u>v)[u,v]=[v,u];if(u>t0)t0=u;if(v<t1)t1=v;return t0<=t1};
      if(!slab(oy,dy,c.y,c.y+(c.ramp?Math.max(...c.ramp):c.h)))return;
      if(c.t){const ox=o.x-c.x,oz=o.z-c.z,a=d.x*d.x+d.z*d.z,b=ox*d.x+oz*d.z,q=ox*ox+oz*oz-c.r*c.r,D=b*b-a*q;if(D<0||a<1e-9)return;const s=Math.sqrt(D);if((-b-s)/a>t0)t0=(-b-s)/a;if((-b+s)/a<t1)t1=(-b+s)/a;if(t0>t1)return}
      else{const[lx,lz]=this.loc(c,o.x,o.z),ddx=d.x*c.c-d.z*c.s,ddz=d.x*c.s+d.z*c.c;if(!slab(lx,ddx,-c.hx,c.hx)||!slab(lz,ddz,-c.hz,c.hz))return}
      if(t0<best){best=t0;bc=c}};
    for(let s=0;s<=max;s+=CELL*.5){const a=this.near(o.x+d.x*s,o.z+d.z*s);if(a)for(const c of a)test(c)}for(const c of this.dyn)test(c);this.rc=bc;return best}
}
