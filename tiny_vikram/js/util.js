// Small maths toolkit shared by every module.
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const wrap=a=>{a=(a+Math.PI)%(Math.PI*2);if(a<0)a+=Math.PI*2;return a-Math.PI};
export const dampAngle=(a,b,k,dt)=>a+wrap(b-a)*(1-Math.exp(-k*dt));
export const TAU=Math.PI*2;
export const dist2=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
export const ease={
  out:t=>1-(1-t)**3,in:t=>t**3,io:t=>t<.5?4*t**3:1-(-2*t+2)**3/2,
  back:t=>1+2.7*(t-1)**3+1.7*(t-1)**2,
  elastic:t=>t<=0?0:t>=1?1:2**(-10*t)*Math.sin((t*10-.75)*TAU/3)+1};
export function rng(seed){let s=seed>>>0||1;const f=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  f.r=(a,b)=>a+(b-a)*f();f.i=(a,b)=>Math.floor(f.r(a,b+1));f.pick=a=>a[Math.floor(f()*a.length)];f.s=(a=1)=>(f()*2-1)*a;return f}
export const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const pick=a=>a[Math.floor(Math.random()*a.length)];
export const fmtTime=s=>{const m=Math.floor(s/60);return m+':'+(s%60).toFixed(2).padStart(5,'0')};
