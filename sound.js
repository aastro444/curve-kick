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
const LINES={
 start:[['さあ、キックオフです！','Here we go, kickoff!'],['フリーキックの時間です！','It is free kick time!']],
 pen:[['ペナルティキックです！','It is a penalty!'],['キーパーと一対一！','One on one with the keeper!']],
 last:[['もう後がない！','No room for another miss!'],['ここは絶対に決めたい！','He has to score this one!']],
 wait:[['落ち着いて、狙いましょう。','Stay calm and pick your spot.'],['さあ、どこを狙うのか？','So, where will he aim?']],
 shot:[['打ったー！','He shoots!'],['さあ、どうだ！','How about this one!'],['シュート！','Shot!']],
 curl:[['曲げてきた！','He bends it!'],['すごいカーブだ！','What a curve!']],
 hard:[['強烈なシュート！','What a strike!'],['速い！','That is fast!']],
 goal:[['ゴーーール！決まったー！','Goal! It is in!'],['入ったー！見事なゴール！','It is in! A brilliant goal!'],['決めました！素晴らしい！','He scores! Wonderful!']],
 bend:[['曲がって、入ったー！','It curls in!'],['なんという曲がり方だ！','Look at the bend on that!']],
 bull:[['ど真ん中！完璧です！','Bullseye! Perfect!'],['狙い通り！お見事！','Right on target! Superb!']],
 under:[['壁の下を抜いたー！','Under the wall!']],
 inoff:[['ポストに当たって入った！','Off the post and in!']],
 three:[['三連続ゴール！止まらない！','Three in a row! Unstoppable!']],
 six:[['六連続！これはすごい！','Six straight! Incredible!']],
 Saved:[['キーパー、止めたー！','The keeper stops it!'],['ナイスセーブ！','Great save!'],['すばらしい反応です！','What a reaction!']],
 Blocked:[['壁に当たった！','It hits the wall!'],['壁が防ぎました！','The wall blocks it!']],
 Post:[['ポスト！おしい！','The post! So close!']],
 Over:[['ああっと、バーの上！','Oh no, over the bar!'],['高すぎたー！','Too high!']],
 Wide:[['わずかに外れた！','Just wide!'],['おしい！外れました！','Close, but wide!']],
 'Too soft':[['ちょっと弱かったか！','A bit too soft!']],
 replay:[['もう一度見てみましょう！','Let us see that again!'],['スローで見てみましょう！','Here it is in slow motion!']],
 full:[['試合終了！お疲れさま！','Full time! Good game!']],
 best:[['試合終了！新記録です！','Full time! A new record!']]};
const last={},syn=self.speechSynthesis;let voice=null,on=true,box,ja,en,face,timer=0,blip=()=>{},duck=()=>{},busy=0,typing=0,keep=null;
const pick=()=>{if(typeof document==='undefined')return;try{const v=syn?.getVoices?.().filter(v=>/^ja/i.test(v.lang))||[];voice=v.find(x=>/enhanced|premium|natural|neural/i.test(x.name))||v.find(x=>/otoya|hattori|ichiro|keita/i.test(x.name))||v[0]||null}catch{}};
pick();try{syn?.addEventListener?.('voiceschanged',pick)}catch{}
/* a sixteen by sixteen man with a headset, one character per pixel */
const ART=`....hhhhhh......|...hhhhhhhh.....|..hhhhhhhhhh....|..khhsssshhk....|.kkhsssssshkk...|.kkssssssssskk..|.kksswkssKwskk..|.kksskkssKkskk..|..kssssssssss...|..ksssssssss....|...kssmmmss.....|...kkssssss.....|.....ssss.......|..rrrrwwrrrr....|.rrrrrwbwrrrrr..|.rrrrrrbrrrrrr..`.split('|'),COL={h:'#2b1a12',s:'#f0bf96',k:'#20242e',K:'#20242e',w:'#ffffff',m:'#9b2f2f',r:'#1f4fa8',b:'#c4162b'};
function sprite(open){const g=face.getContext('2d');g.fillStyle='#8fd3f0';g.fillRect(0,0,16,16);ART.forEach((r,y)=>[...r].forEach((c,x)=>{if(COL[c]){g.fillStyle=COL[c];g.fillRect(x,y,1,1)}}));if(open){g.fillStyle='#5a1420';g.fillRect(6,10,3,2)}}
function init(o){box=o.box;ja=o.ja;en=o.en;face=o.face;blip=o.blip;duck=o.duck;sprite(0)}
function hide(){clearInterval(typing);box.className='';busy=0;duck(0);sprite(0)}
/* rank: a line only interrupts one of lower rank */
function say(key,rank=1){
  const L=LINES[key];if(!L||!on||!box)return;const now=Date.now();if(now<busy&&rank<=(say.rank||0))return;let i=Math.floor(Math.random()*L.length);if(L.length>1&&i===last[key])i=(i+1)%L.length;last[key]=i;
  const[a,b]=L[i];say.rank=rank;clearTimeout(timer);clearInterval(typing);busy=now+900+a.length*125;en.textContent=b;ja.textContent='';box.className='show';duck(1);let n=0,talk=!!(voice&&syn);
  typing=setInterval(()=>{n++;ja.textContent=a.slice(0,n);sprite(n%2);if(!talk&&!/[、。！？ー]/.test(a[n-1]||''))blip(n);if(n>=a.length){clearInterval(typing);sprite(0)}},talk?48:62);
  if(talk)try{if(syn.speaking||syn.pending)syn.cancel();const u=new SpeechSynthesisUtterance(a);u.lang='ja-JP';u.voice=voice;u.rate=1.22;u.pitch=rank>2?1.25:1.08;u.volume=1;keep=u;u.onend=()=>{if(keep===u)duck(0)};syn.speak(u)}catch{}
  timer=setTimeout(hide,Math.max(1700,busy-now+500));
}
return{init,say,LINES,quiet(){try{syn?.cancel()}catch{}if(box){clearTimeout(timer);hide()}},set on(v){on=v;if(!v)this.quiet()},get on(){return on},get voice(){return voice}};
})();
