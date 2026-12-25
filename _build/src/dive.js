/* One camera, eleven worlds, no cut. Plain WebGL2.
   Every plate is a frame from one of the films, bent into relief by its own depth map;
   the camera leaves each one through the opening that is already in the picture. */
(function () {
'use strict';
const VS = `#version 300 es
precision highp float;
in vec2 aP; uniform sampler2D uData; uniform vec2 uA; uniform vec3 uCam,uC0; uniform vec2 uRel; uniform float uRoll;
out vec2 vUv;
void main(){
  vUv=aP; vec2 m=1.-abs(mod(aP,2.)-1.); m=clamp(m,vec2(.002,.004),vec2(.998,.996));
  float h=textureLod(uData,vec2(m.x,m.y/3.),0.).r, s=1.-uRel.x*(h-uRel.y);
  vec3 P=vec3((aP.x-.5)*uA.x,.5-aP.y,0.), w=uC0+(P-uC0)*s, v=w-uCam;
  float c=cos(uRoll),n=sin(uRoll); v.xy=mat2(c,n,-n,c)*v.xy;
  float d=-v.z, a=.004, f=24.; gl_Position=vec4(v.x*2./uA.y,v.y*2.,(d*(f+a)-2.*f*a)/(f-a),d);
}`;
const FS = fx => `#version 300 es
#define FX ${fx}
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex,uData,uSdf,uAux,uNz,uFb;
uniform float uT,uOpen,uHold,uBlur,uAlpha,uLight,uTa,uE,uNear; uniform vec2 uA,uM,uLook; uniform vec4 uTt,uSq,uPatch; uniform vec3 uH;
uniform vec4 uRip[5]; uniform vec4 uStr[6]; uniform vec4 uFl; uniform float uHalf;
const vec3 LUM=vec3(.3,.59,.11);
float noise(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureLod(uNz,(i+f+.5)/256.,0.).r; }
float fbm(vec2 p){ return textureLod(uFb,p/32.,0.).r; }
vec2 mir(vec2 p){ return 1.-abs(mod(p,2.)-1.); }
float data(vec2 u,float k){ u=clamp(mir(u),vec2(.002,.004),vec2(.998,.996)); return textureLod(uData,vec2(u.x,(u.y+k)/3.),0.).r; }
vec3 T(vec2 u){
  if(uBlur<.05) return texture(uTex,u).rgb;
  vec2 px=exp2(uBlur)/vec2(textureSize(uTex,0)); float b=uBlur; vec3 c=textureLod(uTex,u,b).rgb*2.;
  c+=textureLod(uTex,u+px*vec2(.9,.35),b).rgb+textureLod(uTex,u+px*vec2(-.35,.9),b).rgb+textureLod(uTex,u-px*vec2(.9,.35),b).rgb+textureLod(uTex,u-px*vec2(-.35,.9),b).rgb; return c/6.;
}
vec2 tuv(vec2 P){ return (P-uTt.xy)*vec2(1,-1)/vec2(uTt.z,uTt.z*uTt.w)+.5; }
float inr(vec2 t){ vec2 q=step(vec2(0),t)*step(t,vec2(1)); return q.x*q.y; }
float sd(vec2 t,float l){ return mix(-32.,(textureLod(uSdf,clamp(t,0.,1.),l).r*255.-128.)/4.,inr(t)); }   // px of a 1024 px wide title, + inside
float ink(float d,float w){ return smoothstep(-w,w,d); }
void main(){
  vec2 uv=vUv, P=vec2((uv.x-.5)*uA.x,.5-uv.y), out2=max(abs(uv-.5)-.5,0.); float al=1., dpx=length(fwidth(P))/uTt.z*1024.*.75+.6; vec3 c;
  vec2 t=tuv(P); float torch=exp(-dot(P-uM,P-uM)*7.);
  float ip=length(fwidth(uv)*vec2(1024.));
#if FX==1
  { // night: the letters are cut out of the wall
    c=T(uv); float l=dot(c,LUM);
    if(uTa>.001 && t.x>-1.4 && t.x<2.4 && t.y>-1.6 && t.y<3.){
      float m=ink(sd(t,0.),dpx), r=textureLod(uAux,(t-vec2(-1.4,-1.6))/vec2(3.8,4.6),0.).r; float g=smoothstep(.0,1.,(sd(t,0.)+32.)/32.)*(1.-m);
      vec3 li=vec3(1.,.93,.82); float a=uTa*smoothstep(0.,.5,uLight), grain=.55+l*4.5;
      c+=li*r*.62*a*(.72+.28*grain)*exp(-length(t-.5)*.55); c+=li*g*g*.16*a*grain; c=mix(c,li*(1.02+.10*r),m*a);
      c+=li*exp(-abs(sd(t,0.))*.55)*.10*a;
    }
    vec2 q=P-uSq.xy; float sq=max(abs(q.x)/uSq.z,abs(q.y)/uSq.w), fl=.93+.07*uFl.x;
    float nr=clamp(uNear*2.6,.0,1.), rs=.0011*nr*nr+.00004; c+=vec3(1.,.90,.74)*(.38*rs/(dot(q,q)+rs))*fl*.55*mix(.45,1.,nr); c=mix(c,vec3(1.,.97,.90)*1.05,smoothstep(1.06,.94,sq)*fl*smoothstep(.10,.26,uNear)); c*=mix(.30,1.,smoothstep(.03,.34,uNear));
    c*=1.+torch*.55;
  }
#elif FX==2
  { // the hatch
    c=T(uv); c*=1.+.10*(uFl.y-.5)+torch*.22;
  }
#elif FX==3
  { // the eye: what it sees moves with you
    float e=data(uv,2.); vec2 k=uLook*vec2(.020,-.016)*e; c=T(uv+k); vec2 q=P-uH.xy-vec2(.10,.17)-uLook*.03; c+=vec3(.8,.86,.95)*exp(-dot(q*vec2(9.,26.),q*vec2(9.,26.)))*.20*e; c*=1.+torch*.35*(1.-e*.5);
    float F=data(uv,1.); al=1.-smoothstep(0.,.22,F-mix(1.02,.08,uOpen))*step(.02,F);
  }
#elif FX==4
  { // water: she is in front of the title, the title is in the water
    float body=data(uv,2.), w=1.-body; vec2 dir=P-uH.xy; float r=length(dir); vec2 n=dir/max(r,.001), dsp=n*sin(r*64.-uT*1.9)*.0021/(1.+r*2.4)*smoothstep(.0,.05,r);
    if(uOpen>0.){ float R0=uOpen*1.45; if(r<R0-.03&&(w>.98||r<.02)) discard; } float cr=0.; for(int i=0;i<5;i++){ vec2 q=P-uRip[i].xy; float a=uT-uRip[i].z, R=length(q), x=R-a*.30, s=sin(x*105.)*exp(-x*x*210.)*exp(-a*1.05)*uRip[i].w*step(0.,a); dsp+=q/max(R,.002)*s*.0095; cr+=s; }
    dsp*=w; uv+=dsp*vec2(1./uA.x,-1.); c=T(uv); c+=(c*.8+.05)*cr*w*.75; 
    float m=ink(sd(tuv(P+dsp*3.4),0.),dpx*1.2)*w, sh=.5+.5*sin(r*64.-uT*1.9), nn=fbm(P*7.+uT*.12);
    c=mix(c,c*.30+vec3(.80,.87,.95)*(.44+.34*nn+.22*sh),m*uTa*.93); c*=1.+torch*.45*w;
    if(uOpen>0.){ float an=atan(dir.y,dir.x), R0=uOpen*1.45, rr=r+.010*sin(an*6.+uT*.8)+.007*sin(an*11.-uT); al=1.-smoothstep(.012,-.012,rr-R0)*mix(1.,w,smoothstep(.0,.12,r)); float cre=exp(-pow((rr-R0)*30.,2.))+.5*exp(-pow((rr-R0-.055)*36.,2.)); c+=vec3(.75,.86,.95)*cre*.55*w; }
  }
#elif FX==5
  { // rust: the pointer wipes it off
    float F=data(uv,1.); if(F-mix(1.03,.10,uOpen)>.04) discard; c=T(uv); float l=dot(c,LUM), wp=texture(uAux,clamp(uv,0.,1.)).r, st=noise(vec2(P.x*7.+P.y*330.,P.y*30.-P.x*5.))*.62+noise(vec2(P.x*4.-P.y*95.,P.x*9.))*.38, fine=fbm(P*46.);
    float d=sd(t+vec2(fine-.5,fbm(P*38.+9.)-.5)*.010,0.), m=ink(d,1.4)*uTa, wi=smoothstep(.30,.62,wp+(fine-.5)*.55);
    vec3 steel=vec3(.74,.78,.84)*(l*1.05+.17+.20*st*st)*(.82+.40*st), mirr=vec3(.86,.90,.95)*(.42+.72*st*(.55+.6*l)+.25*smoothstep(-.3,.5,P.y*.6+P.x*.35));
    c=mix(c,steel,wi*.92*smoothstep(1.,.86,F)); c*=1.-.55*uTa*smoothstep(-7.,-.5,d)*(1.-ink(d,1.4)); c=mix(c,mirr,m*.96); c+=vec3(1.,.55,.25)*.18*exp(-pow((d+1.5)*.7,2.))*uTa; c*=1.+torch*.32;
    float th=mix(1.03,.10,uOpen), f2=F+(fine-.5)*.055*smoothstep(1.,.6,F); al=1.-smoothstep(-.006,.006,f2-th); c=mix(c,vec3(.93,.95,.98),smoothstep(.040,.0,th-f2)*.75*step(.001,uOpen)); c*=1.-.45*smoothstep(.12,.04,th-f2)*step(.001,uOpen)*smoothstep(.0,.04,th-f2);
  }
#elif FX==6
  { // the sound box: six strings you can play
    float rr=length(P-uH.xy)/.2978*(uA.x>1.?1.:1.667), F=rr<1.?.35+.65*pow(1.-rr,.7):0., en=0., on=0.; for(int i=0;i<6;i++){ float x=mix(uStr[i].x,uStr[i].y,uv.y), dx=(uv.x-x)*uA.x; on=max(on,smoothstep(.0034+uStr[i].z*.006,.0014,abs(dx))); } if(F-mix(1.02,.10,uOpen)>.25&&rr<.985&&on<.002) discard; c=T(uv);
    for(int i=0;i<6;i++){ float x=mix(uStr[i].x,uStr[i].y,uv.y), dx=(uv.x-x)*uA.x, a=uStr[i].z*sin(3.1416*clamp(uv.y,0.,1.)); en+=uStr[i].z; float ph=sin(uT*uStr[i].w); if(a>.01&&abs(dx)<.03){ vec2 k=vec2(a*.0075/uA.x,0.); c=mix(c,(T(uv+k)+T(uv-k)+T(uv+k*ph))/3.,smoothstep(.030,.016,abs(dx))); } }
    float d=sd(t,0.), l=dot(c,LUM), m=ink(d,dpx), g=noise(vec2(P.x*260.,P.y*5.)), hol=data(uv,2.);
    c=mix(c,c*.42,uTa*smoothstep(-9.,-4.,d)*(1.-hol)); c=mix(c,vec3(.93,.78,.53)*(.28+l*1.15),uTa*ink(d+4.2,dpx)*(1.-hol)); c=mix(c,vec3(.105,.062,.035)*(.6+.9*g)*(.55+l),uTa*ink(d+1.2,dpx)*(1.-hol));
    c+=vec3(.55,.07,.02)*hol*min(en,2.)*.16; c*=1.+torch*.30;
    al=1.-smoothstep(0.,.25,F-mix(1.02,.10,uOpen))*smoothstep(1.,.985,rr)*(1.-on*.95);
  }
#elif FX==7
  { // the carpet breathes; the title is woven into it
    { float F0=data(uv,1.); if(F0>.02&&F0-mix(1.02,.06,uOpen)>.27) discard; } float b=data(uv,2.), w=sin(P.x*4.2+uT*.75+sin(P.y*3.1+uT*.4)*1.2)*.6+sin(P.y*6.3-uT*.55+P.x*2.)*.4; vec2 k=vec2(w*.0016,w*.0026)*(1.-b); uv+=k; c=T(uv); c*=1.+.11*w*(1.-b);
    float l=dot(c,LUM), d=sd(tuv(P+k*1.4),0.), pile=noise(P*vec2(210.,120.)), m=ink(d,dpx+.3)*(1.-b)*uTa;
    c=mix(c,c*vec3(.34,.33,.42),ink(d+7.,2.)*(1.-b)*uTa*.85); c=mix(c,vec3(1.02,.85,.61)*(.42+.98*l)*(.82+.30*pile),m*.95); c*=1.+torch*.35;
    float F=data(uv,1.); al=1.-smoothstep(0.,.22,F-mix(1.02,.06,uOpen))*step(.02,F);
  }
#elif FX==8
  { // the coat: satin stitch
    { float F0=data(uv,1.); if(F0>.02&&F0-mix(1.02,.06,uOpen)>.27) discard; } float x=data(uv,2.); vec2 k=.0016*vec2(sin(P.y*5.+uT*.6),cos(P.x*4.+uT*.5))*(1.-x); uv+=k; c=T(uv); float F=data(uv,1.), on=(1.-x)*(1.-step(.02,F))*uTa;
    float d=sd(t,0.), e=2.2/1024.; vec2 g=vec2(sd(t+vec2(e,0),0.)-sd(t-vec2(e,0),0.),sd(t+vec2(0,e),0.)-sd(t-vec2(0,e),0.)); float sh=ink(sd(t-vec2(.006,.009),1.),3.), l=dot(c,LUM);
    float th=.5+.5*sin((P.x*.86+P.y*.5)*(ip>1.6?420.:760.)+noise(P*60.)*1.6), lf=.72+.34*th+.16*clamp(dot(g,vec2(-.7,-.7)),-1.,1.);
    c*=1.-.42*sh*on; c=mix(c,vec3(.50,.040,.038)*lf*(.46+l*.92),ink(d,dpx)*on); c*=1.+torch*.28;
    al=1.-smoothstep(0.,.22,F-mix(1.02,.06,uOpen))*step(.02,F);
  }
#elif FX==9
  { // cold fire
    { float F0=data(uv,1.); if(F0>.02&&F0-mix(1.02,.05,uOpen)>.27) discard; } float f=data(uv,2.); vec2 q=P-uH.xy, n=q/max(length(q),.01); float n1=fbm(P*9.-n*uT*.9), n2=fbm(P*15.-n*uT*1.6+4.); uv+=(vec2(n1,n2)-.5)*vec2(.018,.022)*smoothstep(.05,.5,f); c=T(uv); f=data(uv,2.);
    c+=vec3(.20,.80,.70)*f*(n1*1.3-.42)*.85; c*=1.+(n2-.5)*.35*f; c+=vec3(.10,.42,.38)*exp(-pow((length(q)-uH.z)*5.5,2.))*(.07+.07*uFl.w);
    float d=sd(t+vec2(fbm(P*52.)-.5,fbm(P*48.+5.)-.5)*.008,0.), m=ink(d,1.4)*uTa; c*=1.-.35*uTa*exp(-max(-d,0.)*.16)*(1.-ink(d,1.4)); c=mix(c,vec3(.055,.06,.065)*(.5+1.3*fbm(P*70.)),m*.95);
    c+=vec3(.16,.95,.80)*exp(-pow(d*.42,2.))*(.12+.95*pow(fbm(P*17.-vec2(0.,uT*.55)),2.))*uTa*1.15; c*=1.+torch*.18;
    float F=data(uv,1.); al=1.-smoothstep(0.,.24,F-mix(1.02,.05,uOpen))*step(.02,F);
  }
#elif FX==10
  { // the ink runs as far as you scroll
    c=T(uv); float F=data(uv,1.), b=data(uv,2.), in2=texture(uAux,uv).r, th=1.-uHold, fine=fbm(P*30.), rv=smoothstep(-.02,.02,F-th+(fine-.5)*.05); vec3 K=vec3(.050,.036,.060);
    c=mix(c,K+c*.05,in2*rv*.96); float d=sd(t,0.)+(fbm(P*80.)-.5)*3.2, wr=smoothstep(.0,.12,uTa*1.25-(1.-t.x)); float m=ink(d,1.6)*(1.-b)*wr; c=mix(c,c*vec3(.80,.77,.80),ink(d+6.,5.)*(1.-b)*wr*.55); c=mix(c,K*(.8+.7*fbm(P*50.)),m*.97); c*=1.+torch*.22;
    if(uOpen>0.){ float g=F+in2*.16+(fbm(P*8.)-.5)*.22, h=mix(1.10,-.32,uOpen); float bl=smoothstep(-.012,.012,g-h); vec2 gl=vec2(dFdx(g),dFdy(g)); c=mix(c,K*.55+vec3(.30,.26,.34)*pow(clamp(.5+gl.y*26.,0.,1.),6.)*.35,bl); al=1.-smoothstep(.10,.26,g-h); }
  }
#elif FX==11
  { // the mountain: firelight, a carved name, an eye that keeps you
    vec2 q=P-uH.xy; float r=length(q); { float r0=r/(uA.x>1.?.0308:.0112); if(r0<.9&&.3+.7*pow(1.-r0,.7)-mix(1.02,.10,uOpen)>.30) discard; } vec2 k=uLook*vec2(.0075,-.006)*smoothstep(uH.z*2.1,uH.z*.7,r); c=T(uv+k); float fl=uFl.z, warm=clamp((c.r-c.b)*2.2-.35,0.,1.)*smoothstep(.02,.45,P.x+.1); c*=1.+(fl-.5)*1.05*warm;
    float d=sd(t,0.), e=3./1024.; vec2 g=vec2(sd(t+vec2(e,0),1.)-sd(t-vec2(e,0),1.),sd(t+vec2(0,e),1.)-sd(t-vec2(0,e),1.))*.25; float bev=1.-smoothstep(0.,13.,d), m=ink(d,dpx); vec2 Ld=normalize(vec2(.85,.35)+uLook*vec2(.9,-.7)); float s=dot(g,Ld)*bev, rk=.55+.75*fbm(P*22.)+.25*noise(P*90.);
    vec3 face=mix(vec3(.30,.20,.19),vec3(.42,.27,.24),rk)*rk*.62; face+=vec3(1.,.42,.12)*max(-s,0.)*(.75+.8*fl)*.62; face*=1.-max(s,0.)*.55; c=mix(c,c*.42,uTa*smoothstep(-16.,0.,d)*(1.-m)*.7); c=mix(c,face,m*uTa); c*=1.+torch*.30;
    float rr=r/(uA.x>1.?.0308:.0112), F=.3+.7*pow(max(1.-rr,0.),.7); al=1.-smoothstep(0.,.30,F-mix(1.02,.10,uOpen))*smoothstep(1.06,.90,rr);
  }
#else
  { // the last door: a blade of light that you open
    c=T(uv); float w=uE, ax=abs(uv.x-uH.x)*uA.x, fy=uH.y, below=max(uv.y-fy,0.); vec3 dk=c*vec3(.40,.41,.45)*.62; float hw=.078*(uA.x>1.?1.:.62);
    vec3 plank=T(vec2(uv.x+(uv.x<uH.x?-.26:.26),uv.y))*vec3(.40,.41,.45)*.95; float core=smoothstep(hw*1.5,hw*.9,ax)*step(uv.y,fy+.02); vec3 shut=mix(dk,plank,core); shut*=.8+.2*uFl.y;
    float reach=w*(hw*1.15+below*(uA.x>1.?1.15:.62)*1.05+.02), edge=.010+below*.10+w*.05, lit=smoothstep(reach+edge,reach-edge,ax)*smoothstep(0.,.10,w); float spill=smoothstep(.0,1.,w)*exp(-ax*mix(9.,1.0,w));
    c=mix(shut,c,clamp(max(lit,spill),0.,1.)); c+=vec3(1.,.92,.78)*exp(-ax*ax*2600.)*step(uv.y,fy+.01)*.55*smoothstep(0.,.03,w)*(1.-smoothstep(.1,.5,w));
    vec2 q=P-uSq.xy; float sq=max(abs(q.x)/uSq.z,abs(q.y)/uSq.w), a=(1.-smoothstep(.05,.45,w))*uLight; c+=vec3(1.,.90,.74)*(.0011/(dot(q,q)+.0030))*a*.55; c=mix(c,vec3(1.,.96,.88),smoothstep(1.05,.95,sq)*a); c*=1.+torch*.35;
  }
#endif
  { float ov=max(max(out2.x,out2.y)-.13,0.); c*=exp(-ov*8.5); }
  if(uPatch.x>0.){ vec2 ew=vec2(uPatch.y,uPatch.y*.42), e=smoothstep(vec2(0),ew,uv)*smoothstep(vec2(0),ew,1.-uv); float ed=e.x*e.y; if(uPatch.w>.5){ vec2 q=(uv-vec2(.5,.5))*vec2(1.,uA.x>1.?1.25:2.2); ed=smoothstep(.50,.22,length(q)); } al*=mix(ed,1.,uPatch.z); }
  if(al<.003) discard; o=vec4(max(c,0.),al*uAlpha);
}`;
const PV = `#version 300 es
precision highp float; in vec4 aS; uniform float uT,uZ,uPx,uAsp; uniform vec4 uDr; uniform vec2 uSz; out float vA,vR;
void main(){ vec3 b=vec3(3.0,2.0,2.2), p=aS.xyz*b+uDr.xyz*uT*(.5+aS.w)+vec3(sin(uT*.5+aS.w*40.),cos(uT*.4+aS.w*70.),0.)*uDr.w; p.z+=uZ; p=mod(p,b)-b*.5; float d=b.z*.5-p.z+.03;
 gl_Position=vec4(p.x*2./uAsp,p.y*2.,0.,d); gl_PointSize=clamp(uPx*mix(uSz.x,uSz.y,aS.w*aS.w)/d,1.,uPx*.09); vA=smoothstep(.03,.22,d)*smoothstep(2.2,1.5,d)*(.35+.65*fract(aS.w*7.)); vR=aS.w; }`;
const PF = `#version 300 es
precision highp float; in float vA,vR; out vec4 o; uniform vec3 uC1,uC2; uniform float uPa,uHard; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(uHard>.5){ float a=vR*40.; q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; r=max(abs(q.x),abs(q.y*1.7)); } float a=smoothstep(1.,uHard>.5?.75:.0,r); o=vec4(mix(uC1,uC2,fract(vR*13.)),a*vA*uPa); }`;
const QV = `#version 300 es
in vec2 aP; out vec2 v; void main(){ v=aP*.5+.5; gl_Position=vec4(aP,0.,1.); }`;
// half size: the blur of the flight (one look per step), and the source of the glow
const HF = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uS; uniform float uV; uniform vec2 uK;
void main(){ if(uV<.004){ o=vec4(textureLod(uS,min(v*uK,uK-.0008),0.).rgb,1.); return; } vec2 d=v-.5; float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 c=vec3(0.),w=vec3(0.);
  for(int i=0;i<8;i++){ float k=(float(i)+j)/8.; vec2 p=(.5+d*(1.-uV*k*.16))*uK; vec3 q=vec3(.7+.6*k,1.,1.3-.6*k); c+=textureLod(uS,min(p,uK-.0008),0.).rgb*q; w+=q; } o=vec4(c/w,1.); }`;
const QF = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uS,uG; uniform float uV,uT,uB; uniform vec2 uK;
void main(){ vec2 d=v-.5; float r2=dot(d,d); vec3 c=textureLod(uS,min(v*uK,uK-.0008),0.).rgb; if(uV>.004) c=mix(c,textureLod(uG,v,0.).rgb,smoothstep(.02,.30,uV*(.35+r2*3.)));
  vec3 b=textureLod(uG,v,3.).rgb*.55+textureLod(uG,v,4.5).rgb*.45; c+=max(b-.50,0.)*uB*1.15;
  c=mix(c,1.-exp(-(c-.72)/.28)*.28,step(.72,c)); c*=1.-smoothstep(.10,.62,r2)*.50; float n=fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(.06711056,.00583715)))); c+=(n-.5)/200.; o=vec4(c,1.); }`;
const RF = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uSdf; uniform vec2 uL;
float sd(vec2 t){ vec2 q=step(vec2(0),t)*step(t,vec2(1)); return mix(-32.,(textureLod(uSdf,clamp(t,0.,1.),2.).r*255.-128.)/4.,q.x*q.y); }
void main(){ vec2 t=v*vec2(3.8,4.6)-vec2(1.4,1.6); float r=0.; for(int i=0;i<44;i++){ float k=(float(i)+.5)/44.; r+=smoothstep(-3.,3.,sd(mix(t,uL,k*.62)))*(1.-k); } o=vec4(r/22.,0.,0.,1.); }`;

const clamp=(x,a,b)=>x<a?a:x>b?b:x, mix=(a,b,t)=>a+(b-a)*t, sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};

window.Dive = function (canvas, worlds, base) {
  const gl = canvas.getContext('webgl2', { antialias:false, alpha:false, powerPreference:'high-performance', preserveDrawingBuffer: !!Dive.keep });
  if (!gl) return null;
  const err = s => { throw new Error(s); };
  gl.getExtension('KHR_parallel_shader_compile');
  function prog(v, f, at, later) {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.bindAttribLocation(p, 0, at); gl.linkProgram(p); const o = { p, u: null };
    o.ready = () => { if (o.u) return o; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) err(sh.map(h => gl.getShaderInfoLog(h) || '').join('') + gl.getProgramInfoLog(p)); const u = o.u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return o; };
    return later ? o : o.ready();
  }
  let noiseAt = null, mains = {}, pts, post, half, rays, bufs, fbo, tex0, texH, fboH, texR, fboR, nz, fb, W = 0, H = 0, hW = 1, hH = 1, rs = 1, light = false, asp = 1, tall = false, scale = 1, chain = [];
  function grid(nx, ny) {        // dense over the plate, coarse over its mirrored margin
    const ax = [], ay = []; for (const e of [-.62, -.4, -.2]) { ax.push(e); ay.push(e); } for (let i = 0; i <= nx; i++) ax.push(i / nx); for (let i = 0; i <= ny; i++) ay.push(i / ny); for (const e of [1.2, 1.4, 1.62]) { ax.push(e); ay.push(e); }
    const v = new Float32Array(ax.length * ay.length * 2), q = []; let k = 0; for (const y of ay) for (const x of ax) { v[k++] = x; v[k++] = y; }
    const w = ax.length; for (let j = 0; j < ay.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; q.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } return { v, q: new Uint32Array(q) };
  }
  function vao(data, size, idx) { const a = gl.createVertexArray(); gl.bindVertexArray(a); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0); if (idx) { const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); } gl.bindVertexArray(null); return a; }
  const NP = 170; let wipe, wipeCtx, wipeTex, wipeDirty = true, blank;
  function init() {
    mains = {}; for (const w of worlds) if (!mains[w.fx]) mains[w.fx] = prog(VS, FS(w.fx), 'aP', true); pts = prog(PV, PF, 'aS'); post = prog(QV, QF, 'aP'); half = prog(QV, HF, 'aP'); rays = prog(QV, RF, 'aP');
    const g = grid(220, 140), g2 = grid(104, 66), s = new Float32Array(NP * 4); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < s.length; i++) s[i] = rnd();
    bufs = { grid: vao(g.v, 2, g.q), n: g.q.length, grid2: vao(g2.v, 2, g2.q), n2: g2.q.length, pts: vao(s, 4), quad: vao(new Float32Array([-1, -1, 3, -1, -1, 3]), 2), rect: vao(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2) };
    blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    wipe = document.createElement('canvas'); wipe.width = 256; wipe.height = 164; wipeCtx = wipe.getContext('2d', { willReadFrequently: false }); wipeCtx.fillStyle = '#000'; wipeCtx.fillRect(0, 0, 256, 164); wipeTex = gl.createTexture(); wipeDirty = true;
    fbo = gl.createFramebuffer(); fboH = gl.createFramebuffer(); fboR = gl.createFramebuffer(); tex0 = texH = null; W = 0;
    // noise, baked once: a lattice, and a tile of three octaves
    let q = 11; const rd = () => (q = (q * 48271) % 2147483647) / 2147483647, LN = 256, la = new Float32Array(LN * LN).map(rd), at = (x, y, m) => la[((y % m + m) % m) * LN + ((x % m + m) % m)], vn = (x, y, m) => { const a = Math.floor(x), b = Math.floor(y); let f = x - a, g = y - b; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mix(mix(at(a, b, m), at(a + 1, b, m), f), mix(at(a, b + 1, m), at(a + 1, b + 1, m), f), g); };
    noiseAt = (x, y) => vn(x, y, 256);
    const one = (n, px) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, px); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
    nz = one(LN, new Uint8Array(LN * LN).map((_, i) => la[i] * 255)); const FN = 512, fx = new Uint8Array(FN * FN); for (let y = 0, k = 0; y < FN; y++) for (let x = 0; x < FN; x++) { const u = x / 16, v = y / 16; fx[k++] = (vn(u, v, 32) * .55 + vn(u * 2 + 7, v * 2 + 7, 64) * .28 + vn(u * 4 + 3, v * 4 + 3, 128) * .17) * 255; } fb = one(FN, fx);
    texR = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 320, 384, 0, gl.RED, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, fboR); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texR, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 1);
  }
  // ---------- pictures ----------
  const pics = {};             // name -> {state, img, tex}
  function fetchPic(name) {
    const p = pics[name] || (pics[name] = { state: 0 }); if (p.state) return p.ready; p.state = 1;
    return p.ready = new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => { (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => { p.img = im; p.state = 2; res(true); }); }; im.onerror = () => { p.state = 0; if ((p.tries = (p.tries || 0) + 1) < 3) setTimeout(() => fetchPic(name).then(res), 700 * p.tries); else res(false); }; im.src = base + name + '.webp'; });
  }
  function tx(name, mip) {
    const p = pics[name]; if (!p || p.state < 2) return blank; if (p.tex) { p.used = tick; return p.tex; }
    const t = p.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.img); const wr = mip === 2 ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    p.used = tick; return t;
  }
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const need = i => { const w = worlds[i], o = tall ? '_t' : '_w', n = [w.id + o, w.id + o + '_d']; if (w.title) n.push('t_' + w.title); if (w.ink) n.push(w.id + o + '_i'); if (w.man) n.push('man'); return n; };
  const have = i => need(i).every(n => pics[n] && pics[n].state === 2);
  const load = i => Promise.all(need(i).map(fetchPic));
  function sweep(i) { for (const n in pics) { const p = pics[n]; if (p.tex && tick - p.used > 240) { gl.deleteTexture(p.tex); p.tex = null; } } }
  // ---------- the path ----------
  const G = w => tall ? w.t : w.w, loc = (g, uv) => [(uv[0] - .5) * g.a, .5 - uv[1]];
  // the lettering is composed for 16:9 and for a phone; on any other shape it keeps the same distance from the edges
  const edge = (g, r, a) => { const f = Math.min(1, g.a / a) / (g.over || 1.06); return [r[0] - f * a / 2, r[0] + f * a / 2, r[1] + f / 2, f * a, f]; };
  function place(w, g, r) {
    const T = g.title, p = loc(g, T), R = edge(g, r, tall ? .462 : 1.778), N = edge(g, r, asp), hw = T[2] / 2, hh = hw * (w.th || .7), ml = Math.min(p[0] - hw - R[0], .05), mr = Math.min(R[1] - p[0] - hw, .05), mt = Math.min(R[2] - p[1] - hh, .085);
    const k = Math.min(1, N[4] / R[4], tall ? 1 : Math.sqrt(N[3] / R[3]), Math.max(.4, (N[3] - ml - mr) / T[2])), x = Math.min(Math.max(p[0], N[0] + ml + hw * k), N[1] - mr - hw * k), y = Math.min(p[1], N[2] - mt - hh * k); return g.free && .5 - y + hh * k > g.free ? [-9, 9, .1] : [x, y, T[2] * k];   // no room above the rosette: leave it out
  }
  function build() {
    chain = worlds.map(() => ({}));
    worlds.forEach((w, i) => { const g = G(w), c = chain[i]; c.g = g; c.fit = Math.min(1, g.a / asp) / (g.over || 1.06); c.rest = loc(g, g.rest || [.5, .5]); c.T = g.title ? place(w, g, c.rest) : [0, 0, .5]; });
    chain[0].S = 1; chain[0].O = [0, 0]; chain[0].Z = 0;
    for (let i = 0; i < worlds.length - 1; i++) {
      const a = chain[i], b = chain[i + 1], g = a.g, n = worlds[i + 1]; if (n.solo) { b.S = 1; b.O = [0, 0]; b.Z = 0; continue; }
      if (n.patch) { const s = b.g.s, at = loc(g, b.g.at), an = loc(b.g, b.g.anchor); b.S = a.S * s; b.O = [a.O[0] + a.S * at[0] - b.S * an[0], a.O[1] + a.S * at[1] - b.S * an[1]]; b.Z = a.Z; a.to = [b.O[0] + b.S * b.rest[0], b.O[1] + b.S * b.rest[1]]; }
      else { const h = loc(g, g.hole), hw = [a.O[0] + a.S * h[0], a.O[1] + a.S * h[1]]; a.de = g.r / (.5 * Math.hypot(1, asp)) * .92; b.S = a.S; b.O = [hw[0] - b.S * b.rest[0], hw[1] - b.S * b.rest[1]]; b.Z = a.Z + a.S * a.de - b.S * b.fit * 1.24; a.to = hw; }
    }
  }
  const cam = { x: 0, y: 0, z: 1, i: 0, t: 0, hold: 0 };
  function pose(i, hold, t) {       // hold 0..1 inside a world, then t 0..1 on the way to the next
    const a = chain[i], b = chain[i + 1], r = [a.O[0] + a.S * a.rest[0], a.O[1] + a.S * a.rest[1]], h0 = 1.045, h1 = .955; let z = a.Z + a.S * a.fit * mix(h0, h1, hold), x = r[0], y = r[1], tp = 0;
    if (t > 0 && b) {
      const e = mix(t, sm(0, 1, t), .82), dA = a.S * a.fit * h1, off = [(r[0] - a.to[0]) / dA, (r[1] - a.to[1]) / dA];
      if (worlds[i + 1].patch) { const dB = b.S * b.fit * h0, d = dA * Math.pow(dB / dA, e), k = (1 - sm(0, .62, e)) * d; z = a.Z + d; x = a.to[0] + off[0] * k; y = a.to[1] + off[1] * k; tp = e; }
      else { const zA = a.Z + dA, zB = b.Z + b.S * b.fit * h0; z = mix(zA, zB, e); const zp = a.Z + a.S * a.de; tp = (zA - z) / (zA - zp); const d = Math.max(z - a.Z, 0), k = (1 - sm(0, .85, tp)) * d; x = a.to[0] + off[0] * k; y = a.to[1] + off[1] * k; }
    }
    return { x, y, z, tp };
  }
  // ---------- drawing ----------
  let tick = 0, time = 0, look = [0, 0], ptr = [0, 0], speed = 0, zTrail = 0, intro = 0, peek = 0, lastWipe = null, doorE = 0, quality = 1; let fl4 = [0, 0, 0, 0], bare = false; const rips = [], strs = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 5; i++) rips.push([0, 0, -99, 0]);
  function size(w, h, dpr) {
    asp = w / h; const nt = asp < .86; const ch = nt !== tall; tall = nt; scale = dpr; const nw = Math.max(2, Math.round(w * dpr)), nh = Math.max(2, Math.round(h * dpr));
    if (nw !== W || nh !== H) { W = nw; H = nh; canvas.width = W; canvas.height = H; const tgt = (t, w, h, lv) => { if (t) gl.deleteTexture(t); t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, lv, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, lv > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
      hW = Math.max(2, Math.ceil(W / 2)); hH = Math.max(2, Math.ceil(H / 2)); tex0 = tgt(tex0, W, H, 1); texH = tgt(texH, hW, hH, Math.min(7, Math.floor(Math.log2(Math.max(hW, hH))) + 1)); gl.bindFramebuffer(gl.FRAMEBUFFER, fboH); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texH, 0);
      if (fbo.d) gl.deleteRenderbuffer(fbo.d); fbo.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, fbo.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex0, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, fbo.d); }
    build(); return ch;
  }
  function plate(i, c, o) {        // o: open, hold, alpha, titleA, blur, patch
    if (bare) return; const w = worlds[i], q = chain[i], g = q.g, P = mains[w.fx].ready(), u = P.u, n = w.id + (tall ? '_t' : '_w'), cx = (c.x - q.O[0]) / q.S, cy = (c.y - q.O[1]) / q.S, d = (c.z - q.Z) / q.S; if (d <= .0045) return;
    gl.useProgram(P.p); gl.enable(gl.DEPTH_TEST); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uData, 1); gl.uniform1i(u.uSdf, 2); gl.uniform1i(u.uAux, 3); gl.uniform1i(u.uNz, 4); gl.uniform1i(u.uFb, 5); gl.uniform4f(u.uFl, fl4[0], fl4[1], fl4[2], fl4[3]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx(n, 2)); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tx(n + '_d', 0));
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, w.title ? tx('t_' + w.title, 1) : blank); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, w.ink ? tx(n + '_i', 2) : w.fx === 5 ? wipeTex : w.fx === 1 ? texR : blank);
    gl.uniform2f(u.uA, g.a, asp); gl.uniform3f(u.uCam, cx, cy, d); gl.uniform3f(u.uC0, q.rest[0], q.rest[1], q.fit); gl.uniform2f(u.uRel, g.rel || 0, g.h0 || 0); gl.uniform1f(u.uRoll, c.roll || 0);
    gl.uniform1f(u.uT, time); gl.uniform1f(u.uOpen, o.open || 0); gl.uniform1f(u.uHold, o.hold == null ? 1 : o.hold); gl.uniform1f(u.uBlur, o.blur || 0); gl.uniform1f(u.uAlpha, o.alpha == null ? 1 : o.alpha); gl.uniform1f(u.uLight, o.light == null ? 1 : o.light); gl.uniform1f(u.uTa, w.title ? (o.ta == null ? 1 : o.ta) : 0); gl.uniform1f(u.uE, o.e || 0); gl.uniform1f(u.uNear, d / q.fit);
    const cr = Math.cos(c.roll || 0), sr = Math.sin(c.roll || 0), px = ptr[0] * .5 * asp * d, py = ptr[1] * .5 * d; gl.uniform2f(u.uM, cx + px * cr + py * -sr, cy + py * cr + px * sr); q.m = [cx + px, cy + py]; q.d = d; gl.uniform2f(u.uLook, look[0], look[1]);
    const T = q.T, hh = loc(g, g.hole || [.5, .5]); gl.uniform4f(u.uTt, T[0], T[1], T[2], w.th || .7); gl.uniform3f(u.uH, w.fx === 12 ? g.hole[0] : hh[0], w.fx === 12 ? g.hole[1] : hh[1], g.r || .1);
    if (g.sq) { const s = loc(g, g.sq); gl.uniform4f(u.uSq, s[0], s[1], g.sq[2], g.sq[3]); } gl.uniform4fv(u.uRip, rips.flat()); if (g.str) gl.uniform4fv(u.uStr, g.str.map((s, k) => [s[0], s[1], strs[k], 34 + k * 5]).flat());
    const p = o.patch; gl.uniform4f(u.uPatch, p ? 1 : 0, p ? p[0] : .1, p ? p[1] : 1, p ? p[2] : 0);
    if (o.box) { const b = o.box; if (b[2] <= b[0] || b[3] <= b[1]) return; gl.enable(gl.SCISSOR_TEST); gl.scissor(b[0], b[1], b[2] - b[0], b[3] - b[1]); }
    gl.clear(gl.DEPTH_BUFFER_BIT); const lo = light || rs < .8; gl.bindVertexArray(lo ? bufs.grid2 : bufs.grid); gl.drawElements(gl.TRIANGLES, lo ? bufs.n2 : bufs.n, gl.UNSIGNED_INT, 0); gl.disable(gl.SCISSOR_TEST);
  }
  // the part of the screen a box on plate i covers, with room for the relief and the sway
  const view = () => [Math.max(2, Math.round(W * rs)), Math.max(2, Math.round(H * rs))];
  function cover(i, c, u0, v0, u1, v1) {
    const q = chain[i], g = q.g, z = (c.z - q.Z) / q.S, [w, h] = view(), cr = Math.cos(c.roll || 0), sr = Math.sin(c.roll || 0), cx = (c.x - q.O[0]) / q.S, cy = (c.y - q.O[1]) / q.S, C = q.rest, rel = g.rel || 0; let a = 9, b = 9, e = -9, f = -9;
    for (const k of [1 + rel * (g.h0 || 0), 1 - rel * (1 - (g.h0 || 0))]) { const d = z - q.fit * (1 - k); if (d < .03) return null; for (const [U, V] of [[u0, v0], [u1, v0], [u0, v1], [u1, v1]]) { const x = C[0] + ((U - .5) * g.a - C[0]) * k - cx, y = C[1] + (.5 - V - C[1]) * k - cy, X = (x * cr - y * sr) / d * 2 / asp, Y = (x * sr + y * cr) / d * 2; a = Math.min(a, X); e = Math.max(e, X); b = Math.min(b, Y); f = Math.max(f, Y); } }
    return [clamp(Math.floor((a + .97) * .5 * w), 0, w), clamp(Math.floor((b + .97) * .5 * h), 0, h), clamp(Math.ceil((e + 1.03) * .5 * w), 0, w), clamp(Math.ceil((f + 1.03) * .5 * h), 0, h)];
  }
  function openBox(i, c, op) { const w = worlds[i], g = chain[i].g, H0 = g.hole; let b = g.box; if (w.fx === 4) { const R = op * 1.45 + .04; b = [H0[0] - R / g.a, H0[1] - R, H0[0] + R / g.a, H0[1] + R]; } return b ? cover(i, c, ...b) : null; }
  let manP; const MV = `#version 300 es
precision highp float; in vec2 aP; uniform vec4 uR; uniform vec3 uCam,uC0; uniform float uZ,uAsp,uRoll; out vec2 v; void main(){ v=aP; vec3 P=vec3(mix(uR.x,uR.z,aP.x),mix(uR.y,uR.w,aP.y),0.), w=uC0+(P-uC0)*(1.-uZ), q=w-uCam; float c=cos(uRoll),n=sin(uRoll); q.xy=mat2(c,n,-n,c)*q.xy; float d=-q.z; gl_Position=vec4(q.x*2./uAsp,q.y*2.,0.,d>.012?d:-1.); }`,
    MF = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uS; uniform float uB,uAl; void main(){ vec4 c=textureLod(uS,v,uB); vec2 px=exp2(uB)*.8/vec2(textureSize(uS,0)); if(uB>.3){ c+=textureLod(uS,v+px,uB)+textureLod(uS,v-px,uB)+textureLod(uS,v+px*vec2(1,-1),uB)+textureLod(uS,v-px*vec2(1,-1),uB); c/=5.; } o=vec4(c.rgb*uAl,c.a); }`;
  function man(i, c, dim) {
    if (!manP) manP = prog(MV, MF, 'aP'); const q = chain[i], g = q.g, u = manP.u, d = (c.z - q.Z) / q.S, zz = .10 * q.fit; if (d < zz + .012 || !pics.man || pics.man.state < 2) return; const a = loc(g, g.man), b = loc(g, [g.man[2], g.man[3]]);
    gl.useProgram(manP.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx('man', 1)); gl.uniform1i(u.uS, 0); gl.uniform4f(u.uR, a[0], a[1], b[0], b[1]); gl.uniform3f(u.uCam, (c.x - q.O[0]) / q.S, (c.y - q.O[1]) / q.S, d); gl.uniform3f(u.uC0, q.rest[0], q.rest[1], q.fit); gl.uniform1f(u.uZ, .10); gl.uniform1f(u.uAsp, asp); gl.uniform1f(u.uRoll, c.roll || 0);
    const rd = d - zz; gl.uniform1f(u.uB, clamp(sm(.42, .08, rd / q.fit) * 4.2, 0, 4)); gl.uniform1f(u.uAl, dim); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(bufs.rect); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function dust(k, a) { const u = pts.u; if (a < .01 || !k) return; gl.useProgram(pts.p); gl.disable(gl.DEPTH_TEST); if (k.add) gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.uniform1f(u.uT, time); gl.uniform1f(u.uZ, zTrail); gl.uniform1f(u.uPx, H * rs); gl.uniform1f(u.uAsp, asp); gl.uniform4fv(u.uDr, k.dr); gl.uniform2fv(u.uSz, k.sz); gl.uniform3fv(u.uC1, k.c1); gl.uniform3fv(u.uC2, k.c2 || k.c1); gl.uniform1f(u.uPa, a * (k.a || .5)); gl.uniform1f(u.uHard, k.hard ? 1 : 0); gl.bindVertexArray(bufs.pts); gl.drawArrays(gl.POINTS, 0, k.n || NP); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
  // flicker values that are the same all over the frame
  const flick = (x, y, oct) => oct ? flick(x, y) * .55 + flick(x * 2 + 7, y * 2 + 7) * .28 + flick(x * 4 + 3, y * 4 + 3) * .17 : noiseAt(x, y);
  function shafts(li) {
    const u = rays.u; gl.bindFramebuffer(gl.FRAMEBUFFER, fboR); gl.viewport(0, 0, 320, 384); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.useProgram(rays.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx('t_' + worlds[0].title, 1)); gl.uniform1i(u.uSdf, 0);
    gl.uniform2f(u.uL, .5 + look[0] * .55 + Math.sin(time * .13) * .10 + (1 - li) * 1.1, .30 - look[1] * .35 + Math.cos(time * .17) * .05); gl.bindVertexArray(bufs.quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function draw(s, dt) {           // s: {i, hold, t, has}
    tick++; const i = s.i, t = s.t, p = pose(i, s.hold, t), a = chain[i], w = worlds[i], b0 = worlds[i + 1], b = b0 && !b0.solo ? b0 : null, S = b && t > 0 ? mix(a.S, chain[i + 1].S, t) : a.S, [vw, vh] = view();
    const amp = (b && b.patch && t > 0 ? mix(1, .5, t) : 1), dN = (p.z - a.Z), near = Math.max(.12, Math.min(1, dN / a.S)); const c = { x: p.x + look[0] * .032 * S * amp * near, y: p.y + look[1] * .024 * S * amp * near, z: p.z, roll: (w.roll || 0) * Math.sin(Math.PI * sm(0, 1, t)) + look[0] * -.006 };
    if (b && b.patch && t > 0) { const d = p.z - a.Z; c.x = p.x + look[0] * .032 * d; c.y = p.y + look[1] * .024 * d; }
    // is the picture inside the frame already the whole view? then the frame around it is not drawn
    const n = b && b.patch && t > 0 && s.has(i + 1) ? chain[i + 1] : null, on = n ? n.S * n.fit / (p.z - n.Z) : 0, whole = on >= 1.0;
    if (i === 0 && w.title && !whole) shafts(intro);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, vw, vh); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);
    const F = [flick(time * 3.1, 1), flick(time * 2.3, 4), flick(time * 1.9, 3, 1), flick(time * 2.4, 2)];
    fl4 = F; gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, nz); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, fb);
    if (wipeDirty) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, wipeTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wipe); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); wipeDirty = false; }
    const dRel = (p.z - a.Z) / (a.S * a.fit), blurN = clamp(sm(.50, .10, dRel) * 4.6, 0, 4.6), h = s.hold;
    if (b && !b.patch) {           // through the opening
      const op = Math.max(sm(.10, .86, p.tp), t > 0 ? 0 : peek * .42); const nxt = chain[i + 1], dn = (p.z - nxt.Z) / (nxt.S * nxt.fit);
      if (op > .001 && s.has(i + 1)) plate(i + 1, c, { open: 0, hold: b.ink ? .06 : 0, ta: b.ink ? 0 : sm(1.55, 1.10, dn), blur: clamp((dn - 1.12) * 3.2, 0, 2.6), box: p.z > a.Z ? openBox(i, c, op) : null });
      if (p.z > a.Z) plate(i, c, { open: op, hold: w.ink ? mix(.06, 1, sm(0, .9, h)) + t * .4 : h, blur: blurN, ta: w.ink ? sm(.02, .8, h) : 1 });
    } else {
      const patchIn = s.i > 0 && w.patch; if (!whole) { plate(i, c, { open: 0, hold: h, light: i === 0 ? intro : 1, blur: b && b.patch ? clamp(sm(.35, .06, dRel) * 2.2, 0, 2.2) : 0, e: doorE }); if (w.man) { man(i, c, 1); } }
      if (n) { const al = sm(b.in0 || .09, b.in1 || .30, on), z = sm(.80, 1.0, on); if (al > .004) plate(i + 1, c, { alpha: al, patch: [.24, z, b.oval ? 1 : 0], box: z < 1 ? cover(i + 1, c, 0, 0, 1, 1) : null }); }
    }
    dust(w.dust, 1 - sm(.35, .75, t)); if (b) dust(b.dust, sm(.45, .9, t));
    // finish: a half-size copy for the blur and the glow, then the picture itself
    const V = clamp(speed, 0, 1), kx = vw / W, ky = vh / H; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(bufs.quad); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fboH); gl.viewport(0, 0, hW, hH); gl.useProgram(half.p); gl.uniform1i(half.u.uS, 0); gl.uniform1f(half.u.uV, V); gl.uniform2f(half.u.uK, kx, ky); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texH); gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(post.p); gl.uniform1i(post.u.uS, 0); gl.uniform1i(post.u.uG, 1); gl.uniform1f(post.u.uV, V); gl.uniform1f(post.u.uT, time); gl.uniform1f(post.u.uB, w.bloom == null ? .5 : w.bloom); gl.uniform2f(post.u.uK, kx, ky); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    if (tick % 200 === 0) sweep(i); return p;
  }
  init();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); api.lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { for (const n in pics) pics[n].tex = null; manP = null; const w = W / scale, h = H / scale; W = 0; init(); size(w, h, scale); api.lost = false; });
  const api = {
    gl, size, build, load, have, need, draw, pose, pics, chain: () => chain, isTall: () => tall, lost: false,
    // how long one frame takes on this machine: a few frames, waited for
    probe(s, r, n) { const k = rs, px = new Uint8Array(4); rs = r; const go = m => { for (let j = 0; j < m; j++) draw(Object.assign({ has: () => true }, s), .016); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; go(1); const t0 = performance.now(); go(n || 3); rs = k; return (performance.now() - t0) / (n || 3); },
    lite(v) { light = v; }, scale: () => rs, bare(v) { bare = v; },
    set(o) { if ('time' in o) time = o.time; if ('rs' in o) rs = clamp(o.rs, .3, 1); if ('look' in o) look = o.look; if ('ptr' in o) ptr = o.ptr; if ('speed' in o) speed = o.speed; if ('z' in o) zTrail = o.z; if ('intro' in o) intro = o.intro; if ('peek' in o) peek = o.peek; if ('door' in o) doorE = o.door; },
    local(i) { const q = chain[i]; return q && q.m ? { m: q.m, d: q.d, g: q.g, uv: [q.m[0] / q.g.a + .5, .5 - q.m[1]] } : null; },
    ripple(x, y, a) { rips.shift(); rips.push([x, y, time, a]); },
    pluck(k, a) { strs[k] = Math.min(1.4, strs[k] + a); }, decay(dt) { for (let k = 0; k < 6; k++) strs[k] *= Math.exp(-dt * 1.5); },
    rub(uv) { const x = uv[0] * 256, y = uv[1] * 164, l = lastWipe; if (uv[0] < -.05 || uv[0] > 1.05) { lastWipe = null; return; } const c = wipeCtx; c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (const [w, a] of [[34, .06], [20, .12], [9, .2]]) { c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = w; c.beginPath(); c.moveTo(l ? l[0] : x, l ? l[1] : y); c.lineTo(x + .01, y); c.stroke(); } lastWipe = [x, y]; wipeDirty = true; },
    heal(a) { if (!wipeCtx) return; wipeCtx.globalCompositeOperation = 'source-over'; wipeCtx.fillStyle = `rgba(0,0,0,${a})`; wipeCtx.fillRect(0, 0, 256, 164); wipeDirty = true; }, unrub() { lastWipe = null; }
  };
  return api;
};
Dive.sm = sm; Dive.mix = mix; Dive.clamp = clamp;
})();
