/* ECHO v12: original archive and sanctum floorplans, no external artwork required.
   Logical arena 1600 × 1000; walkable rectangle [48,96]..[1552,936].
   Each [x,y,w,h,kind] matches the solid collision footprint. "void" denotes
   masonry outside the actual irregular building silhouette. */
const A_W=1600,A_H=1000
const actionRooms=[
 {name:'I / Запретная библиотека',hint:'Заброшенные читальни и архивные коридоры. Очисти библиотеку и найди проход в крипту.',spawn:[135,515],exit:[1450,515],
 walls:[
  [48,96,194,130,'void'],[1360,790,192,146,'void'],
  [400,96,24,138],[400,330,24,70],[700,96,24,190],[700,400,24,76],[700,582,24,178],[700,870,24,66],
  [48,400,202,24],[350,400,306,24],[790,400,290,24],[1230,400,322,24],
  [1080,96,24,154],[1080,350,24,150],[1080,610,24,55],[1080,770,24,166],
  [1080,250,242,24],[1428,250,124,24],
  [48,665,173,24],[340,665,360,24],[810,665,340,24],[1250,665,110,24],
  [446,798,24,138]
 ],
 cover:[
  [264,122,104,48,'shelf'],[268,244,106,42,'shelf'],[492,137,156,46,'shelf'],[488,302,132,51,'desk'],
  [760,135,125,45,'broken_shelf'],[913,135,125,45,'shelf'],[799,246,155,62,'desk'],
  [1180,120,125,43,'shelf'],[1380,124,114,52,'desk'],[1360,350,81,36,'crate'],
  [183,591,113,42,'broken_shelf'],[525,511,128,45,'desk'],[835,478,130,44,'shelf'],[1225,530,130,50,'desk'],
  [90,770,121,43,'desk'],[278,824,125,52,'shelf'],[519,779,119,57,'desk'],
  [770,771,125,50,'shelf'],[920,832,96,55,'crate'],[1146,805,134,51,'broken_shelf'],[130,710,38,38,'chair'],[968,356,38,36,'wrecked_chair']
 ],
 enemies:[[310,525,'hound'],[309,315,'shade'],[561,251,'shade'],[906,339,'hound'],[1250,194,'shade'],[1286,358,'hound'],[985,579,'brute'],[369,755,'hound'],[592,860,'shade'],[990,751,'shade'],[1274,754,'brute']],
 zones:[
  [242,96,458,303,'parquet'],[724,96,356,303,'library'],[1104,96,448,154,'parquet'],
  [1104,274,448,126,'library'],[48,424,652,241,'stone'],[724,424,828,241,'stone'],
  [48,689,398,247,'parquet'],[470,689,230,247,'library'],[724,689,356,247,'parquet'],[1104,689,256,247,'library'],[1360,689,192,101,'stone']
 ], rugs:[[70,459,160,119],[454,192,190,92],[755,320,290,64],[1126,448,370,102],[93,708,292,70],[746,701,296,58]],
 doors:[[250,412,'h',100],[412,234,'v',96],[712,343,'v',114],[712,529,'v',106],[712,815,'v',110],[1092,300,'v',100],[1092,555,'v',110],[1092,718,'v',105],[656,412,'h',134],[1090,412,'h',140],[221,677,'h',119],[700,677,'h',110],[1150,677,'h',100],[1322,262,'h',106]],
 lamps:[[260,416],[414,192],[640,110],[713,396],[715,679],[1055,116],[1095,618],[1210,390],[1424,550],[88,687],[436,902],[1070,920],[1350,738],[520,653]]
 },
 {name:'II / Подземное святилище',hint:'Ритуальные камеры и погребальные залы. Тяжёлые стражи охраняют выход.',spawn:[145,720],exit:[1450,245],
 walls:[
  [48,96,248,203,'void'],[1420,96,132,69,'void'],[1295,815,257,121,'void'],
  [347,299,27,90],[347,548,27,112],[347,780,27,156],
  [48,475,190,25],[374,475,228,25],[716,475,160,25],[985,475,190,25],[1290,475,262,25],
  [586,96,27,132],[586,343,27,132],[586,655,27,281],
  [872,96,27,220],[872,432,27,156],[872,704,27,232],
  [1175,165,27,172],[1175,452,27,108],[1175,680,27,135],
  [899,254,276,24],[1202,337,109,24],[1423,337,129,24],
  [613,654,132,25],[854,654,18,25],[899,782,166,25],[1168,782,7,25],
  [48,836,190,25]
 ],
 cover:[
  [85,337,116,72,'coffin'],[250,312,66,45,'rubble'],[408,164,117,77,'altar'],[433,351,80,63,'statue'],
  [646,136,157,63,'altar'],[665,373,124,61,'coffin'],[944,130,143,67,'coffin'],[964,310,95,85,'statue'],
  [1250,210,111,58,'rubble'],[1356,400,112,60,'coffin'],
  [96,552,94,58,'crate'],[82,752,84,59,'rubble'],[80,891,135,34,'coffin'],
  [455,550,90,58,'coffin'],[431,833,109,47,'crate'],[651,758,119,67,'coffin'],[644,542,126,60,'rubble'],
  [936,542,150,78,'altar'],[1014,681,99,53,'statue'],[1238,544,110,65,'crate'],[1403,704,105,73,'coffin'],[1230,365,45,38,'wrecked_chair'],[510,673,39,36,'chair']
 ],
 enemies:[[250,621,'hound'],[249,413,'shade'],[486,285,'shade'],[756,269,'brute'],[1001,225,'ranged'],[1105,391,'hound'],[1415,286,'ranged'],[482,735,'hound'],[700,708,'ranged'],[791,860,'hound'],[1089,648,'brute'],[1419,588,'hound'],[1267,742,'brute']],
 zones:[
  [296,96,290,379,'mosaic'],[613,96,259,379,'ritual'],[899,96,276,158,'crypt'],[899,278,276,197,'mosaic'],
  [1202,165,350,310,'crypt'],[48,299,299,176,'crypt'],[48,500,299,436,'stone'],
  [374,500,212,436,'crypt'],[613,500,259,436,'mosaic'],[899,500,276,436,'ritual'],[1202,500,350,315,'crypt']
 ], rugs:[[77,693,120,110],[376,248,187,86],[636,235,213,101],[920,362,232,86],[906,630,260,136]],
 doors:[[360,468,'v',159],[360,720,'v',120],[238,487,'h',136],[599,285,'v',115],[599,565,'v',155],[602,487,'h',114],[885,374,'v',116],[885,646,'v',116],[876,488,'h',109],[1188,394,'v',115],[1188,620,'v',120],[1175,487,'h',115],[1311,350,'h',112],[745,666,'h',109],[1065,794,'h',103],[238,848,'h',109]],
 lamps:[[306,309],[394,170],[575,227],[812,118],[906,264],[1140,460],[1360,176],[1480,470],[339,799],[579,602],[866,694],[1194,588],[1307,809],[925,911]]
 }
]
function actionBuildScene(){
 const cv=document.createElement('canvas');cv.width=A_W;cv.height=A_H;const g=cv.getContext('2d'),room=actionRooms[act.room];act.paint=cv
 let seed=17931+act.room*4177;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 const rect=(x,y,w,h,fill,stroke)=>{g.fillStyle=fill;g.fillRect(x,y,w,h);if(stroke){g.strokeStyle=stroke;g.strokeRect(x+.5,y+.5,w-1,h-1)}}
 const line=(x,y,xx,yy,col,w=1)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke()}
 const oval=(x,y,rx,ry,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
 const polygon=(points,fill,stroke)=>{g.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.3;g.stroke()}}
 const clip=(x,y,w,h,fn)=>{g.save();g.beginPath();g.rect(x,y,w,h);g.clip();fn();g.restore()}
 rect(0,0,A_W,A_H,'#110e16');rect(38,86,1524,860,'#241a25','#736150')
 function stone(x,y,w,h,type){
  const crypt=type==='crypt',mosaic=type==='mosaic'||type==='ritual',ritual=type==='ritual', tw=mosaic?43:68,th=mosaic?43:44
  const p=crypt?[58,54,60]:ritual?[67,56,60]:mosaic?[68,61,61]:[65,59,58]
  clip(x,y,w,h,()=>{rect(x,y,w,h,'#332c34')
   for(let j=0;j<Math.ceil(h/th)+1;j++)for(let i=-1;i<Math.ceil(w/tw)+1;i++){
    let u=x+i*tw+(mosaic?0:(j%2)*tw*.5),v=y+j*th,t=Math.round((rnd()-.5)*18),a=2+rnd()*3
    polygon([[u+1,v+2],[u+tw-2,v+1],[u+tw-1,v+th-a],[u+tw-5,v+th-2],[u+1,v+th-1]],'rgb('+(p[0]+t)+','+(p[1]+t)+','+(p[2]+t)+')','#211d28')
    line(u+4,v+4,u+tw-5,v+3,'#9b8c7934');line(u+4,v+4,u+3,v+th-6,'#a69b8431')
    if(mosaic){let col=(i+j)%3===0?'#9c735658':'#bfa58a22';g.save();g.translate(u+tw/2,v+th/2);g.rotate(Math.PI/4);rect(-10,-10,20,20,'#33233255',col);g.restore()}
    for(let k=0;k<4;k++){let a=u+4+rnd()*(tw-8),b=v+5+rnd()*(th-10);line(a,b,a+(rnd()-.3)*9,b+(rnd()-.5)*5,rnd()<.5?'#b4a58c27':'#211c2b45')}
    if(rnd()<.17){line(u+tw*.45,v+1,u+tw*.48,v+th*.43,'#16152290');line(u+tw*.48,v+th*.43,u+tw*.30,v+th-2,'#16152290')}
   }
  })
 }
 function parquet(x,y,w,h,type){
  clip(x,y,w,h,()=>{rect(x,y,w,h,'#362a2d')
   const bw=type==='library'?24:29,bl=type==='library'?72:104
   for(let j=0;j<Math.ceil(h/bw)+2;j++)for(let i=-1;i<Math.ceil(w/bl)+1;i++){
    let u=x+i*bl+(j%3)*bl/3,v=y+j*bw,t=Math.round((rnd()-.5)*17)
    polygon([[u,v+1],[u+bl-1,v+1],[u+bl-2,v+bw-1],[u+2,v+bw-1]],'rgb('+(76+t)+','+(55+t)+','+(51+t)+')','#2c232a')
    line(u+3,v+3,u+bl-4,v+3,'#c7a37540');line(u+4,v+bw-5,u+bl-6,v+bw-5,'#201e2a56')
    for(let k=0;k<3;k++){let a=v+5+rnd()*(bw-10),b=u+7+rnd()*bl*.6;g.strokeStyle='#211d2755';g.lineWidth=.9;g.beginPath();g.moveTo(b,a);g.bezierCurveTo(b+9,a-1,b+15,a+3,b+24,a);g.stroke()}
    if(rnd()<.26){oval(u+bl*.5,v+bw*.48,5,2,'#261e286b');oval(u+bl*.5,v+bw*.48,2,1,'#b08c5b62')}
   }
  })
 }
 stone(48,96,1504,840,'stone')
 for(const [x,y,w,h,type] of room.zones){if(type==='parquet'||type==='library')parquet(x,y,w,h,type);else stone(x,y,w,h,type)}
 // Floor runners and damaged embroidered rugs provide different thematic rooms.
 for(const [x,y,w,h] of room.rugs){g.save();g.globalAlpha=.9;oval(x+w/2+6,y+h/2+6,w/2+3,h/2,'#160d1840');polygon([[x+2,y],[x+w-5,y+2],[x+w,y+h-5],[x+10,y+h],[x,y+h-8]],'#583243','#241722');
   rect(x+8,y+7,w-16,h-14,'#713c4b','#b88e66');rect(x+13,y+12,w-26,h-24,'#633548','#ae825b80')
   for(let k=0;k<Math.floor(w/18);k++){let xx=x+13+k*18;line(xx,y+6,xx+5,y+12,'#c29b6c88');line(xx,y+h-6,xx+5,y+h-12,'#c29b6c88')}
   for(let k=0;k<7;k++){const a=(k+.5)*w/7;g.save();g.translate(x+a,y+h/2);g.rotate(Math.PI/4);rect(-h*.17,-h*.17,h*.34,h*.34,'#38243d50','#c49b6970');rect(-h*.095,-h*.095,h*.19,h*.19,'#713d4d70','#2a1c2a80');g.restore()}
   for(let k=0;k<90;k++){let a=x+5+rnd()*(w-10),b=y+5+rnd()*(h-10);line(a,b,a+rnd()*2,b+2+rnd()*2,'#deb88b26')}
  g.restore()
 }
 // Door thresholds are strictly decorative: no phantom collision.
 for(const [x,y,axis,span] of room.doors){let h=axis==='h'?11:span,w=axis==='h'?span:11,xx=axis==='h'?x:x-5,yy=axis==='h'?y-5:y-span/2
  rect(xx,yy,w,h,'#97765536','#aa89655f');if(axis==='h'){line(xx+1,yy+2,xx+w-1,yy+2,'#e1bd805a',2);line(xx+1,yy+h-2,xx+w-1,yy+h-2,'#23182580',2)}
  else{line(xx+2,yy+1,xx+2,yy+h-1,'#e1bd805a',2);line(xx+w-2,yy+1,xx+w-2,yy+h-1,'#23182580',2)}
 }
 const solids=[...room.walls,...room.cover]
 function allowed(x,y,r=8){return x>60&&x<1540&&y>108&&y<924&&!solids.some(([a,b,w,h])=>x>a-r&&x<a+w+r&&y>b-r&&y<b+h+r)}
 // Small individual papers, ash fragments, stone chips and fallen leaves.
 for(let i=0;i<540;i++){let x=60+rnd()*1480,y=108+rnd()*816;if(!allowed(x,y,9))continue
  if(i%5===0){g.save();g.translate(x,y);g.rotate(rnd()*Math.PI*2);let w=4+rnd()*7,h=5+rnd()*8;polygon([[-w/2,-h/2],[w*.45,-h*.4],[w/2,h*.2],[w*.2,h/2],[-w/2,h*.4]],act.room===0?'#a8977860':'#7a6e655c','#211a2980');line(-w*.26,-h*.15,w*.28,-h*.15,'#41303960');g.restore()}
  else if(i%3===0)oval(x,y,1+rnd()*4,1+rnd()*2,'#201b2b70')
  else line(x,y,x+1+rnd()*6,y-2+rnd()*4,'#aa8d652b')
 }
 // Torn volumes are visual litter rather than invisible blockers.
 if(typeof art!=='undefined'&&art.action_books?.complete)for(let k=0;k<32;k++){
  let x=80+rnd()*1430,y=120+rnd()*770;if(!allowed(x,y,18))continue;let im=art.action_books,z=21+rnd()*10;
  g.save();g.translate(x,y);g.rotate(rnd()*Math.PI*2);g.globalAlpha=.85;g.drawImage(im,-z/2,-z/2,z,z*im.naturalHeight/im.naturalWidth);g.restore()
 }
 // Ritual mosaics painted beneath the furniture; original geometric flourishes.
 if(act.room===1)for(const [x,y,r] of [[748,310,75],[1040,712,89]]){g.save();g.translate(x,y);g.strokeStyle='#b5956f65';g.lineWidth=2;for(let s of [r,r-6,r*.57]){g.beginPath();g.arc(0,0,s,0,Math.PI*2);g.stroke()}for(let j=0;j<8;j++){g.save();g.rotate(j*Math.PI/4);line(0,-r,-r*.22,-r*.71,'#a88e6860',1.8);line(0,-r,r*.22,-r*.71,'#a88e6860',1.8);g.restore()}g.restore()}
 // Exterior cut-outs form irregular silhouette, with beveled hand-drawn masonry.
 for(const [x,y,w,h,kind] of room.walls)if(kind==='void'){rect(x,y,w,h,'#110e17');rect(x+w-9,y,9,h,'#443944','#ad907354');rect(x,y+h-9,w,9,'#443944','#ad907354')}
 function shadow(x,y,w,h){polygon([[x+3,y+4],[x+w,y+2],[x+w+18,y+h+17],[x+14,y+h+18],[x,y+h]],'#110e1bbb')}
 function stoneWall(x,y,w,h){shadow(x,y,w,h);rect(x,y,w,h,'#201c29','#0c0b15');rect(x+3,y+3,w-6,h-6,'#514851','#8e8170');let v=h>w,span=v?h:w,short=v?w:h
  for(let i=4;i<span-5;i+=21+rnd()*10){const a=v?x+4:x+i,b=v?y+i:y+4
   if(v){line(a,b,x+w-4,b+1,'#25202b',1.5);line(a,b+2,x+w-5,b+3,'#a39b8766')}else{line(a,b,a+1,y+h-4,'#25202b',1.5);line(a+2,b,a+3,y+h-5,'#a39b8766')}
  }
  line(x+3,y+3,x+w-3,y+3,'#c3ab865e',2);line(x+3,y+3,x+3,y+h-3,'#b8a47a54',1.8)
  for(let k=0;k<span/7;k++){let u=x+4+rnd()*(w-8),vv=y+4+rnd()*(h-8);line(u,vv,u+Math.min(3,w*.1),vv+Math.min(4,h*.1),'#2d253153')}
  // Broken and inlaid wall niches; visually a wall, not a walkable opening.
  if(span>130){const n=Math.max(1,Math.floor(span/125));for(let j=0;j<n;j++){let t=(j+.5)*span/n;if(v){rect(x+5,y+t-10,w-10,20,'#251c2b','#987f686a');line(x+w*.5,y+t-8,x+w*.5,y+t+8,'#af946a9c',2)}else{rect(x+t-10,y+5,20,h-10,'#251c2b','#987f686a');line(x+t-8,y+h*.5,x+t+8,y+h*.5,'#af946a9c',2)}}}
 }
 for(const [x,y,w,h,kind] of room.walls)if(kind!=='void')stoneWall(x,y,w,h)
 // Perimeter masonry matches movement bounds; hand-tooled capstones.
 stoneWall(30,73,1540,23);stoneWall(30,936,1540,24);stoneWall(25,96,23,840);stoneWall(1552,96,23,840)
 // Props only occupy their declared collision footprint. If generated sprite art
 // is supplied, use trimmed transparent images; otherwise draw textured foley-style
 // material studies directly on the static scene.
 function artProp(x,y,w,h,kind){
  let key='action_'+kind,im=typeof art!=='undefined'?art[key]:null;if(!im||!im.complete||!im.naturalWidth)return false
  let iw=im.naturalWidth,ih=im.naturalHeight, upright=['statue','lantern','chair','wrecked_chair'].includes(kind),naturalH=w*ih/iw
  // The atlas uses shallow illustrated perspective. Keep upright props upright,
  // with their bottom touching the collision footprint and a small plinth.
  // Elongated book cases may be mildly foreshortened to match actual floor plan.
  let dh=Math.min(h*(upright?1.48:1.28),naturalH),dw=Math.min(w,dh*iw/ih*(upright?1.22:1.5))
  if(upright){rect(x+4,y+h*.68,w-8,h*.30,'#4e4048','#8e7664');oval(x+w/2,y+h*.85,w*.46,h*.13,'#170f1c99')}
  else if(dw<w*.77||dh<h*.8){rect(x+2,y+2,w-4,h-4,'#42313b','#846554');rect(x+5,y+h-8,w-10,6,'#251b28')}
  let oy=y+h-dh
  g.drawImage(im,x+(w-dw)/2,oy,dw,dh);return true
 }
 function prop(x,y,w,h,kind){shadow(x,y,w,h);if(artProp(x,y,w,h,kind))return
  const wood=['shelf','desk','broken_shelf','crate'].includes(kind),base=wood?'#634b41':'#655b61',edge=wood?'#be996a':'#b3a08d'
  if(kind==='rubble'){for(let i=0;i<14;i++){let u=x+rnd()*w,v=y+rnd()*h,r=7+rnd()*14;polygon([[Math.max(x,u-r),v],[u,Math.max(y,v-r)],[Math.min(x+w,u+r),v+2],[u,Math.min(y+h,v+r)]],i%2?'#766870':'#514c57','#241d2a');line(u-r*.35,v-1,u,v-r*.4,'#b8a38b74')}return}
  if(kind==='statue'){rect(x+5,y+5,w-10,h-10,'#4c454e','#b59d7c');oval(x+w/2,y+h/2,w*.35,h*.34,'#2d2736');polygon([[x+w*.21,y+h*.72],[x+w*.35,y+h*.28],[x+w*.58,y+h*.16],[x+w*.79,y+h*.49],[x+w*.71,y+h*.75]],'#837775','#bca58b');oval(x+w*.52,y+h*.25,w*.14,h*.12,'#aaa08b');line(x+w*.43,y+h*.39,x+w*.35,y+h*.65,'#352e3c',3);return}
  if(kind==='coffin'){polygon([[x+3,y+h*.24],[x+w*.16,y+2],[x+w*.82,y+2],[x+w-3,y+h*.24],[x+w-1,y+h*.73],[x+w*.80,y+h-1],[x+w*.15,y+h-2],[x+1,y+h*.70]],'#47414e','#bd9e85');polygon([[x+w*.1,y+h*.27],[x+w*.2,y+h*.1],[x+w*.78,y+h*.1],[x+w*.9,y+h*.27],[x+w*.9,y+h*.70],[x+w*.78,y+h*.86],[x+w*.2,y+h*.86],[x+w*.1,y+h*.65]],'#625867','#302737')
    line(x+w*.24,y+h*.5,x+w*.76,y+h*.5,'#b4a18c80',2);line(x+w*.48,y+h*.24,x+w*.48,y+h*.76,'#b4a18c80',2);return}
  rect(x,y,w,h,'#2d212a','#160f1d');rect(x+3,y+3,w-6,h-6,base,edge);rect(x+7,y+7,w-14,h-14,wood?'#49313a':'#4b424b','#251e2b')
  for(let j=0;j<6;j++){let yy=y+9+(h-18)*(j+.5)/6;line(x+8,yy,x+w-8,yy+(rnd()-.5)*4,wood?'#9b77553c':'#a398862f')}
  if(kind==='shelf'||kind==='broken_shelf'){const cols=['#98636a','#62666a','#a58b60','#523f4c','#725b4f','#425460'];let u=x+11
   while(u<x+w-10){let bw=5+rnd()*11;if(kind==='broken_shelf'&&rnd()<.3){u+=bw+3;continue}let hh=h-23-rnd()*8;rect(u,y+11,Math.min(bw,x+w-10-u),hh,cols[Math.floor(rnd()*cols.length)],'#251c28');line(u+2,y+14,u+2,y+hh+7,'#cdb28e55');if(bw>8)line(u+2,y+17,u+bw-2,y+17,'#d0b59255');u+=bw+2}
  }else if(kind==='desk'){rect(x+10,y+8,w-20,h-16,'#7f5a46','#b99868');for(let i=0;i<4;i++){let u=x+16+rnd()*(w-35),v=y+11+rnd()*(h-28);g.save();g.translate(u,v);g.rotate((rnd()-.5)*.8);rect(-3,-2,10,9,'#bca98b','#4d3e40');line(-1,1,5,1,'#51423f');g.restore()}oval(x+w*.8,y+h*.4,5,5,'#332633');oval(x+w*.8,y+h*.4,2,2,'#b99b72')
  }else if(kind==='altar'){polygon([[x+6,y+h*.14],[x+w*.5,y+2],[x+w-6,y+h*.14],[x+w-6,y+h*.8],[x+w*.5,y+h-3],[x+6,y+h*.8]],'#766565','#c3a486');rect(x+w*.35,y+7,w*.3,h-14,'#5d3448','#a77f68');oval(x+w*.5,y+h*.4,w*.11,h*.16,'#2b2232');for(let k of [.18,.82]){oval(x+w*k,y+h*.38,5,4,'#bd9464');oval(x+w*k,y+h*.38,2.4,2.4,'#e8c585')}
  }else{for(let k=.22;k<1;k+=.28)line(x+5,y+h*k,x+w-5,y+h*k,'#b48b6a66',2);line(x+7,y+7,x+w-7,y+h-7,'#392831',5);line(x+w-7,y+7,x+7,y+h-7,'#392831',5)}
 }
 for(const [x,y,w,h,kind] of room.cover)prop(x,y,w,h,kind)
 // Lamps and atmospheric pools of amber light, subtle mauve shadows.
 for(const [x,y] of room.lamps){g.save();g.globalCompositeOperation='screen';let grad=g.createRadialGradient(x,y,4,x,y,121);grad.addColorStop(0,'rgba(215,145,82,.31)');grad.addColorStop(.3,'rgba(187,121,75,.16)');grad.addColorStop(1,'rgba(158,95,70,0)');g.fillStyle=grad;g.fillRect(x-122,y-122,244,244);g.restore()
  oval(x+3,y+4,8,7,'#100d17bb');if(typeof art!=='undefined'&&art.action_lantern?.complete){let im=art.action_lantern;g.drawImage(im,x-7,y-21,14,29)}else{oval(x,y,6,6,'#aa835d');oval(x,y,3,3,'#f1cb85');line(x-5,y+6,x+5,y+6,'#38232a',2)}}
 const vign=g.createRadialGradient(A_W*.5,A_H*.52,210,A_W*.5,A_H*.52,880);vign.addColorStop(0,'#1c112100');vign.addColorStop(.72,'#180b2840');vign.addColorStop(1,'#080610a6');g.fillStyle=vign;g.fillRect(0,0,A_W,A_H)
 // The expedition's connections are illustrations only: the exact v12
 // geometry and collision footprints remain unchanged. Live FoW masks these
 // pre-rendered decorations like every other part of the arena.
 function landmark(pos,kind,label,angle=0){
  const [x,y]=pos
  g.save();g.translate(x,y)
  if(kind==='stairs'){
   g.save();g.rotate(angle)
   // Sunk, bevelled staircase: successive worn treads leading into darkness.
   polygon([[-44,-38],[44,-38],[44,38],[-44,38]],'#1a1420','#a88b675f')
   rect(-40,-34,80,68,'#281e2a','#5e4956')
   g.save();g.beginPath();g.rect(-35,-29,70,58);g.clip()
   for(let j=0;j<7;j++){
    const yy=-29+j*8.3,light=31+j*6
    rect(-35,yy,70,8.3,'rgb('+(light+18)+','+(light+8)+','+(light+11)+')')
    line(-35,yy+1,35,yy+1,'#c9b18a64',1.8)
    line(-35,yy+7,35,yy+7,'#16111b9a',1.5)
    for(let k=0;k<8;k++){let u=-33+rnd()*65,v=yy+2+rnd()*4;line(u,v,u+2+rnd()*3,v+(rnd()-.5)*2,'#ac947142')}
   }
   const depth=g.createLinearGradient(0,-29,0,29);depth.addColorStop(0,'#09071195');depth.addColorStop(.58,'#100d1900');depth.addColorStop(1,'#b0986a20');g.fillStyle=depth;g.fillRect(-35,-29,70,58)
   g.restore()
   // Bronze stair edging and stony jambs read in the top-down view.
   for(const side of [-1,1]){
    let a=side*39;rect(a-3,-34,6,68,'#62515e','#b09770');line(a,-30,a,30,'#d4b37b7a',1.8)
    for(let j of [-30,30]){oval(a+2,j+3,6,5,'#100e18aa');oval(a,j,4.5,4.5,'#b69c74');oval(a-1,j-1,2.1,2,'#edc78d')}
   }
   rect(-35,30,70,5,'#887255','#bba27a')
   g.restore()
  } else if(kind==='portal'){
   // Embedded extraction sigil, kept traversable (no new colliders).
   oval(2,4,43,35,'#130d1c9a');oval(0,0,42,34,'#3a293d');oval(0,0,36,28,'#211929')
   for(const r of [39,33,23]){g.strokeStyle=r===33?'#ba9b63b0':'#7d6a5a9c';g.lineWidth=r===33?2:1.6;g.beginPath();g.ellipse(0,0,r,r*.79,0,0,Math.PI*2);g.stroke()}
   for(let j=0;j<8;j++){g.save();g.rotate(j*Math.PI/4);polygon([[0,-32],[4,-23],[0,-19],[-4,-23]],'#b69b6b9c','#2e243598');g.restore()}
   polygon([[0,-18],[15,0],[0,18],[-15,0]],'#755773','#c5a471aa')
   polygon([[0,-10],[8,0],[0,10],[-8,0]],'#c4a26b8c','#e4c28b96')
  } else {
   g.strokeStyle='#d5b17b7a';g.setLineDash([6,5]);g.lineWidth=2;g.strokeRect(-42,-38,84,76);g.setLineDash([])
  }
  g.fillStyle='#ead0a5b9';g.textAlign='center';g.font='600 11px Georgia';g.fillText(label,0,53);g.restore()
 }
 if(act.room===0){
  landmark(room.spawn,'entry','ВХОД')
  landmark(room.exit,'stairs','ЛЕСТНИЦА ВНИЗ',Math.PI/2)
 }else{
  landmark(room.spawn,'stairs','ЛЕСТНИЦА НАВЕРХ',-Math.PI/2)
  landmark(room.exit,'portal','ПОРТАЛ ВОЗВРАЩЕНИЯ')
 }
}
