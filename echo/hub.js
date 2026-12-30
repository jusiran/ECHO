const names = ['Библиотека', 'Залы развития', 'Центральный зал'], stairs = 1190
const floor = () => clamp(Math.floor((p.y - 195) / 1100), 0, 2)
const labels = {
  map:'Карта хаба', bar:'Последний привал', sofa:'Отдохнуть', book:'Книга определений',
  board:'Учебный зал', bench:'Мастерская', globe:'Зал развития', shelf:'Книжный шкаф',
  reading:'Читальный стол', tea:'Стол путников', cabinet:'Архив чертежей', crate:'Ящик находок',
}
const story = {
  reading:'На столе лежат записи путников, которые поднимались сюда учиться. В каждом новом мире их страницы пополняются.',
  tea:'Тёплая кружка, свеча и несколько записок с рассказами о странствиях. Здесь можно сделать передышку.',
  cabinet:'Ящики подписаны названиями далёких миров. Внутри — карты, заметки и схемы механизмов.',
  crate:'Свёртки с картами и старые книги ждут новых экспедиций. Похоже, Навигатор планирует следующий маршрут.',
}
const lights = [
  [[260,460,155],[640,535,140],[878,586,190],[1550,490,155],[1600,790,165],[165,850,120]],
  [[250,540,160],[365,665,130],[854,590,175],[1430,470,180],[1580,820,135]],
  [[225,515,190],[500,810,130],[875,590,210],[1500,535,180],[1620,785,150],[285,825,130]],
]
function init() {
  function place(level,id,x,y,w,d,h=0,extra={}){
    const o={id,x,y:y+level*1100,w,d,h,npc:!!h,...extra};objects.push(o);return o
  }
  const propAt=(l,id,x,y,w,d,extra={})=>place(l,id,x,y,w,d,0,extra)
  // I — central hall: map, inn and resting alcoves. The centre-to-stairs
  // aisle is kept genuinely walkable. All coordinates represent contact.
  place(2,'map',875,690,342,80)
  place(2,'navigator',702,603,54,23,214)
  propAt(2,'bar',315,559,438,80)
  propAt(2,'sofa',1510,623,348,63)
  propAt(2,'tea',255,882,155,44)
  propAt(2,'chair',105,917,155,49)
  propAt(2,'stool',360,930,83,32)
  propAt(2,'tea',515,930,140,44)
  propAt(2,'stool',605,982,78,27)
  propAt(2,'stool',735,900,77,29)
  propAt(2,'crate',960,966,127,39)
  propAt(2,'tea',1640,808,135,39)
  propAt(2,'chair',1450,922,170,54)
  propAt(2,'stool',1605,936,76,27)
  propAt(2,'lantern',1005,555,65,21)
  propAt(2,'plant',1700,545,135,33)
  // II — training, quiet reading, workshop. More small silhouettes give
  // material scale to the tall architecture, not a row of giant cardboard.
  propAt(1,'board',360,518,370,44)
  propAt(1,'globe',854,666,183,50)
  propAt(1,'bench',1500,575,395,70)
  propAt(1,'reading',270,724,204,49)
  propAt(1,'stool',400,840,78,30)
  propAt(1,'crate',510,922,150,42)
  propAt(1,'chair',110,932,152,52)
  propAt(1,'tea',765,900,130,39)
  propAt(1,'lantern',1010,530,70,23)
  propAt(1,'cabinet',1575,837,210,55)
  propAt(1,'crate',1450,976,140,37)
  propAt(1,'stool',1370,710,72,25)
  propAt(1,'crate',1060,940,104,34)
  propAt(1,'plant',1680,970,135,35)
  // III — library: readable seating and shelves at the actual wall base.
  propAt(0,'book',878,686,342,75)
  place(0,'archivist',635,593,52,22,242)
  for(const [x,w] of [[225,290],[530,275],[1510,300]]) propAt(0,'shelf',x,475,w,36)
  propAt(0,'reading',270,748,200,53)
  propAt(0,'chair',102,910,145,48)
  propAt(0,'stool',360,920,78,29)
  propAt(0,'crate',520,969,138,39)
  propAt(0,'crate',554,858,108,32)
  propAt(0,'chair',1005,936,125,44)
  propAt(0,'stool',430,819,78,26)
  propAt(0,'lantern',1015,532,70,23)
  propAt(0,'cabinet',1550,795,230,54)
  propAt(0,'tea',1450,951,140,42)
  propAt(0,'plant',1700,969,132,34)
  // Former 'foreground' pots were drawn beyond their physical footprint.
  // These grounded plants are ordinary collidable, depth-sorted objects.
  for(let j=0;j<3;j++) {
    propAt(j,'plant',84,690,138,35)
    if(j!==0)propAt(j,'plant',1710,698,130,35)
    propAt(j,'plant',36,1005,166,43,{edge:true})
    propAt(j,'plant',1770,1005,166,43,{edge:true})
  }
  snap()
}
function roomCameraY(){
  const f=floor(),local=p.y-f*1100
  if(local<455||local>1015) return clamp(p.y-H*.63,0,Math.max(0,3300-H))
  // Show the tall architecture from the floor into the gallery, rather
  // than cropping the entire arch above the avatar's head.
  return clamp(f*1100+clamp(local-H*.81,0,Math.max(0,1100-H)),0,Math.max(0,3300-H))
}
function snap(){cam.x=clamp(p.x-W/2,0,Math.max(0,1800-W));cam.y=roomCameraY()}
function valid(x,y){
  if(x<85||x>1715||y<455||y>3215)return false
  let v=y%1100
  if(v<455||v>1015)return Math.abs(x-stairs)<96
  return !objects.some(o=>((x-o.x)/(o.w*.46+18))**2+((y-o.y+o.d*.62)/o.d)**2<1)
}
function near(){return objects.filter(o=>labels[o.id]&&Math.hypot((p.x-o.x)/(o.w*.5+80),(p.y-o.y+20)/(o.d+100))<1)
  .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]}
