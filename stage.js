/* Curve kick stage: a small WebGL2 renderer. HDR forward shading, one sun with a soft shadow map, instanced crowd and grass, bloom and film tone mapping.
   World: metres, goal line at z=0, x right, y up, z away from the kicker. */
self.Stage=(()=>{
const {min,max,hypot,sin,cos,PI,random,floor}=Math,M=self.Players3D;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nor=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)};
const SUN=nor([-.66,.50,-.46]);
let gl,W=0,H=0,ok=false,T={},B={},G={},fb={},scale=1,hdr=true,samples=4,bladeN=0,quality=2,night=0,wx=[0,0,0],split=0,flagN=0;

/* ---------- shader source ---------- */
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;`;
const LIB=`
uniform vec3 uSun,uEye;uniform sampler2DShadow uSM;uniform mat4 uSV;uniform vec2 uSR;uniform float uTime,uNight;uniform vec3 uWx;      // uWx: sunset, rain, snow
const vec3 SUNC=vec3(4.3,3.35,2.25);const vec3 SHADE=vec3(.46,.44,.74);
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
uniform sampler2D uNz;float fbm(vec2 p){return texture(uNz,p/16.).r;}
float shadow(vec3 w,vec3 n){vec4 s=uSV*vec4(w+n*.018,1.);vec3 q=s.xyz*.5+.5;if(q.x<.002||q.y<.002||q.x>.998||q.y>.998||q.z>1.)return 1.;
  float a=h21(gl_FragCoord.xy)*6.283,c=cos(a),d=sin(a),r=0.;mat2 m=mat2(c,d,-d,c);
  vec2 k[8]=vec2[8](vec2(-.33,.92),vec2(.62,.71),vec2(-.94,.22),vec2(.18,.24),vec2(.93,-.12),vec2(-.42,-.41),vec2(.37,-.77),vec2(-.28,-.95));
  for(int i=0;i<8;i++)r+=texture(uSM,vec3(q.xy+m*k[i]*uSR,q.z-.0009));return smoothstep(.38,.62,r*.125);}
vec3 sky3(vec3 day,vec3 dusk,vec3 rain,vec3 snow,vec3 night){return mix(mix(mix(mix(day,dusk,uWx.x),rain,uWx.y),snow,uWx.z),night,uNight);}
vec3 cel(vec3 c,float k){return c*mix(sky3(SHADE,vec3(.50,.32,.62),vec3(.44,.50,.68),vec3(.50,.58,.88),vec3(.34,.38,.86)),sky3(vec3(1.16,1.10,1.02),vec3(1.36,1.00,.70),vec3(.82,.88,.98),vec3(1.05,1.08,1.14),vec3(1.06,1.12,1.24)),k);}
vec3 turfL(float s){return mix(sky3(vec3(.40,.50,.78),vec3(.48,.36,.62),vec3(.40,.50,.66),vec3(.52,.62,.92),vec3(.17,.27,.66)),sky3(vec3(1.10,1.08,.98),vec3(1.30,.84,.62),vec3(.66,.76,.84),vec3(.98,1.02,1.08),vec3(.56,.78,1.0)),s);}
vec3 env(vec3 d){float y=d.y;vec3 g=vec3(.050,.085,.028),h=vec3(.92,.80,.66),z=vec3(.26,.44,.82);vec3 c=y>0.?mix(h,z,pow(min(y,1.),.55)):mix(h*.45,g,smoothstep(0.,-.25,y));
  return c+vec3(1.4,1.,.6)*pow(max(dot(d,uSun),0.),24.)*.35;}
vec3 amb(vec3 n){return mix(vec3(.105,.135,.065),mix(vec3(.46,.47,.50),vec3(.36,.50,.80),max(n.y,0.)),n.y*.5+.5);}
vec3 haze(vec3 c,vec3 w){float d=length(w-uEye);return mix(c,sky3(vec3(.62,.80,.98),vec3(1.0,.56,.48),vec3(.50,.58,.68),vec3(.80,.87,.97),mix(vec3(.06,.07,.30),vec3(.16,.19,.42),max(uWx.y,uWx.z))),1.-exp(-max(d-18.,0.)*(.0034+.006*max(uWx.y,uWx.z))));vec3 v=(w-uEye)/d;float s=pow(max(dot(v,uSun),0.),6.);return mix(c,vec3(.72,.68,.66)+vec3(.6,.4,.2)*s,1.-exp(-max(d-14.,0.)*.0030));}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r,nh=max(dot(n,h),0.),d=nh*nh*(a*a-1.)+1.;float D=a*a/(3.1416*d*d),k=(r+1.)*(r+1.)*.125,nv=max(dot(n,v),.02),nl=max(dot(n,l),0.);return D*.25/((nv*(1.-k)+k)*(nl*(1.-k)+k));}
vec3 lit(vec3 c,vec3 n,vec3 v,float rough,float f0,float ao,float sh){float nl=max(dot(n,uSun),0.),fr=f0+(1.-f0)*pow(1.-max(dot(n,v),0.),5.)*(1.-rough*.7);
  vec3 o=c*(amb(n)*ao+SUNC*nl*sh*.318);o+=SUNC*nl*sh*min(ggx(n,v,uSun,rough),12.)*max(f0,fr*.6);return o+env(reflect(-v,n))*fr*ao*(1.-rough)*.9;}
`;
const LINES=`
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float lineD(vec2 p){vec2 q=vec2(abs(p.x),p.y);float d=abs(p.y)+max(q.x-34.,0.);
  d=min(d,max(abs(q.x-20.15),max(p.y,-p.y-16.5)));d=min(d,max(abs(p.y+16.5),q.x-20.15));d=min(d,max(abs(q.x-9.16),max(p.y,-p.y-5.5)));d=min(d,max(abs(p.y+5.5),q.x-9.16));
  float c=length(p-vec2(0.,-11.));d=min(d,max(abs(c-9.15),p.y+16.5));d=min(d,c-.06);d=min(d,max(abs(q.x-34.),p.y));return d;}
float snowC(vec2 p){return uWx.z*smoothstep(.40,.54,fbm(p*.42+4.)*.62+fbm(p*2.3+1.)*.38)*smoothstep(.14,.34,lineD(p))*.92;}
vec3 turf(vec2 p){float s=smoothstep(-.12,.12,sin(p.y*3.1416/5.5+.0)),t=smoothstep(-.12,.12,sin(p.x*3.1416/5.5));float k=mix(s,1.-s,t*.35);
  vec3 c=mix(vec3(.034,.082,.017),vec3(.082,.150,.032),k);float n=fbm(p*.55),m=fbm(p*2.7+9.);c*=.78+.5*n;c=mix(c,vec3(.150,.160,.050),smoothstep(.50,.80,m)*.34);
  float worn=smoothstep(4.6,1.5,abs(p.x))*smoothstep(-2.6,-.7,p.y)*smoothstep(1.,.2,p.y)+smoothstep(1.,.2,length((p-vec2(0.,-11.))*vec2(.8,1.)));return mix(c,vec3(.185,.135,.062),clamp(worn*smoothstep(.40,.66,fbm(p*3.3+3.)),0.,1.)*.62);}
