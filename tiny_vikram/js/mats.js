// Materials: every surface texture is generated on the GPU at load, so the page ships no image packs.
import * as THREE from 'three';
const NOISE=/*glsl*/`
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.3));}
float vn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 float a=h1(mod(i,per)),b=h1(mod(i+vec2(1,0),per)),c=h1(mod(i+vec2(0,1),per)),d=h1(mod(i+vec2(1,1),per));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float vn2(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 float a=h1(mod(i,per)),b=h1(mod(i+vec2(1,0),per)),c=h1(mod(i+vec2(0,1),per)),d=h1(mod(i+vec2(1,1),per));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fb(vec2 u,float per){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*vn(u*per,per);per*=2.;a*=.5;u+=0.;}return s;}
float fb2(vec2 u,vec2 per){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*vn2(u*per,per);per*=2.;a*=.5;}return s;}
vec3 vor(vec2 u,float per){vec2 p=u*per,i=floor(p),f=fract(p);float d1=9.,d2=9.;float id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float h=h1(mod(i+g,per)+3.);vec2 o=h2(mod(i+g,per));float d=length(g+o-f);if(d<d1){d2=d1;d1=d;id=h;}else if(d<d2)d2=d;}return vec3(d1,d2-d1,id);}
float scr(vec2 u,float n){float s=0.;for(int i=0;i<3;i++){float a=float(i)*1.3+.4;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*u;s=max(s,smoothstep(.985,1.,vn(q*vec2(n*9.,n*.35),1000.))*vn(q*4.,99.));}return s;}
`;
// each entry: units per tile, normal strength, glsl body writing c (albedo), h (height), r (roughness)
const DEF={
 oak:[24,1.6,`float pl=floor(u.y*4.);float k=h1(vec2(pl,3.));vec2 q=vec2(u.x+k,u.y);float seam=smoothstep(.0,.012,abs(fract(u.y*4.)-.0))*smoothstep(0.,.012,1.-fract(u.y*4.));float cut=smoothstep(0.,.0022,abs(fract(q.x)-.5));
  float w=fb2(q,vec2(3,12));float g=fb2(vec2(q.x,q.y+w*.05),vec2(3,96));float ring=.5+.5*sin((q.y*4.+w*1.4)*26.);float pore=smoothstep(.62,.9,vn2(q*vec2(48,512),vec2(48,512)));
  c=mix(vec3(.46,.26,.13),vec3(.74,.49,.28),g*.75+ring*.22);c*=.82+k*.32;c=mix(c,c*.5,pore*.5);h=g*.25-pore*.2;float s=seam*cut;h=mix(-1.,h,s);c*=mix(.18,1.,s);r=.42+g*.2+pore*.15;`],
 walnut:[30,1.1,`float w=fb2(u,vec2(2,5));float g=fb2(vec2(u.x,u.y+w*.09),vec2(3,90));float ring=.5+.5*sin((u.y+w*.35)*75.);float pore=smoothstep(.6,.9,vn2(u*vec2(40,640),vec2(40,640)));
  c=mix(vec3(.17,.085,.045),vec3(.42,.235,.13),g*.7+ring*.3);c=mix(c,c*.45,pore*.55);h=g*.2-pore*.3;float s=scr(u,2.);c+=s*.1;h-=s*.3;r=.36+g*.16+s*.2;`],
 carpet:[8,3.,`vec3 v=vor(u,56.);float f=fb(u,6.);h=1.-v.x*1.1;c=mix(vec3(.40,.33,.27),vec3(.80,.72,.62),clamp(h,0.,1.));c*=.75+.35*v.z+.25*(f-.5);float n=vn(u*400.,400.);h+=n*.4;c*=.85+.3*n;r=.97;`],
 rug:[8,2.2,`vec2 q=u*vec2(56.,56.);float o=mod(floor(q.y),2.)*.5;vec2 f=fract(q+vec2(o,0.))-.5;float d=length(f*vec2(1.,.8));h=1.-d*1.7;float s=vn(u*330.,330.);h+=s*.3;c=vec3(.8)*(.68+.32*clamp(h,0.,1.));c*=.72+.56*fb(u,5.);r=.97;`],
 fabric:[6,2.2,`vec2 q=u*64.;float a=.5+.5*cos(q.x*6.2832),b=.5+.5*cos(q.y*6.2832);float ck=mod(floor(q.x+.5)+floor(q.y+.5),2.);h=mix(a*(1.-b*.5),b*(1.-a*.5),ck);float s=vn(u*300.,300.);h+=s*.25;c=vec3(.82)*(.55+.5*h);c*=.9+.25*(fb(u,5.)-.5)+.1*s;r=.94;`],
 quilt:[14,2.4,`vec2 g=u*3.;vec2 d=abs(fract(vec2(g.x+g.y,g.x-g.y))-.5);float st=min(d.x,d.y);float puff=sqrt(clamp(st*2.,0.,1.));vec2 q=u*150.;float wv=.25*(sin(q.x*6.2832)*sin(q.y*6.2832));float dash=smoothstep(.02,.008,st)*step(.4,fract((g.x*8.)));h=puff*5.+wv*.3+dash*.6;c=vec3(.78)*(.6+.4*puff)*(1.+wv*.35);c=mix(c,vec3(.95),dash*.7);r=.9;`],
 plaster:[20,.7,`float f=fb(u,24.),g=fb(u,5.);h=f*1.2;c=vec3(.84,.82,.78)*(.92+.12*g+.06*f);r=.86;`],
 tile:[24,1.6,`vec2 q=u*4.;vec2 f=abs(fract(q)-.5);float e=max(f.x,f.y);float s=smoothstep(.492,.47,e);float k=h1(floor(q));float cr=fb(u,30.);h=s*1.6+cr*.08;c=mix(vec3(.42,.40,.37)*(.7+.5*cr),vec3(.86,.87,.85)*(.94+.08*k),s);r=mix(.9,.13+.12*fb(u,9.),s);`],
 granite:[14,.35,`vec3 v=vor(u,110.),w=vor(u+.3,260.);float f=fb(u,8.);c=mix(vec3(.050,.055,.065),vec3(.19,.185,.18),smoothstep(.45,.9,v.z)*smoothstep(.5,.2,v.x));c=mix(c,vec3(.48,.44,.39),smoothstep(.88,.96,w.z)*.7*smoothstep(.5,.25,w.x));c*=.7+.6*f;h=f*.2;r=.16+.18*f;`],
 marble:[26,.3,`float f=fb(u,3.);float n=fb(u+f*.3,4.);float v=abs(sin((u.x+u.y*1.+n*1.8)*6.2832));float vein=pow(1.-v,9.);c=mix(vec3(.86,.85,.83),vec3(.42,.42,.44),vein*.7);c*=.93+.1*f;h=0.;r=.18+vein*.2;`],
 plastic:[10,.5,`float s=scr(u,3.);float f=fb(u,40.);float d=fb(u,4.);h=f*.35-s*.8;c=vec3(.86)*(.93+.1*d)+s*.12;c*=1.-smoothstep(.6,.8,d)*.10;r=.33+s*.4+f*.12+smoothstep(.55,.8,d)*.2;`],
 steel:[12,.22,`float b=fb2(u,vec2(2,260));float s=scr(u,3.);float f=fb(u,5.);h=b*.7-s;c=vec3(.66,.67,.69)*(.75+.35*b)*(1.-.25*smoothstep(.55,.75,f))+s*.2;r=.30+b*.16+smoothstep(.5,.8,f)*.25;`],
 iron:[12,1.6,`float f=fb(u,9.),g=fb(u+.4,34.);float ru=smoothstep(.50,.78,f+g*.12)*(.4+.6*g);h=g*1.2-ru*.5;c=mix(vec3(.23,.24,.26)*(.7+.6*g),vec3(.40,.17,.07)*(.6+.8*g),ru*.75);r=.45+ru*.45;`],
 paint:[12,1.,`float f=fb(u,7.),g=fb(u+.2,50.);float ch=smoothstep(.66,.70,f+g*.12);float s=scr(u,3.);h=g*.4-ch*2.-s*.5;c=mix(vec3(.88)*(.9+.12*g),vec3(.20,.17,.15),ch);r=mix(.38+g*.15,.75,ch);`],
 paper:[10,.6,`float f=fb(u,60.),g=fb(u,6.);h=f*.8;c=vec3(.90,.87,.80)*(.93+.08*g+.05*f);r=.92;`],
 card:[10,1.2,`float f=fb(u,40.);float co=.5+.5*sin(u.x*6.2832*26.);h=co*.35+f*.4;c=vec3(.62,.44,.27)*(.82+.2*f+.08*co);r=.92;`],
 book:[8,1.4,`vec3 v=vor(u,70.);float f=fb(u,6.);h=smoothstep(0.,.3,v.y);c=vec3(.8)*(.75+.25*h)*(.9+.2*f);r=.55+.2*(1.-h);`],
 pages:[4,1.6,`float l=fb2(u,vec2(2,128));float k=.5+.5*sin(u.y*6.2832*90.);h=k*.7+l;c=vec3(.88,.83,.70)*(.68+.35*l+.12*k);r=.95;`],
 soil:[12,3.4,`vec3 v=vor(u,26.);float f=fb(u,10.),g=fb(u+.5,60.);h=(1.-v.x)*.9*step(.45,v.z)+f*1.6+g*.8;c=mix(vec3(.10,.062,.038),vec3(.36,.24,.15),f*.8+g*.35);c=mix(c,vec3(.45,.40,.34)*(.6+.5*g),step(.88,v.z)*smoothstep(.55,.3,v.x));c*=.65+.4*clamp(h*.5,0.,1.);r=.95;`],
 moss:[7,3.,`vec3 v=vor(u,40.);float f=fb(u,8.);float n=vn(u*300.,300.);h=(1.-v.x)*1.3+n*.5;c=mix(vec3(.07,.14,.03),vec3(.34,.48,.12),clamp((1.-v.x)*.7+f*.4+n*.2-.2,0.,1.));r=.96;`],
 bark:[10,3.6,`float w=fb(u,5.);float g=fb2(vec2(u.x+w*.08,u.y),vec2(22,4));vec3 v=vor(vec2(u.x+w*.05,u.y*.5),12.);float cr=smoothstep(.02,.22,v.y);h=g*1.4+cr*1.2;c=mix(vec3(.10,.065,.045),vec3(.40,.29,.20),g*.7+cr*.25);r=.95;`],
 leaf:[10,1.4,`float m=abs(u.y-.5);float sv=abs(fract((u.x+m*.9)*9.)-.5);float vein=smoothstep(.05,.0,sv)*.7+smoothstep(.012,.0,m);vec3 v=vor(u,60.);h=smoothstep(0.,.2,v.y)*.4-vein*1.2;c=mix(vec3(.13,.27,.045),vec3(.27,.46,.09),fb(u,7.));c=mix(c,vec3(.52,.64,.25),clamp(vein,0.,1.)*.6);c*=.88+.12*smoothstep(0.,.2,v.y);r=.48;`],
 blade:[10,1.2,`float f=fb2(u,vec2(120,2));float g=fb(u,5.);h=f*.8;c=mix(vec3(.20,.36,.06),vec3(.42,.60,.16),f*.6+g*.5);r=.5;`],
 rock:[16,3.6,`float f=fb(u,4.),g=fb(u+.3,20.);vec3 v=vor(u+f*.05,9.);float cr=smoothstep(0.,.08,v.y);h=f*2.2+g*1.2+cr*.7;c=mix(vec3(.13,.13,.145),vec3(.42,.40,.39),f*.6+g*.5-.1);c*=.55+.45*cr;c*=.9+.25*v.z;r=.86;`],
 brick:[10,2.6,`vec2 q=u*vec2(4.,8.);q.x+=mod(floor(q.y),2.)*.5;vec2 id=floor(q);id.x=mod(id.x,4.);vec2 f=abs(fract(q)-.5);float n=fb(u,18.);float e=smoothstep(.5,.43,f.x+n*.02)*smoothstep(.5,.40,f.y+n*.03);float k=h1(id);h=e*1.6+n*1.3;c=mix(vec3(.10,.095,.10),vec3(.33,.31,.33)*(.65+.6*k),e)*(.6+.7*n);r=.88;`],
 concrete:[18,1.3,`float f=fb(u,6.),g=fb(u,60.);vec3 v=vor(u,40.);float p=step(.9,v.z)*smoothstep(.25,.1,v.x);h=g*.8-p*1.5;c=vec3(.50,.49,.47)*(.7+.35*f+.2*g)*(1.-p*.5);float o=smoothstep(.62,.72,f);c*=1.-o*.45;r=.82-o*.4;`],
 cork:[8,1.8,`vec3 v=vor(u,30.),w=vor(u+.4,70.);h=smoothstep(0.,.15,v.y)*.6+w.z*.5;c=mix(vec3(.45,.27,.14),vec3(.76,.54,.33),v.z*.6+w.z*.35);c*=.75+.25*smoothstep(0.,.12,v.y);r=.93;`],
 grid:[8,.8,`vec2 f=abs(fract(u*2.)-.5);float l=smoothstep(.485,.497,max(f.x,f.y));float n=fb(u,20.);h=-l+n*.1;c=mix(vec3(.028,.03,.05)*(.8+.5*n),vec3(.05),l);r=.22+.2*n;`],
 pcb:[14,1.1,`vec2 q=u*24.;vec2 i=floor(q),f=fract(q);float k=h1(mod(i,24.));float t=k<.35?abs(f.y-.5):k<.7?abs(f.x-.5):abs(length(f-(k<.85?vec2(0.):vec2(1.,0.)))-.5);float tr=smoothstep(.16,.10,t);float via=smoothstep(.22,.18,length(f-.5))*step(.86,h1(mod(i,24.)+5.));h=tr*.8+via;c=mix(vec3(.018,.10,.055),vec3(.05,.24,.12),tr);c=mix(c,vec3(.80,.58,.22),via);r=.4-via*.15;`],
 skin2:[6,1.,`c=vec3(.8);h=fb(u,20.);r=.6;`]
};
export let env={value:null};
const cache={},all=[];let R,quadS,quadC,aniso=4,SIZE=1024;
const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function initMats(renderer,size=1024){R=renderer;SIZE=size;aniso=Math.min(8,R.capabilities.getMaxAnisotropy());quadS=new THREE.Scene();quadC=new THREE.Camera();quadS.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2)))}
function bake(frag,srgb){const rt=new THREE.WebGLRenderTarget(SIZE,SIZE,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:aniso,colorSpace:srgb?THREE.SRGBColorSpace:THREE.NoColorSpace});
  const m=new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:frag,depthTest:false,depthWrite:false});quadS.children[0].material=m;const o=R.getRenderTarget();R.setRenderTarget(rt);R.render(quadS,quadC);R.setRenderTarget(o);m.dispose();return rt.texture}