function imageForProp(id){
  return art[id] || ({tea:art.globe,chair:art.sofa,stool:art.crate,reading:art.book,cabinet:art.shelf,lantern:art.globe,crate:art.bench}[id])
}
function prop(o){
  const img=imageForProp(o.id);if(!img)return
  const h=o.w*img.height/img.width
  shadow(o.x,o.y-3,Math.max(16,o.w*.43),Math.max(8,o.d*.55))
  // Light pools are on the floor; localized candle halos stay behind the
  // small flame, not on the outside contour of every sprite.
  if(['map','book','tea','reading','lantern','bar'].includes(o.id))glow(o.x,o.y-h*.73,Math.min(185,o.w*.65),.14+.025*Math.sin(t*4+o.x))
  c.drawImage(img,o.x-o.w/2,o.y-h,o.w,h)
  if(['map','book','lantern'].includes(o.id))glow(o.x,o.y-h*.78,Math.min(62,o.w*.38),.22+.055*Math.sin(t*5+o.x))
}
function line(x1,y1,x2,y2,stroke,w=2){c.strokeStyle=stroke;c.lineWidth=w;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
function ellipse(x,y,rx,ry,fill,stroke,width=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function floorGlow(x,y,rx,ry,strength=.19){c.save();c.translate(x,y);c.scale(1,ry/rx);const g=c.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,`rgba(255,154,67,${strength})`);g.addColorStop(.4,`rgba(200,100,60,${strength*.55})`);g.addColorStop(1,'rgba(200,100,60,0)');c.fillStyle=g;c.fillRect(-rx,-rx,2*rx,2*rx);c.restore()}
function star(x,y,r,points=8){c.beginPath();for(let i=0;i<points*2;i++){let a=-Math.PI/2+i*Math.PI/points,rr=i%2?r*.38:r;c[i?'lineTo':'moveTo'](x+Math.cos(a)*rr,y+Math.sin(a)*rr)}c.closePath()}
function rug(x,y,rx,ry,palette){
  c.save();c.translate(x,y);c.scale(1,ry/rx)
  // Wool rug in perspective: woven borders, compass embroidery, tassels.
  const [base,edge]=palette;ellipse(0,5,rx+7,rx+7,'#210f1baa');ellipse(0,0,rx,rx,base,'#26121b',5)
  for(const [f,w] of [[.98,2.4],[.935,2.2],[.86,3.8],[.79,1.2]])ellipse(0,0,rx*f,rx*f,null,edge,w)
  for(let i=0;i<48;i++){c.save();c.rotate(i*Math.PI/24);c.fillStyle=edge;c.fillRect(rx*.892,-2,rx*.04,4);c.restore()}
  c.fillStyle='#b5735577';c.strokeStyle=edge;c.lineWidth=2.3;star(0,0,rx*.64);c.fill();c.stroke();ellipse(0,0,rx*.19,rx*.19,null,edge,2)
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const px=Math.cos(a)*rx*.72,py=Math.sin(a)*rx*.72;star(px,py,rx*.043,4);c.fillStyle=edge;c.fill()}
  // A subtle deterministic weave (small, not pixel-pattern aliasing).
  c.globalAlpha=.055;for(let i=-Math.floor(rx);i<rx;i+=7){let span=Math.sqrt(Math.max(0,rx*rx-i*i));line(i,-span,i,span,'#efd2a8',.8)}
  c.globalAlpha=.075;for(let i=0;i<320;i++){const a=i*2.399963,r=rx*Math.sqrt(((i*97)%2203)/2203),xx=Math.cos(a)*r,yy=Math.sin(a)*r;c.fillStyle=i%3?'#dca58a':'#190e19';c.fillRect(xx,yy,1.8,1.3)}
  c.restore()
}
function runner(x,y,w,h){
  c.save();c.translate(x,y);c.fillStyle='#210d19a8';c.fillRect(-w/2-3,-h/2+5,w+6,h+7);c.fillStyle='#512133d9';c.fillRect(-w/2,-h/2,w,h);c.lineWidth=2;c.strokeStyle='#c08760';c.strokeRect(-w/2+5,-h/2+5,w-10,h-10);c.strokeRect(-w/2+13,-h/2+11,w-26,h-22)
  for(let j=-h/2+29;j<h/2-20;j+=35){c.save();c.translate(0,j);c.scale(1,.49);star(0,0,17,4);c.fillStyle='#bd8764a0';c.fill();c.restore()}
  for(let i=-w/2+3;i<w/2;i+=8){line(i,-h/2,i,-h/2-5,'#c38b65',1);line(i,h/2,i,h/2+5,'#c38b65',1)}c.restore()
}
function ladder(y){
  c.save();c.translate(stairs,y)
  // Recessed stone-and-oak stairwell, tapered into the gallery; the
  // actual walkable corridor remains at x = stairs, never a fake prop.
  const outline=(pad=0)=>{c.beginPath();c.moveTo(-111-pad,-8);c.lineTo(111+pad,-8);c.lineTo(151+pad,546);c.lineTo(-151-pad,546);c.closePath()}
  outline(16);c.fillStyle='#160b15';c.fill();outline(5);c.fillStyle='#4b3031';c.fill()
  const tile=art.hall,sy=Math.floor(tile.height*.70),sw=Math.floor(tile.width*.28),sh=Math.floor(tile.height*.08)
  for(let i=0;i<27;i++){
    const yy=i*20,w=100+i*1.35, g=c.createLinearGradient(-w,yy,w,yy)
    ;['#35232b','#795448','#987259','#785044','#33212a'].forEach((col,j)=>g.addColorStop(j/4,col))
    c.fillStyle='#1b1018';c.fillRect(-w-5,yy,w*2+10,20);c.fillStyle=g;c.fillRect(-w,yy,w*2,13)
    // Real textured stone/wood treads, subtly varied rather than repeated
    // perfectly flat rectangles. Each texture sample stays in its tread.
    c.save();c.globalAlpha=.46;c.drawImage(tile,Math.floor((i%5)*tile.width*.11),sy,sw,sh,-w,yy,w*2,13);c.restore()
    c.fillStyle='#50353a';c.fillRect(-w,yy+13,w*2,5);line(-w,yy+1,w,yy+1,'#d59b6d84',1.25);line(-w,yy+18,w,yy+18,'#120b13',1.5)
    for(let k=0;k<4;k++)line(-w+18+k*w*.45,yy+4,-w+36+k*w*.45,yy+9,'#43273065',.8)
    // side stone blocks get taller and wider near the viewer
    for(const dir of [-1,1]){const xx=dir*(w+8);c.fillStyle=i%2?'#65453c':'#51383a';c.fillRect(xx-(dir<0?15:0),yy,15,18);line(xx-(dir<0?15:0),yy,xx+(dir>0?15:0),yy,'#9b6b58',1.1)}
  }
  // Deep upper shadow softens the transition into the dark gallery.
  const dark=c.createLinearGradient(0,0,0,310);dark.addColorStop(0,'#1c10217a');dark.addColorStop(1,'#1c102100');c.fillStyle=dark;outline();c.fill()
  for(const dir of [-1,1]){
    line(dir*121,-8,dir*160,548,'#1a1017',19);line(dir*121,-8,dir*160,548,'#77483a',13);line(dir*119,-8,dir*158,548,'#c38b63',3.3)
    for(let i=0;i<=12;i++){
      const yy=i*45, xx=dir*(121+39*i/12), post=i%3===0
      c.fillStyle='#1e131b';c.fillRect(xx-(post?12:5),yy-11,post?24:10,post?33:26);c.fillStyle=post?'#916149':'#624137';c.fillRect(xx-(post?8:3),yy-8,post?16:6,post?28:20)
      line(xx-(post?8:3),yy-8,xx+(post?8:3),yy-8,'#d4a176',post?2.3:1.2)
      if(post){ellipse(xx,yy-9,6.3,4,'#b47a56','#27151d',1.3);if(i%6===0){glow(xx,yy-21,78,.28);ellipse(xx,yy-24,4.4,9,'#ffe0a2','#f9a755',1)}}
    }
  }
  // Bottom newel posts and a shared stone threshold anchor the staircase
  // to the floor, avoiding the appearance of an isolated elevator panel.
  c.fillStyle='#2d1e26';c.fillRect(-172,541,344,12);line(-172,541,172,541,'#9a6955',2.4)
  for(const x of [-159,159]){c.fillStyle='#1e131b';c.fillRect(x-15,520,30,31);c.fillStyle='#8c5c46';c.fillRect(x-11,519,22,28);line(x-11,519,x+11,519,'#d4a177',2.8)}
  c.restore()
}
function wallArchitecture(f,y){
  const key=['wall_library','wall_workshop','wall_hall'][f],img=art[key]
  const shift=(cam.x+W/2-900)*.018
  if(img)c.drawImage(img,-25+shift,y,1850,440)
  else c.drawImage(art.hall,0,0,art.hall.width,Math.round(art.hall.height*396/1024),-25+shift,y,1850,440)
  // Wall plinth visually joins architecture to the textured floor.
  let g=c.createLinearGradient(0,y+395,0,y+470);g.addColorStop(0,'#1b0e1900');g.addColorStop(.52,'#21111b75');g.addColorStop(1,'#1b0e1900');c.fillStyle=g;c.fillRect(0,y+395,1800,75)
  c.fillStyle='#291922';c.fillRect(0,y+423,1800,13);line(0,y+423,1800,y+423,'#9b6150ad',2);line(0,y+436,1800,y+436,'#160d16',2)
}
function ground(){
  c.fillStyle='#130b14';c.fillRect(0,0,1800,3300)
  for(let f=0;f<3;f++){
    const y=f*1100
    if(y>cam.y+H||y+1100<cam.y)continue
    const img=art.hall,sy=Math.round(img.height*395/1024)
    c.drawImage(img,0,sy,img.width,img.height-sy,0,y+420,1800,680)
    // Distinct atmospheric treatment for floors, retaining one consistent
    // stone texture and palette.
    c.fillStyle=['#31182d1f','#351f2818','#270e1514'][f];c.fillRect(0,y+420,1800,680)
    wallArchitecture(f,y)
    const lightEdge=c.createLinearGradient(0,y+423,0,y+1130);lightEdge.addColorStop(0,'#190c1885');lightEdge.addColorStop(.25,'#1b0f1920');lightEdge.addColorStop(.72,'#220d1914');lightEdge.addColorStop(1,'#120a15b5');c.fillStyle=lightEdge;c.fillRect(0,y+423,1800,677)
    if(f===2){rug(875,y+680,314,170,['#642333d8','#c78e60']);rug(265,y+891,210,95,['#4a2534c3','#a9735d']);rug(1500,y+884,235,105,['#4e2537d4','#a8765d'])}
    else if(f===1){rug(854,y+661,253,135,['#55243bd4','#bf8d6a']);runner(321,y+771,208,210);rug(1540,y+844,196,93,['#492538d4','#a4765f'])}
    else {rug(878,y+676,275,145,['#4d2441e0','#c18b67']);rug(266,y+781,220,99,['#54283bc4','#b98365']);runner(1510,y+825,221,225)}
    for(const [lx,ly,rr] of lights[f])floorGlow(lx,y+ly,rr,rr*.48,.18+.025*Math.sin(t*3+lx))
  }
  for(const y of [1015,2115])if(cam.y+H>y-20&&cam.y<y+560)ladder(y)
}
function railing(x1,x2,y){
  if(x2<=x1)return
  // Front balcony rail is anchored to the floor edge. It obscures the
  // avatar only when the avatar walks behind it; there is a gap at stairs.
  c.save();c.fillStyle='#0f0913b8';c.fillRect(x1,y+54,x2-x1,22)
  c.fillStyle='#2d1920';c.fillRect(x1,y+45,x2-x1,14);line(x1,y+45,x2,y+45,'#ad7354',2.4)
  for(let x=x1+20;x<x2-10;x+=41){c.fillStyle='#180e16';c.fillRect(x-6,y+5,12,42);c.fillStyle='#6b4136';c.fillRect(x-4,y+6,8,39);line(x-2,y+8,x-2,y+43,'#a16c4e',1.8);ellipse(x,y+20,7,9,'#71483c','#2b1a20',1)}
  c.fillStyle='#160d15';c.fillRect(x1-2,y-2,x2-x1+4,15);c.fillStyle='#8c5542';c.fillRect(x1,y,x2-x1,6);line(x1,y,x2,y,'#d29d6d',1.8)
  for(let x=x1+4;x<=x2;x+=Math.max(1,(x2-x1)/Math.max(1,Math.round((x2-x1)/240)))){c.fillStyle='#201219';c.fillRect(x-10,y-9,20,70);c.fillStyle='#704c3e';c.fillRect(x-7,y-7,14,66);line(x-5,y-7,x+7,y-7,'#dcac7a',2)}
  c.restore()
}
function foreground(){
  for(let f=0;f<3;f++){
    const y=f*1100
    if(y+1010>=cam.y-85&&y+1010<=cam.y+H+100){
      if(f<2){railing(0,stairs-166,y+1000);railing(stairs+166,1800,y+1000)}else railing(0,1800,y+1000)
    }
    if(y+200>=cam.y-160&&y+200<cam.y+H){
      // Chandeliers are genuinely suspended from a drawn chain into the
      // architecture, not ground-level sprites with fake floating pots.
      if(art.chandelier&&f!==2){const img=art.chandelier,w=175,h=w*img.height/img.width,x=f===0?1040:880;line(x,y-30,x,y+14,'#170e17',5);c.drawImage(img,x-w/2,y+10,w,h);glow(x,y+10+h*.76,130,.13+.02*Math.sin(t*4))}
    }
  }
  c.save();c.translate(cam.x,cam.y)
  const g=c.createRadialGradient(W/2,H*.55,H*.34,W/2,H*.55,W*.74);g.addColorStop(0,'#10051800');g.addColorStop(1,'#0e06137d');c.fillStyle=g;c.fillRect(0,0,W,H)
  // Sparing dust motes, slow and barely lit; restful rather than glitter.
  for(let i=0;i<25;i++){c.fillStyle=`rgba(255,215,136,${.13+.13*Math.sin(i+t)})`;c.beginPath();c.arc(((i*197+Math.sin(t*.5+i)*14-cam.x*.4)%W+W)%W,((i*53-t*6-cam.y*.45)%H+H)%H,1.0,0,Math.PI*2);c.fill()}
  c.restore()
}
