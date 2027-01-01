// Persistent profile, progression maths, achievements and daily challenges.
import {rng,clamp} from './util.js';
const KEY='tiny-titan-save-1';
export const POWERS=[
 {id:'thunder',n:'Thunder Punch',cd:7,c:0x7fd4ff,d:'A lightning cross that arcs to nearby enemies.',up:['Arcs to 2 enemies','Arcs to 4, longer stun','Calls a second strike']},
 {id:'fire',n:'Fire Dash',cd:8,c:0xff6a1f,d:'Dash through a line of enemies and leave it burning.',up:['Short trail','Longer dash, hotter trail','Two dashes per charge']},
 {id:'quake',n:'Ground Breaker',cd:10,c:0xe0a24a,d:'Stomp a shockwave that launches everything close.',up:['One wave','Wider wave','Three waves in a row']},
 {id:'shield',n:'Energy Shield',cd:14,c:0x59ffd0,d:'Absorb hits, then burst it back at them.',up:['Lasts 4 s','Lasts 6 s','Reflects shots, bigger burst']},
 {id:'tornado',n:'Tornado Kick',cd:9,c:0xd6f0ff,d:'Spin across the arena, pulling enemies in.',up:['1.2 s spin','1.8 s spin','Ends in a launch blast']},
 {id:'time',n:'Time Slowdown',cd:18,c:0xb59cff,d:'The world crawls. You do not.',up:['Lasts 3.5 s','Lasts 5 s','You also hit 25% harder']},
 {id:'clone',n:'Shadow Clone',cd:16,c:0x9a5cff,d:'A shadow of you fights beside you.',up:['One clone, 7 s','One clone, 11 s','Two clones']},
 {id:'rage',n:'Titan Rage',cd:28,c:0xff3d2e,d:'Grow, glow, and hit like a dropped dictionary.',up:['8 s, double damage','11 s, no flinching','Heals you on hit']}];