export function tex(name){if(cache['t'+name])return cache['t'+name];const[units,ns,body]=DEF[name];
  const fn=NOISE+`varying vec2 u0;varying vec2 u;void S(vec2 u,out vec3 c,out float h,out float r){c=vec3(.5);h=0.;r=.5;${body}}`.replace('varying vec2 u0;','');
  const map=bake(fn+`void main(){vec3 c;float h,r;S(u,c,h,r);gl_FragColor=vec4(clamp(c,0.,1.),clamp(r,.04,1.));}`,true);
  const e=(1.5/SIZE).toFixed(6);
  const nm=bake(fn+`void main(){vec3 c;float a,b,x,y,r;S(u+vec2(${e},0.),c,a,r);S(u-vec2(${e},0.),c,b,r);S(u+vec2(0.,${e}),c,x,r);S(u-vec2(0.,${e}),c,y,r);vec3 n=normalize(vec3((b-a)*${ns.toFixed(2)},(y-x)*${ns.toFixed(2)},.55));gl_FragColor=vec4(n*.5+.5,1.);}`,false);
  for(const t of[map,nm])t.repeat.setScalar(1/units);return cache['t'+name]={map,nm}}
// shared animated uniforms
export const U={time:{value:0},wet:{value:0},glow:{value:1}};
export function mat(name,o={}){const key='m'+name+JSON.stringify(o);if(cache[key])return cache[key];const t=tex(name);
  const m=new THREE.MeshStandardMaterial({map:t.map,normalMap:t.nm,roughness:o.rough??1,metalness:o.metal?o.metal*.82:0,vertexColors:true,envMapIntensity:o.env??(o.metal?1.7:1),color:o.color??0xffffff,side:o.side??THREE.FrontSide});
  if(o.ns)m.normalScale.setScalar(o.ns);
  m.onBeforeCompile=s=>{s.uniforms.uWet=U.wet;s.uniforms.uT=U.time;s.uniforms.uGlow=U.glow;
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uWet,uT,uGlow;varying vec3 vW;')
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*sampledDiffuseColor.a;'+(o.wet?'roughnessFactor=mix(roughnessFactor,.08,uWet*.8);diffuseColor.rgb*=1.-uWet*.45;':''))
     .replace('#include <emissivemap_fragment>',o.grid?`{vec2 g=abs(fract(vMapUv*2.)-.5);float l=smoothstep(.478,.497,max(g.x,g.y));float w=.55+.45*sin(length(vW.xz)*.35-uT*2.2);totalEmissiveRadiance+=vColor*l*w*2.2*uGlow;}`:'#include <emissivemap_fragment>');
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    if(o.sway){s.uniforms.uT=U.time;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;attribute float aSway;').replace('#include <begin_vertex>','vec3 transformed=position;{float a=aSway*aSway;transformed.x+=a*(sin(uT*1.3+position.x*.3+position.z*.2)+.4*sin(uT*3.1+position.z))*.55;transformed.z+=a*cos(uT*1.1+position.x*.25)*.35;}')}
  };m.customProgramCacheKey=()=>'w'+(o.wet?1:0)+(o.grid?1:0)+(o.sway?1:0);m.userData.n=name;all.push(m);return cache[key]=m}
export const glowMat=()=>cache.glow||(cache.glow=(()=>{const m=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});return m})());
export const liquid=(o={})=>{const m=new THREE.MeshPhysicalMaterial({color:o.color??0xcfeaff,roughness:o.rough??.04,metalness:0,transparent:true,opacity:o.opacity??.38,envMapIntensity:o.env??1.6,depthWrite:false,side:o.side??THREE.FrontSide,vertexColors:!!o.vc,specularIntensity:1});
  m.onBeforeCompile=s=>{s.uniforms.uT=U.time;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <opaque_fragment>',`#include <opaque_fragment>\n{float f=pow(1.-abs(dot(normalize(vViewPosition),normal)),${(o.fp??2.2).toFixed(1)});gl_FragColor.a=clamp(opacity*(${(o.base??.35).toFixed(2)}+f*1.9)+max(max(specularLight.r,specularLight.g),specularLight.b)*.5,0.,1.);${o.film?`vec3 fl=.5+.5*cos(6.283*(f*1.6+vec3(0.,.33,.67))+uT);gl_FragColor.rgb=mix(gl_FragColor.rgb,fl,.45*f+.1);`:''}}`)
    .replace('#include <opaque_fragment>','vec3 specularLight=reflectedLight.directSpecular+reflectedLight.indirectSpecular;\n#include <opaque_fragment>');
    if(o.wave)s.vertexShader=('uniform float uT;\n'+s.vertexShader).replace('#include <begin_vertex>','vec3 transformed=position;transformed.y+=sin(position.x*.9+uT*2.)*.10+sin(position.z*.7-uT*2.6)*.12;').replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(vec3(-cos(position.x*.9+uT*2.)*.16+sin(position.z*3.1+uT*3.)*.06,1.,-cos(position.z*.7-uT*2.6)*.14+cos(position.x*2.7-uT*2.)*.06));')};
  m.customProgramCacheKey=()=>'l'+JSON.stringify(o);return m};
// Creature surface: per-vertex roughness/metal/glow plus procedural micro-detail chosen by aMat.w
// w: 0 smooth  1 cotton  2 skin  3 hair  4 ripstop  5 scratched metal/plastic  6 rough mineral
const DET=/*glsl*/`
float H3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float N3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(H3(i),H3(i+vec3(1,0,0)),f.x),mix(H3(i+vec3(0,1,0)),H3(i+vec3(1,1,0)),f.x),f.y),mix(mix(H3(i+vec3(0,0,1)),H3(i+vec3(1,0,1)),f.x),mix(H3(i+vec3(0,1,1)),H3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float detail(vec3 p,float w){
 if(w<.5)return N3(p*60.)*.12;
 if(w<1.5){vec3 q=p*430.;return (sin(q.x+q.z)*sin(q.y))*.04+N3(p*26.)*.7+N3(p*vec3(9.,5.,9.))*2.6;}
 if(w<2.5)return N3(p*150.)*.35+N3(p*50.)*.25;
 if(w<3.5){vec3 q=p;q.x+=q.z*.28-q.y*.12;return N3(q*vec3(300.,22.,22.))*1.5+N3(q*vec3(95.,9.,9.))*2.4;}
 if(w<4.5){vec3 q=p*320.;return sin(q.x+q.y+q.z)*.05+N3(p*20.)*1.4+N3(p*vec3(8.,14.,8.))*2.2;}
 if(w<5.5)return smoothstep(.72,.8,N3(p*vec3(14.,120.,14.)))*-.5+N3(p*18.)*.35+N3(p*90.)*.2;
 return N3(p*9.)*3.+N3(p*28.)*1.6+N3(p*80.)*.7;}`;
export function creature(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,envMapIntensity:o.env??1.35});
  const u=m.userData.u={uFlash:{value:0},uFC:{value:new THREE.Color(1,1,1)},uDS:{value:o.scale??1},uRim:{value:o.rim??.35},uRimC:{value:new THREE.Color(o.rimC??0xffe2c0)},uGlow:{value:o.glow??2.5},uFade:{value:1},uTint:{value:new THREE.Vector4(1,1,1,0)},
    uFace:{value:o.face||null},uBlink:{value:0},uMouth:{value:0},uBrow:{value:0},uSmile:{value:0}};
  if(o.face)m.defines={...m.defines,FACE:1};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.uniforms.uT=U.time;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aMat;varying vec4 vMat;flat varying float vDW;varying vec3 vB,vBN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMat=aMat;vDW=aMat.w;vB=position;vBN=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