`;
const SKINV=`
layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aB;layout(location=3)in vec4 aW;layout(location=4)in vec2 aU;
uniform vec4 uR[17];uniform vec4 uD[17];uniform vec4 uBase;uniform float uH,uInk;uniform vec3 uEyeV;uniform mat4 uVP;out vec3 vW,vN,vR,vP,vNP;out float vA;out vec2 vU;
void main(){vec4 r=vec4(0.),d=vec4(0.),r0=uR[int(aB.x)];for(int i=0;i<4;i++){int b=int(aB[i]);float w=aW[i];vec4 q=uR[b];if(dot(q,r0)<0.)w=-w;r+=q*w;d+=uD[b]*w;}
  float l=length(r);r/=l;d/=l;vec3 p=aP,n=aN.xyz,v=p+2.*cross(r.xyz,cross(r.xyz,p)+r.w*p)+2.*(r.w*d.xyz-d.w*r.xyz+cross(r.xyz,d.xyz));n=n+2.*cross(r.xyz,cross(r.xyz,n)+r.w*n);
  v*=uH;vP=v;vNP=n;vR=p;vA=aN.w;vU=aU;float c=cos(uBase.w),s=sin(uBase.w);vW=vec3(uBase.x+v.x*c-v.z*s,uBase.y+v.y,uBase.z-v.x*s-v.z*c);vN=vec3(n.x*c-n.z*s,n.y,-n.x*s-n.z*c);if(uInk>0.)vW+=normalize(vN)*uInk*clamp(length(vW-uEyeV),2.,30.);gl_Position=uVP*vec4(vW,1.);}`;
const SH={
skin:[SKINV,LIB+`
in vec3 vW,vN,vR,vP,vNP;in float vA;in vec2 vU;out vec4 o;uniform sampler2D uT;uniform vec3 uC,uC2;uniform int uM;uniform float uDecal,uFlat;uniform vec4 uCA[7];uniform vec4 uCB[7];
float occ(vec3 p,vec3 n){float s=1.;for(int i=0;i<7;i++){vec3 a=uCA[i].xyz,ab=uCB[i].xyz-a;float r=uCA[i].w;vec3 pa=p-a,q=a+ab*clamp(dot(pa,ab)/dot(ab,ab),0.,1.)-p;float l=length(q),own=smoothstep(r*1.25,r*1.9,l);s*=1.-own*clamp(dot(n,q/l)*.5+.5,0.,1.)*clamp(r*r/(l*l),0.,1.)*.8;}return s;}
float n3(vec3 p){return vn(p.xy+p.z*.71)+vn(p.zy*1.03-p.x*.63+7.);}
void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);vec3 c=uC;vec2 tx=vU,gx=dFdx(vU),gy=dFdy(vU);if(uM==1&&vR.z<-.004){tx=vec2(.49922-vU.x,vU.y+.68555);gx.x=-gx.x;gy.x=-gy.x;}vec4 t=textureGrad(uT,tx,gx,gy);float fw=length(fwidth(vR));
  if(uM==1||uM==2){vec3 q=vR*vec3(34.,13.,34.);float e=.35,a=n3(q),k=0.;n=normalize(n+k*vec3(a-n3(q+vec3(e,0,0)),a-n3(q+vec3(0,e,0)),a-n3(q+vec3(0,0,e)))/e*vec3(1.,.55,1.));}
  if(uM==4){c=mix(uC,uC2,smoothstep(.024,.020,vR.y));float bx=abs(vR.x);if(vR.y>.024){float lace=step(abs(bx-.106),.017)*step(.004,vR.z)*step(vR.z,.082)*step(.5,fract(vR.z*62.)),st=step(.055,abs(bx-.106)+vR.y*.35)*step(-.02,vR.z)*step(vR.z,.07)*step(.55,fract((vR.z+vR.y*.6)*34.));c=mix(c,uC2,max(lace,st*.85));}}
  if(uM==7)c=mix(uC,uC2,max(step(abs(abs(vR.x)-.728),.0125),step(abs(vR.z),.022)*step(abs(abs(vR.x)-.785),.028)));
  if(uM==0||uM==6||(uDecal>.5&&uM<4))c=mix(c,t.rgb*t.rgb/max(t.a*t.a,.001),t.a);
  float ao=mix(.4,1.,vA)*mix(1.,occ(vP,normalize(vNP)),.8),sh=uFlat>.5?1.:shadow(vW,normalize(vN));vec3 m=normalize(vN);
  float nl=dot(m,uSun)+(ao-.8)*.35,k=smoothstep(.10,.15,nl)*sh;vec3 r=cel(c,k);
  if(uM==0)r=mix(c*vec3(.86,.50,.50),c*vec3(1.12,1.06,1.0),k);
  r*=mix(.82,1.,smoothstep(.34,.44,ao));
  float rim=smoothstep(.62,.70,1.-max(dot(m,v),0.))*smoothstep(-.1,.25,dot(m,normalize(vec3(-uSun.x,.4,.6))));r=mix(r,c*1.1+.16,rim*(uM==0?.35:.55));
  if(uM==5){float a=dot(normalize(vec3(0.,1.,0.)-m*m.y+.001),normalize(uSun+v)),b=smoothstep(.10,.06,abs(m.y-.52+.05*sin(vR.x*95.)))*smoothstep(.1,.5,dot(m,v));r+=(c*.9+.10)*b*.8*k;}
  if(uM==4||uM==7){float h=max(dot(m,normalize(uSun+v)),0.);r+=smoothstep(.955,.965,h)*.45*k;}
  o=vec4(uFlat>.5?r:haze(r,vW),1.);}`],
depth:[SKINV,`void main(){}`],
ink:[SKINV,`uniform vec3 uC;out vec4 o;void main(){o=vec4(uC*.10+vec3(.012,.006,.022),1.);}`],
sky:[`layout(location=0)in vec2 aP;out vec2 vP;void main(){vP=aP;gl_Position=vec4(aP,1.,1.);}`,LIB+`
in vec2 vP;out vec4 o;uniform vec3 uRt,uUp,uFw;uniform vec3 uRay;
float puff(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*(1.-abs(fbm(p)*2.-1.));p=p*2.1+3.7;a*=.5;}return v;}
void main(){vec3 d=normalize(uFw+uRt*vP.x*uRay.x+uUp*(vP.y-uRay.z)*uRay.y);float y=max(d.y,0.),az=atan(d.x,d.z);vec3 c=mix(vec3(.55,.86,1.02),vec3(.10,.44,.96),smoothstep(.02,.34,y));c=mix(c,vec3(.03,.20,.70),smoothstep(.3,.9,y));
  vec2 p=vec2(az*3.2+uTime*.004,y*5.2);float top=.14+.30*fbm(vec2(az*2.4+5.,2.))+.10*fbm(vec2(az*7.,8.)),e=(top-y)*2.6+(puff(p*1.6)-.62)*.55;float k=smoothstep(.0,.035,e)*smoothstep(-.02,.03,y);
  float l=puff(p*1.6+vec2(-.22,.16)),q=smoothstep(.60,.64,l+y*.35);vec3 cl=mix(vec3(.60,.74,.96),vec3(1.10,1.08,1.04),q);cl=mix(cl,vec3(.80,.88,1.0),smoothstep(.72,.70,l+y*.7)*.35);c=mix(c,cl,k);
  vec2 w=vec2(az*2.+y*1.2,y*16.);c=mix(c,vec3(1.02),smoothstep(.66,.74,fbm(w))*smoothstep(.30,.5,y)*.55);c+=vec3(.9,.75,.45)*pow(max(dot(d,uSun),0.),18.)*.5;
  if(uWx.x>.5){vec3 dk=mix(vec3(1.35,.70,.28),vec3(.98,.36,.42),smoothstep(.0,.26,y));dk=mix(dk,vec3(.30,.20,.56),smoothstep(.2,.72,y));c=mix(dk,mix(vec3(.62,.28,.50),vec3(1.45,.78,.46),q),k*.92);}
  if(max(uWx.y,uWx.z)>.5){float m=puff(p*.9+vec2(uTime*.004,0.));vec3 g=mix(vec3(.66,.72,.80),vec3(.36,.42,.54),smoothstep(.0,.7,y));c=mix(g*.80,g*1.14,smoothstep(.56,.64,m));if(uWx.z>.5)c=mix(c,vec3(.80,.87,.97),.55);}
  if(uNight>.5){vec3 nt=mix(vec3(.30,.20,.62),vec3(.05,.07,.30),smoothstep(.0,.45,y));nt=mix(nt,vec3(.012,.018,.11),smoothstep(.35,.95,y));nt=mix(nt,mix(vec3(.16,.13,.46),vec3(.46,.34,.80),q),k*.85);vec2 g=vec2(az*46.,y*54.),i=floor(g),f=fract(g)-.5;float h=h21(i);float st=smoothstep(.16*h,.0,length(f-(vec2(h21(i+7.),h21(i+3.))-.5)*.6))*step(.72,h)*(.6+.4*sin(uTime*2.+h*60.));float cv=max(uWx.y,uWx.z);nt+=vec3(1.1,1.15,1.4)*st*(1.-k)*(1.-cv);nt=mix(nt,mix(vec3(.07,.08,.22),vec3(.20,.21,.42),smoothstep(.56,.66,puff(p*.9))),cv*.9);c=nt;}
  o=vec4(c,1.);}`],
ground:[`layout(location=0)in vec2 aP;uniform mat4 uVP;out vec3 vW;void main(){vW=vec3(aP.x,0.,aP.y);gl_Position=uVP*vec4(vW,1.);}`,LIB+LINES+`
in vec3 vW;out vec4 o;uniform sampler2D uG;uniform vec4 uBl[16];
void main(){vec2 p=vW.xz;vec3 v=normalize(uEye-vW);float d=length(uEye-vW);vec4 a=texture(uG,p*.83),b=texture(uG,p.yx*.21+.37),e=texture(uG,p*2.3+.11);float nr=smoothstep(9.,3.,d);
  vec3 n=normalize(vec3((a.x-.5)*1.5+(b.x-.5)*.6,1.,(a.y-.5)*1.5+(b.y-.5)*.6));float hgt=mix(a.z*.65+b.z*.35,a.z*.45+b.z*.15+e.z*.40,nr);n=normalize(n+vec3(e.x-.5,0.,e.y-.5)*nr);float sp=smoothstep(-.03,.03,sin(p.y*3.1416/5.5));vec3 c=mix(vec3(.075,.330,.060),vec3(.135,.450,.080),sp);
  float n1=fbm(p*.9),tuft=smoothstep(.56,.62,b.z*.55+a.z*.45+n1*.10),dk=smoothstep(.40,.34,a.z*.6+b.z*.4);c=mix(c,c*vec3(1.28,1.18,1.05),tuft*.75);c=mix(c,c*vec3(.70,.80,.86),dk*.65);c=mix(c,c*vec3(1.22,1.10,.8),smoothstep(.60,.66,fbm(p*.45+2.))*.5);
  float pud=uWx.y*smoothstep(.50,.60,fbm(p*.33+11.)*.8+fbm(p*1.7)*.2);c*=1.-uWx.y*.16-pud*.22;c=mix(c,vec3(.80,.88,1.0)*(.90+.16*a.z),snowC(p));
  float w=fwidth(p.x)+fwidth(p.y),L=smoothstep(.064+w*.5,.054-w*.5,lineD(p)+(a.z-.5)*.016);c=mix(c,vec3(.93,.96,.93),L);
  if(p.y>4.4||abs(p.x)>37.){float k=max(smoothstep(4.4,4.45,p.y),smoothstep(37.,37.05,abs(p.x)));c=mix(c,vec3(.30,.34,.44),k);}
  float ao=1.;for(int i=0;i<16;i++){float r=uBl[i].z;if(r>0.){float q=length(p-uBl[i].xy)/r;ao*=1.-uBl[i].w*exp(-q*q*1.6);}}
  float sh=shadow(vW,vec3(0.,1.,0.))*smoothstep(.55,.62,ao);vec3 r=c*turfL(sh);
  if(uWx.y>.5){float fr=pow(1.-max(v.y,0.),4.);vec3 sk=mix(vec3(.62,.72,.84),vec3(.42,.50,.95),uNight);r=mix(r,sk,clamp(fr*(.16+.62*pud),0.,.75));      // wet turf shines, and every drop leaves a ring
    float rg=0.;for(int i=0;i<2;i++){vec2 g=p*(3.6+float(i)*1.6)+float(i)*3.7,ci=floor(g);float h=h21(ci),t=fract(uTime*(1.1+h)+h*7.);vec2 q=fract(g)-.5-(vec2(h21(ci+3.),h21(ci+9.))-.5)*.5;rg+=smoothstep(.035,.0,abs(length(q)-t*.20))*(1.-t);}r+=sk*rg*.55*smoothstep(16.,4.,d)*(.45+.55*pud);}
  o=vec4(haze(r,vW),1.);}`],
blade:[LIB+LINES+`
layout(location=0)in vec2 aP;layout(location=1)in vec4 aI;uniform mat4 uVP;uniform vec4 uBall;out vec3 vC,vW;out float vT;
void main(){vec2 p=aI.xy;float t=aP.y,d=length(uEye.xz-p),h=(.020+.024*aI.w)*smoothstep(15.,8.,d),a=aI.z*6.283;vec2 q=p-uBall.xz;float pr=smoothstep(.20,.06,length(q))*step(uBall.y,.2);
  vec2 dir=vec2(cos(a),sin(a)),lean=(vec2(cos(a*3.),sin(a*3.))*.55+vec2(sin(uTime*1.3+p.x*2.+p.y),cos(uTime*1.1+p.y*2.))*.10)*h*t*t+normalize(q+.0001)*pr*.05*t;
  vec3 w=vec3(p.x,0.,p.y)+vec3(dir.x,0.,dir.y)*aP.x*(.0042+.0011*d*.5)*(1.-t*.75)+vec3(lean.x,h*t*(1.-pr*.7),lean.y);
  float L=smoothstep(.066,.046,lineD(p)+(aI.w-.5)*.03);float sp=smoothstep(-.03,.03,sin(p.y*3.1416/5.5));vC=mix(mix(vec3(.075,.330,.060),vec3(.135,.450,.080),sp)*mix(.92,1.45,step(.55,aI.w)*t),vec3(.93,.96,.93),L);vC=mix(vC*(1.-uWx.y*.16),vec3(.80,.88,1.0),snowC(p));vW=w;vT=t;gl_Position=uVP*vec4(w,1.);}`,LIB+`
