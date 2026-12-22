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
 best:[['試合終了！新記録だー！','Full time! A new record!']],
 /* the shootout */
 pk:[['さあ！運命のPK戦だー！','Penalty shootout! Destiny awaits!']],
 match:[['これを決めれば勝利だー！','Score this and it is won!']],
 must:[['止めるしかないぞー！','He has to save this one!']],
 sudden:[['サドンデス突入だー！','Sudden death!']],
 'g-usa':[['アメリカ！決めたー！','USA! He scores!']],
 'g-jpn':[['ニッポン！決めたー！','Japan! He scores!']],
 'w-usa':[['アメリカの！勝利だー！','USA wins it!']],
 'w-jpn':[['ニッポンの！勝利だー！','Japan wins it!']]};
/* The commentators: voices designed and performed with Qwen3-TTS (Apache 2.0). takes: line -> [start, length, length of the speech], in seconds */
const MEN=[['kenji','Kenji'],['goro','Goro'],['taiga','Taiga']],TAKES={"kenji": {"Blocked-0": [0.0, 2.365, 2.365], "Blocked-1": [2.715, 2.021, 2.021], "Over-0": [5.086, 1.981, 1.981], "Post-0": [7.417, 3.477, 3.477], "Saved-0": [11.245, 3.395, 3.395], "Saved-1": [14.989, 3.409, 3.409], "Too soft-0": [18.749, 3.12, 3.12], "Wide-0": [22.219, 4.248, 4.248], "bend-0": [26.817, 3.515, 3.515], "bend-1": [30.682, 3.639, 3.639], "best-0": [34.671, 4.223, 4.223], "bull-0": [39.244, 3.215, 3.215], "curl-0": [42.81, 1.509, 1.509], "full-0": [44.668, 4.748, 4.748], "g-jpn-0": [49.766, 2.142, 2.142], "g-usa-0": [52.257, 2.117, 2.117], "goal-0": [54.725, 3.185, 3.185], "goal-1": [58.26, 5.111, 5.111], "goal-2": [63.721, 3.255, 3.255], "hard-0": [67.326, 1.954, 1.954], "inoff-0": [69.63, 1.964, 1.964], "last-0": [71.944, 3.237, 3.237], "match-0": [75.53, 3.908, 3.908], "must-0": [79.788, 2.297, 2.297], "pen-0": [82.435, 3.04, 3.04], "pk-0": [85.825, 3.198, 3.198], "replay-0": [89.373, 2.498, 2.498], "shot-0": [92.221, 1.703, 1.703], "shot-1": [94.274, 1.221, 1.221], "six-0": [95.845, 2.537, 2.537], "start-0": [98.732, 4.155, 4.155], "start-1": [103.237, 4.103, 4.103], "sudden-0": [107.69, 2.552, 2.552], "three-0": [110.593, 3.404, 3.404], "under-0": [114.347, 3.106, 3.106], "w-jpn-0": [117.803, 2.475, 2.475], "w-usa-0": [120.628, 3.101, 3.101], "wait-0": [124.079, 2.536, 2.536]}, "goro": {"Blocked-0": [0.0, 1.217, 1.217], "Blocked-1": [1.567, 1.398, 1.398], "Over-0": [3.315, 1.605, 1.605], "Post-0": [5.271, 3.472, 3.472], "Saved-0": [9.093, 3.139, 3.139], "Saved-1": [12.582, 4.134, 4.134], "Too soft-0": [17.066, 3.107, 3.107], "Wide-0": [20.523, 2.236, 2.236], "bend-0": [23.109, 4.604, 4.604], "bend-1": [28.063, 2.387, 2.387], "best-0": [30.8, 1.895, 1.895], "bull-0": [33.044, 3.416, 3.416], "curl-0": [36.811, 3.269, 3.269], "full-0": [40.43, 3.7, 3.7], "g-jpn-0": [44.48, 1.819, 1.819], "g-usa-0": [46.649, 2.288, 2.288], "goal-0": [49.287, 5.569, 5.569], "goal-1": [55.206, 3.941, 3.941], "goal-2": [59.497, 3.037, 3.037], "hard-0": [62.884, 3.256, 3.256], "inoff-0": [66.49, 2.906, 2.906], "last-0": [69.747, 4.136, 4.136], "match-0": [74.232, 2.662, 2.662], "must-0": [77.245, 2.063, 2.063], "pen-0": [79.657, 3.857, 3.857], "pk-0": [83.864, 4.452, 4.452], "replay-0": [88.666, 2.483, 2.483], "shot-0": [91.499, 0.929, 0.929], "shot-1": [92.778, 2.319, 2.319], "six-0": [95.447, 3.38, 3.38], "start-0": [99.177, 3.53, 3.53], "start-1": [103.057, 3.434, 3.434], "sudden-0": [106.841, 3.002, 3.002], "three-0": [110.193, 3.3, 3.3], "under-0": [113.843, 3.881, 3.881], "w-jpn-0": [118.074, 4.238, 4.238], "w-usa-0": [122.662, 3.174, 3.174], "wait-0": [126.186, 3.44, 3.44]}, "taiga": {"Blocked-0": [0.0, 1.643, 1.643], "Blocked-1": [1.993, 1.858, 1.858], "Over-0": [4.2, 2.456, 2.456], "Post-0": [7.006, 2.817, 2.817], "Saved-0": [10.174, 2.292, 2.292], "Saved-1": [12.816, 3.808, 3.808], "Too soft-0": [16.974, 2.028, 2.028], "Wide-0": [19.351, 3.538, 3.538], "bend-0": [23.239, 3.819, 3.819], "bend-1": [27.408, 2.598, 2.598], "best-0": [30.356, 3.175, 3.175], "bull-0": [33.882, 2.719, 2.719], "curl-0": [36.95, 1.442, 1.442], "full-0": [38.742, 4.059, 4.059], "g-jpn-0": [43.151, 3.16, 3.16], "g-usa-0": [46.662, 2.302, 2.302], "goal-0": [49.314, 2.989, 2.989], "goal-1": [52.654, 4.289, 4.289], "goal-2": [57.293, 4.817, 4.817], "hard-0": [62.461, 1.256, 1.256], "inoff-0": [64.066, 2.452, 2.452], "last-0": [66.868, 3.092, 3.092], "match-0": [70.311, 2.276, 2.276], "must-0": [72.937, 1.881, 1.881], "pen-0": [75.168, 2.955, 2.955], "pk-0": [78.473, 3.135, 3.135], "replay-0": [81.958, 2.18, 2.18], "shot-0": [84.488, 1.631, 1.631], "shot-1": [86.468, 1.688, 1.688], "six-0": [88.506, 2.526, 2.526], "start-0": [91.382, 2.556, 2.556], "start-1": [94.288, 3.268, 3.268], "sudden-0": [97.906, 1.85, 1.85], "three-0": [100.106, 2.272, 2.272], "under-0": [102.728, 3.88, 3.88], "w-jpn-0": [106.958, 3.484, 3.484], "w-usa-0": [110.792, 2.309, 2.309], "wait-0": [113.451, 2.38, 2.38]}};
const last={},tape={};let who='kenji',on=true,box,ja,en,face,timer=0,blip=()=>{},duck=()=>{},play=()=>null,busy=0,typing=0,now_=null;
/* fetch a man's recording once; the page hands over how to decode and play it */
const load=w=>tape[w]||(tape[w]=fetch('voice-'+w+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(d=>({raw:d})).catch(()=>{tape[w]=null;return null}));
const hush=()=>{try{now_?.stop()}catch{}now_=null};
async function speak(id){const w=who,t=TAKES[w][id],c=load(w),k=++speak.n;const rec=await c;if(!rec||!t||k!==speak.n)return;hush();now_=await play(rec,t[0],t[1]);if(k!==speak.n)hush()}speak.n=0;
/* the portrait: which face goes with which line, and how wide his mouth is */
const MOOD={goal:'joy',bend:'joy',bull:'joy',under:'joy',inoff:'joy',three:'joy',six:'joy',best:'joy',Saved:'shock',Blocked:'shock',Post:'shock',Over:'shock',Wide:'shock','g-usa':'joy','g-jpn':'joy','w-usa':'joy','w-jpn':'joy',must:'shock',wait:'calm',replay:'calm',full:'calm'};let mood='calm';
function mouth(open){face.dataset.m=mood==='calm'?(open?1:0):open?2:1}
function dress(){face.innerHTML=self.Faces?self.Faces.draw(who):'';face.dataset.e='calm';mouth(0)}
function init(o){box=o.box;ja=o.ja;en=o.en;face=o.face;blip=o.blip;duck=o.duck;play=o.play;dress();load(who)}
function hide(){clearInterval(typing);box.className='';busy=0;duck(0);mouth(0)}
/* rank: a line only interrupts one of lower rank */
function say(key,rank=1){
  const L=LINES[key];if(!L||!on||!box)return;const now=Date.now();if(now<busy&&rank<=(say.rank||0))return;let i=Math.floor(Math.random()*L.length);if(L.length>1&&i===last[key])i=(i+1)%L.length;last[key]=i;
  const[a,b]=L[i],id=key+'-'+i,secs=TAKES[who][id]?.[2]||2;say.rank=rank;mood=MOOD[key]||'shout';face.dataset.e=mood;clearTimeout(timer);clearInterval(typing);busy=now+secs*1000+150;en.textContent=b;ja.textContent='';box.className='';void box.offsetWidth;box.className=rank===3?'show loud':'show';duck(1);let n=0;const mute=!tape[who];
  typing=setInterval(()=>{n++;ja.textContent=a.slice(0,n);mouth(n%2);if(mute&&!/[、。！？ー]/.test(a[n-1]||''))blip(n);if(n>=a.length){clearInterval(typing);let k=0;typing=setInterval(()=>{mouth(++k%2);if(Date.now()>busy-150){clearInterval(typing);mouth(0)}},110)}},42);
  speak(id);timer=setTimeout(hide,Math.max(1700,busy-now+450));
}
const man=()=>MEN.find(m=>m[0]===who);
function nextVoice(){who=MEN[(MEN.indexOf(man())+1)%MEN.length][0];load(who);dress();busy=0;say('goal',3);return who}
return{init,say,LINES,TAKES,has:k=>!!LINES[k],/* let the next result cut in on whatever is still being shouted */ease(){say.rank=Math.min(say.rank||0,2)},quiet(){speak.n++;hush();if(box){clearTimeout(timer);hide()}},set on(v){on=v;if(!v)this.quiet()},get on(){return on},nextVoice,set want(n){if(MEN.some(m=>m[0]===n)){who=n;load(n);if(face)dress()}},label:()=>man()[1],credit:'AI voices and crowd: Qwen3-TTS'};
})();
