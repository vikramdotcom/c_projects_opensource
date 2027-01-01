// The hero's head, sculpted in the reference photo's own pixel space (origin between the eyes) so the
// projected face lands exactly on the modelled brow, nose, lips and jaw.
import {E,C,B,T,sculpt,mir} from './sdf.js';
import {rng} from './util.js';
export const HS=.00178,PIV=[0,-104,-14];
const SK=0xb98460,HAIR=0x0d0a09,BEARD=0x17100d;
export function headPrims({hair='classic',hairC=HAIR,skin=SK}={}){
  const s={k:16,c:skin,m:[.52,0,0,2]},r=rng(7),P=[];
  P.push(E(0,34,-22,66,78,80,s),E(0,-8,6,64,70,62,{...s,k:26}),
    E(0,-62,8,55,48,58,{...s,k:26}),E(0,-92,24,33,28,38,{...s,k:26}),           // jaw, chin
    ...mir(E(40,-24,40,25,22,24,{...s,k:24})),                                       // cheekbones
    C(-34,21,54,34,21,54,11,11,{...s,k:16}),                                        // brow ridge
    C(0,12,64,0,-26,84,7.5,9.5,{...s,k:14}),E(0,-31,87,11.5,9,10,{...s,k:8}),...mir(E(12,-34,76,8,7,9,{...s,k:7})), // nose
    ...mir(E(32,3,66,20,12,13,{op:'s',k:13})),...mir(E(31.7,2.6,55,17,14.5,16,{...s,k:4})),            // sockets, eyes
    E(1,-54,70,25,6,10,{...s,k:7}),E(1,-67,69,21,7.5,10.5,{...s,k:6}),                    // lips
    E(1,-61,82,24,1.6,8,{op:'s',k:3}),
    ...mir(E(78,-27,-6,9,26,16,{...s,k:6,rot:[0,38,-9]}),E(83,-24,3,5,15,9,{op:'s',k:5,c:0x8a5a40,m:[.55,0,0,2],rot:[0,38,-9]}),E(74,-30,5,4,7,5,{...s,k:4})),
    C(0,-84,-18,0,-150,-24,42,44,{...s,k:18}));
  const b={k:9,c:BEARD,m:[.82,0,0,3]};                                            // beard volume behind the photo's front
  P.push(...mir(C(63,2,12,57,-42,18,5,8,b),C(57,-42,18,40,-86,30,8,11,b),C(40,-86,30,0,-109,46,11,14,b),E(26,-96,22,26,13,28,b)));
  const h={k:12,c:hairC,m:[.5,0,0,3]};
  if(hair==='classic'){
    P.push(E(0,54,-32,85,68,80,h),E(4,84,-12,66,46,74,h),...mir(E(72,34,-22,15,46,44,h)),E(0,-10,-66,60,50,38,h),
      ...mir(C(69,28,18,66,-4,17,7,3.5,{...h,k:7})),
      E(0,38,92,58,37,46,{op:'s',k:9,c:skin,m:[.52,0,0,2]}),...mir(E(48,26,82,22,38,40,{op:'s',k:9,c:skin,m:[.52,0,0,2]})));
    for(let i=0;i<30;i++){const t=i/29,x=-56+t*118,a=Math.sin(t*Math.PI),z0=33+a*18,y0=63+a*10+r.s(2),w=5.5+r()*3,sx=8+r()*10;
      const pts=[[x,y0,z0],[x+sx*.4,y0+24+a*13,z0+9-r()*5],[x*1.0+sx,104+a*20+r.s(4),24+r.s(6)],[x*.98+sx*1.2,96+a*22,-28],[x*.9+sx,56+a*10,-86]];
      for(let j=0;j<4;j++)P.push(C(...pts[j],...pts[j+1],w*(j?1:.75),w*(j==3?.8:1),{...h,k:5}))}
    for(const sgn of[-1,1])for(let i=0;i<9;i++){const y=66-i*9+r.s(2);P.push(C(sgn*(74+Math.sin(i/8*3)*5),y,18-r()*6,sgn*(74-i*1.2),y-16,-62,5.5,5,{...h,k:6}))}
  }
  return P}
export const headGeo=(o,res=3.1)=>{const g=sculpt(headPrims(o),{res,cs:1.1});return g};