in vec3 vC,vW;in float vT;out vec4 o;void main(){float sh=shadow(vW,vec3(0.,1.,0.));vec3 v=normalize(uEye-vW);vec3 r=vC*turfL(sh);o=vec4(haze(r,vW),1.);}`],
stat:[`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;layout(location=3)in vec3 aU;uniform mat4 uVP;out vec3 vW,vN,vU;out vec4 vC;void main(){vW=aP;vN=aN;vC=aC;vU=aU;gl_Position=uVP*vec4(aP,1.);}`,LIB+`
in vec3 vW,vN,vU;in vec4 vC;out vec4 o;uniform sampler2D uL;uniform float uCheer;
void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;int m=int(vU.z+.5);vec3 c=vC.rgb*vC.rgb,r;
  if(m==2){vec2 u=vec2(vU.x-uTime*.018,vU.y*.5+(uCheer>.25?.5:0.));vec3 t=texture(uL,u).rgb;t*=t;vec2 g=fract(vec2(vU.x*1100.,vU.y*26.));float k=smoothstep(.09,.02,fwidth(vU.y)*3.);t*=mix(1.,smoothstep(.62,.25,length(g-.5))*1.5,k*.6);float bl=uCheer>.25?.7+.5*step(.5,fract(uTime*3.)):1.;r=t*.92*bl+.006;}
  else if(m==4)r=c*vC.a*mix(5.,13.,uNight);
  else if(m==6){vec2 q=vU.xy;float l=length(q),k=step(.5,fract(l*2.5+.0));c=mix(vec3(.86,.85,.82),vec3(.70,.025,.04),k);if(l>.985)c=vec3(.9);r=c*mix(vec3(.72,.70,.92),vec3(1.08),shadow(vW,n));r=mix(r,vec3(.05,.03,.09),smoothstep(.945,.96,l));}
  else{float sh=m==1?shadow(vW,n):vC.a;float ro=m==1?.28:m==5?.45:.85;float k=smoothstep(.02,.07,dot(n,uSun))*smoothstep(.35,.6,m==1?sh:mix(sh,.5,uNight));r=cel(c*1.05,k);if(m!=1)r*=mix(1.,.30,uNight);if(m==1){float e=max(dot(n,v),0.);r=mix(vec3(.05,.03,.09),r,smoothstep(.20,.30,e));}}
  o=vec4(haze(r,vW),1.);}`],
crowd:[LIB+`
layout(location=0)in vec2 aP;layout(location=1)in vec4 aI;layout(location=2)in vec4 aJ;uniform mat4 uVP;uniform float uCheer;uniform vec3 uRt;uniform float uSplit;out vec2 vU,vQ;out float vL,vD,vF;out vec3 vW;
void main(){float ph=aJ.y*6.283,up=smoothstep(aJ.w*.55,aJ.w*.55+.25,uCheer),id=uSplit>.5?mod(aI.w,16.)+(aI.x>0.?16.:0.):aI.w,pose=up>.5?2.+step(.7,fract(aJ.y*7.)):step(.80,fract(aJ.y*3.+floor(uTime*.12+aJ.y*5.)*.37));
  float b=up*abs(sin(uTime*(7.+aJ.y*3.)+ph))*.30+sin(uTime*1.1+ph)*.014;vec3 w=aI.xyz+uRt*(aP.x*.56+sin(uTime*.9+ph)*.02)+vec3(0.,.72+aP.y*1.50+b,0.);
  float cx=mod(id,8.)*4.*0.+mod(id,16.);float col=mod(id*4.+pose,16.),row=floor((id*4.+pose)/16.);vU=vec2((col+aP.x*.5+.5)/16.,(row+aP.y)/8.);vL=aJ.x;vW=w;vD=aJ.z;vQ=aP;vF=uNight*step(.9975-.012*uCheer,h21(vec2(aJ.y*91.7,floor(uTime*7.+aJ.y*9.))));gl_Position=uVP*vec4(w,1.);}`,LIB+`
in vec2 vU,vQ;in float vL,vD,vF;in vec3 vW;out vec4 o;uniform sampler2D uA;void main(){vec4 t=texture(uA,vU,.35);float fl=vF*smoothstep(.6,.0,length(vec2(vQ.x*.75,(vQ.y-.72)*1.6)));if(t.a<.05&&fl<.02)discard;vec3 c=t.rgb/max(t.a,.05);c*=mix(mix(vec3(.44,.46,.78),vec3(1.0,.98,.96),smoothstep(.3,.6,vL)),vec3(.36,.40,.80),uNight)*mix(.9,1.04,vD);c*=mix(vec3(1.),mix(vec3(1.16,.84,.74),vec3(.80,.86,.94),uWx.y),max(uWx.x,uWx.y));o=vec4(haze(c,vW)*t.a+vec3(2.4,2.6,3.)*fl,max(t.a,fl));}`],
flag:[LIB+`
layout(location=0)in vec2 aP;layout(location=1)in vec4 aI;layout(location=2)in vec4 aJ;uniform mat4 uVP;uniform float uCheer;uniform vec3 uRt;out vec2 vU;out float vS,vT;out vec3 vW;
void main(){float t=uTime*(1.5+aJ.x*.8+uCheer*2.4)+aJ.x*40.,a=sin(t)*(.34+.25*uCheer),x=aP.x*aI.w*1.5,y=aP.y*aI.w,wv=sin(aP.x*5.-t*3.2)*.11*aP.x*aI.w;vec2 q=vec2(x,y+aI.w*.75+wv);if(aP.x<-.5){q=vec2(aP.x>-1.5?-.02:.02,aP.y*aI.w*1.75);}
  q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;vec3 w=aI.xyz+uRt*q.x+vec3(0.,q.y+1.1,0.);vU=aP;vS=aJ.y;vT=cos(aP.x*5.-t*3.2);vW=w;gl_Position=uVP*vec4(w,1.);}`,LIB+`
