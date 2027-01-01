// Keyboard + mouse, touch and gamepad folded into one per-player action state.
import {clamp} from './util.js';
const K1={KeyW:'up',KeyS:'dn',KeyA:'lt',KeyD:'rt',Space:'jump',ShiftLeft:'dodge',ShiftRight:'dodge',KeyQ:'block',KeyE:'use',KeyR:'power',KeyF:'ult',Tab:'swap',KeyC:'lock',ArrowUp:'up',ArrowDown:'dn',ArrowLeft:'lt',ArrowRight:'rt'};
const V1={KeyW:'up',KeyS:'dn',KeyA:'lt',KeyD:'rt',Space:'jump',ShiftLeft:'dodge',KeyQ:'block',KeyE:'use',KeyF:'light',KeyG:'heavy',KeyR:'power',KeyT:'ult'},V2={ArrowUp:'up',ArrowDown:'dn',ArrowLeft:'lt',ArrowRight:'rt',KeyO:'jump',KeyP:'dodge',KeyI:'block',KeyK:'light',KeyL:'heavy',KeyJ:'power',KeyU:'ult'};
const PAD={0:'jump',1:'dodge',2:'light',3:'heavy',4:'block',5:'lock',6:'power',7:'ult',12:'swap',14:'use',9:'pause'};
class St{constructor(){this.h={};this.p={};this.r={};this.mx=0;this.my=0;this.an=false}
  down(a){if(!this.h[a])this.p[a]=true;this.h[a]=true}up(a){if(this.h[a])this.r[a]=true;this.h[a]=false}
  hit(a){return!!this.p[a]}eat(a){const v=this.p[a];this.p[a]=false;return!!v}}
export class Input{
  constructor(cv){this.cv=cv;this.a=[new St(),new St()];this.cx=0;this.cy=0;this.zoom=0;this.versus=false;this.enabled=false;this.touch=matchMedia('(pointer:coarse)').matches;this.num=null;this.edge=0;this.padOn=[];
    addEventListener('keydown',e=>{if(e.target.matches?.('input,select'))return;if(e.code==='Escape'||e.code==='KeyP'&&!this.versus){this.onPause?.(e);return}if(!this.enabled)return;if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.repeat)return;
      if(this.versus){V1[e.code]&&this.a[0].down(V1[e.code]);V2[e.code]&&this.a[1].down(V2[e.code])}else{K1[e.code]&&this.a[0].down(K1[e.code]);if(/^Digit[1-8]$/.test(e.code))this.num=+e.code[5]-1}});
    addEventListener('keyup',e=>{const a=V1[e.code],b=V2[e.code],c=K1[e.code];if(this.versus){a&&this.a[0].up(a);b&&this.a[1].up(b)}else c&&this.a[0].up(c)});
    addEventListener('blur',()=>this.clear());
    cv.addEventListener('contextmenu',e=>e.preventDefault());
    cv.addEventListener('mousedown',e=>{if(!this.enabled||this.touch&&!e.isTrusted)return;if(!this.versus&&document.pointerLockElement!==cv){try{const p=cv.requestPointerLock?.();p?.catch?.(()=>{})}catch{}}
      const b=['light','lock','heavy'][e.button];b&&this.a[0].down(b)});
    addEventListener('mouseup',e=>{const b=['light','lock','heavy'][e.button];b&&this.a[0].up(b)});
    addEventListener('mousemove',e=>{if(!this.enabled||this.versus||this.touchNow)return;const L=document.pointerLockElement===cv;this.cx+=clamp(e.movementX,-160,160)*.0024;this.cy+=clamp(e.movementY,-160,160)*.0019;const f=e.clientX/innerWidth;this.edge=L?0:f<.07?-(1-f/.07):f>.93?(f-.93)/.07:0});
    document.addEventListener('pointerlockchange',()=>{const on=document.pointerLockElement===cv;if(!on&&this.wasLock&&this.enabled)this.onPause?.();this.wasLock=on});
    cv.addEventListener('wheel',e=>{this.zoom+=Math.sign(e.deltaY);e.preventDefault()},{passive:false});this.initTouch()}
  initTouch(){const root=this.pad=document.getElementById('touch'),st=document.getElementById('stick'),nub=st.firstElementChild;let sid=null,sx=0,sy=0,cid=null,px=0,py=0;const S=this.a[0];
    addEventListener('touchstart',()=>{if(!this.touch||!this.touchNow){this.touch=this.touchNow=true;document.body.classList.add('touch')}},{passive:true});
    root.addEventListener('touchstart',e=>{for(const t of e.changedTouches){const b=t.target.closest('[data-a]');if(b){S.down(b.dataset.a);b.classList.add('on');b._id=t.identifier;continue}
        if(t.clientX<innerWidth*.42&&sid===null){sid=t.identifier;sx=t.clientX;sy=t.clientY;st.style.transform=`translate(${sx}px,${sy}px)`;st.classList.add('on')}else if(cid===null){cid=t.identifier;px=t.clientX;py=t.clientY}}e.preventDefault()},{passive:false});
    root.addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===sid){let x=t.clientX-sx,y=t.clientY-sy;const l=Math.hypot(x,y),m=54;if(l>m){x*=m/l;y*=m/l}nub.style.transform=`translate(${x}px,${y}px)`;S.mx=x/m;S.my=-y/m;S.an=true}else if(t.identifier===cid){this.cx+=(t.clientX-px)*.0062;this.cy+=(t.clientY-py)*.0045;px=t.clientX;py=t.clientY}}e.preventDefault()},{passive:false});
    const end=e=>{for(const t of e.changedTouches){if(t.identifier===sid){sid=null;S.mx=S.my=0;S.an=false;nub.style.transform='';st.classList.remove('on')}if(t.identifier===cid)cid=null;root.querySelectorAll('[data-a].on').forEach(b=>{if(b._id===t.identifier){b.classList.remove('on');S.up(b.dataset.a)}})}};root.addEventListener('touchend',end);root.addEventListener('touchcancel',end)}
  poll(){const g=navigator.getPads?navigator.getPads():navigator.getGamepads?.()||[];let k=0;for(const p of g){if(!p?.connected||k>1)continue;const s=this.a[this.versus?(g.filter(Boolean).length>1?k:1):0],dz=v=>Math.abs(v)<.18?0:v;const x=dz(p.axes[0]),y=dz(p.axes[1]);if(x||y){s.mx=x;s.my=-y;s.an=s.pad=true}else if(s.pad){s.mx=s.my=0;s.an=s.pad=false}if(!this.versus){this.cx+=dz(p.axes[2]||0)*.045;this.cy+=dz(p.axes[3]||0)*.032}
      const o=this.padOn[k]||(this.padOn[k]={});p.buttons.forEach((b,i)=>{const a=PAD[i];if(!a||b.pressed===!!o[i])return;o[i]=b.pressed;if(a==='pause'){b.pressed&&this.onPause?.();return}b.pressed?s.down(a):s.up(a)});k++}
    for(const s of this.a)if(!s.an){let x=(s.h.rt?1:0)-(s.h.lt?1:0),y=(s.h.up?1:0)-(s.h.dn?1:0);const l=Math.hypot(x,y);s.mx=l?x/l:0;s.my=l?y/l:0}if(this.edge)this.cx+=this.edge*.035}
  flush(){for(const s of this.a){s.p={};s.r={}}this.cx=this.cy=0;this.num=null;this.zoom=0}
  clear(){for(const s of this.a){s.h={};s.p={};s.r={};if(!s.an)s.mx=s.my=0}}
  release(){this.wasLock=false;if(document.pointerLockElement)document.exitPointerLock?.()}
}
