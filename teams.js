/* The teams in the penalty shootout. To add one, copy a block, change the colours, flag and squad, and it shows up on the pick screen by itself.
   id is also the key of its commentary lines (g-<id> for a goal, w-<id> for the win); without them the general goal call is used.
   art: 'pin' thin stripes down, 'bar' wide stripes down, 'hoop' stripes across, 'shard' angled panels, all in the tone colour, or 'band' three colours round the waist. Players are invented: number, then a face. */
self.TEAMS=(()=>{
const EYE={brown:['#6a3412','#e09a4a'],blue:['#1f6fd0','#7fd0ff'],green:['#1f7a3a','#8fe07a'],amber:['#8a4a10','#ffc24a'],grey:['#4a5a70','#b9cfe4']};
const man=(no,skin,hair,eye,head,boot,stub='')=>({no,skin,hair,brow:hair[1]>'7'?'#8a5a1a':'#1c1214',lip:'#a4584c',iris:EYE[eye][0],iris2:EYE[eye][1],head,boot,stub});
/* shorthand for the later teams: skin and hair by letter, and a keeper's kit from one bright and one dark colour */
const SKIN={p:'#ffdcb8',l:'#ffcfa6',t:'#e6b083',o:'#d9a273',b:'#a86c42',d:'#7a4a2e'},HAIR={k:'#16141f',d:'#3a2418',b:'#7a4a20',y:'#ffc93a',r:'#c9502a',w:'#e9e4da'},BOOT=['#ff6a1a','#ffd21f','#2c9be0','#a8ea2c','#f4f4f0','#ff3d5a'];
const p=(no,skin,hair,eye,...head)=>man(no,SKIN[skin],HAIR[hair],eye,head,BOOT[no%6]),gk=(shirt,dark,glove2)=>({shirt,shorts:dark,sock:shirt,trim:dark,num:dark,side:shirt,band:dark,sole:'#20141f',glove:'#f3f3f3',glove2});
const kit=(shirt,shorts,sock,trim,num,art,tone,more)=>({shirt,shorts,sock,trim,num,art,tone,side:trim,band:trim,sole:'#20141f',...more}),bars=(...c)=>c.map((f,i)=>`<path fill="${f}" d="M${i*10} 0h10v20H${i*10}z"/>`).join(''),rows=(...c)=>c.map(([f,y,h])=>`<path fill="${f}" d="M0 ${y}h30v${h}H0z"/>`).join('');
const gua=(x,y,a,b)=>`<g transform="translate(${x} ${y}) rotate(${a})">${[...b].map((v,i)=>v==='1'?`<path d="M${(i-1)*1.25}-2.5v5"/>`:`<path d="M${(i-1)*1.25}-2.5v2.29m0 .42v2.29"/>`).join('')}</g>`;
return[
 {id:'usa',name:'USA',ja:'アメリカ',color:'#c8102e',fans:['#f6f7fb','#c8102e','#1b2a5c','#c8102e','#f6f7fb'],
  flag:'<path fill="#fff" d="M0 0h30v20H0z"/><path stroke="#c8102e" stroke-width="1.54" d="M0 .77h30M0 3.85h30M0 6.92h30M0 10h30M0 13.08h30M0 16.15h30M0 19.23h30"/><path fill="#1b2a5c" d="M0 0h13v10.77H0z"/><path stroke="#fff" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="0 2.6" d="M1.6 1.6h11M2.9 3.5h9M1.6 5.4h11M2.9 7.3h9M1.6 9.2h11"/>',
  kit:{shirt:'#f6f7fb',shorts:'#1b2a5c',sock:'#f6f7fb',trim:'#c8102e',tone:'#c8102e30',art:'hoop',num:'#1b2a5c',side:'#c8102e',band:'#c8102e',sole:'#20141f'},
  gk:{shirt:'#ffd60a',shorts:'#241a3a',sock:'#ffd60a',trim:'#1c1524',num:'#1c1524',side:'#f2c80f',band:'#1c1524',sole:'#20141f',glove:'#f3f3f3',glove2:'#c8102e'},
  keeper:man(1,'#ffd2aa','#7a4a20','blue',['quiff'],'#ff6a1a','70'),
  squad:[man(10,'#ffd9b8','#ffc93a','blue',['quiff'],'#ff6a1a'),man(9,'#8a5232','#120c0c','brown',['afro'],'#ffd21f'),man(7,'#ffcfa6','#a8481c','green',['curl'],'#2c9be0','60'),man(4,'#7a4a2e','#0e0a0a','amber',['buzz','band'],'#a8ea2c'),man(8,'#d9a273','#2a1a14','brown',['beard'],'#f4f4f0')]},
 {id:'jpn',name:'Japan',ja:'日本',color:'#1d3fd0',fans:['#1f47d8','#1f47d8','#ffffff','#1f47d8','#16309c'],
  flag:'<path fill="#fff" d="M0 0h30v20H0z"/><circle cx="15" cy="10" r="6" fill="#d3172e"/>',
  kit:{shirt:'#1838b8',shorts:'#ffffff',sock:'#1838b8',trim:'#ffffff',tone:'#6f9bff66',art:'shard',num:'#ffffff',side:'#1838b8',band:'#d3172e',sole:'#20141f'},
  gk:{shirt:'#27c46b',shorts:'#12301f',sock:'#27c46b',trim:'#0c2416',num:'#0c2416',side:'#1fa85a',band:'#0c2416',sole:'#20141f',glove:'#f3f3f3',glove2:'#1838b8'},
  keeper:man(1,'#ffdcb8','#1c1a26','brown',['curl'],'#ff6a1a'),
  squad:[man(10,'#ffdcb8','#16141f','brown',['quiff'],'#ffd21f'),man(11,'#ffd6b0','#c9782a','amber',['curl'],'#ff3d5a'),man(7,'#f6c89c','#1c1a26','grey',['quiff','band'],'#f4f4f0'),man(9,'#ffdcb8','#e9e4da','blue',['curl'],'#a8ea2c'),man(5,'#eebc8c','#16141f','brown',['buzz'],'#ff6a1a','60')]},
 {id:'bra',name:'Brazil',ja:'ブラジル',color:'#0f8a3c',fans:['#ffdf1f','#ffdf1f','#0f8a3c','#ffdf1f','#1f4fbf'],
  flag:'<path fill="#009b3a" d="M0 0h30v20H0z"/><path fill="#ffdf00" d="M15 1.7 28 10 15 18.300 2 10z"/><circle cx="15" cy="10" r="4.300" fill="#1d2f8a"/><path d="M10.900 9.100Q15.400 8.200 19 11.600" stroke="#fff" stroke-width=".9" fill="none"/>',
  kit:kit('#ffdf1f','#1f4fbf','#ffffff','#0f8a3c','#0f7a36','shard','#ffb80055'),gk:gk('#1fc8e0','#12303a','#0f8a3c'),keeper:p(1,'b','k','brown','buzz'),
  squad:[p(10,'o','y','brown','quiff'),p(9,'d','k','brown','afro'),p(11,'b','k','amber','buzz','band'),p(7,'t','d','green','curl'),p(5,'d','k','brown','beard')]},
 {id:'arg',name:'Argentina',ja:'アルゼンチン',color:'#3f95d6',fans:['#8ecbf2','#ffffff','#8ecbf2','#74b9e8','#ffffff'],
  flag:rows(['#74acdf',0,6.67],['#fff',6.67,6.67],['#74acdf',13.33,6.67])+'<circle cx="15" cy="10" r="2.600" fill="none" stroke="#f6b40e" stroke-width="1" stroke-dasharray=".5 .52"/><circle cx="15" cy="10" r="1.700" fill="#f6b40e"/>',
  kit:kit('#ffffff','#1c1f2e','#ffffff','#74b9e8','#1c1f2e','bar','#74b9e8'),gk:gk('#a8ea2c','#1f3012','#3f95d6'),keeper:p(1,'l','d','green','beard'),
  squad:[p(10,'l','b','brown','beard'),p(9,'t','k','brown','quiff'),p(11,'l','d','amber','curl'),p(7,'t','d','brown','buzz'),p(5,'p','r','green','quiff','band')]},
 {id:'fra',name:'France',ja:'フランス',color:'#1f3fae',fans:['#24357f','#ffffff','#d3202f','#24357f','#24357f'],flag:bars('#1f3f9e','#fff','#e1303c'),
  kit:kit('#22317c','#ffffff','#d3202f','#d3202f','#ffffff','pin','#4a5fc044'),gk:gk('#ffd60a','#2a2410','#22317c'),keeper:p(1,'d','k','brown','buzz'),
  squad:[p(10,'d','k','brown','buzz'),p(9,'l','b','blue','quiff'),p(11,'b','k','amber','afro'),p(7,'l','y','blue','curl'),p(6,'d','k','brown','beard')]},
 {id:'eng',name:'England',ja:'イングランド',color:'#c8102e',fans:['#ffffff','#c8102e','#ffffff','#ffffff','#16224f'],flag:'<path fill="#fff" d="M0 0h30v20H0z"/><path fill="#ce1124" d="M13 0h4v8h13v4H17v8h-4v-8H0V8h13z"/>',
  kit:kit('#fbfbfd','#16224f','#fbfbfd','#16224f','#16224f','pin','#c8102e14',{side:'#c8102e',band:'#c8102e'}),gk:gk('#27c46b','#0c2a18','#c8102e'),keeper:p(1,'p','y','blue','quiff'),
  squad:[p(9,'p','b','blue','beard'),p(10,'l','r','green','quiff'),p(7,'b','k','brown','curl'),p(11,'p','y','blue','curl'),p(4,'d','k','brown','buzz')]},
 {id:'esp',name:'Spain',ja:'スペイン',color:'#c8102e',fans:['#d3172e','#ffcc1f','#d3172e','#d3172e','#ffcc1f'],flag:rows(['#c60b1e',0,5],['#ffc400',5,10],['#c60b1e',15,5]),
  kit:kit('#cf142b','#17224f','#17224f','#ffcc1f','#ffcc1f','hoop','#8f0c1e55'),gk:gk('#ff8a1f','#33190a','#cf142b'),keeper:p(1,'l','k','brown','quiff'),
  squad:[p(10,'t','d','brown','curl'),p(9,'l','k','green','quiff'),p(19,'b','k','brown','buzz','band'),p(7,'l','b','amber','beard'),p(6,'p','d','blue','curl')]},
 {id:'ger',name:'Germany',ja:'ドイツ',color:'#1c1c22',fans:['#ffffff','#1c1c22','#d3172e','#ffffff','#ffcc1f'],flag:rows(['#1a1a1a',0,6.67],['#dd1f2d',6.67,6.67],['#ffce00',13.33,6.67]),
  kit:kit('#fbfbfd','#1c1c22','#fbfbfd','#1c1c22','#1c1c22','band','#0000',{bands:['#1c1c22','#d3172e','#ffcc1f'],band:'#d3172e'}),gk:gk('#8a4fe0','#1d1038','#ffcc1f'),keeper:p(1,'p','y','blue','quiff'),
  squad:[p(10,'b','k','brown','curl'),p(9,'p','y','blue','quiff'),p(7,'p','b','blue','beard'),p(11,'l','r','green','quiff','band'),p(6,'t','d','brown','buzz')]},
 {id:'por',name:'Portugal',ja:'ポルトガル',color:'#0f7a3c',fans:['#b8142c','#b8142c','#0f7a3c','#b8142c','#0f7a3c'],
  flag:'<path fill="#046a38" d="M0 0h12v20H0z"/><path fill="#da291c" d="M12 0h18v20H12z"/><circle cx="12" cy="10" r="4" fill="none" stroke="#ffe900" stroke-width="1.100"/><path d="M9.600 7.400h4.800v3.100a2.400 2.700 0 0 1-4.800 0z" fill="#fff" stroke="#da291c" stroke-width=".9"/><path d="M12 8.300v3.800M10.700 10h2.600" stroke="#003da5" stroke-width=".9"/>',
  kit:kit('#b3122a','#0f7a3c','#b3122a','#0f7a3c','#ffd21f','shard','#7a0a1c66'),gk:gk('#ffd60a','#2a2410','#0f7a3c'),keeper:p(1,'t','k','brown','curl'),
  squad:[p(7,'t','k','brown','quiff'),p(10,'o','d','green','beard'),p(11,'b','k','brown','afro'),p(8,'l','d','amber','curl'),p(3,'d','k','brown','buzz','band')]},
 {id:'ita',name:'Italy',ja:'イタリア',color:'#1f78e6',fans:['#1f78e6','#1f78e6','#ffffff','#1f78e6','#1a5fc0'],flag:bars('#008c45','#f4f5f0','#cd212a'),
  kit:kit('#1f78e6','#ffffff','#1f78e6','#ffffff','#ffffff','shard','#0f55b844',{side:'#1f78e6',band:'#ffcc1f'}),gk:gk('#ff5aa0','#36101f','#1f78e6'),keeper:p(1,'l','d','green','quiff'),
  squad:[p(10,'l','k','brown','curl'),p(9,'t','d','green','beard'),p(7,'l','b','blue','quiff'),p(11,'p','y','amber','quiff','band'),p(5,'t','k','brown','buzz')]},
 {id:'mex',name:'Mexico',ja:'メキシコ',color:'#0b8a4a',fans:['#0b8a4a','#0b8a4a','#ffffff','#c8102e','#0b8a4a'],flag:bars('#006847','#fff','#ce1126')+'<circle cx="15" cy="10" r="2.500" fill="none" stroke="#5a8f3a" stroke-width=".7" stroke-dasharray="5.500 2.400" transform="rotate(20 15 10)"/><path d="M13.400 9.200q1.200-1.500 2.600-.5l.9 1.200-1.200 1.600-1.900-.3z" fill="#8a5a2a"/>',
  kit:kit('#0b8a4a','#ffffff','#c8102e','#ffffff','#ffffff','shard','#04603366',{side:'#c8102e',band:'#ffffff'}),gk:gk('#ff8a1f','#33190a','#0b8a4a'),keeper:p(1,'o','k','brown','curl','band'),
  squad:[p(10,'o','k','brown','quiff'),p(9,'t','k','amber','beard'),p(14,'o','d','brown','curl'),p(7,'b','k','brown','buzz'),p(4,'t','b','green','quiff')]},
 {id:'kor',name:'South Korea',ja:'韓国',color:'#e8243c',fans:['#e8243c','#e8243c','#ffffff','#e8243c','#1d4fc0'],
  flag:'<path fill="#fff" d="M0 0h30v20H0z"/><g transform="rotate(33.690 15 10)"><circle cx="15" cy="10" r="5" fill="#cd2e3a"/><path d="M10 10A5 5 0 0 0 20 10 2.500 2.500 0 0 0 15 10 2.500 2.500 0 0 1 10 10z" fill="#0047a0"/></g><g stroke="#111" stroke-width=".83" fill="none">'+gua(7.37,4.91,33.69,'111')+gua(22.63,4.91,-33.69,'010')+gua(7.37,15.09,-33.69,'101')+gua(22.63,15.09,33.69,'000')+'</g>',
  kit:kit('#e8243c','#1a1a22','#e8243c','#1a1a22','#ffffff','hoop','#a80f2444'),gk:gk('#1fc8e0','#12303a','#e8243c'),keeper:p(1,'p','k','brown','quiff'),
  squad:[p(7,'p','k','brown','curl'),p(10,'l','d','brown','quiff'),p(11,'p','r','amber','quiff'),p(9,'t','k','grey','buzz','band'),p(4,'p','w','blue','curl')]}
]})();
