/* Curve kick players: poses a 17-bone skeleton and prepares the sculpted meshes, kits and faces for stage.js.
   Pose space: x to the screen's right, y up, z towards the camera, metres, origin between the feet. */
self.Players3D=(()=>{
const {min,max,hypot,sin,cos,PI}=Math,clamp=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],sub=(a,b)=>add(a,b,-1),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nor=a=>{const l=hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]},
  perp=(a,d)=>nor(add(a,d,-dot(a,d)));

/* ---------- skeleton ---------- */
/* bone: joint in the rest pose, main axis, second axis. Side bones are given for +x. */
const MID=[[[0,.95,0]],[[0,1.05,0]],[[0,1.22,0]],[[0,1.50,-.01]],[[0,1.58,-.005]]];
const ARM=[[.19,1.46,0],[.475,1.458,0],[.738,1.458,0]],LEG=[[.098,.93,0],[.105,.50,0],[.101,.082,-.012]];
const UA=.285,FA=.263,TH=.43,SH=.418;
const REST=[];                                  // [joint, axis a, axis b]
for(const[j]of MID)REST.push([j,[0,1,0],[0,0,1]]);
for(const s of[1,-1]){const m=v=>[v[0]*s,v[1],v[2]];REST.push([m(ARM[0]),[s,0,0],[0,0,-1]],[m(ARM[1]),[s,0,0],[0,0,-1]],[m(ARM[2]),[s,0,0],[0,1,0]])}
for(const s of[1,-1]){const m=v=>[v[0]*s,v[1],v[2]];REST.push([m(LEG[0]),[0,-1,0],[0,0,1]],[m(LEG[1]),[0,-1,0],[0,0,1]],[m(LEG[2]),[0,0,1],[0,1,0]])}
const N=REST.length;                            // 0-4 pelvis spine chest neck head, 5-7 right arm on screen, 8-10 left arm, 11-13 right leg, 14-16 left leg
const basis=(a,b)=>{a=nor(a);b=perp(b,a);return[a,b,cross(a,b)]};
const RB=REST.map(r=>basis(r[1],r[2]));
const quat=(m)=>{const[a,b,c,d,e,f,g,h,i]=m,t=a+e+i;let q;
  if(t>0){const s=Math.sqrt(t+1)*2;q=[(h-f)/s,(c-g)/s,(d-b)/s,s/4]}
  else if(a>e&&a>i){const s=Math.sqrt(1+a-e-i)*2;q=[s/4,(b+d)/s,(c+g)/s,(h-f)/s]}
  else if(e>i){const s=Math.sqrt(1+e-a-i)*2;q=[(b+d)/s,s/4,(f+h)/s,(c-g)/s]}
  else{const s=Math.sqrt(1+i-a-e)*2;q=[(c+g)/s,(f+h)/s,s/4,(d-b)/s]}return q};