export const STATS=[{id:'hp',n:'Health',d:'+14 max health',max:8},{id:'sta',n:'Stamina',d:'+12 stamina, faster recovery',max:8},{id:'spd',n:'Speed',d:'+4% move and attack speed',max:6},{id:'str',n:'Strength',d:'+8% damage',max:8}];
export const TECHS=[{id:'air',n:'Air juggler',d:'A fourth air hit, and air combos hang longer.'},{id:'parry',n:'Watchmaker',d:'Perfect-parry window is 60% wider.'},{id:'throw',n:'Heavy lifter',d:'Grab bigger enemies. Throws hit twice as hard.'},{id:'roll',n:'Slipstream',d:'Two dodges in a row, with a counter-hit bonus.'},{id:'finish',n:'Showstopper',d:'Finishers heal you and charge your ultimate.'},{id:'loot',n:'Deep pockets',d:'25% more coins from everything.'}];
export const ACH=[['first','First steps','Clear Bedroom Battlefield'],['boss1','Commander in grief','Defeat the Toy Commander'],['boss5','Halfway to heroic','Defeat 5 different bosses'],['boss10','Titan slayer','Defeat all 10 bosses'],['combo20','On a roll','Reach a 20-hit combo'],['combo50','Unreasonable','Reach a 50-hit combo'],['parry10','Good timing','Perfect-parry 10 attacks'],['throw10','Air mail','Throw 10 enemies'],['kill100','Pest control','Defeat 100 enemies'],['kill500','Household name','Defeat 500 enemies'],['rich','Couch cushion money','Hold 2,000 coins'],['star15','Decorated','Earn 15 stars'],['star30','Spotless','Earn all 30 stars'],['gem10','Behind the sofa','Find 10 hidden treasures'],['gem30','Leave no stone','Find all 30 hidden treasures'],['nohit','Untouchable','Beat a boss without taking damage'],['chain','Butterfly effect','Hit 3 enemies with one chain reaction'],['surv10','Night watch','Reach wave 10 in Survival'],['rush','Rush hour','Finish Boss Rush'],['drive','Licence pending','Ram an enemy with a toy car'],['swing','Tangled','Swing on a headphone cable'],['secret','What sock drawer?','Unlock a secret level'],['daily','Regular','Complete a daily challenge'],['ult','Bigger on the inside','Use your ultimate 10 times']].map(a=>({id:a[0],n:a[1],d:a[2]}));
const DAILY=[['kills','Defeat {n} enemies',40,120],['parries','Perfect-parry {n} attacks',6,140],['throws','Throw {n} enemies',6,120],['bosses','Defeat {n} bosses',2,200],['powers','Use special abilities {n} times',12,120],['launch','Launch {n} enemies',12,130],['coins','Collect {n} coins',150,110],['clears','Finish {n} levels',2,180],['breaks','Smash {n} objects',25,110],['dodges','Dodge through {n} attacks',8,130]];
const def=()=>({v:1,xp:0,lvl:1,sp:1,coins:0,stat:{hp:0,sta:0,spd:0,str:0},tech:{},pow:{thunder:1},sel:0,skins:['classic'],skin:'classic',weps:['fists'],wep:'fists',gears:['none'],gear:'none',lv:{},gems:{},boss:{},ach:{},n:{},best:{surv:0,time:{},rush:0},daily:null,cp:null,seen:{},o:{q:'auto',music:.6,sfx:.8,sens:1,inv:false,shake:1,lock:true,hints:true,dmg:true}});
const merge=(a,b)=>{for(const k in b)a[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'?merge(a[k],b[k]):b[k];return a};
export class Save{
  constructor(){this.d=def();try{const s=localStorage.getItem(KEY);if(s){this.d=merge(def(),JSON.parse(s));this.had=true}}catch{}this.day()}
  write(){clearTimeout(this.t);this.t=setTimeout(()=>this.now(),250)}
  now(){try{localStorage.setItem(KEY,JSON.stringify(this.d))}catch{}this.cloud?.(this.d)}
  // cloud copy wins only when it is further along
  adopt(o){const sc=d=>(d?.xp||0)+(d?.coins||0)*.01+Object.keys(d?.boss||{}).length*50;if(o&&sc(o)>sc(this.d)){this.d=merge(def(),o);this.day();return true}return false}
  reset(){const o=this.d.o;this.d=def();this.d.o=o;this.day();this.now()}
  need(l=this.d.lvl){return Math.round(90+l*55+l*l*6)}
  xp(n){const d=this.d;d.xp+=n;let up=0;while(d.xp>=this.total(d.lvl+1)&&d.lvl<40){d.lvl++;d.sp+=2;up++}this.write();return up}
  total(l){let s=0;for(let i=1;i<l;i++)s+=this.need(i);return s}
  frac(){const d=this.d,a=this.total(d.lvl);return clamp((d.xp-a)/this.need(d.lvl))}
  coins(n){n=Math.round(n*(this.d.tech.loot&&n>0?1.25:1));this.d.coins+=n;if(n>0)this.count('coins',n);if(this.d.coins>=2000)this.ach('rich');this.write();return n}
  count(k,n=1){const d=this.d;d.n[k]=(d.n[k]||0)+n;for(const q of d.daily.q)if(q.k===k&&!q.done){q.p=Math.min(q.n,q.p+n);if(q.p>=q.n){q.done=true;d.coins+=q.c;this.onDaily?.(q);this.ach('daily')}}
    const v=d.n[k];if(k==='kills'){v>=100&&this.ach('kill100');v>=500&&this.ach('kill500')}if(k==='parries'&&v>=10)this.ach('parry10');if(k==='throws'&&v>=10)this.ach('throw10');if(k==='ults'&&v>=10)this.ach('ult');this.write()}
  ach(id){if(this.d.ach[id])return;this.d.ach[id]=Date.now();this.onAch?.(ACH.find(a=>a.id===id));this.write()}
  day(){const t=new Date(),k=t.getFullYear()*10000+(t.getMonth()+1)*100+t.getDate();if(this.d.daily?.k===k)return;const r=rng(k),p=[...DAILY].sort(()=>r()-.5).slice(0,3);this.d.daily={k,q:p.map(q=>{const n=Math.round(q[2]*r.r(.7,1.3));return{k:q[0],t:q[1].replace('{n}',n),n,p:0,c:q[3],done:false}})}}
  stars(){return Object.values(this.d.lv).reduce((a,l)=>a+(l.s||0),0)}
  gems(){return Object.values(this.d.gems).reduce((a,l)=>a+l.length,0)}
  power(i){const p=POWERS[i];return{...p,lv:this.d.pow[p.id]||0}}
  derived(skin,gear){const s=this.d.stat;return{hp:Math.round((100+s.hp*14+(this.d.lvl-1)*2)*(1+(skin.hp||0))),sta:Math.round((100+s.sta*12)*(1+(skin.sta||0))),staR:26+s.sta*2.5,spd:1+s.spd*.04,str:(1+s.str*.08+(this.d.lvl-1)*.012)*(1+(skin.dmg||0)),def:skin.def||0,ult:1+(skin.ult||0),block:gear.block||0,air:gear.air||0,mag:gear.mag?2:1,combo:gear.combo?1:0,see:gear.see||0}}
}