in vec2 vU;in float vS,vT;in vec3 vW;out vec4 o;uniform sampler2D uA;void main(){vec3 c;if(vU.x<-.5)c=vec3(.5,.42,.36);else{c=texture(uA,vec2((clamp(vU.x,0.01,.99)+vS)*.5,1.-clamp(vU.y,.01,.99))).rgb;c*=c;c*=.82+.26*smoothstep(-.1,.1,vT);vec2 e=min(vU,1.-vU)*vec2(1.5,1.);c=mix(vec3(.05,.03,.09),c,smoothstep(.02,.035,min(e.x,e.y)));}c*=mix(vec3(1.),vec3(.62,.68,1.02),uNight);o=vec4(haze(c,vW),1.);}`],
net:[`layout(location=0)in vec3 aP;layout(location=1)in vec3 aU;uniform mat4 uVP;uniform vec4 uNet;uniform float uTime;out vec2 vU;out vec3 vW;
void main(){vec3 p=aP;float k=aU.z;vec2 d=p.xy-uNet.xy;float r2=dot(d,d),e=exp(-r2/.85);if(k>.5&&k<1.5){float edge=smoothstep(0.,.35,2.44-p.y)*smoothstep(0.,.5,3.66-abs(p.x));p.z+=uNet.z*(e*1.15+.25*exp(-r2/5.))*edge+uNet.w*sin(sqrt(r2)*5.-uTime*16.)*.05*exp(-r2*.12)*edge+sin(uTime*1.2+p.x*1.7+p.y*2.)*.012*edge;p.xy-=d*e*uNet.z*.35*edge;}
  else if(k<.5)p.y-=.07*sin(clamp(p.z/.9,0.,1.)*3.1416);else p.x+=sin(uTime*1.1+p.y*3.+p.z*2.)*.012*smoothstep(0.,.4,p.z);vU=aU.xy;vW=p;gl_Position=uVP*vec4(p,1.);}`,LIB+`
