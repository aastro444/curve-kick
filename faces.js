/* The commentators' portraits: anime busts in a slanted manga panel, drawn as SVG. data-e on the svg picks the expression, data-m how far the mouth is open. */
self.Faces=(()=>{
const INK='#1a1220',M={
 kenji:{skin:'#ffd3ae',shade:'#eda883',iris:'#7a3f1a',brow:'#2a1a1e',suit:'#26408f',suit2:'#1a2c69',tie:'#e0213a',cup:'#e0213a',bg:'#ff9d2e',bg2:'#ffd84a',
  back:'<path d="M27 58C20 30 34 8 62 7c30 0 41 24 33 51l-6 8H32z" fill="#33222a"/>',
  hair:'<path d="M31 56C24 34 36 11 63 10c26 0 35 22 29 46-2-9-5-16-10-21-3 4-8 6-14 6 2-3 3-5 3-8-8 8-20 11-31 11-5 2-8 6-9 12z" fill="#33222a"/><path d="M40 27C48 17 61 14 74 18 62 17 50 22 43 31z" fill="#6b4a55" stroke="none"/><path d="M39 47c3-5 8-8 13-10M84 40c-2-4-4-7-8-9" fill="none" stroke="#1a1220" stroke-width="1.8" stroke-linecap="round"/><path d="M68 34c4-7 3-14-2-20 9 4 13 12 11 21z" fill="#241720"/>',
  extra:'<g fill="#2a1a1e" opacity=".20"><path d="M38 76c4 13 12 20 22 23 10-3 18-10 22-23-5 6-9 8-13 8-2-3-16-3-18 0-4 0-8-2-13-8z"/></g>'},
 goro:{skin:'#f3bd94',shade:'#d88f68',iris:'#3d4a5c',brow:'#5b5f6b',suit:'#5a2f45',suit2:'#3e1e30',tie:'#e8b423',cup:'#e8b423',bg:'#3f7fe0',bg2:'#8fd0ff',
  back:'<path d="M28 60C20 34 34 12 60 12s40 22 32 48l-5 7H33z" fill="#8f95a3"/>',
  hair:'<path d="M31 58C25 36 36 14 60 14s36 21 29 44c-2-10-6-17-12-21-10 5-26 5-35 0-6 4-9 11-11 21z" fill="#aab0bd"/><path d="M41 30c8-8 24-11 36-3-11-3-23-1-31 6z" fill="#e4e8ef" stroke="none"/><path d="M33 52c0-7 2-12 5-16l1 18zM87 52c0-7-2-12-5-16l-1 18z" fill="#7b8190"/>',
  extra:'<g stroke="#c07a55" stroke-width="1.5" fill="none" stroke-linecap="round"><path d="M43 73c1 3 3 5 5 6M77 73c-1 3-3 5-5 6M52 44h16"/></g>',stache:'<path d="M60 76.5c-4-3-12-2-15 4 5-1 10 0 15 0s10-1 15 0c-3-6-11-7-15-4z" fill="#8f95a3" stroke="#1a1220" stroke-width="1.6"/>'},
 taiga:{skin:'#ffdcb8',shade:'#f0b088',iris:'#1f8a4c',brow:'#b5410f',suit:'#f4f6fb',suit2:'#c3cbe0',tie:'#ff6a1f',cup:'#19b3a6',bg:'#ff3d5a',bg2:'#ffb03a',
  back:'<path d="M26 62 14 52l9-5-10-13 13-1-5-16 15 6 3-15 13 9 9-13 7 14 14-8 1 15 14-4-5 15 12 3-9 11 8 7-12 9z" fill="#e8591a"/>',
  hair:'<path d="M31 60 27 46l5-20 14-11 16-3 17 5 11 15 2 15-4 13-4-13-6 6-3-15-9 13-4-15-10 15-4-10-7 12-4-3z" fill="#ff7a24"/><path d="m40 25 12-8 14-1-9 5-3 8-4-5-9 8z" fill="#ffc06a" stroke="none"/><path d="m60 20 8 12 3-13z" fill="#d84f12"/>',
  extra:'<path d="M55 70.5h10" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="M55 70.5h10" stroke="#1a1220" stroke-width="1" stroke-linecap="round" transform="translate(0 2.6)" opacity=".35"/>'}};
const both=f=>f(1)+f(-1),X=(s,x)=>60+s*x;
function draw(who){
  const c=M[who]||M.kenji,eye=s=>{const x=X(s,13);return`<g class="e calm shout"><path d="M${X(s,5.5)} 59.5C${X(s,8)} 54 ${X(s,18)} 53.5 ${X(s,21)} 60 ${X(s,20)} 67 ${X(s,16)} 69.5 ${X(s,12)} 69.5 ${X(s,8)} 69 ${X(s,6)} 65 ${X(s,5.5)} 59.5z" fill="#fff"/><g class="iris"><ellipse cx="${x}" cy="62.5" rx="4.9" ry="6.4" fill="${c.iris}"/><ellipse cx="${x}" cy="60.4" rx="4.9" ry="4.2" fill="#160c10" opacity=".55"/><ellipse cx="${x}" cy="62.6" rx="2.2" ry="3.2" fill="#0d0709"/><circle cx="${x-1.7}" cy="59.8" r="1.9" fill="#fff"/><circle cx="${x+1.9}" cy="65.6" r="1" fill="#fff"/></g><path d="M${X(s,5)} 60C${X(s,8)} 53.6 ${X(s,18)} 53 ${X(s,22.5)} 60.5" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>
    <path class="e joy" d="M${X(s,5.5)} 65c3-9 12-9 15.5 0" ${s<0?`transform="translate(120 0) scale(-1 1)"`:''} fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" ${s<0?`style="d:path('M65.5 65c3-9 12-9 15.5 0')"`:''}/>
    <g class="e shock"><circle cx="${x}" cy="61.5" r="8.6" fill="#fff" stroke="${INK}" stroke-width="2.4"/><circle cx="${x}" cy="62" r="2" fill="#0d0709"/></g>
    <path class="e calm" d="M${X(s,5)} 50.5q${s*8}-4.5 ${s*18}-.5" fill="none" stroke="${c.brow}" stroke-width="3.6" stroke-linecap="round"/><path class="e shout" d="M${X(s,3.5)} 54.5L${X(s,22)} 45.5" stroke="${c.brow}" stroke-width="4.6" stroke-linecap="round"/><path class="e joy shock" d="M${X(s,5)} 47q${s*8}-6.5 ${s*17} 0" fill="none" stroke="${c.brow}" stroke-width="3.6" stroke-linecap="round"/>`};
  const joyEye=s=>`<path class="e joy" d="M${X(s,5.5)} 65Q${X(s,13)} 53 ${X(s,20.5)} 65" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`;
  const eyes=both(s=>eye(s).replace(/<path class="e joy" d="M[^>]*\/>/,joyEye(s)));
  let rays='';for(let i=0;i<18;i++){const a=i/18*Math.PI*2,b=a+.17;rays+=`M60 60L${(60+130*Math.cos(a)).toFixed(1)} ${(60+130*Math.sin(a)).toFixed(1)} ${(60+130*Math.cos(b)).toFixed(1)} ${(60+130*Math.sin(b)).toFixed(1)}z`}
  return`<defs><clipPath id="fp"><path d="M7 22 113 14 113 -40H7z M7 21.8 113 13.8 110 118 10 122z"/></clipPath><clipPath id="fb"><path d="M7 22 113 14 110 118 10 122z"/></clipPath><clipPath id="ff"><path d="M34 48C33 74 41 88 60 99 79 88 87 74 86 48 86 24 34 24 34 48z"/></clipPath></defs>
  <path d="M7 22 113 14 110 118 10 122z" fill="${c.bg}"/><g clip-path="url(#fb)"><g class="rays"><path d="${rays}" fill="${c.bg2}"/></g></g><path d="M7 22 113 14 110 118 10 122z" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <g clip-path="url(#fp)"><g class="bob" stroke-linejoin="round">
   <g stroke="${INK}" stroke-width="2.6">${c.back}<path d="M50 88h20v18H50z" fill="${c.shade}"/><path d="M4 128c2-18 18-25 45-28l11 9 11-9c27 3 43 10 45 28z" fill="${c.suit}"/><path d="M48 99l12 12 12-12 5 5-13 25h-8l-13-25z" fill="#fff"/><path d="M56 109h8l3 20H53z" fill="${c.tie}"/><path d="M46 99 36 104l14 25h5zM74 99l10 5-14 25h-5z" fill="${c.suit2}"/>
   <path d="M34 48C33 74 41 88 60 99 79 88 87 74 86 48 86 24 34 24 34 48z" fill="${c.skin}"/></g>
   <g clip-path="url(#ff)"><path d="M30 30h60v17q-8 6-14 1-6 5-14 1-8 5-15 0-8 5-17-1z" fill="${c.shade}" opacity=".75"/><path d="M80 40c2 22-5 40-20 59h30V40z" fill="${c.shade}"/><g class="e joy shout" fill="#ff7a6a" opacity=".45"><ellipse cx="42" cy="74" rx="6" ry="3.2"/><ellipse cx="78" cy="74" rx="6" ry="3.2"/></g>
    <g class="e shock" stroke="#5a6fc0" stroke-width="2" opacity=".55"><path d="M40 34v18M46 33v14M74 33v14M80 34v18"/></g></g>
   ${c.extra}${eyes}<path d="M61 68l2.5 5.5-3.5.8" fill="none" stroke="${c.shade}" stroke-width="2.2" stroke-linecap="round"/>
   <path class="m m0" d="M53 84q7 2.500 14 0" fill="none" stroke="${INK}" stroke-width="2.600" stroke-linecap="round"/>
   <g class="m m1"><path d="M51 81.500q9-3 18 0 0 10-9 10.500-9-.5-9-10.500z" fill="#7a1626" stroke="${INK}" stroke-width="2.400"/><path d="M53 82.300q7-2 14 0v2.200H53z" fill="#fff"/></g>
   <g class="m m2"><path d="M46 79q14-6 28 0c1 11-5 17.500-14 17.500S45 90 46 79z" fill="#7a1626" stroke="${INK}" stroke-width="2.600"/><path d="M48.500 79.500q11.500-4 23 0l-1 3.600q-10.500-2-21 0z" fill="#fff"/><path d="M51.500 91.500q8.500-6.500 17 0-3.500 4-8.500 4t-8.500-4z" fill="#ff6f7d"/></g>
   ${c.stache||''}<g stroke="${INK}" stroke-width="2.600">${c.hair}</g>
   <path d="M31 60C22 22 42 5 60 5s38 17 29 55" fill="none" stroke="${INK}" stroke-width="8.500" stroke-linecap="round"/><path d="M31 60C22 22 42 5 60 5s38 17 29 55" fill="none" stroke="#454d62" stroke-width="4" stroke-linecap="round"/>
   <g stroke="${INK}" stroke-width="2.600">${both(s=>`<rect x="${X(s,30)-7}" y="50" width="14" height="25" rx="6.500" fill="#30364a"/><rect x="${X(s,31.500)-3.500}" y="55" width="7" height="15" rx="3.500" fill="${c.cup}"/>`)}</g>
   <path d="M31 73c-1 13 5 19 12 20" fill="none" stroke="${INK}" stroke-width="4.600" stroke-linecap="round"/><path d="M31 73c-1 13 5 19 12 20" fill="none" stroke="#7a849c" stroke-width="1.600" stroke-linecap="round"/><ellipse cx="45" cy="92.500" rx="6" ry="4.800" fill="#30364a" stroke="${INK}" stroke-width="2.400"/>
   <g class="e joy" fill="#5fc4ff" stroke="${INK}" stroke-width="1.600"><path d="M37 68c-5 5-6 10-3 12s7-2 5-12zM83 68c5 5 6 10 3 12s-7-2-5-12z"/></g><g class="e shout shock" fill="#8fdcff" stroke="${INK}" stroke-width="1.600"><path d="M96 34c-4 5-5 9-2 11s7-2 2-11zM104 47c-3 4-3 7-1 8s5-1 1-8z"/></g>
  </g></g>`;
}
return{draw};
})();