float faceK=0.;varying vec4 vMat;flat varying float vDW;varying vec3 vB,vBN;uniform float uFlash,uDS,uRim,uGlow,uT,uFade,uBlink,uMouth,uBrow,uSmile;uniform vec3 uFC,uRimC;uniform vec4 uTint;uniform sampler2D uFace;
${DET}
#ifdef FACE
vec4 faceAt(vec2 p){return texture2D(uFace,vec2((p.x+120.)/240.,(p.y+135.)/240.));}
float gs(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return exp(-dot(d,d));}
#endif`)
    .replace('#include <color_fragment>',`#include <color_fragment>
#ifdef FACE
{vec2 p=vB.xy;vec2 q=p;
 float bl=gs(p,vec2(-32.,22.),vec2(20.,11.)),br=gs(p,vec2(31.,23.),vec2(20.,11.));
 q.y+=uBrow*(bl*(4.+(p.x+32.)*.28)+br*(4.-(p.x-31.)*.28));
 float mz=gs(p,vec2(1.,-61.),vec2(34.,24.));q.y-=uSmile*mz*pow(abs((p.x-1.)/26.),1.6)*5.;q.x=mix(q.x,1.+(q.x-1.)*.9,mz*uSmile);
 float mo=uMouth*11.*sqrt(max(0.,1.-pow((q.x-1.)/24.,2.)));float my=-61.;float inM=0.;
 if(p.y<my){inM=smoothstep(mo,mo-1.6,my-p.y)*step(.2,mo);q.y+=mo*exp(-pow((my-p.y)/34.,2.));q.y=min(q.y,my);}
 vec4 f=faceAt(q);
 vec2 eL=(p-vec2(-33.,3.))/vec2(17.,7.5),eR=(p-vec2(30.5,3.))/vec2(17.,7.5);float e=max(1.-dot(eL,eL),1.-dot(eR,eR));
 if(e>0.){float lid=mix(9.5,-6.,uBlink);if(p.y>lid){vec4 l=faceAt(vec2(p.x,10.5+(p.y-3.)*.18));f.rgb=mix(f.rgb,l.rgb*(.92-.25*smoothstep(1.8,0.,p.y-lid)),smoothstep(0.,.25,e)*step(.02,uBlink));}}
 vec3 teeth=mix(vec3(.09,.015,.012),vec3(.78,.74,.68),smoothstep(4.6,3.6,my-p.y)*step(.3,uMouth));f.rgb=mix(f.rgb,teeth,inM);
 float k=f.a*smoothstep(.12,.42,vBN.z);faceK=k*step(-20.,p.y);diffuseColor.rgb=mix(diffuseColor.rgb,f.rgb,k);}
#endif
diffuseColor.rgb=mix(diffuseColor.rgb,uTint.rgb*dot(diffuseColor.rgb,vec3(.4,.5,.1))*1.8,uTint.a);
if(uFade<.999){if(H3(floor(vB*70.*uDS)+.5)>uFade)discard;}`)
    .replace('#include <roughnessmap_fragment>',`float roughnessFactor=vMat.x;float dW=floor(vDW+.5);`)
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=vMat.y*.80;')
    .replace('#include <normal_fragment_maps>',`{vec3 bp=vB*uDS;float fw=length(fwidth(bp));float fade=1.-smoothstep(.0025,.009,fw);
 float dh=mix(detail(bp,dW),detail(bp,2.)*.5,smoothstep(.2,.6,faceK))*.0035;vec2 dH=vec2(dFdx(dh),dFdy(dh))*(dW>5.5?1.:mix(.12,1.,fade));dH=clamp(dH,-fw*.55,fw*.55);
 vec3 sp=-vViewPosition,vx=dFdx(sp),vy=dFdy(sp),R1=cross(vy,normal),R2=cross(normal,vx);float dt=dot(vx,R1)*faceDirection;vec3 gr=sign(dt)*(dH.x*R1+dH.y*R2);normal=normalize(abs(dt)*normal-gr*length(vx)*${(1.0).toFixed(1)}/max(length(dFdx(bp)),1e-6));}`)
    .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=diffuseColor.rgb*vMat.z*uGlow;float fr=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.);totalEmissiveRadiance+=uRimC*fr*uRim*(.25+diffuseColor.rgb);if(dW>1.5&&dW<2.5)totalEmissiveRadiance+=vec3(.30,.06,.02)*fr*.35;`)
    .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uFC*1.6,uFlash);')};
  m.customProgramCacheKey=()=>'cr'+(o.face?1:0);return m}
