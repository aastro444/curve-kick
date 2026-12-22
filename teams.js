/* The teams in the penalty shootout. To add one, copy a block, change the colours, flag and squad, and it shows up on the pick screen by itself.
   id is also the key of its commentary lines (g-<id> for a goal, w-<id> for the win); without them the general goal call is used.
   art: 'pin' stripes down, 'hoop' stripes across, 'shard' angled panels, in the tone colour. Players are invented: number, then a face. */
self.TEAMS=(()=>{
const EYE={brown:['#6a3412','#e09a4a'],blue:['#1f6fd0','#7fd0ff'],green:['#1f7a3a','#8fe07a'],amber:['#8a4a10','#ffc24a'],grey:['#4a5a70','#b9cfe4']};
const man=(no,skin,hair,eye,head,boot,stub='')=>({no,skin,hair,brow:hair[1]>'7'?'#8a5a1a':'#1c1214',lip:'#a4584c',iris:EYE[eye][0],iris2:EYE[eye][1],head,boot,stub});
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
  squad:[man(10,'#ffdcb8','#16141f','brown',['quiff'],'#ffd21f'),man(11,'#ffd6b0','#c9782a','amber',['curl'],'#ff3d5a'),man(7,'#f6c89c','#1c1a26','grey',['quiff','band'],'#f4f4f0'),man(9,'#ffdcb8','#e9e4da','blue',['curl'],'#a8ea2c'),man(5,'#eebc8c','#16141f','brown',['buzz'],'#ff6a1a','60')]}
]})();