function setBone(o,i,J,a,b){                    // dual quaternion taking the rest bone to the posed one
  const P=basis(a,b),R=RB[i],m=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)m.push(P[0][r]*R[0][c]+P[1][r]*R[1][c]+P[2][r]*R[2][c]);
  const j=REST[i][0],q=quat(m),t=[0,1,2].map(r=>J[r]-(m[r*3]*j[0]+m[r*3+1]*j[1]+m[r*3+2]*j[2])),[x,y,z,w]=q;
  o.r.set(q,i*4);o.d.set([.5*(t[0]*w+t[1]*z-t[2]*y),.5*(-t[0]*z+t[1]*w+t[2]*x),.5*(t[0]*y-t[1]*x+t[2]*w),-.5*(t[0]*x+t[1]*y+t[2]*z)],i*4);
  return p=>[0,1,2].map(r=>t[r]+m[r*3]*p[0]+m[r*3+1]*p[1]+m[r*3+2]*p[2]);
}
function reach(S,T,pole,l1,l2){                 // two-bone reach: returns middle joint and end
  let n=sub(T,S),D=hypot(...n);n=nor(n);const d=clamp(D,Math.abs(l1-l2)+.02,(l1+l2)*.9985),a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(max(0,l1*l1-a*a)),k=perp(pole,n);
  return[add(add(S,n,a),k,h),add(S,n,d),k];
}
/* pose: p pelvis, pu/pf its up and front, cu/cf chest, hu/hf head, w wrists, e elbow poles, d finger direction, b back of hand, a ankles, k knee poles, f toes. Index 1 is the screen's right. */
function solve(P,o){
  const q=REST[0][0],pel=setBone(o,0,P.p,P.pu,P.pf),m=(a,b,t)=>nor(add(a.map(x=>x*(1-t)),b,t));
  const sp=setBone(o,1,pel(REST[1][0]),m(P.pu,P.cu,.5),m(P.pf,P.cf,.5)),ch=setBone(o,2,sp(REST[2][0]),P.cu,P.cf);
  const nk=setBone(o,3,ch(REST[3][0]),m(P.cu,P.hu,.5),m(P.cf,P.hf,.5)),hd=setBone(o,4,nk(REST[4][0]),P.hu,P.hf);
  const caps=[];
  [1,0].forEach((s,i)=>{const sg=s?1:-1;let S=ch([ARM[0][0]*sg,ARM[0][1],0]);const up=ss(-.1,.9,dot(nor(sub(P.w[s],S)),nor(P.cu)));S=add(S,P.cu,up*.045);
    const[E,W,k]=reach(S,P.w[s],P.e[s],UA,FA);setBone(o,5+i*3,S,sub(E,S),k);setBone(o,6+i*3,E,sub(W,E),k);setBone(o,7+i*3,W,P.d[s],P.b[s]);
    caps.push([S,E,.052],[E,add(W,nor(P.d[s]),.09),.04])});
  [1,0].forEach((s,i)=>{const sg=s?1:-1,H=pel([LEG[0][0]*sg,LEG[0][1],0]),[K,A,k]=reach(H,P.a[s],P.k[s],TH,SH);
    setBone(o,11+i*3,H,sub(K,H),k);setBone(o,12+i*3,K,sub(A,K),k);setBone(o,13+i*3,A,P.f[s],nor(sub(K,A)));caps.push([H,K,.085])});
  const h=hd([0,1.70,0]);caps.push([hd([0,1.66,0]),h,.105]);
  caps.forEach((c,i)=>{o.ca.set([...c[0],c[2]],i*4);o.cb.set([...c[1],0],i*4)});
}
const mixPose=(a,b,t)=>{const f=(x,y)=>x.map((v,i)=>Array.isArray(v)?f(v,y[i]):v+(y[i]-v)*t),o={};for(const k in a)o[k]=f(a[k],b[k]);return o};

/* ---------- meshes ---------- */
const MAT={skin:0,shirt:1,shorts:2,sock:3,boot:4,hair:5,eye:6,glove:7,trim:8};
const MATOF={leg:0,arm:0,hand:0,head:0,jersey:1,sleeve:1,shorts:2,sock:3,boot:4,fade:5,afro:5,quiff:5,curl:5,buzz:5,beard:5,eyes:6,glove:7,collar:8,band:8};
const LIMB={leg:1,sock:1,boot:1,arm:1,hand:1,glove:1,sleeve:1};
function weights(n,x,y,z){                      // up to four [bone, weight] pairs from the rest position
  const s=x>=0?0:3,X=Math.abs(x),w=[];
  if(n==='arm'||n==='hand'||n==='glove'||n==='sleeve'||n==='jersey'){
    const t=n==='jersey'?ss(.115,.275,X)*ss(1.24,1.42,y):1;
    if(t<1){const u=1-t,a=ss(.96,1.10,y),b=ss(1.12,1.28,y);w.push([0,u*(1-a)],[1,u*a*(1-b)],[2,u*a*b])}
    if(t>0){const e=ss(.43,.52,X),h=ss(.712,.762,X);w.push([5+s,t*(1-e)]);if(e)w.push([6+s,t*e*(1-h)],[7+s,t*e*h])}
  }else if(n==='shorts'){const t=ss(1.0,.80,y),r=ss(-.03,.03,x);w.push([0,1-t],[11,t*r],[14,t*(1-r)])}
  else if(n==='leg'||n==='sock'||n==='boot'){const t=ss(1.0,.80,y),k=ss(.555,.45,y),f=n==='boot'?1:ss(.125,.075,y);w.push([0,1-t],[11+s,t*(1-k)],[12+s,t*k*(1-f)],[13+s,t*k*f])}
  else if(n==='collar')w.push([2,1]);
  else{const a=ss(1.46,1.53,y),b=ss(1.555,1.615,y);w.push([2,1-a],[3,a*(1-b)],[4,a*b])}
  const r=w.filter(v=>v[1]>.003).sort((a,b)=>b[1]-a[1]).slice(0,4),q=r.reduce((a,v)=>a+v[1],0);while(r.length<4)r.push([0,0]);return r.map(v=>[v[0],v[1]/q]);
}
/* decal atlas: body front at left, face and shorts at right */
const uvOf=(n,x,y)=>{const f=(a,b)=>[a/1024,b/1024];
  if(n==='shorts')return f(520+(x+.27)*930,1020-(y-.56)*580);
  if(n==='head'||n==='eyes')return y>1.5?f(520+(x+.15)*1660,8+(1.91-y)*1720):f(515,745);
  if(MATOF[n]===1||n==='sock')return f((x+.6)*426,700-y*426);
  return f(515,745)};

