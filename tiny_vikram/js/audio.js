// Everything you hear is synthesised live: impact design, footsteps, voices, ambience and a layered adaptive score.
import {rng,clamp} from './util.js';
const mtof=m=>440*2**((m-69)/12);
const TH={ // root, mode, bpm, chord degrees, lead voice, ambience
 menu:{r:45,s:[0,2,3,5,7,8,10],bpm:92,ch:[0,5,3,4],v:'triangle',amb:'room'},
 bedroom:{r:45,s:[0,2,3,5,7,9,10],bpm:116,ch:[0,3,5,4],v:'square',amb:'room'},
 kitchen:{r:48,s:[0,2,3,5,7,8,11],bpm:132,ch:[0,3,4,0],v:'sawtooth',amb:'fridge'},
 desk:{r:43,s:[0,2,3,5,7,8,10],bpm:124,ch:[0,5,6,4],v:'square',amb:'fan'},
 garden:{r:50,s:[0,2,4,5,7,9,10],bpm:112,ch:[0,6,3,0],v:'triangle',amb:'birds'},
 toys:{r:48,s:[0,2,4,5,7,9,11],bpm:138,ch:[0,3,4,5],v:'square',amb:'room'},
 bath:{r:46,s:[0,2,4,6,7,9,11],bpm:108,ch:[0,1,4,0],v:'sine',amb:'water'},
 workshop:{r:40,s:[0,1,3,5,7,8,10],bpm:126,ch:[0,1,5,0],v:'sawtooth',amb:'machine'},
 arcade:{r:45,s:[0,2,3,5,7,8,10],bpm:144,ch:[0,5,2,6],v:'sawtooth',amb:'hum'},
 cave:{r:41,s:[0,1,3,5,6,8,10],bpm:98,ch:[0,3,1,0],v:'sine',amb:'cave'},
 fortress:{r:38,s:[0,2,3,5,7,8,11],bpm:120,ch:[0,5,3,4],v:'sawtooth',amb:'storm'}};