in vec2 vU;in vec3 vW;out vec4 o;uniform sampler2D uN;void main(){float a=texture(uN,vU).a;float f=smoothstep(.0,.5,a);float al=min(a*1.05,.92);if(al<.02)discard;vec3 c=vec3(1.02,1.04,1.10);o=vec4(haze(c,vW)*al,al);}`],
ball:[`layout(location=0)in vec3 aP;uniform mat4 uVP;uniform vec4 uBall;uniform mat3 uBM;out vec3 vN,vO,vW;void main(){vO=aP;vN=uBM*aP;vW=uBall.xyz+vN*uBall.w;gl_Position=uVP*vec4(vW,1.);}`,LIB+`
in vec3 vN,vO,vW;out vec4 o;uniform mat3 uBM;uniform vec4 uF[32];
void main(){vec3 q=normalize(vO);float a=-9.,b=-9.;int f=0;for(int i=0;i<32;i++){float d=dot(q,uF[i].xyz)*uF[i].w;if(d>a){b=a;a=d;f=i;}else if(d>b)b=d;}
  float s=a-b,w=fwidth(s),g=smoothstep(.030+w,.004,s);vec3 fc=uF[f].xyz,nO=normalize(q+(fc-q*dot(fc,q))*-g*.55+(vec3(vn(q.xy*70.),vn(q.yz*70.),vn(q.zx*70.))-.5)*.05);vec3 n=normalize(uBM*nO),v=normalize(uEye-vW);
  vec3 c=mix(vec3(.86,.86,.85),vec3(1.0,.30,.02),uWx.z);if(f<12){float r=acos(clamp(dot(q,fc),-1.,1.));c=mix(vec3(.018,.022,.035),vec3(.70,.03,.05),smoothstep(.17+w,.17-w,r)*smoothstep(.115-w,.115+w,r));}
  c=mix(c*1.12,vec3(.05,.03,.09),smoothstep(.022+w,.012,s));vec3 m=normalize(vN);float k=smoothstep(.02,.07,dot(m,uSun))*shadow(vW,m);vec3 r=cel(c,k);float h=max(dot(m,normalize(uSun+v)),0.);r+=smoothstep(.975,.98,h)*.5*k;r=mix(vec3(.02,.01,.04),r,smoothstep(.20,.27,max(dot(m,v),0.)));o=vec4(haze(r,vW),1.);}`],
bits:[`layout(location=0)in vec2 aP;layout(location=1)in vec4 aI;layout(location=2)in vec4 aC;layout(location=3)in vec4 aK;uniform mat4 uVP;uniform vec3 uRt,uUp;out vec2 vP;out vec4 vC;flat out float vS;
void main(){float c=cos(aK.x),s=sin(aK.x);vec2 q=mat2(c,s,-s,c)*(aP*vec2(1.,aK.y));vP=aP;vC=aC;vS=aK.z;gl_Position=uVP*vec4(aI.xyz+(uRt*q.x+uUp*q.y)*aI.w,1.);}`,`
in vec2 vP;in vec4 vC;flat in float vS;out vec4 o;void main(){float a=vS>.5?smoothstep(1.,vS>1.5?.75:.0,length(vP)):1.;a*=vC.a;o=vec4(vC.rgb*a,a);}`],
down:[`layout(location=0)in vec2 aP;out vec2 vU;void main(){vU=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`,`
in vec2 vU;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uFirst;vec3 g(vec2 d){vec3 c=min(texture(uT,vU+d*uPx).rgb,vec3(24.));return c;}
void main(){vec3 c=(g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.25;if(uFirst>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.88,1.4,l);}o=vec4(c,1.);}`],
up:[`layout(location=0)in vec2 aP;out vec2 vU;void main(){vU=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`,`
in vec2 vU;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture(uT,vU+vec2(x,y)*uPx*1.2).rgb*(x==0?2.:1.)*(y==0?2.:1.);o=vec4(c/16.,1.);}`],
fall:[`layout(location=0)in vec2 aP;void main(){gl_Position=vec4(aP,0.,1.);}`,LIB+`
out vec4 o;uniform vec2 uRes;void main(){vec2 p=gl_FragCoord.xy/uRes.y;float a=0.;
  if(uWx.y>.5){for(int i=0;i<4;i++){float z=1.+float(i)*.55;vec2 q=vec2(p.x+p.y*.10,p.y)*vec2(34.,2.3)*z;float cx=floor(q.x),h=h21(vec2(cx,float(i)*7.+1.));q.y+=uTime*(5.2+h*1.8)+h*9.;float h2=h21(vec2(cx,floor(q.y)+float(i)*13.)),y=fract(q.y),x=abs(fract(q.x)-.5+(h-.5)*.5);a+=step(.52,h2)*smoothstep(.055*z,.0,x)*smoothstep(.0,.12,y)*smoothstep(.42,.12,y)*(.40-.06*float(i));}o=vec4(vec3(.86,.93,1.)*a,a)*.85;}
  else{for(int i=0;i<5;i++){float z=3.2+float(i)*2.3;vec2 q=p*z;q.y+=uTime*(.34+.10*float(i));q.x+=sin(uTime*.5+float(i)*2.+q.y*.6)*.28+uTime*.10;vec2 c=floor(q);float h=h21(c+float(i)*17.);vec2 f=fract(q)-.5-(vec2(h21(c+3.),h21(c+8.))-.5)*.62;float rr=(.045+.06*h);a+=step(.36,h)*smoothstep(rr,rr*.55,length(f))*(1.-.10*float(i));}a=min(a,1.);o=vec4(vec3(1.02,1.04,1.10)*a,a)*.92;}}`],
post:[`layout(location=0)in vec2 aP;out vec2 vU;void main(){vU=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`,`
in vec2 vU;out vec4 o;uniform sampler2D uT,uB;uniform float uTime,uPunch;uniform vec2 uPx;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 d=vU-.5;float r=dot(d,d);vec2 k=d*(uPunch*.006);vec3 c=vec3(texture(uT,vU-k).r,texture(uT,vU).g,texture(uT,vU+k).b);
  vec3 s=texture(uT,vU+vec2(uPx.x,0.)).rgb+texture(uT,vU-vec2(uPx.x,0.)).rgb+texture(uT,vU+vec2(0.,uPx.y)).rgb+texture(uT,vU-vec2(0.,uPx.y)).rgb;
  vec3 g=texture(uB,vU).rgb;c=1.-(1.-min(c,1.))*(1.-min(g*.24,1.));c*=1.-r*.22;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c=pow(c,vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.,vec2(12.9898,78.233)))*43758.5)-.5)*.004;o=vec4(c,1.);}`]};

/* ---------- helpers ---------- */
function program(n){const[vs,fs]=SH[n],mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,HEAD+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(n+': '+gl.getShaderInfoLog(o));return o};
  const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,vs.replace('gl_FragCoord.xy','w.xz')));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(n+': '+gl.getProgramInfoLog(p));
  const u={};for(let i=0,k=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<k;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}return{p,u}}
const buf=(t,d,m)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,m||gl.STATIC_DRAW);return b};
/* attribute list: [location, size, type, normalised, stride, offset, divisor] */
function vao(list,ix){const v=gl.createVertexArray();gl.bindVertexArray(v);for(const[b,l,s,t,n,st,o,d]of list){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,t||gl.FLOAT,!!n,st||0,o||0);if(d)gl.vertexAttribDivisor(l,d)}if(ix)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ix);gl.bindVertexArray(null);return v}
function texture(src,o={}){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!o.pre);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  const w=o.clamp?gl.CLAMP_TO_EDGE:gl.REPEAT;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(G.an)gl.texParameterf(gl.TEXTURE_2D,G.an.TEXTURE_MAX_ANISOTROPY_EXT,8);return t}
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:w===512})]};
const unit=(n,t,u,k=gl.TEXTURE_2D)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(k,t);if(u)gl.uniform1i(u,n)};
const lin=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));

/* ---------- textures drawn at start ---------- */
function grassTex(){const[c,g]=canvas(512,512);g.fillStyle='#4a4a4a';g.fillRect(0,0,512,512);g.lineCap='round';
  for(let i=0;i<11000;i++){const x=random()*512,y=random()*512,a=random()*PI*2,l=7+random()*13,b=floor(40+Math.pow(i/11000,1.2)*185+random()*30),dx=cos(a)*l,dy=sin(a)*l;g.strokeStyle=`rgb(${b},${b},${b})`;g.lineWidth=1.1+random()*1.3;
    for(const ox of x<24?[0,512]:x>488?[0,-512]:[0])for(const oy of y<24?[0,512]:y>488?[0,-512]:[0]){g.beginPath();g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+ox+dx*.5+dy*.15,y+oy+dy*.5-dx*.15,x+ox+dx,y+oy+dy);g.stroke()}}
  const d=g.getImageData(0,0,512,512),s=d.data,o=new Uint8ClampedArray(s.length),H=(x,y)=>s[((y&511)*512+(x&511))*4];for(let y=0;y<512;y++)for(let x=0;x<512;x++){const i=(y*512+x)*4;o[i]=128+(H(x-1,y)-H(x+1,y))*.55;o[i+1]=128+(H(x,y-1)-H(x,y+1))*.55;o[i+2]=s[i];o[i+3]=255}
  return texture(new ImageData(o,512,512))}
/* tiling cloud noise, 16 units across */
function noiseTex(){const N=256,o=new Uint8ClampedArray(N*N*4),v=new Float32Array(N*N);let a=.5;for(let k=0;k<5;k++){const c=16<<k,q=new Float32Array(c*c).map(random),s=N/c;for(let y=0;y<N;y++)for(let x=0;x<N;x++){let X=x/s,Y=y/s;const i=floor(X),j=floor(Y);X-=i;Y-=j;X=X*X*(3-2*X);Y=Y*Y*(3-2*Y);const I=(i+1)%c,J=(j+1)%c;v[y*N+x]+=a*((q[j*c+i]*(1-X)+q[j*c+I]*X)*(1-Y)+(q[J*c+i]*(1-X)+q[J*c+I]*X)*Y)}a*=.5}
  for(let i=0;i<N*N;i++){o[i*4]=o[i*4+1]=o[i*4+2]=v[i]*255;o[i*4+3]=255}return texture(new ImageData(o,N,N))}
function netTex(){const[c,g]=canvas(256,256);g.strokeStyle='#fff';g.lineWidth=6;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,256);g.moveTo(0,i*64);g.lineTo(256,i*64);g.stroke()}g.fillStyle='#fff';for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){g.beginPath();g.arc(i*64,j*64,6,0,7);g.fill()}return texture(c)}
function ledTex(){const[c,g]=canvas(2048,256);const P=[['CURVE KICK','#c3122a','#fff'],['TOP CORNER','#0c1b33','#ffd21f'],['BEND IT','#f2f2ee','#c3122a'],['OLÉ OLÉ OLÉ','#0b5fb8','#fff']];g.textAlign='center';g.textBaseline='middle';g.font='italic 800 98px "Barlow Condensed","Arial Narrow",sans-serif';
  P.forEach(([t,b,f],i)=>{g.fillStyle=b;g.fillRect(i*512,0,512,128);g.fillStyle=f;g.fillText(t,i*512+256,70,470)});for(let i=0;i<4;i++){g.fillStyle=i%2?'#c3122a':'#ffd21f';g.fillRect(i*512,128,512,128);g.fillStyle=i%2?'#fff':'#26060c';g.fillText('GOAL GOAL',i*512+256,198,470)}return texture(c)}

/* ---------- stadium ---------- */
function bowl(){const p=[],R=13,X=39.5,Z=5.2;for(let z=-64;z<Z-R;z+=4)p.push([-X,z,-1,0]);for(let i=0;i<=8;i++){const a=i/8*PI/2;p.push([-X+R-cos(a)*R,Z-R+sin(a)*R,-cos(a),sin(a)])}
  for(let x=-X+R+3;x<X-R-1;x+=3)p.push([x,Z,0,1]);for(let i=8;i>=0;i--){const a=i/8*PI/2;p.push([X-R+cos(a)*R,Z-R+sin(a)*R,cos(a),sin(a)])}for(let z=Z-R-4;z>-64;z-=4)p.push([X,z,1,0]);let s=0;p.forEach((q,i)=>{if(i)s+=hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]);q.push(s)});return p}
const LIP=[9.5,16.6];
/* how much sun reaches a seat under the roof, from its height, its distance back and the way it faces */
const sunAt=(o,y,nx,nz)=>{const t=(LIP[1]-y)/SUN[1],into=-(nx*SUN[0]+nz*SUN[2])*-1,tr=t*-(nx*SUN[0]+nz*SUN[2]);return into<0||tr>0?min(1,max(0,(tr-(o-LIP[0]))/2.2+.5)):0};
function stadium(){
  const v=[],add=(p,n,c,m,u=[0,0])=>v.push(...p,...n,...c,...u,m),quad=(a,b,c,d,n,col,m,ua=[0,0],ub=[1,0],uc=[1,1],ud=[0,1])=>{add(a,n,col,m,ua);add(b,n,col,m,ub);add(c,n,col,m,uc);add(a,n,col,m,ua);add(c,n,col,m,uc);add(d,n,col,m,ud)};
  const cyl=(a,b,r,col,m,k=14)=>{const w=nor(sub(b,a)),x=nor(cross(Math.abs(w[1])>.9?[1,0,0]:[0,1,0],w)),y=cross(w,x),at=(q,t)=>q.map((e,i)=>e+(x[i]*cos(t)+y[i]*sin(t))*r),nn=t=>x.map((e,i)=>e*cos(t)+y[i]*sin(t));
    for(let i=0;i<k;i++){const s=i/k*PI*2,t=(i+1)/k*PI*2,A=[at(a,s),nn(s)],Q=[at(a,t),nn(t)],C=[at(b,t),nn(t)],D=[at(b,s),nn(s)];for(const q of[A,Q,C,A,C,D])add(q[0],q[1],col,m)}for(const[q,e]of[[a,-1],[b,1]])for(let i=0;i<k;i++){const s=i/k*PI*2,t=(i+1)/k*PI*2,n=w.map(z=>z*e);add(q,n,col,m);add(at(q,s),n,col,m);add(at(q,t),n,col,m)}};
  const P=bowl(),at=(q,o,y)=>[q[0]+q[2]*o,y,q[1]+q[3]*o];
  const strip=(o0,y0,o1,y1,col,m,U)=>{for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],A=at(a,o0,y0),Q=at(b,o0,y0),C=at(b,o1,y1),D=at(a,o1,y1);const n=nor(cross(sub(Q,A),sub(D,A)));const s=m===2||m===4?1:sunAt((o0+o1)/2,(y0+y1)/2,(a[2]+b[2])/2,(a[3]+b[3])/2);const c=m===4?col:[col[0],col[1],col[2],s];quad(A,Q,C,D,n,c,m,U?[a[4]/U,1]:[0,0],U?[b[4]/U,1]:[1,0],U?[b[4]/U,0]:[1,1],U?[a[4]/U,0]:[0,1])}};
  strip(0,.04,0,.98,[1,1,1],2,26);strip(0,.98,.16,.98,[.25,.26,.28],0);strip(3.2,0,3.2,1.25,[.50,.50,.52],0);strip(3.2,1.25,3.45,1.25,[.72,.72,.72],0);
  const rows=[];for(let r=0;r<12;r++)rows.push([3.6+r*.82,1.05+r*.46,0]);for(let r=0;r<11;r++)rows.push([13.4+r*.82,8.9+r*.60,1]);
  for(const[o,y,t]of rows){const h=t?.60:.46;strip(o,y,o+.82,y,[.42,.42,.44],0);strip(o+.82,y,o+.82,y+h,[.10,.20,.42],3)}
  strip(12.9,6.9,12.9,8.0,[1,1,1],2,26);strip(12.9,8.0,12.9,9.6,[.80,.80,.80],0);strip(12.9,6.9,15,6.6,[.24,.24,.27],0);strip(14.3,6.4,14.3,8,[.10,.10,.12],0);
  strip(22.4,15.4,22.4,19.4,[.20,.20,.23],0);strip(LIP[0],LIP[1],23,19.6,[.60,.62,.66],5);strip(LIP[0],LIP[1]-.12,23,18.9,[.17,.18,.21],0);strip(LIP[0],LIP[1]-.35,LIP[0],LIP[1]+.55,[.93,.93,.93],0);
  for(let i=2;i<P.length-2;i++){const q=P[i];if(i%2===0){cyl(at(q,LIP[0]+.3,LIP[1]-.35),at(q,22,17.2),.13,[.78,.79,.82,.35],0,6);cyl(at(q,21.8,14.5),at(q,21.8,18.6),.22,[.7,.7,.73,.2],0,6)}
    const a=at(q,LIP[0]+.7,LIP[1]-.62),tx=-q[3],tz=q[2];quad([a[0]-tx*.8,a[1],a[2]-tz*.8],[a[0]+tx*.8,a[1],a[2]+tz*.8],[a[0]+tx*.8,a[1]+.34,a[2]+tz*.8],[a[0]-tx*.8,a[1]+.34,a[2]-tz*.8],[-q[2],0,-q[3]],[1,.95,.84,.5],4)}
  /* goal */
  const w=[.95,.95,.95,1],g=3.72;cyl([-g,0,0],[-g,2.5,0],.06,w,1,20);cyl([g,0,0],[g,2.5,0],.06,w,1,20);cyl([-g-.06,2.5,0],[g+.06,2.5,0],.06,w,1,20);
  for(const s of[-g,g]){cyl([s,2.5,0],[s,2.44,.92],.022,[.8,.8,.82,1],1,8);cyl([s,2.44,.92],[s,.03,1.93],.022,[.8,.8,.82,1],1,8);cyl([s,.03,0],[s,.03,1.93],.028,[.8,.8,.82,1],1,8)}cyl([-g,.03,1.93],[g,.03,1.93],.028,[.8,.8,.82,1],1,8);cyl([-g,2.44,.92],[g,2.44,.92],.012,[.9,.9,.9,1],1,6);
  /* corner of the technical world: photographers' boxes behind the boards */
  G.statN=v.length/13;G.stat=v;const f=new Float32Array(v),b=buf(gl.ARRAY_BUFFER,f);G.statV=vao([[b,0,3,0,0,52,0],[b,1,3,0,0,52,12],[b,2,4,0,0,52,24],[b,3,3,0,0,52,40]]);
  /* target: a disc on two cords, rebuilt where it hangs */
  G.targB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,G.targB);gl.bufferData(gl.ARRAY_BUFFER,13*4*400,gl.DYNAMIC_DRAW);G.targV=vao([[G.targB,0,3,0,0,52,0],[G.targB,1,3,0,0,52,12],[G.targB,2,4,0,0,52,24],[G.targB,3,3,0,0,52,40]]);
  /* seats */
  const seats=[];for(const[o,y]of[...rows].reverse())for(let i=1;i<P.length;i++){const a=P[i-1],q=P[i];if((a[1]+q[1])/2<-40)continue;const A=at(a,o+.45,y),Q=at(q,o+.45,y),L=hypot(Q[0]-A[0],Q[2]-A[2]),n=Math.round(L/.56);
    for(let k=0;k<n;k++){if(random()<.055)continue;const t=(k+.5+random()*.2)/n,nx=(a[2]+q[2])/2,nz=(a[3]+q[3])/2;seats.push([A[0]+(Q[0]-A[0])*t,y,A[2]+(Q[2]-A[2])*t,floor(random()*32),sunAt(o,y+1.2,nx,nz),random(),.72+random()*.36,random()])}}
  G.seatN=seats.length;const sb=buf(gl.ARRAY_BUFFER,new Float32Array(seats.flat()));G.crowdV=vao([[G.q01,0,2],[sb,1,4,0,0,32,0,1],[sb,2,4,0,0,32,16,1]]);
}
function moveTarget(t){
  const v=[],k=40,z=.10,c=[1,1,1,1],n=[0,0,-1];for(let i=0;i<k;i++){const a=i/k*PI*2,b=(i+1)/k*PI*2;v.push(t.x,t.y,z,...n,...c,0,0,6,t.x+cos(a)*t.r,t.y+sin(a)*t.r,z,...n,...c,cos(a),sin(a),6,t.x+cos(b)*t.r,t.y+sin(b)*t.r,z,...n,...c,cos(b),sin(b),6);
    const e=[cos(a),sin(a),0],A=[t.x+cos(a)*t.r,t.y+sin(a)*t.r],Q=[t.x+cos(b)*t.r,t.y+sin(b)*t.r],w=[.75,.75,.75,1];for(const[p,q]of[[A,z],[Q,z],[Q,z+.035],[A,z],[Q,z+.035],[A,z+.035]])v.push(p[0],p[1],q,...e,...w,0,0,1)}
  for(const s of[-.55,.55]){const x=t.x+t.r*s,y0=t.y+t.r*.8,w=[.9,.9,.9,1];for(const[X,Y]of[[x-.008,y0],[x+.008,y0],[x+.008,2.46],[x-.008,y0],[x+.008,2.46],[x-.008,2.46]])v.push(X,Y,z+.01,0,0,-1,...w,0,0,1)}
  G.targN=v.length/13;gl.bindBuffer(gl.ARRAY_BUFFER,G.targB);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(v));
}
function netMesh(){const v=[],GW=3.70,GH=2.46,zb=y=>1.9-y/GH*.95,C=1/.56,sheet=(nu,nv,f)=>{for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const q=[[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]];for(const[a,b]of q)v.push(...f(a/nu,b/nv))}};
  sheet(44,20,(a,b)=>{const x=(a*2-1)*GW,y=GH*(1-b);return[x,y,zb(y),x*C,b*2.65*C,1]});sheet(20,6,(a,b)=>{const x=(a*2-1)*GW,z=b*.95;return[x,GH,z,x*C,z*C,0]});for(const s of[-1,1])sheet(8,12,(a,b)=>{const y=GH*(1-b),z=a*zb(y);return[s*GW,y,z,z*C,y*C,2]});
  G.netN=v.length/6;const b=buf(gl.ARRAY_BUFFER,new Float32Array(v));G.netV=vao([[b,0,3,0,0,24,0],[b,1,3,0,0,24,12]])}
function ballMesh(){const f=(1+5**.5)/2,V=[];for(const a of[-1,1])for(const b of[-f,f])V.push([0,a,b],[a,b,0],[b,0,a]);const n=V.map(nor),hx=[];for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++)if(dot(n[i],n[j])>.4&&dot(n[j],n[k])>.4&&dot(n[i],n[k])>.4)hx.push(nor([0,1,2].map(c=>n[i][c]+n[j][c]+n[k][c])));
  G.faces=new Float32Array([...n.map(q=>[...q,1/2.327]),...hx.map(q=>[...q,1/2.267])].flat());const v=[],ix=[],A=48,E=28;for(let j=0;j<=E;j++)for(let i=0;i<=A;i++){const t=j/E*PI,p=i/A*PI*2;v.push(sin(t)*cos(p),cos(t),sin(t)*sin(p))}for(let j=0;j<E;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i;ix.push(a,a+1,a+A+1,a+1,a+A+2,a+A+1)}
  G.ballN=ix.length;const b=buf(gl.ARRAY_BUFFER,new Float32Array(v));G.ballV=vao([[b,0,3]],buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix)))}

/* ---------- players ---------- */
function loadParts(){B.parts={};for(const n in self.PLAYER_PARTS)B.parts[n]=(M.LIMB[n]?[1,-1]:[1]).map(s=>{const d=M.part(n,s),b=buf(gl.ARRAY_BUFFER,d.verts);return{v:vao([[b,0,3,0,0,32,0],[b,1,4,gl.BYTE,1,32,12],[b,2,4,gl.UNSIGNED_BYTE,0,32,16],[b,3,4,gl.UNSIGNED_BYTE,1,32,20],[b,4,2,0,0,32,24]],buf(gl.ELEMENT_ARRAY_BUFFER,d.index)),n:d.index.length}})}
function lookTex(L){if(!L.tex)L.tex=texture(M.paint(L),{pre:1,clamp:1});return L.tex}
const EYE=[.72,.68,.66];
function figure(f,pr,depth,col){const u=pr.u,L=f.look,c=col||L.col;gl.uniform4fv(u.uR,f.bones.r);gl.uniform4fv(u.uD,f.bones.d);gl.uniform4fv(u.uBase,f.base);gl.uniform1f(u.uH,f.h);
  if(!depth){unit(0,lookTex(L),u.uT);gl.uniform4fv(u.uCA,f.bones.ca.map(v=>v*f.h));gl.uniform4fv(u.uCB,f.bones.cb.map(v=>v*f.h))}
  for(const n of f.list||L.list){if(depth===1&&(n==='eyes'||n==='collar'))continue;const m=M.MATOF[n];if(depth===2)gl.uniform3fv(u.uC,[c.skin,c.shirt,c.shorts,c.sock,c.boot,c.hair,EYE,c.glove,c.trim][m]);if(!depth){gl.uniform3fv(u.uC,[c.skin,c.shirt,c.shorts,c.sock,c.boot,c.hair,EYE,c.glove,c.trim][m]);gl.uniform3fv(u.uC2,m===4?c.sole:c.glove2);gl.uniform1i(u.uM,m)}
    for(const p of B.parts[n]){gl.bindVertexArray(p.v);gl.drawElements(gl.TRIANGLES,p.n,gl.UNSIGNED_SHORT,0)}}}
/* the crowd: 32 fans in four poses each, photographed from the same sculpted bodies */
function crowdAtlas(looks,poseOf,kits){
  const w=1024,h=768,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,7,gl.SRGB8_ALPHA8,w,h);const f=gl.createFramebuffer(),d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.enable(gl.SCISSOR_TEST);
  const p=T.skin,shirts=kits?null:['#1c4aa8','#173c8c','#d5d8dc','#1c4aa8','#20242e','#2a5fc4','#b9bcc0','#16306e','#5a88c8','#1c4aa8','#8d2433','#39424f'],pants=['#1d2230','#2c2c30','#3b3a36'];common(p,{e:[0,1.5,-10],r:[1,0,0]});gl.uniform1f(p.u.uFlat,1);gl.uniform1f(p.u.uDecal,0);
  const bones=M.bones(),was=night,wax=wx;night=0;wx=[0,0,0];common(p,{e:[0,1.5,-10],r:[1,0,0]});
  for(let i=0;i<32;i++)for(let k=0;k<4;k++){const c=i*4+k,x=c%16,y=floor(c/16),kit=kits&&kits[i<16?0:1],L=kit?kit.looks[i%kit.looks.length]:looks[i%looks.length],sh=lin(kit?kit.shirts[(i*5+floor(i/5))%kit.shirts.length]:shirts[(i*5+floor(i/5))%shirts.length]);M.solve(poseOf(k,i),bones);
    gl.viewport(x*64,y*96,64,96);gl.scissor(x*64,y*96,64,96);/* orthographic, x -.56..56, y .72..2.22 */
    gl.uniformMatrix4fv(p.u.uVP,false,new Float32Array([1/.56,0,0,0, 0,2/1.5,0,0, 0,0,.3,0, 0,-(1.47)*2/1.5,0,1]));
    figure({look:L,bones,base:[0,0,0,0],h:.97,list:['jersey','head',...L.head,'arm','hand','shorts']},p,0,{...L.col,shirt:sh,trim:sh,shorts:lin(pants[i%3])})}
  night=was;wx=wax;gl.disable(gl.SCISSOR_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.uniform1f(p.u.uFlat,0);gl.uniform1f(p.u.uDecal,1);gl.deleteFramebuffer(f);gl.deleteRenderbuffer(d);if(G.crowdT)gl.deleteTexture(G.crowdT);G.crowdT=t;
}
/* two sets of supporters: the left half of the ground and the right half, with their flags */
let base,crowdNow='';
function fans(kits,poseOf,name=''){
  if(!ok||name===crowdNow)return;crowdNow=name;crowdAtlas(base,poseOf,kits);split=kits?1:0;flagN=0;if(!kits)return;
  const[c,g]=canvas(512,256);let left=2;kits.forEach((k,i)=>{const im=new Image();im.onload=()=>{g.drawImage(im,i*256,0,256,256);if(!--left){if(G.flagT)gl.deleteTexture(G.flagT);G.flagT=texture(c,{clamp:1})}};im.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 30 20" preserveAspectRatio="none">'+k.flag+'</svg>')});
  const v=[],q=(x0,x1)=>v.push(x0,0,x1,0,x1,1,x0,0,x1,1,x0,1);for(let i=0;i<10;i++)q(i/10,(i+1)/10);v.push(-1,0,-2,0,-2,1,-1,0,-2,1,-1,1);G.flagM=v.length/2;
  const P=bowl(),f=[];for(const[o,y,n,z]of[[5.2,2.0,9,1.25],[8.4,3.8,8,1.35],[15,10.1,8,1.6],[19,12.8,7,1.7]])for(let i=0;i<n*2;i++){const X=(i+.5+(random()-.5)*.6)/(n*2)*52-26;let b=null;for(const p of P)if(p[3]>.5&&(!b||Math.abs(p[0]-X)<Math.abs(b[0]-X)))b=p;f.push(X,y,b[1]+o,z*(.85+random()*.3),random(),X>0?1:0,0,0)}
  const rows=[];while(f.length)rows.push(f.splice(0,8));for(let i=rows.length-1;i>0;i--){const j=floor(random()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]]}f.push(...rows.flat());
  flagN=f.length/8;const b=buf(gl.ARRAY_BUFFER,new Float32Array(f));G.flagV=vao([[buf(gl.ARRAY_BUFFER,new Float32Array(v)),0,2],[b,1,4,0,0,32,0,1],[b,2,4,0,0,32,16,1]]);
}

/* ---------- frame ---------- */
const common=(p,c)=>{gl.useProgram(p.p);const u=p.u;if(u.uSun)gl.uniform3fv(u.uSun,SUN);if(u.uEye)gl.uniform3fv(u.uEye,c.e);if(u.uVP&&c.vp)gl.uniformMatrix4fv(u.uVP,false,c.vp);if(u.uTime)gl.uniform1f(u.uTime,G.time||0);if(u.uNight)gl.uniform1f(u.uNight,night);if(u.uWx)gl.uniform3fv(u.uWx,wx);if(u.uSV&&G.sv)gl.uniformMatrix4fv(u.uSV,false,G.sv);if(u.uSR&&G.sr)gl.uniform2fv(u.uSR,G.sr);if(u.uSM)unit(7,G.smT,u.uSM);if(u.uNz)unit(6,G.noise,u.uNz);if(u.uRt)gl.uniform3fv(u.uRt,c.r);if(u.uUp&&c.u)gl.uniform3fv(u.uUp,c.u);if(u.uFw&&c.w)gl.uniform3fv(u.uFw,c.w);return u};
/* camera {e eye, r right, u up, w forward, f focal length in css px, hy screen row of the forward axis} */
function lens(c){const N=.25,F=260,a=2*c.f/W,b=2*c.f/H,k=1-2*c.hy/H,A=(F+N)/(F-N),Bz=-2*F*N/(F-N),m=[];for(let i=0;i<3;i++)m.push(a*c.r[i],b*c.u[i]+k*c.w[i],A*c.w[i],c.w[i]);m.push(-a*dot(c.r,c.e),-b*dot(c.u,c.e)-k*dot(c.w,c.e),-A*dot(c.w,c.e)+Bz,-dot(c.w,c.e));c.vp=new Float32Array(m);c.ray=[W/(2*c.f),H/(2*c.f),k]}
function look(e,t,fov,hy=.5){const w=nor(sub(t,e)),r=nor(cross([0,1,0],w)),u=cross(w,r);return{e,r,u,w,f:max(W,H*.72)/2/Math.tan(fov/2),hy:H*hy}}
function sunView(pts){const l=SUN,r=nor(cross([0,1,0],l)),u=cross(l,r),b=[1e9,-1e9,1e9,-1e9,1e9,-1e9];for(const p of pts){const q=[dot(r,p),dot(u,p),-dot(l,p)];q.forEach((v,i)=>{b[i*2]=min(b[i*2],v);b[i*2+1]=max(b[i*2+1],v)})}
  const w=b[1]-b[0]+.6,h=b[3]-b[2]+.6,d=b[5]-b[4]+4,cx=(b[0]+b[1])/2,cy=(b[2]+b[3])/2,cz=(b[4]+b[5])/2,m=[];for(let i=0;i<3;i++)m.push(r[i]*2/w,u[i]*2/h,-l[i]*2/d,0);m.push(-cx*2/w,-cy*2/h,-cz*2/d,1);G.sv=new Float32Array(m);G.sr=[.010/w,.010/h]}
function targets(){
  for(const k in fb){const f=fb[k];f.t&&gl.deleteTexture(f.t);f.f&&gl.deleteFramebuffer(f.f);for(const r of f.r||[])gl.deleteRenderbuffer(r)}fb={};
  const w=gl.canvas.width,h=gl.canvas.height,fm=hdr?gl.RGBA16F:gl.RGBA8,tex=(w,h)=>{const t=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,fm,w,h);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}};
  fb.main=tex(w,h);const s=min(samples,gl.getParameter(gl.MAX_SAMPLES)),c=gl.createRenderbuffer(),d=gl.createRenderbuffer(),f=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,fm,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);
  fb.ms={f,r:[c,d],w,h};if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){if(hdr){hdr=false;return targets()}if(samples){samples=0;return targets()}}
  for(let i=0;i<5;i++)fb['b'+i]=tex(max(2,w>>(i+1)),max(2,h>>(i+1)));gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
function size(w,h,s){W=w;H=h;const c=gl.canvas,a=max(2,Math.round(w*s)),b=max(2,Math.round(h*s));if(c.width!==a||c.height!==b||!fb.main){c.width=a;c.height=b;targets()}}
/* blades of grass in front of the camera, set out once per kick */
function plant(spot,cam,yaw,spread){if(!cam){const N=quality>1?30000:quality?14000:0,a=new Float32Array(N*4);for(let i=0;i<N;i++){const r=.05+Math.pow(random(),1.1)*8,t=random()*6.283;a.set([spot.x+cos(t)*r,spot.z+sin(t)*r,random(),random()],i*4)}bladeN=N;gl.bindBuffer(gl.ARRAY_BUFFER,G.bladeB);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);return}const N=quality>1?30000:quality?14000:0,a=new Float32Array(N*4),s=sin(yaw),c=cos(yaw);let k=0;for(let i=0;i<N;i++){const d=3.4+Math.pow(random(),1.35)*10.5,x=(random()*2-1)*(spread*d+.25);a[k++]=cam.x+s*d+c*x;a[k++]=cam.z+c*d-s*x;a[k++]=random();a[k++]=random()}bladeN=N;gl.bindBuffer(gl.ARRAY_BUFFER,G.bladeB);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW)}
function tri(){gl.bindVertexArray(G.fullV);gl.drawArrays(gl.TRIANGLES,0,3)}
function draw(s){
  if(!ok)return;const c=s.cam;G.time=s.time%1000;lens(c);let u;
  /* sun's view */
  const pts=[[-4.6,0,-1],[4.6,0,-1],[-4.6,2.9,1],[4.6,2.9,1],[-4.6,0,2],[4.6,0,2],[s.ball.x,0,min(s.ball.z,0)],[s.ball.x,.4,min(s.ball.z,0)],[s.spot.x,0,s.spot.z]];for(const f of s.figs)for(const y of[0,2.6])for(const x of[-.8,.8])pts.push([f.base[0]+x,y,f.base[2]]);sunView(pts);
  gl.bindFramebuffer(gl.FRAMEBUFFER,G.smF);gl.viewport(0,0,G.smS,G.smS);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);
  const lc={e:c.e,r:c.r,vp:G.sv};gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,null);
  gl.useProgram(T.depth.p);gl.uniformMatrix4fv(T.depth.u.uVP,false,G.sv);for(const f of s.figs)figure(f,T.depth,1);
  gl.useProgram(T.ballD.p);gl.uniformMatrix4fv(T.ballD.u.uVP,false,G.sv);gl.uniform4f(T.ballD.u.uBall,s.ball.x,s.ball.y,s.ball.z,.112);gl.uniformMatrix3fv(T.ballD.u.uBM,false,[1,0,0,0,1,0,0,0,1]);gl.bindVertexArray(G.ballV);gl.drawElements(gl.TRIANGLES,G.ballN,gl.UNSIGNED_SHORT,0);
  gl.useProgram(T.statD.p);gl.uniformMatrix4fv(T.statD.u.uVP,false,G.sv);gl.bindVertexArray(G.statV);gl.drawArrays(gl.TRIANGLES,G.goalFrom,G.statN-G.goalFrom);if(s.target){gl.bindVertexArray(G.targV);gl.drawArrays(gl.TRIANGLES,0,G.targN)}
  gl.disable(gl.POLYGON_OFFSET_FILL);
  /* the scene */
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb.ms.f);gl.viewport(0,0,fb.ms.w,fb.ms.h);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
  gl.enable(gl.CULL_FACE);u=common(T.skin,c);gl.uniform1f(u.uDecal,1);gl.uniform1f(u.uFlat,0);for(const f of s.figs)figure(f,T.skin,0);
  {gl.cullFace(gl.FRONT);u=common(T.ink,c);gl.uniform1f(u.uInk,.00115*(700/c.f));gl.uniform3fv(u.uEyeV,c.e);for(const f of s.figs)figure(f,T.ink,2);gl.cullFace(gl.BACK)}gl.disable(gl.CULL_FACE);
  u=common(T.ball,c);gl.uniform4f(u.uBall,s.ball.x,s.ball.y,s.ball.z,.112);const m=s.ball.m;gl.uniformMatrix3fv(u.uBM,false,[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]);gl.uniform4fv(u.uF,G.faces);gl.bindVertexArray(G.ballV);gl.drawElements(gl.TRIANGLES,G.ballN,gl.UNSIGNED_SHORT,0);
  u=common(T.stat,c);unit(1,G.led,u.uL);gl.uniform1f(u.uCheer,s.cheer);gl.bindVertexArray(G.statV);gl.drawArrays(gl.TRIANGLES,0,G.statN);if(s.target){gl.bindVertexArray(G.targV);gl.drawArrays(gl.TRIANGLES,0,G.targN)}
  if(bladeN&&s.blades){u=common(T.blade,c);gl.uniform4f(u.uBall,s.ball.x,s.ball.y,s.ball.z,0);gl.bindVertexArray(G.bladeV);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,5,bladeN)}
  u=common(T.ground,c);unit(2,G.grass,u.uG);const bl=new Float32Array(64);s.blobs.slice(0,16).forEach((b,i)=>bl.set(b,i*4));gl.uniform4fv(u.uBl,bl);gl.bindVertexArray(G.groundV);gl.drawArrays(gl.TRIANGLES,0,6);
  gl.depthFunc(gl.LEQUAL);u=common(T.sky,c);gl.uniform3fv(u.uRay,c.ray);tri();gl.depthFunc(gl.LESS);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  u=common(T.crowd,c);unit(3,G.crowdT,u.uA);gl.uniform1f(u.uCheer,s.cheer);gl.uniform1f(u.uSplit,split);gl.bindVertexArray(G.crowdV);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,G.seatN);
  if(flagN&&G.flagT){                       // every other flag when the phone is struggling
    u=common(T.flag,c);unit(5,G.flagT,u.uA);gl.uniform1f(u.uCheer,s.cheer);gl.bindVertexArray(G.flagV);gl.drawArraysInstanced(gl.TRIANGLES,0,G.flagM,quality?flagN:flagN>>1)}
  gl.depthMask(false);u=common(T.net,c);unit(4,G.net,u.uN);gl.uniform4f(u.uNet,s.net.x,s.net.y,s.net.a,min(1,s.net.e||0));gl.bindVertexArray(G.netV);gl.drawArrays(gl.TRIANGLES,0,G.netN);
  if(s.bits.length){const d=new Float32Array(min(s.bits.length,900)*12);for(let i=0;i<d.length/12;i++)d.set(s.bits[i],i*12);gl.bindBuffer(gl.ARRAY_BUFFER,G.bitB);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW);common(T.bits,c);gl.bindVertexArray(G.bitV);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,d.length/12)}
  gl.disable(gl.BLEND);gl.depthMask(true);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb.ms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb.main.f);gl.blitFramebuffer(0,0,fb.ms.w,fb.ms.h,0,0,fb.ms.w,fb.ms.h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);
  /* bloom, then grade to screen */
  gl.disable(gl.DEPTH_TEST);u=T.down.u;gl.useProgram(T.down.p);let src=fb.main;for(let i=0;i<5;i++){const t=fb['b'+i];gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.viewport(0,0,t.w,t.h);unit(0,src.t,u.uT);gl.uniform2f(u.uPx,.5/src.w*1.6,.5/src.h*1.6);gl.uniform1f(u.uFirst,i?0:1);tri();src=t}
  gl.useProgram(T.up.p);u=T.up.u;gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=4;i>0;i--){const a=fb['b'+i],t=fb['b'+(i-1)];gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.viewport(0,0,t.w,t.h);unit(0,a.t,u.uT);gl.uniform2f(u.uPx,1/a.w,1/a.h);tri()}gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,gl.canvas.width,gl.canvas.height);gl.useProgram(T.post.p);u=T.post.u;unit(0,fb.main.t,u.uT);unit(1,fb.b0.t,u.uB);gl.uniform1f(u.uTime,G.time);gl.uniform1f(u.uPunch,s.punch||0);gl.uniform2f(u.uPx,1/fb.main.w,1/fb.main.h);tri();
  if(wx[1]||wx[2]){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);u=common(T.fall,c);gl.uniform2f(u.uRes,gl.canvas.width,gl.canvas.height);tri();gl.disable(gl.BLEND)}
}
/* ---------- start ---------- */
function build(looks,poseOf){
  T={};G={};fb={};G.an=gl.getExtension('EXT_texture_filter_anisotropic');hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));gl.getExtension('OES_texture_float_linear');
  SH.ballD=[SH.ball[0],`void main(){}`];SH.statD=[SH.stat[0],`void main(){}`];for(const n in SH)T[n]=program(n);
  G.full=buf(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]));G.fullV=vao([[G.full,0,2]]);G.q01=buf(gl.ARRAY_BUFFER,new Float32Array([-1,0,1,0,-1,1,1,1]));G.q11=buf(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]));
  G.groundV=vao([[buf(gl.ARRAY_BUFFER,new Float32Array([-60,-80,60,-80,60,30,-60,-80,60,30,-60,30])),0,2]]);
  const bv=buf(gl.ARRAY_BUFFER,new Float32Array([-1,0,1,0,-1,.55,1,.55,0,1]));G.bladeB=buf(gl.ARRAY_BUFFER,new Float32Array(4),gl.DYNAMIC_DRAW);G.bladeV=vao([[bv,0,2],[G.bladeB,1,4,0,0,16,0,1]]);
  G.bitB=buf(gl.ARRAY_BUFFER,new Float32Array(12),gl.DYNAMIC_DRAW);G.bitV=vao([[G.q11,0,2],[G.bitB,1,4,0,0,48,0,1],[G.bitB,2,4,0,0,48,16,1],[G.bitB,3,4,0,0,48,32,1]]);
  G.grass=grassTex();G.noise=noiseTex();G.net=netTex();G.led=ledTex();stadium();G.goalFrom=0;for(let i=G.stat.length-13;i>=0;i-=13)if(G.stat[i+12]!==1){G.goalFrom=i/13+1;break}G.stat=null;netMesh();ballMesh();loadParts();
  G.smS=2048;G.smT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,G.smT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,G.smS,G.smS);for(const[a,b]of[[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
  G.smF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,G.smF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,G.smT,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.clear(gl.DEPTH_BUFFER_BIT);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  G.sv=new Float32Array(16);G.sr=[0,0];for(const l of M.looks)l.tex=null;base=looks;crowdNow='';split=flagN=0;crowdAtlas(looks,poseOf);
}
function init(cv,looks,poseOf,again){
  gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:'high-performance'});if(!gl)return false;
  try{build(looks,poseOf);ok=true}catch(e){console.warn('Stage failed:',e.message);return false}
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false});cv.addEventListener('webglcontextrestored',()=>{try{build(looks,poseOf);ok=true;again()}catch(e){console.warn(e.message)}});return true;
}
return{fans,/* sky: time 'day' 'sunset' 'night', fall '' 'rain' 'snow' */sky(time,fall){night=time==='night'?1:0;wx=[time==='sunset'?1:0,fall==='rain'?1:0,fall==='snow'?1:0]},get wx(){return wx},set night(v){night=v},get night(){return night},init,size,draw,look,plant,moveTarget,SUN,repaint(){if(!ok)return;for(const l of M.looks){l.tex&&gl.deleteTexture(l.tex);l.tex=null}gl.deleteTexture(G.led);G.led=ledTex()},
  set quality(q){quality=q;samples=q>1?4:q?2:0;fb.main&&targets()},get quality(){return quality},get ok(){return ok}};
})();
