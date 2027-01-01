// Post stack: MSAA HDR scene → half-res ambient occlusion → macro depth of field → bloom → filmic grade.
import * as THREE from 'three';
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const LD='uniform sampler2D tD;uniform float n,f;float lz(vec2 u){float d=texture2D(tD,u).x;return n*f/(f-d*(f-n));}';
export class Post{
  constructor(r){this.r=r;this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.s=new THREE.Scene();this.s.add(this.q);this.q.frustumCulled=false;this.c=new THREE.Camera();
    const sm=(fs,u,d={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,defines:d,toneMapped:false});
    const S=()=>({value:null}),V2=()=>({value:new THREE.Vector2()}),F=(x=0)=>({value:x});
    this.ao=sm(LD+`varying vec2 v;uniform vec2 px,pr;uniform float fr;
     float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
     vec3 P(vec2 u){float z=lz(u);return vec3((u*2.-1.)*pr*z,-z);}
     void main(){float z=lz(v);if(z>90.){gl_FragColor=vec4(1.,0.,0.,1.);return;}vec3 p=P(v);vec3 a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,d=p-P(v-vec2(0.,px.y));
      vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));float R=.9,rs=R/(z*pr.y)*.5;rs=min(rs,.16);float o=0.,r0=h(gl_FragCoord.xy+fr*5.588)*6.283;
      for(int i=0;i<12;i++){float t=(float(i)+.5)/12.;float an=r0+float(i)*2.39996;vec2 of=vec2(cos(an)*pr.y/pr.x,sin(an))*rs*sqrt(t);vec3 q=P(v+of)-p;float l2=dot(q,q);float k=max(0.,dot(q,N)-.02*z*.1)/(l2+.06);o+=k*smoothstep(R*R*1.6,0.,l2);}
      gl_FragColor=vec4(clamp(1.-o*.30,0.,1.),z,0.,1.);}`,{tD:S(),n:F(),f:F(),px:V2(),pr:V2(),fr:F()});
    this.dn=sm(`varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=texture2D(t,v).rgb*.25;c+=(texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb)*.1875;if(th>0.){float l=max(c.r,max(c.g,c.b));c=min(c,vec3(24.));c*=smoothstep(th,th*2.4,l);}gl_FragColor=vec4(c,1.);}`,{t:S(),px:V2(),th:F()});
    this.up=sm(`varying vec2 v;uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=2.*(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb);c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.*k+texture2D(b,v).rgb,1.);}`,{t:S(),b:S(),px:V2(),k:F(1)});
    const COC='uniform float fd,fr2,ap,nr;float coc(float z){float c=(z-fd);float a=c>0.?smoothstep(fr2,fr2*4.5+fd*.5,c):smoothstep(nr,nr+fd*.45,-c)*.8;return a*ap;}';
    this.pre=sm(LD+COC+`varying vec2 v;uniform sampler2D t;void main(){vec3 c=min(texture2D(t,v).rgb,vec3(12.));gl_FragColor=vec4(c,coc(lz(v)));}`,{tD:S(),t:S(),n:F(),f:F(),fd:F(),fr2:F(),ap:F(),nr:F()});
    this.bok=sm(`varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float rad;void main(){vec4 c0=texture2D(t,v);vec3 s=c0.rgb;float w=1.;float mc=c0.a;for(int i=1;i<26;i++){float r=sqrt(float(i)/26.);float a=float(i)*2.39996;vec2 o=vec2(cos(a),sin(a))*r;vec4 c=texture2D(t,v+o*px*rad*max(mc,.35));float k=step(r*.9,c.a+.02)*max(c.a,.02)+ (c.a>=mc-.05?.25:0.)*mc;float lum=1.+min(dot(c.rgb,vec3(.33)),3.)*.5;s+=c.rgb*k*lum;w+=k*lum;}gl_FragColor=vec4(s/w,mc);}`,{t:S(),px:V2(),rad:F(14)});
    this.fin=sm(LD+COC+`varying vec2 v;uniform sampler2D t,ta,tb,tf;uniform vec2 px;uniform float uAO,uDOF,uB,ex,time,vig,hurt,rb,sat,con,fl,ca,slow;uniform vec3 lift,gain;
     vec3 aces(vec3 x){const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
     void main(){vec2 u=v;vec2 d=v-.5;vec3 c;
      if(rb>.001){c=vec3(0.);for(int i=0;i<8;i++)c+=texture2D(t,v-d*rb*float(i)/8.).rgb;c/=8.;}else if(ca>.0){vec2 o=d*dot(d,d)*ca;c=vec3(texture2D(t,v+o).r,texture2D(t,v).g,texture2D(t,v-o).b);}else c=texture2D(t,v).rgb;
      float z=lz(v);
      if(uAO>0.){vec2 a=vec2(0.);for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec4 s=texture2D(ta,v+(vec2(x,y)-.5)*px*2.);float w=max(.001,1.-abs(s.y-z)*6./max(z*.15,.4));a+=vec2(s.x*w,w);}float o=a.x/a.y;c*=mix(1.,o*mix(vec3(o),vec3(1.),.25).r,uAO);}
      if(uDOF>0.){vec4 b=texture2D(tf,v);float k=smoothstep(.02,.22,max(coc(z),0.));c=mix(c,b.rgb,k);}
      c+=texture2D(tb,v).rgb*uB;c*=ex;c=aces(c);c=pow(c,vec3(1./2.2));
      c=c*gain+lift*(1.-c);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat*(1.-slow*.55));c=mix(c,c*c*(3.-2.*c),con);
      float vg=smoothstep(.25,.95,length(d*vec2(1.05,1.15)));c*=1.-vg*vig;c=mix(c,vec3(.75,.05,.02)*(l*.6+.4),vg*hurt*.7);c=mix(c,vec3(1.),fl);
      c+=(fract(sin(dot(gl_FragCoord.xy+time*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(c,1.);}`,
      {tD:S(),t:S(),ta:S(),tb:S(),tf:S(),px:V2(),n:F(),f:F(),uAO:F(1),uDOF:F(1),uB:F(.42),ex:F(1),time:F(),vig:F(.38),hurt:F(),rb:F(),sat:F(1.08),con:F(.25),fl:F(),ca:F(.02),slow:F(),lift:{value:new THREE.Vector3()},gain:{value:new THREE.Vector3(1,1,1)},fd:F(8),fr2:F(8),ap:F(1),nr:F(3)});
    this.focus=8;this.range=10;this.near=3.2;this.ap=1;this.o={ao:1,dof:1,bloom:1,ms:4}}
  size(w,h,o={}){Object.assign(this.o,o);for(const k of['a','ac','p1','p2',...(this.bl||[]).map((_,i)=>'b'+i)])this[k]?.dispose?.();this.bl?.forEach(b=>b.dispose());this.bu?.forEach(b=>b.dispose());this.w=w;this.h=h;const H={type:THREE.HalfFloatType,depthBuffer:false},hw=Math.ceil(w/2),hh=Math.ceil(h/2);
    this.a=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:this.o.ms,depthTexture:new THREE.DepthTexture(w,h,THREE.UnsignedIntType)});
    this.ac=this.o.ao?new THREE.WebGLRenderTarget(hw,hh,{...H,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}):null;
    if(this.o.dof){this.p1=new THREE.WebGLRenderTarget(hw,hh,H);this.p2=new THREE.WebGLRenderTarget(hw,hh,H)}else this.p1=this.p2=null;
    this.bl=[];this.bu=[];let x=hw,y=hh;for(let i=0;i<(this.o.lv||5);i++){this.bl.push(new THREE.WebGLRenderTarget(Math.max(2,x),Math.max(2,y),H));this.bu.push(new THREE.WebGLRenderTarget(Math.max(2,x),Math.max(2,y),H));x=Math.ceil(x/2);y=Math.ceil(y/2)}}
  pass(m,to){this.q.material=m;this.r.setRenderTarget(to);this.r.render(this.s,this.c)}
  render(scene,cam,time){const r=this.r,D=this.a.depthTexture;r.setRenderTarget(this.a);r.clear();r.render(scene,cam);const n=cam.near,f=cam.far,ty=Math.tan(cam.fov*Math.PI/360),pr=[ty*cam.aspect,ty];
    const set=(m,o)=>{for(const k in o){const u=m.uniforms[k];Array.isArray(o[k])?u.value.set(...o[k]):u.value=o[k]}};
    if(this.o.ao){set(this.ao,{tD:D,n,f,px:[2/this.w,2/this.h],pr,fr:0});this.pass(this.ao,this.ac)}
    const fo={fd:this.focus,fr2:this.range,ap:this.ap,nr:this.near};
    if(this.o.dof){set(this.pre,{tD:D,t:this.a.texture,n,f,...fo});this.pass(this.pre,this.p1);set(this.bok,{t:this.p1.texture,px:[1/this.w,1/this.h],rad:this.h/42});this.pass(this.bok,this.p2)}
    const src=this.a.texture;let t=src,w=this.w,h=this.h;this.bl.forEach((b,i)=>{set(this.dn,{t,px:[1/w,1/h],th:i?0:1.15});this.pass(this.dn,b);t=b.texture;w=b.width;h=b.height});
    for(let i=this.bl.length-2;i>=0;i--){const T=i===this.bl.length-2?this.bl[i+1]:this.bu[i+1];set(this.up,{t:T.texture,b:this.bl[i].texture,px:[1/T.width,1/T.height],k:.85});this.pass(this.up,this.bu[i])}
    set(this.fin,{tD:D,t:src,ta:this.ac?.texture||null,tb:this.bu[0].texture,tf:this.p2?.texture||null,px:[1/this.w,1/this.h],n,f,uAO:this.o.ao?1:0,uDOF:this.o.dof?1:0,time:time%10,...fo});this.pass(this.fin,null)}
  get u(){return this.fin.uniforms}
}