export class Audio{
  constructor(){this.mv=.6;this.sv=.8;this.int=0;this.tInt=0;this.last={}}
  start(){if(this.c){this.c.resume?.();return}try{const C=window.AudioContext||window.webkitAudioContext,c=this.c=new C();this.out=c.createDynamicsCompressor();this.out.threshold.value=-14;this.out.ratio.value=5;this.out.connect(c.destination);
      this.m=c.createGain();this.mf=c.createBiquadFilter();this.mf.type='lowpass';this.mf.frequency.value=18000;this.m.connect(this.mf);this.mf.connect(this.out);this.s=c.createGain();this.s.connect(this.out);this.am=c.createGain();this.am.gain.value=.5;this.am.connect(this.s);this.vol(this.mv,this.sv);
      const n=c.sampleRate*2,b=this.nb=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
      const ir=c.createBuffer(2,c.sampleRate*1.8,c.sampleRate);for(let k=0;k<2;k++){const q=ir.getChannelData(k);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*(1-i/q.length)**3.2}this.rv=c.createConvolver();this.rv.buffer=ir;const rg=c.createGain();rg.gain.value=.22;this.rv.connect(rg);rg.connect(this.out);
      this.lay=[0,1,2].map(()=>{const g=c.createGain();g.gain.value=0;g.connect(this.m);return g});this.lay[0].gain.value=1;const send=c.createGain();send.gain.value=.35;this.m.connect(send);send.connect(this.rv);
      this.tick=setInterval(()=>this.sched(),40);if(this.want)this.music(this.want)}catch(e){this.c=null}}
  vol(m,s){this.mv=m;this.sv=s;if(this.c){this.m.gain.setTargetAtTime(m*.42,this.c.currentTime,.05);this.s.gain.setTargetAtTime(s,this.c.currentTime,.05)}}
  suspend(x){if(this.c)x?this.c.suspend():this.c.resume()}
  // ---- voices
  tone(f,t,d,{type='sine',v=.2,f2,at=.004,to,cut,q=1,det=0}={}){const c=this.c;if(!c)return;const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.detune.value=det;if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0005,t+d);let n=o;if(cut){const l=c.createBiquadFilter();l.type='lowpass';l.Q.value=q;l.frequency.setValueAtTime(cut,t);l.frequency.exponentialRampToValueAtTime(Math.max(60,cut*.25),t+d);o.connect(l);n=l}n.connect(g);g.connect(to||this.s);o.start(t);o.stop(t+d+.02)}
  noise(t,d,{v=.2,f=1000,f2,q=1,type='bandpass',to,at=.002}={}){const c=this.c;if(!c)return;const s=c.createBufferSource(),l=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;l.type=type;l.Q.value=q;l.frequency.setValueAtTime(f,t);if(f2)l.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(l);l.connect(g);g.connect(to||this.s);s.start(t,Math.random()*1.5,d+.05)}
  sfx(n,p=1,k=1){const c=this.c;if(!c||c.state!=='running')return;const t=c.currentTime;if(t-(this.last[n]||-1)<.035)return;this.last[n]=t;const r=.94+Math.random()*.12,T=(f,d,o,dt=0)=>this.tone(f*r*p,t+dt,d,o),N=(d,o,dt=0)=>this.noise(t+dt,d,o);
    switch(n){
      case'whoosh':N(.16,{f:700*p,f2:2200*p,q:1.2,v:.16*k,at:.04});break;
      case'punch':T(190,.13,{type:'triangle',f2:55,v:.55*k});N(.07,{f:1800,f2:500,q:.7,v:.42*k});N(.02,{f:5000,q:.5,v:.25*k});break;
      case'heavy':T(140,.28,{type:'triangle',f2:34,v:.85*k});N(.14,{f:900,f2:200,q:.6,v:.55*k});N(.03,{f:4200,q:.5,v:.35*k});T(60,.35,{f2:28,v:.5*k});break;
      case'kick':T(165,.18,{type:'triangle',f2:42,v:.65*k});N(.09,{f:1300,f2:300,q:.8,v:.5*k});break;
      case'clang':for(const f of[1,1.51,2.27,3.13])T(520*f,.32,{type:'square',v:.05*k});N(.05,{f:5000,q:2,v:.3*k});break;
      case'block':T(240,.1,{type:'square',f2:120,v:.18});N(.06,{f:2500,q:1,v:.3});break;
      case'parry':for(const f of[1,1.5,2,3.01])T(1180*f,.55,{type:'sine',v:.12});N(.04,{f:7000,q:1,v:.4});break;
      case'slam':T(95,.55,{type:'sine',f2:26,v:1});N(.4,{f:380,f2:70,q:.5,v:.75});N(.08,{f:2400,q:.5,v:.4});break;
      case'boom':T(80,.8,{f2:22,v:1});N(.7,{f:900,f2:60,q:.4,v:.8,type:'lowpass'});break;
      case'jump':T(210,.14,{type:'triangle',f2:430,v:.12});N(.08,{f:900,q:1,v:.08});break;
      case'land':T(120,.1,{type:'triangle',f2:50,v:.25*k});N(.08,{f:500,q:.6,v:.2*k});break;
      case'dodge':N(.24,{f:500,f2:1700,q:.9,v:.22,at:.05});break;
      case'coin':T(1320,.09,{type:'square',v:.07});T(1980,.24,{type:'square',v:.07},.06);break;
      case'gem':[0,4,7,12,16].forEach((s,i)=>T(880*2**(s/12),.35,{type:'triangle',v:.12},i*.06));break;
      case'heal':[0,3,7].forEach((s,i)=>T(520*2**(s/12),.3,{v:.13},i*.07));break;
      case'ui':T(660,.05,{type:'triangle',v:.09});break;case'ui2':T(520,.05,{type:'triangle',v:.1});T(780,.09,{type:'triangle',v:.1},.05);break;case'no':T(190,.14,{type:'square',v:.08});T(150,.16,{type:'square',v:.08},.09);break;
      case'zap':T(1400,.22,{type:'sawtooth',f2:90,v:.2,cut:5000});N(.2,{f:4500,f2:900,q:2,v:.35});break;
      case'thunder':T(70,.9,{f2:24,v:1});N(.12,{f:6000,q:.4,v:.6});N(.9,{f:700,f2:80,q:.3,v:.7,type:'lowpass'});break;
      case'fire':N(.5,{f:600,f2:1800,q:.6,v:.4,at:.05});T(110,.4,{type:'sawtooth',f2:60,v:.12,cut:900});break;
      case'laser':T(900,.18,{type:'square',f2:220,v:.1,cut:4000});break;
      case'shoot':T(520,.07,{type:'square',f2:140,v:.14});N(.05,{f:3000,q:.7,v:.25});break;
      case'pop':T(500,.07,{type:'sine',f2:1500,v:.3});N(.03,{f:4000,q:1,v:.2});break;
      case'bounce':T(150,.28,{type:'sine',f2:520,v:.3});break;
      case'break':N(.22,{f:1700,f2:500,q:.7,v:.45});for(let i=0;i<4;i++)T(300+Math.random()*900,.08,{type:'triangle',v:.12},i*.035);break;
      case'glass':for(let i=0;i<7;i++)T(2200+Math.random()*3500,.2,{v:.06},i*.03);N(.15,{f:7000,q:.7,v:.25});break;
      case'step':{const m={wood:[900,.05,.09],carpet:[260,.07,.07],metal:[2600,.05,.07],tile:[2000,.035,.08],soil:[420,.08,.1],plastic:[1300,.04,.08],water:[700,.14,.14],stone:[1100,.05,.1],fabric:[200,.08,.06]}[k]||[900,.05,.08];N(m[1],{f:m[0]*r,q:.8,v:m[2]*p});if(k==='wood'||k==='plastic')T(150,.05,{f2:80,v:.06});if(k==='metal')T(700,.09,{type:'triangle',v:.03});break}
      case'charge':T(110,.6,{type:'sawtooth',f2:880,v:.1,at:.4,cut:2500});break;
      case'slowmo':T(500,.7,{f2:60,v:.25});break;case'fast':T(80,.5,{f2:520,v:.2});break;
      case'roar':T(105,1.1,{type:'sawtooth',f2:48,v:.5,at:.12,cut:1300,q:4});T(78,1.2,{type:'square',f2:40,v:.25,at:.1,cut:700});N(1,{f:480,f2:160,q:1,v:.4,at:.12});break;
      case'squeak':T(1500,.12,{f2:2300,v:.12});break;case'chirp':T(2100,.06,{type:'triangle',f2:1300,v:.07});T(1700,.08,{type:'triangle',f2:2500,v:.07},.07);break;
      case'robot':T(300,.09,{type:'square',v:.07});T(210,.12,{type:'square',v:.07},.08);break;case'buzz':T(170,.2,{type:'sawtooth',v:.09,cut:1200});break;
      case'grunt':case'ouch':case'ha':case'hey':case'laugh':this.voice(n,t,p);break;
      case'level':[0,4,7,12,7,12,16].forEach((s,i)=>T(523*2**(s/12),.3,{type:'square',v:.08},i*.07));break;
      case'ach':[0,7,12,19].forEach((s,i)=>T(587*2**(s/12),.4,{type:'triangle',v:.13},i*.08));break;
      case'win':[[0,4,7],[5,9,12],[7,11,14],[12,16,19,24]].forEach((ch,i)=>ch.forEach(s=>T(392*2**(s/12),i===3?1.6:.28,{type:'sawtooth',v:.07,cut:3500},i*.2)));N(1.2,{f:6000,q:.4,v:.12},.6);break;
      case'lose':[7,5,3,0].forEach((s,i)=>T(196*2**(s/12),.6,{type:'sawtooth',v:.12,cut:1200},i*.28));break;
      case'gate':T(90,.6,{type:'sawtooth',f2:140,v:.2,cut:600});N(.5,{f:300,q:1,v:.25});break;
      case'splash':N(.4,{f:1500,f2:400,q:.6,v:.4});break;case'steam':N(.7,{f:4500,f2:2500,q:.5,v:.3,at:.05});break;case'tick':T(1800,.02,{type:'square',v:.05});break}}
  // formant voice for grunts and laughs
  voice(n,t,p){const c=this.c,say=(t0,f,f2,d,F,v)=>{const o=c.createOscillator(),g=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f*p,t0);o.frequency.exponentialRampToValueAtTime(f2*p,t0+d);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+.02);g.gain.exponentialRampToValueAtTime(.001,t0+d);F.forEach(([ff,q,a])=>{const b=c.createBiquadFilter(),h=c.createGain();b.type='bandpass';b.frequency.value=ff;b.Q.value=q;h.gain.value=a;o.connect(b);b.connect(h);h.connect(g)});g.connect(this.s);o.start(t0);o.stop(t0+d+.02)};
    const A=[[730,7,1],[1150,8,.7],[2500,9,.3]],U=[[520,7,1],[920,8,.6],[2300,9,.2]],E=[[500,7,1],[1750,9,.7],[2550,9,.4]];
    if(n==='grunt')say(t,150+Math.random()*30,105,.17,U,.5);else if(n==='ouch'){say(t,215,130,.24,A,.6)}else if(n==='ha')say(t,170,225,.2,A,.55);else if(n==='hey')say(t,160,240,.28,E,.55);else for(let i=0;i<4;i++)say(t+i*.15,200-i*12,150-i*8,.12,A,.5)}
  // ---- ambience and score
  ambience(k){const c=this.c;if(!c)return;this.ab?.forEach(x=>{try{x.stop()}catch{}});this.ab=[];clearInterval(this.at);const loop=(f,q,v,type='bandpass')=>{const s=c.createBufferSource();s.buffer=this.nb;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=v;s.connect(b);b.connect(g);g.connect(this.am);s.start();this.ab.push(s)};const hum=(f,v,t='sine')=>{const o=c.createOscillator(),g=c.createGain();o.type=t;o.frequency.value=f;g.gain.value=v;o.connect(g);g.connect(this.am);o.start();this.ab.push(o)};
    const ev=(ms,f)=>{this.at=setInterval(()=>c.state==='running'&&Math.random()<.6&&f(c.currentTime),ms)};
    if(k==='room'){loop(220,.5,.035);ev(1000,t=>this.tone(2600,t,.015,{type:'square',v:.012,to:this.am}))}if(k==='fridge'){hum(58,.05);hum(116,.03,'triangle');loop(300,.5,.03)}if(k==='fan'){loop(600,.4,.06);hum(120,.02)}
    if(k==='birds'){loop(900,.3,.035);ev(900,t=>{const f=2500+Math.random()*2000;for(let i=0;i<3;i++)this.tone(f,t+i*.09,.07,{f2:f*1.3,v:.03,to:this.am})})}if(k==='water'){loop(1300,.4,.09);loop(400,.5,.06);ev(1500,t=>this.tone(900,t,.12,{f2:1700,v:.05,to:this.am}))}
    if(k==='machine'){hum(50,.07,'sawtooth');loop(240,1,.09);ev(1200,t=>this.noise(t,.2,{f:2500,q:3,v:.06,to:this.am}))}if(k==='hum'){hum(60,.05,'sawtooth');hum(180,.015,'square');ev(700,t=>this.tone([660,880,990][Math.random()*3|0],t,.06,{type:'square',v:.015,to:this.am}))}
    if(k==='cave'){loop(180,.6,.08);ev(1700,t=>{this.tone(1500,t,.3,{f2:900,v:.06,to:this.am});this.tone(1500,t+.25,.3,{f2:900,v:.02,to:this.am})})}if(k==='storm'){loop(500,.3,.12);ev(7000,t=>this.noise(t,2.5,{f:200,f2:60,q:.3,v:.5,type:'lowpass',to:this.am,at:.4}))}if(k==='rain')loop(5000,.3,.07)}
  music(k){this.want=k;const th=TH[k];if(!this.c||!th||this.cur===k)return;this.cur=k;this.th=th;this.step=0;this.nt=this.c.currentTime+.1;const r=rng([...k].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7));
    this.mot=Array.from({length:32},(_,i)=>i%2&&r()<.45?null:r()<.18?null:[0,2,4,4,5,7,2,1][r.i(0,7)]+(i>15&&r()<.4?7:0));this.bas=Array.from({length:16},(_,i)=>i%4===0?0:r()<.38?[0,0,4,7][r.i(0,3)]:null);this.arp=[0,2,4,7,4,2,7,9].sort(()=>r()-.5);this.ambience(th.amb)}
  intensity(i){this.tInt=i;if(this.c)this.lay.forEach((g,k)=>g.gain.setTargetAtTime(k<=i?1:0,this.c.currentTime,k?.35:.1))}
  duck(x){if(this.c)this.mf.frequency.setTargetAtTime(x?420:18000,this.c.currentTime,.08)}
  sched(){const c=this.c,th=this.th;if(!th||c.state!=='running')return;const s16=60/(th.bpm*(this.tInt>1?1.08:1))/4;if(this.nt<c.currentTime-.3)this.nt=c.currentTime+.05;while(this.nt<c.currentTime+.14){this.note(this.step++,this.nt,s16);this.nt+=s16}}
  note(i,t,d){const th=this.th,[L0,L1,L2]=this.lay,b=i%16,bar=i/16|0,deg=th.ch[(bar/2|0)%th.ch.length],n=(k,o=0)=>{const l=th.s.length;return mtof(th.r+o*12+th.s[((k%l)+l)%l]+12*Math.floor(k/l))},boss=this.tInt>1;
    if(b===0&&bar%2===0)[0,2,4,6].forEach((k,j)=>{for(const dt of[-7,7])this.tone(n(deg+k,1),t,d*32,{type:'sawtooth',v:.028,at:d*5,cut:900+j*150,det:dt,to:L0})});
    const bs=this.bas[b];if(bs!==null)this.tone(n(deg+bs,-1+(bs>3?0:0)),t,d*1.9,{type:'sawtooth',v:.17,cut:boss?900:520,q:3,to:L0});
    if(b%8===4&&!this.tInt)this.noise(t,.05,{f:5200,q:1,v:.05,to:L0});if(b%4===2)this.noise(t,.03,{f:8500,q:1,v:.05,to:L0});
    if(b%4===0)this.tone(130,t,.17,{f2:40,v:.55,to:L1});if(b===4||b===12){this.noise(t,.15,{f:1900,q:.6,v:.30,to:L1});this.tone(210,t,.09,{type:'triangle',f2:120,v:.2,to:L1})}this.noise(t,b%4===2?.07:.025,{f:9500,q:.8,v:b%2?.045:.075,to:L1,type:'highpass'});if(b===14&&bar%2)this.tone(130,t,.12,{f2:45,v:.4,to:L1});
    this.tone(n(deg+this.arp[i%8],2),t,d*.9,{type:'square',v:.032,cut:2400,to:L1});
    const m=this.mot[(i>>1)%32];if(i%2===0&&m!==null&&bar%8>1){const v=boss?.085:.05;this.tone(n(m+(bar%8>5?1:0),2),t,d*(3+(m%3)),{type:th.v,v,cut:3200,at:.012,to:bar%8>3?L0:L1});if(boss)this.tone(n(m,1),t,d*3,{type:'sawtooth',v:.06,cut:1800,to:L2})}
    if(b%8===0)this.tone(n(deg,-2),t,d*7,{type:'square',v:.16,cut:380,to:L2});if(b%2===1)this.tone(170,t,.05,{type:'triangle',f2:90,v:.16,to:L2});if(b===0&&bar%4===0){this.noise(t,1.3,{f:6500,q:.4,v:.16,to:L2});[0,4,7].forEach(k=>this.tone(n(deg+k,1),t,d*6,{type:'sawtooth',v:.07,cut:2600,to:L2}))}}
}