/* interleaved vertex data for one part; side -1 is the mirrored limb. 32 bytes: pos f32x3, normal i8x3 + occlusion, bones u8x4, weights u8x4, decal uv f32x2 */
let data;
function part(n,side){
  if(!data){const s=atob(self.PLAYER_DATA),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);data=u.buffer}
  const[o,nv,ni]=self.PLAYER_PARTS[n],pos=new Int16Array(data,o,nv*3),nm=new Int8Array(data,o+nv*6,nv*3),ao=new Uint8Array(data,o+nv*9,nv),io=o+nv*10+(-(nv*10)&3);
  const S=32,b=new ArrayBuffer(nv*S),f=new Float32Array(b),i8=new Int8Array(b),u8=new Uint8Array(b);
  for(let i=0;i<nv;i++){const x=pos[i*3]/16000*side,y=pos[i*3+1]/16000,z=pos[i*3+2]/16000;f.set([x,y,z],i*8);i8[i*S+12]=nm[i*3]*side;i8[i*S+13]=nm[i*3+1];i8[i*S+14]=nm[i*3+2];i8[i*S+15]=ao[i]>>1;
    let left=255;weights(n,side<0?x-1e-6:x,y,z).forEach((v,k)=>{u8[i*S+16+k]=v[0];const q=k===3?left:min(left,Math.round(v[1]*255));u8[i*S+20+k]=q;left-=q});f.set(uvOf(n,x,y),i*8+6)}
  const ix=new Uint16Array(data,io,ni).slice();if(side<0)for(let i=0;i<ni;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}
  return{verts:b,index:ix};
}
/* ---------- kits and faces, painted flat and projected from the front ---------- */
const lin=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2)),looks=[];
function paint(L){
  const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),F='"Barlow Condensed","Arial Narrow",sans-serif';
  const bx=x=>(x+.6)*426,by=y=>700-y*426,sx=x=>520+(x+.27)*930,sy=y=>1020-(y-.56)*580,fx=x=>520+(x+.15)*1660,fy=y=>8+(1.91-y)*1720;
  const poly=(p,col)=>{g.fillStyle=col;g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.fill()};
  g.save();g.beginPath();g.rect(0,0,511,700);g.clip();
  if(L.gk){for(const[y,h,col]of[[1.325,.062,L.trim],[1.268,.020,L.trim]])poly([[-.185,y+.075],[0,y-.03],[.185,y+.075],[.185,y+.075+h],[0,y-.03+h],[-.185,y+.075+h]].map(p=>[bx(p[0]),by(p[1])]),col);
    g.fillStyle=L.trim;for(const s of[-1,1])g.fillRect(bx(s*.52)-9,by(1.6),18,110);g.fillRect(0,by(.90),511,14)}
  else{art(L,g,bx,by);
    g.fillStyle=L.trim;g.fillRect(0,by(1.6),bx(-.383),110);g.fillRect(bx(.383),by(1.6),200,110);g.fillRect(0,by(.892),511,14);
    for(const s of[-1,1])for(const q of[0,.021])poly([[s*.15,1.491-q],[s*.385,1.491-q],[s*.385,1.482-q],[s*.15,1.482-q]].map(p=>[bx(p[0]),by(p[1])]),L.trim)}
  g.fillStyle=L.num;g.font=`700 ${L.gk?70:88}px ${F}`;g.textAlign='center';g.textBaseline='middle';g.fillText(L.no,bx(0),by(L.gk?1.17:1.215));
  g.fillStyle='#ffd633';g.beginPath();const X=bx(.078),Y=by(L.gk?1.41:1.385);g.moveTo(X-9,Y-10);g.lineTo(X+9,Y-10);g.lineTo(X+9,Y+3);g.quadraticCurveTo(X+7,Y+10,X,Y+13);g.quadraticCurveTo(X-7,Y+10,X-9,Y+3);g.fill();g.fillStyle='#2c1436';g.fillRect(X-1.5,Y-8,3,17);
  g.fillStyle=L.trim;g.fillRect(bx(-.105),by(1.392),26,4);g.fillRect(bx(-.105),by(1.377),18,4);
  g.fillStyle=L.band;for(const y of[.437,.408])g.fillRect(0,by(y)-5,511,y>.42?9:5);
  g.restore();
  /* the back of the shirt, in the free corner under the front: team name and a big number */
  g.save();g.translate(0,702);g.beginPath();g.rect(0,14,505,308);g.clip();
  if(!L.gk){art(L,g,bx,by);g.fillStyle=L.trim;g.fillRect(0,by(1.6),bx(-.383),110);g.fillRect(bx(.383),by(1.6),200,110);g.fillRect(0,by(.892),511,14);
    for(const s of[-1,1])for(const q of[0,.021])poly([[s*.15,1.491-q],[s*.385,1.491-q],[s*.385,1.482-q],[s*.15,1.482-q]].map(p=>[bx(p[0]),by(p[1])]),L.trim)}
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#'+L.shirt.slice(1);g.fillStyle=L.num;if(L.team){g.font=`700 30px ${F}`;g.lineWidth=8;g.strokeText(L.team,bx(0),by(1.405));g.fillText(L.team,bx(0),by(1.405))}
  g.font=`700 104px ${F}`;g.lineWidth=10;g.strokeText(L.no,bx(0),by(1.225));g.fillText(L.no,bx(0),by(1.225));g.restore();g.textAlign='center';g.textBaseline='middle';
  /* shorts */
  g.fillStyle=L.side;for(const s of[-1,1])poly([[s*.128,1.05],[s*.27,1.05],[s*.27,.56],[s*.198,.56]].map(p=>[sx(p[0]),sy(p[1])]),L.side);
  g.fillStyle=L.side;g.font=`700 44px ${F}`;g.fillText(L.no,sx(.115),sy(.70));g.fillStyle='#0003';g.fillRect(sx(0)-2,sy(1.0),4,120);
  /* an anime face: big eyes with a heavy lash line, thin brows, a small mouth. Coordinates are before the head is scaled up 1.3 about y 1.565 */
  const hx=x=>fx(x*1.30),hy=y=>fy(1.565+(y-1.565)*1.30);g.save();g.beginPath();g.rect(516,0,508,700);g.clip();
  if(L.stub){g.fillStyle=L.brow+'2c';g.beginPath();g.moveTo(hx(-.07),hy(1.655));g.quadraticCurveTo(hx(0),hy(1.632),hx(.07),hy(1.655));g.lineTo(hx(.07),hy(1.585));g.lineTo(hx(-.07),hy(1.585));g.fill()}
  for(const s of[-1,1]){const X=u=>hx(s*(.0335+u)),Y=v=>hy(1.6905+v),eye=()=>{g.beginPath();g.moveTo(X(-.0165),Y(.004));g.quadraticCurveTo(X(-.010),Y(.0195),X(.004),Y(.0190));g.quadraticCurveTo(X(.0175),Y(.0170),X(.0195),Y(.0030));g.quadraticCurveTo(X(.0165),Y(-.0165),X(.002),Y(-.0175));g.quadraticCurveTo(X(-.0140),Y(-.0165),X(-.0165),Y(.004))};
    g.save();eye();g.fillStyle='#ffffff';g.fill();g.clip();const q=g.createLinearGradient(0,Y(.016),0,Y(-.016));q.addColorStop(0,'#12090f');q.addColorStop(.45,L.iris);q.addColorStop(1,L.iris2||L.iris);g.fillStyle=q;g.beginPath();g.ellipse(X(-.0005),Y(.0005),23,34,0,0,7);g.fill();g.fillStyle='#0a0508';g.beginPath();g.ellipse(X(-.0005),Y(.0025),10,16,0,0,7);g.fill();
    g.fillStyle='#fff';g.beginPath();g.ellipse(X(-.0005)-8,Y(.0085),8,9,0,0,7);g.fill();g.beginPath();g.ellipse(X(-.0005)+9,Y(-.0075),4.5,5,0,0,7);g.fill();g.fillStyle='#2a183066';g.fillRect(X(0)-60,Y(.0200),120,9);g.restore();
    g.strokeStyle='#1a0d14';g.lineCap='round';g.lineWidth=9;g.beginPath();g.moveTo(X(-.0170),Y(.0055));g.quadraticCurveTo(X(-.010),Y(.0205),X(.005),Y(.0200));g.quadraticCurveTo(X(.0185),Y(.0175),X(.0225),Y(.0040));g.stroke();g.lineWidth=3;g.beginPath();g.moveTo(X(-.006),Y(-.0178));g.lineTo(X(.0110),Y(-.0170));g.stroke();
    g.strokeStyle=L.brow;g.lineWidth=9;g.beginPath();g.moveTo(X(-.0190),Y(.0250));g.quadraticCurveTo(X(.004),Y(.0350),X(.0225),Y(.0300));g.stroke()}
  g.strokeStyle='#5a2320';g.lineWidth=5;g.beginPath();g.moveTo(hx(-.0140),hy(1.6335));g.quadraticCurveTo(hx(0),hy(1.6300),hx(.0140),hy(1.6335));g.stroke();
  g.restore();
  return c;
}
function art(L,g,bx,by){g.fillStyle=L.tone;
  if(L.art==='hoop')for(let i=0;i<9;i++){g.beginPath();for(let x=0;x<=511;x+=16){const y=by(1.50-i*.074)+4*Math.sin(x*.05+i*1.7);x?g.lineTo(x,y):g.moveTo(x,y)}for(let x=511;x>=0;x-=16)g.lineTo(x,by(1.50-i*.074)+4*Math.sin(x*.05+i*1.7)+13);g.fill()}
  else if(L.art==='bar')for(let i=-3;i<=3;i++)g.fillRect(bx(i*.150)-16,by(1.62),32,310);
  else if(L.art==='band')L.bands.forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,by(1.075-i*.032),511,14)});
  else if(L.art==='shard')for(const[x,y,a,b]of[[-.20,1.44,.13,.10],[-.06,1.36,.10,-.12],[.09,1.47,.12,.09],[.20,1.33,-.11,.10],[-.17,1.22,.11,-.11],[.03,1.16,.13,.10],[.18,1.12,-.10,-.09],[-.09,1.03,.12,.09],[.10,1.00,.10,-.08]]){g.beginPath();g.moveTo(bx(x),by(y));g.lineTo(bx(x+a),by(y-.03));g.lineTo(bx(x+a*.35),by(y-abs_(b)-.02));g.fill()}
  else for(let i=-3;i<=3;i++)g.fillRect(bx(i*.072)-6,by(1.62),12,310)}
const abs_=Math.abs;
/* look: colours, number, and the head pieces to draw */
function look(o){o.col={};for(const k of['skin','shirt','shorts','sock','boot','sole','hair','glove','glove2','trim'])o.col[k]=lin(o[k]||'#ffffff');
  o.list=['jersey','shorts','collar','head',...o.head,'leg','sock','boot',...(o.gk?['sleeve','glove']:['arm','hand'])];looks.push(o);return o}
function bones(){return{r:new Float32Array(N*4),d:new Float32Array(N*4),ca:new Float32Array(28),cb:new Float32Array(28)}}

return{look,looks,bones,solve,mixPose,part,paint,MATOF,LIMB,BONES:N};
})();
