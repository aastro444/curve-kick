/* Curve kick sound: an original handheld-console style tune, written as notes and synthesised sample by sample, plus the match commentator. */
self.Tune=(()=>{
const RATE=32768,BPM=152,S16=60/BPM/4,{sin,PI,min,max,floor,abs,exp}=Math;
const hz=n=>{const m=/([a-g])(#?)(\d)/.exec(n);return 440*2**(({c:0,d:2,e:4,f:5,g:7,a:9,b:11}[m[1]]+(m[2]?1:0)+(m[3]-4)*12-9)/12)};
/* one string per bar, note:length in sixteenths */
const LEAD=`e5:4 g5:2 e5:2 c5:4 d5:2 e5:2|d5:6 b4:2 g4:4 a4:2 b4:2|c5:4 e5:2 c5:2 a4:4 b4:2 c5:2|b4:6 g4:2 e4:4 g4:2 a4:2|a4:4 c5:2 f5:2 e5:4 d5:2 c5:2|e5:4 g5:2 e5:2 c5:4 e5:4|f5:3 e5:3 d5:2 f5:4 a5:4|g5:6 f5:2 d5:4 b4:4|
c5:2 c5:2 a4:2 c5:4 f5:2 e5:2 d5:2|d5:2 d5:2 b4:2 d5:4 g5:2 f5:2 e5:2|e5:6 c5:2 a4:4 e5:4|a5:4 g5:2 e5:6 r:4|f5:2 f5:2 e5:2 f5:4 a5:2 g5:2 f5:2|g5:2 g5:2 f5:2 g5:4 b5:2 a5:2 g5:2|g#5:8 b5:4 g#5:4|e5:2 g#5:2 b5:2 d6:2 e6:4 r:4|
c6:3 a5:3 f5:2 a5:4 c6:4|b5:3 g5:3 d5:2 g5:4 b5:4|g5:3 b5:3 e5:2 g5:4 b5:4|c6:6 b5:2 a5:4 e5:4|a5:3 g5:3 a5:2 c6:4 a5:4|d6:3 c6:3 b5:2 g5:4 b5:4|c6:6 g5:2 e5:4 g5:4|c6:2 r:2 c6:2 r:2 d6:2 r:2 b5:2 g5:2`.replace(/\n/g,'').split('|');
const CH={C:'c3 e4 g4 c5',G:'g2 d4 g4 b4',Am:'a2 e4 a4 c5',Em:'e2 e4 g4 b4',F:'f2 f4 a4 c5',Dm:'d3 f4 a4 d5',E:'e2 e4 g#4 b4'};
const PROG='C G Am Em F C Dm G F G Am Am F G E E F G Em Am F G C G'.split(' ');
function compose(){
  const bars=LEAD.length,N=floor(bars*16*S16*RATE),L=new Float32Array(N),R=new Float32Array(N);
  const put=(t,len,rel,pl,pr,f)=>{const a=floor(t*RATE),n=floor((len+rel)*RATE);for(let i=0;i<n;i++){const v=f(i/RATE,i),j=(a+i)%N;L[j]+=v*pl;R[j]+=v*pr}};
  const env=(t,len,rel,a,d,s)=>{let v=t<a?t/a:s+(1-s)*exp(-(t-a)/d);if(t>len)v*=max(0,1-(t-len)/rel);return floor(v*15+.5)/15};          // sixteen volume steps, like the hardware
  const blep=(p,d)=>p<d?(p/=d,p+p-p*p-1):p>1-d?(p=(p-1)/d,p*p+p+p+1):0;
  const pulse=(f,duty,vib=0)=>{let p=0;return t=>{const d=f*(1+(vib&&t>.16?vib*sin(2*PI*5.8*(t-.16))*min(1,(t-.16)*5):0))/RATE;p+=d;if(p>=1)p-=1;const q=(p+1-duty)%1;return(p<duty?1:-1)+blep(p,d)-blep(q,d)+(1-2*duty)}};
  const saw=(f,det=1)=>{let p=.3;const d=f*det/RATE;return()=>{p+=d;if(p>=1)p-=1;return 2*p-1-blep(p,d)}};
  let seed=0x7fff;const noise=k=>{let h=0,c=0;return()=>{if(--c<=0){c=k;const b=(seed^(seed>>1))&1;seed=(seed>>1)|(b<<14);h=seed&1?1:-1}return h}};             // shift-register noise
  const kick=(t,v=1)=>put(t,.16,.02,.36*v,.36*v,x=>sin(2*PI*(46*x+7.2*(1-exp(-x*34))))*exp(-x*15));
  const snare=(t,v=1)=>{const n=noise(2),w=noise(5);put(t,.15,.03,.21*v,.21*v,x=>(n()*.6+w()*.35)*exp(-x*19)+sin(2*PI*195*x)*exp(-x*30)*.9)};
  const hat=(t,v=1,o)=>{const n=noise(1);let z=0;put(t,o?.12:.035,.02,.075*v,.12*v,x=>{const s=n(),y=s-z;z=s;return y*exp(-x*(o?16:62))})};
  const crash=t=>{const n=noise(1),m=noise(3);put(t,.9,.2,.09,.07,x=>(n()*.7+m()*.4)*exp(-x*4.2))};
  LEAD.forEach((bar,b)=>{
    const sec=b<8?0:b<16?1:2,T=b*16*S16,c=CH[PROG[b]].split(' ').map(hz),root=c[0];let s=0;
    for(const tok of bar.trim().split(' ')){const[n,l]=tok.split(':'),len=l*S16;if(n!=='r'){const f=hz(n),duty=sec===1?.5:.25,g=len*.92,o=pulse(f,duty,.007),v=sec===2?.115:.125;
        put(T+s*S16,g,.05,v*1.05,v*.8,x=>o(x)*env(x,g,.05,.004,.22,.62));const e=pulse(f,.125,.007);put(T+(s+3)*S16,g*.8,.05,.018,.052,x=>e(x)*env(x,g*.8,.05,.01,.2,.5));
        if(sec===2){const a=saw(f,1.004),q=saw(f/2,.997);let z=0;put(T+s*S16,g,.06,.055,.09,x=>{z+=(a()+q()*.8-z)*.34;return z*env(x,g,.06,.012,.4,.75)})}}s+=+l}
    /* running broken chords on the second pulse voice */
    const P=[1,2,3,2,1,3,2,3,1,2,3,2,3,2,1,2];for(let i=0;i<16;i++){const o=pulse(c[P[i]]*(sec===2?2:1),.125);put(T+i*S16,S16*.7,.03,.022,.05,x=>o(x)*env(x,S16*.7,.03,.002,.07,.2))}
    /* bass: root, octave and a push into the next bar */
    const nx=hz(CH[PROG[(b+1)%bars]].split(' ')[0]),B=[[0,3,1],[3,3,1],[6,2,2],[8,3,1],[11,3,1.5],[14,2,0]];for(const[st,l,m]of B){const f=m?root*(m===2?2:m===1.5?1.5:1):nx*(nx>root?.9439:1.0595),len=l*S16*.85,o=saw(f),q=pulse(f,.5);let z=0;put(T+st*S16,len,.03,.135,.135,x=>{z+=((o()*.7+q(x)*.45)-z)*(.07+.42*exp(-x*22));return z*env(x,len,.03,.002,.25,.6)})}
    /* strings from the second section on */
    if(sec)for(const k of[1,2,3]){const len=16*S16*.97,a=saw(c[k],1.005),q=saw(c[k],.995);let z=0;put(T,len,.12,k===2?.026:.042,k===2?.045:.026,x=>{z+=(a()+q()-z)*.16;return z*env(x,len,.12,.09,2,.85)})}
    const fill=b%8===7;for(let i=0;i<16;i+=2){hat(T+i*S16,i%4?1:.7,i===14&&!fill);if(sec===2&&i%4===2)hat(T+(i+1)*S16,.5)}
    for(const k of sec===2?[0,4,8,12]:[0,6,8])kick(T+k*S16,k?.85:1);if(b%2&&!fill)kick(T+11*S16,.6);snare(T+4*S16);if(!fill)snare(T+12*S16);else for(const[k,v]of[[10,.5],[12,.8],[13,.55],[14,.85],[15,1]])snare(T+k*S16,v);if(b%8===0)crash(T);
  });
  /* the short built-in reverb, a warm ceiling, then eight bits */
  const d1=floor(.047*RATE),d2=floor(.071*RATE);for(let pass=0;pass<2;pass++)for(let i=0;i<N;i++){const a=(i+N-d1)%N,b=(i+N-d2)%N;if(pass){L[i]+=R[b]*.10;R[i]+=L[a]*.10}}
  let pk=0;for(let i=0;i<N;i++)pk=max(pk,abs(L[i]),abs(R[i]));let zl=0,zr=0;for(let i=0;i<N;i++){const f=v=>{v=Math.tanh(v/pk*1.7)/Math.tanh(1.7);return Math.round(v*110)/127};L[i]=f(L[i]);R[i]=f(R[i])}
  for(let k=0;k<2;k++)for(let i=0;i<N;i++){zl+=(L[i]-zl)*.86;zr+=(R[i]-zr)*.86;if(k){L[i]=zl;R[i]=zr}}
  return{L,R,rate:RATE,seconds:N/RATE};
}
/* composing takes about a second, so it happens in a worker when the page allows one */
function ready(){return new Promise(ok=>{const here=()=>setTimeout(()=>ok(compose()),60);try{const w=new Worker('sound.js');w.onmessage=e=>{ok(e.data);w.terminate()};w.onerror=here;w.postMessage(1)}catch{here()}})}
if(typeof document==='undefined'&&typeof importScripts==='function')self.onmessage=()=>{const b=compose();self.postMessage(b,[b.L.buffer,b.R.buffer])};
return{compose,ready};
})();

/* The commentator. Speaks with the device's own Japanese voice where there is one; otherwise he chirps like an old text box. The caption shows either way. */
self.Booth=(()=>{
/* caption and English, in the same order as the recorded takes (goal-0, goal-1 ...) */
const LINES={
 start:[['さあ行くぞ！キックオフだ！','Here we go! Kickoff!'],['熱い戦いの始まりだー！','The battle begins!']],
 pen:[['来たー！ペナルティだ！','Here it is! A penalty!']],
 last:[['もう後がない！決めろー！','No more chances! Score it!']],
 wait:[['さあ、どこを狙うんだ！','So, where will he aim?']],
 shot:[['打ったー！','He shoots!'],['行けー！','Go on!']],
 curl:[['曲げてきたー！','He bends it!']],
 hard:[['強烈だー！','What power!']],
 goal:[['ゴーーール！決まったー！','GOOOAL! It is in!'],['入ったー！ゴールゴール！','It is in! Goal! Goal!'],['うおー！決めたー！','Whoa! He scores! Amazing!']],
 bend:[['曲がって！入ったー！','It bends, it bends, it is in!'],['なんだこのカーブは！','What a curve! Goal!']],
 bull:[['ど真ん中！完璧だー！','Bullseye! Perfect!']],
 under:[['壁の下！抜けたー！','Under the wall! It is through!']],
 inoff:[['ポストからのゴーール！','Off the post, and in!']],
 three:[['三連続！止まらなーい！','Three in a row! Unstoppable!']],
 six:[['六連続！信じられない！','Six straight! Unbelievable!']],
 Saved:[['止めたー！すごいぞー！','Saved! Amazing!'],['うわー！スーパーセーブ！','Wow! Super save!']],
 Blocked:[['ああー！壁だー！','Aah! The wall!'],['壁が止めたー！','The wall stops it!']],
 Post:[['ポスト！惜しいー！','The post! So close!']],
 Over:[['ああー！バーの上だー！','Aah! Over the bar!']],
 Wide:[['外れたー！惜しいー！','Wide! So close!']],
 'Too soft':[['弱い！もっと強くー！','Too soft! Hit it harder!']],
 replay:[['もう一度見てくれー！','Watch that again!']],
 full:[['試合終了！熱かったー！','Full time! What a match!']],
 best:[['試合終了！新記録だー！','Full time! A new record!']]};
/* The announcers, recorded with VOICEVOX. takes: line -> [start, length with echo, length of the speech], in seconds */
const MEN=[['ryusei','Ryusei','VOICEVOX:青山龍星'],['takehiro','Takehiro','VOICEVOX:玄野武宏']],TAKES={"ryusei":{"Blocked-0":[0.0,2.824,2.074],"Blocked-1":[3.124,2.494,1.744],"Over-0":[5.918,3.111,2.361],"Post-0":[9.329,2.969,2.219],"Saved-0":[12.598,3.459,2.709],"Saved-1":[16.358,3.559,2.809],"Too soft-0":[20.216,3.103,2.353],"Wide-0":[23.62,3.23,2.48],"bend-0":[27.15,4.001,3.251],"bend-1":[31.451,4.878,4.128],"best-0":[36.629,4.109,3.359],"bull-0":[41.038,3.6,2.85],"curl-0":[44.938,1.908,1.158],"full-0":[47.146,4.232,3.482],"goal-0":[51.678,4.54,3.79],"goal-1":[56.517,6.484,5.734],"goal-2":[63.301,4.747,3.997],"hard-0":[68.348,1.917,1.167],"inoff-0":[70.564,4.353,3.603],"last-0":[75.217,3.618,2.868],"pen-0":[79.136,3.371,2.621],"replay-0":[82.807,2.693,1.943],"shot-0":[85.8,2.006,1.256],"shot-1":[88.106,1.878,1.128],"six-0":[90.284,5.314,4.564],"start-0":[95.898,3.987,3.237],"start-1":[100.185,3.301,2.551],"three-0":[103.785,3.617,2.867],"under-0":[107.703,2.998,2.248],"wait-0":[111.001,3.124,2.374]},"takehiro":{"Blocked-0":[0.0,2.601,1.851],"Blocked-1":[2.901,2.323,1.573],"Over-0":[5.524,2.823,2.073],"Post-0":[8.648,2.618,1.868],"Saved-0":[11.566,3.229,2.479],"Saved-1":[15.096,3.353,2.603],"Too soft-0":[18.748,2.836,2.086],"Wide-0":[21.885,2.892,2.142],"bend-0":[25.077,3.436,2.686],"bend-1":[28.813,4.605,3.855],"best-0":[33.718,3.711,2.961],"bull-0":[37.728,3.494,2.744],"curl-0":[41.523,1.967,1.217],"full-0":[43.789,3.747,2.997],"goal-0":[47.836,4.375,3.625],"goal-1":[52.511,5.95,5.2],"goal-2":[58.761,4.587,3.837],"hard-0":[63.649,1.831,1.081],"inoff-0":[65.78,4.08,3.33],"last-0":[70.16,3.434,2.684],"pen-0":[73.894,3.141,2.391],"replay-0":[77.335,2.495,1.745],"shot-0":[80.13,1.709,0.959],"shot-1":[82.138,1.747,0.997],"six-0":[84.185,4.806,4.056],"start-0":[89.291,3.711,2.961],"start-1":[93.302,3.118,2.368],"three-0":[96.72,3.317,2.567],"under-0":[100.336,2.872,2.122],"wait-0":[103.508,2.759,2.009]}};
const last={},tape={};let who='ryusei',on=true,box,ja,en,face,timer=0,blip=()=>{},duck=()=>{},play=()=>null,busy=0,typing=0,now_=null;
/* fetch a man's recording once; the page hands over how to decode and play it */
const load=w=>tape[w]||(tape[w]=fetch('voice-'+w+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(d=>({raw:d})).catch(()=>{tape[w]=null;return null}));
const hush=()=>{try{now_?.stop()}catch{}now_=null};
async function speak(id){const w=who,t=TAKES[w][id],c=load(w),k=++speak.n;const rec=await c;if(!rec||!t||k!==speak.n)return;hush();now_=await play(rec,t[0],t[1]);if(k!==speak.n)hush()}speak.n=0;
/* a sixteen by sixteen man with a headset, one character per pixel */
const ART=`....hhhhhh......|...hhhhhhhh.....|..hhhhhhhhhh....|..khhsssshhk....|.kkhsssssshkk...|.kkssssssssskk..|.kksswkssKwskk..|.kksskkssKkskk..|..kssssssssss...|..ksssssssss....|...kssmmmss.....|...kkssssss.....|.....ssss.......|..rrrrwwrrrr....|.rrrrrwbwrrrrr..|.rrrrrrbrrrrrr..`.split('|'),COL={h:'#2b1a12',s:'#f0bf96',k:'#20242e',K:'#20242e',w:'#ffffff',m:'#9b2f2f',r:'#1f4fa8',b:'#c4162b'};
function sprite(open){const g=face.getContext('2d');g.fillStyle='#8fd3f0';g.fillRect(0,0,16,16);ART.forEach((r,y)=>[...r].forEach((c,x)=>{if(COL[c]){g.fillStyle=COL[c];g.fillRect(x,y,1,1)}}));if(open){g.fillStyle='#5a1420';g.fillRect(6,10,3,2)}}
function init(o){box=o.box;ja=o.ja;en=o.en;face=o.face;blip=o.blip;duck=o.duck;play=o.play;sprite(0);load(who)}
function hide(){clearInterval(typing);box.className='';busy=0;duck(0);sprite(0)}
/* rank: a line only interrupts one of lower rank */
function say(key,rank=1){
  const L=LINES[key];if(!L||!on||!box)return;const now=Date.now();if(now<busy&&rank<=(say.rank||0))return;let i=Math.floor(Math.random()*L.length);if(L.length>1&&i===last[key])i=(i+1)%L.length;last[key]=i;
  const[a,b]=L[i],id=key+'-'+i,secs=TAKES[who][id]?.[2]||2;say.rank=rank;clearTimeout(timer);clearInterval(typing);busy=now+secs*1000+150;en.textContent=b;ja.textContent='';box.className='';void box.offsetWidth;box.className=rank===3?'show loud':'show';duck(1);let n=0;const mute=!tape[who];
  typing=setInterval(()=>{n++;ja.textContent=a.slice(0,n);sprite(n%2);if(mute&&!/[、。！？ー]/.test(a[n-1]||''))blip(n);if(n>=a.length){clearInterval(typing);let k=0;typing=setInterval(()=>{sprite(++k%2);if(Date.now()>busy-150){clearInterval(typing);sprite(0)}},110)}},42);
  speak(id);timer=setTimeout(hide,Math.max(1700,busy-now+450));
}
const man=()=>MEN.find(m=>m[0]===who);
function nextVoice(){who=MEN[(MEN.indexOf(man())+1)%MEN.length][0];load(who);busy=0;say('goal',3);return who}
return{init,say,LINES,TAKES,quiet(){speak.n++;hush();if(box){clearTimeout(timer);hide()}},set on(v){on=v;if(!v)this.quiet()},get on(){return on},nextVoice,set want(n){if(MEN.some(m=>m[0]===n)){who=n;load(n)}},label:()=>man()[1],credit:MEN.map(m=>m[2]).join(' / ')};
})();
