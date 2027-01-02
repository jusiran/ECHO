/* Backdrop cache, accurate foot-contact shadows, and small player layer.
   Static art is rasterized once at display density instead of scaled and
   reconstructed on every requestAnimationFrame. */
let sceneCache=null, sceneCacheScale=0, glowTile=null, vignetteTile=null, spriteCache=new Map(), footCache=new Map()
function newSurface(w,h,scale=1){
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.ceil(w*scale));canvas.height=Math.max(1,Math.ceil(h*scale));
  const context=canvas.getContext('2d');context.setTransform(scale,0,0,scale,0,0);context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';return {canvas,context,w,h,scale}
}
function bitmapReady(surface){
  // Immutable snapshots let Chromium reuse a decoded/rasterized texture;
  // avoid a live canvas dependency and forced CPU-to-GPU synchronization.
  if(typeof createImageBitmap==='function')createImageBitmap(surface.canvas).then(bitmap=>{if(surface.retired)bitmap.close();else surface.image=bitmap}).catch(()=>{})
  return surface
}
const drawable=surface=>surface.image||surface.canvas
function onSurface(surface,callback){const previous=c;c=surface.context;try{return callback()}finally{c=previous}}
function retireSurface(s){if(s){s.retired=true;s.image?.close();s.image=null}}
function releaseRenderCache(){if(sceneCache)for(const s of [...sceneCache.layers,...sceneCache.murals])retireSurface(s);for(const m of spriteCache.values())for(const item of m.values()){retireSurface(item.sprite);retireSurface(item.shadow)}sceneCache=null;spriteCache.clear()}
function getGlowTile(){
  if(!glowTile){glowTile=newSurface(128,128);onSurface(glowTile,()=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,144,50,1)');g.addColorStop(1,'#ff762000');c.fillStyle=g;c.fillRect(0,0,128,128)})}return glowTile
}
function cachedGlow(x,y,r,a=.25){if(r<=0||a<=0)return;const tile=getGlowTile();c.save();c.globalAlpha=a;c.drawImage(drawable(tile),x-r,y-r,r*2,r*2);c.restore()}
function alphaFeet(img){
  if(footCache.has(img))return footCache.get(img)
  const surface=newSurface(img.width,img.height);surface.context.drawImage(img,0,0);const {data}=surface.context.getImageData(0,0,img.width,img.height)
  const w=img.width,h=img.height,cy=new Int32Array(w);cy.fill(-1);let bottom=-1
  for(let x=0;x<w;x++){for(let y=h-1;y>=0;y--){if(data[(y*w+x)*4+3]>=96){cy[x]=y;bottom=Math.max(bottom,y);break}}}
  // The actual lower envelope, including feet at slightly different
  // heights in perspective. A narrow, scale-aware range avoids drawing
  // fake shadows beneath the armrest or lampshade.
  const depth=Math.max(3,Math.min(h*.11,w*.18));const contacts=[];let start=-1,last=-1,ys=[]
  function flush(){if(start<0)return;const average=ys.reduce((s,v)=>s+v,0)/ys.length;contacts.push({l:start/w,r:(last+1)/w,y:(average+1)/h});start=last=-1;ys=[]}
  for(let x=0;x<w;x++){
    const near=cy[x]>=bottom-depth&&cy[x]>=0
    if(near){if(start<0){start=x;last=x;ys=[cy[x]]}else if(x-last<=3&&Math.abs(cy[x]-ys[ys.length-1])<=depth*.65+1){last=x;ys.push(cy[x])}else{flush();start=last=x;ys=[cy[x]]}}
    else if(start>=0&&x-last>2)flush()
  }flush()
  const valid=contacts.filter(o=>o.r-o.l>=Math.max(.008,2/w));const result={bottom:(bottom+1)/h,contacts:valid.length?valid:[{l:.45,r:.55,y:(bottom+1)/h}]};footCache.set(img,result);return result
}
function spriteSurface(img,w,h,depth){
  const scale=sceneCacheScale||Math.min(2.4,renderScale)
  let maps=spriteCache.get(img);if(!maps){maps=new Map();spriteCache.set(img,maps)}
  const k=`${w}|${h}|${depth}|${scale}`;if(maps.has(k))return maps.get(k)
  const surface=newSurface(w,h,scale);surface.context.drawImage(img,0,0,w,h)
  const feet=alphaFeet(img),px=12,py=10,shadow=newSurface(w+2*px,h+2*py+Math.max(14,depth*.20),scale)
  onSurface(shadow,()=>{
    // Contact shadows directly touch each opaque foot segment. Softness
    // spreads behind and under that segment; there is no detached central
    // ellipse and no second dark blob.
    for(const f of feet.contacts){
      const cx=px+(f.l+f.r)*w/2,cy=py+f.y*h-.9,rx=Math.max(2.3,(f.r-f.l)*w/2+3.0),ry=Math.max(2.0,Math.min(6.6,depth*.11,(f.r-f.l)*w*.22+2.0))
      c.save();c.translate(cx,cy);c.scale(1,ry/rx);const g=c.createRadialGradient(0,0,0,0,0,rx*1.25);g.addColorStop(0,'rgba(18,8,17,.62)');g.addColorStop(.55,'rgba(18,8,17,.36)');g.addColorStop(1,'rgba(18,8,17,0)');c.fillStyle=g;c.fillRect(-rx*1.26,-rx*1.26,rx*2.52,rx*2.52);c.restore()
    }
  })
  const result={sprite:bitmapReady(surface),shadow:bitmapReady(shadow),px,py,feet};maps.set(k,result);return result
}
function paintSprite(img,x,y,w,h,depth){const a=spriteSurface(img,w,h,depth);c.drawImage(drawable(a.shadow),x-a.px,y-a.py,a.shadow.w,a.shadow.h);c.drawImage(drawable(a.sprite),x,y,w,h)}
function spriteInfo(o){
  if(o===p||o.npc){const hero=o===p,walk=hero&&moving,img=art[hero?(walk?'step'+(Math.floor(stride)%4):'hero'):o.id]||art.hero,h=o.h||198,w=h*img.width/img.height;return {img,w,h,x:o.x-w/2,y:o.y-h,depth:o.d||22,flip:hero?p.face:-1}}
  const img=imageForProp(o.id);if(!img)return null;const w=o.w,h=w*img.height/img.width;return {img,w,h,x:o.x-w/2,y:o.y-h,depth:o.d,flip:1}
}
function paintInfo(s,maskOnly=false){
  if(!s)return;const a=spriteSurface(s.img,s.w,s.h,s.depth);c.save();c.translate(s.x+s.w/2,s.y);c.scale(s.flip,1)
  if(!maskOnly)c.drawImage(drawable(a.shadow),-s.w/2-a.px,-a.py,a.shadow.w,a.shadow.h)
  c.drawImage(drawable(a.sprite),-s.w/2,0,s.w,s.h);c.restore()
}
function overlaps(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function cacheCut(surface,x,y){
  // Source/destination match physical pixel density; copy only the portion
  // visible through the camera rather than scaling a massive bitmap again.
  const x1=Math.max(x,cam.x),y1=Math.max(y,cam.y),x2=Math.min(x+surface.w,cam.x+W),y2=Math.min(y+surface.h,cam.y+H)
  if(x2<=x1||y2<=y1)return
  const source=drawable(surface),sx=source.width/surface.w,sy=source.height/surface.h
  c.drawImage(source,(x1-x)*sx,(y1-y)*sy,(x2-x1)*sx,(y2-y1)*sy,x1,y1,x2-x1,y2-y1)
}
function ensureSceneCache(){
  // On high-DPI screens preserve a full-resolution world. Rebuild only
  // when the render density changes meaningfully (resize, not camera pan).
  const target=Math.min(2.4,renderScale)
  if(sceneCache&&Math.abs(sceneCacheScale-target)<.08)return sceneCache
  releaseRenderCache();sceneCacheScale=target;
  const before={W,H,x:cam.x,y:cam.y,t},layers=[],murals=[]
  try{
    W=1800;H=1100;cam.x=0;t=0
    for(let f=0;f<3;f++){
      const base=f*1100;cam.y=base
      const mural=newSurface(1850,440,target)
      onSurface(mural,()=>drawMural(f,0,0));murals.push(bitmapReady(mural))
      const scene=newSurface(1800,1100,target)
      onSurface(scene,()=>{
        c.translate(0,-base);ground(true)
        for(const o of objects){if(o.npc)continue;const info=spriteInfo(o);if(info&&info.y<base+1100&&o.y+36>base)prop(o)}
        staticForeground()
      });layers.push(bitmapReady(scene))
    }
  }finally{W=before.W;H=before.H;cam.x=before.x;cam.y=before.y;t=before.t}
  sceneCache={layers,murals};return sceneCache
}
function paintCachedWorld(){
  const cache=ensureSceneCache();c.fillStyle='#130b14';c.fillRect(cam.x,cam.y,W,H)
  for(let f=0;f<3;f++){
    const y=f*1100;if(y>cam.y+H||y+1100<cam.y)continue
    const shift=(cam.x+W/2-900)*.018
    cacheCut(cache.murals[f],-25+shift,y);cacheCut(cache.layers[f],0,y)
  }
}
// Small independent actor layers retain cached architecture and real depth
// sorting. Only actors on the current viewport are animated/repainted.
const actorOverlays=new Map()
const idleReducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
function npcIdlePose(id,time=t,reduced=idleReducedMotion.matches){
 if(reduced)return {lean:0,lift:0,blink:0}
 const nav=id==='navigator',offset=nav?.35:1.04
 const breath=Math.sin(time*(nav?1.95:1.43)+offset)
 const restCycle=(time+offset)%(nav?9.8:12.4),gesture=restCycle>6&&restCycle<8?Math.sin((restCycle-6)/2*Math.PI)**2:0
 // Breathing is an anchored vertical scale and a tiny shear around the
 // soles, not translation: both feet and contact shadows stay put.
 const lift=(nav?1.65:1.1)*breath+(nav?1.1:.7)*gesture
 const lean=(nav?2.45:1.6)*Math.sin(time*(nav?.87:.65)+offset)+(nav?2.1:-2.3)*gesture
 const period=nav?4.7:5.9,phase=(time+offset)%period,cycle=Math.floor((time+offset)/period)
 const blinkAt=v=>v>=0&&v<.19?Math.sin(v/.19*Math.PI):0
 const blink=Math.max(blinkAt(phase),cycle%3===2?blinkAt(phase-.31):0)
 return {lean,lift,blink}
}
function paintNpc(o,s){
 const a=spriteSurface(s.img,s.w,s.h,s.depth),pose=npcIdlePose(o.id)
 c.save();c.translate(o.x,o.y);c.scale(s.flip,1)
 // The shadow and original feet do not move with the torso animation.
 c.drawImage(drawable(a.shadow),-s.w/2-a.px,-s.h-a.py,a.shadow.w,a.shadow.h)
 c.transform(1,0,-pose.lean/s.h,1+pose.lift/s.h,0,0)
 c.drawImage(s.img,-s.w/2,-s.h,s.w,s.h)
 // Eye and mouth drawings share the animated sprite's source transform.
 c.translate(-s.w/2,-s.h);c.scale(s.w/s.img.width,s.h/s.img.height)
 if(pose.blink>.1)paintNpcBlink(o.id,pose.blink)
 paintDialogueMouth(o.id)
 c.restore()
}
function paintNpcBlink(id,amount){
 const nav=id==='navigator'
 function lid(x0,y0,x1,y1,tx,ty,bx,by,skin){
  const lower=ty+(by-ty)*amount
  c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(tx,ty,x1,y1);c.quadraticCurveTo(bx,lower,x0,y0);c.closePath()
  c.fillStyle=skin;c.fill()
  c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(bx,lower,x1,y1)
  c.strokeStyle=nav?'#41242c':'#35262a';c.lineWidth=1.5;c.lineCap='round';c.stroke()
 }
 c.save()
 if(nav){
  lid(89.3,64.0,113.1,59.1,99.6,49.5,99.4,74.9,'#d58b7c')
  lid(124.7,57.5,136.0,53.6,129.8,49.0,131.7,66.1,'#e1a18a')
 }else{
  lid(83.25,57.0,100.0,53.3,91.0,49.2,90.8,64.8,'#b67e72')
  lid(110.8,53.8,121.6,54.3,116.3,50.4,116.5,63.4,'#c38b7b')
 }
 c.restore()
}
function paintActor(o){
 const s=spriteInfo(o),pad=22,scale=sceneCacheScale||renderScale,area={x:cam.x+Math.floor((s.x-pad-cam.x)*scale)/scale,y:cam.y+Math.floor((s.y-pad-cam.y)*scale)/scale,w:s.w+2*pad+2,h:s.h+2*pad+14}
 if(!overlaps(area,{x:cam.x,y:cam.y,w:W,h:H}))return
 const ow=Math.ceil(area.w*scale),oh=Math.ceil(area.h*scale),key=o===p?'hero':o.id
 let ov=actorOverlays.get(key)
 if(!ov||ov.canvas.width<ow||ov.canvas.height<oh||Math.abs(ov.scale-scale)>.05){
  ov=newSurface(area.w+8,area.h+8,scale);actorOverlays.set(key,ov)
 }
 const ctx=ov.context;ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,ov.canvas.width/scale,ov.canvas.height/scale)
 onSurface(ov,()=>{
  c.translate(-area.x,-area.y)
  if(o.npc)paintNpc(o,s);else paintInfo(s)
  // Furniture remains part of the room cache; mask just the actor pixels
  // hidden by foreground objects. Other moving actors are depth-sorted.
  c.globalCompositeOperation='destination-out'
  for(const front of objects){
   if(front.npc||front.y<=o.y||front.y-o.y>650)continue
   const info=spriteInfo(front);if(info&&overlaps(area,info))paintInfo(info,true)
  }
  for(let f=0;f<3;f++){
   const y=f*1100+1000
   if(area.y+area.h>=y-20&&area.y<=y+85){if(f<2){railing(0,stairs-166,y);railing(stairs+166,1800,y)}else railing(0,1800,y)}
  }
  c.globalCompositeOperation='source-over';c.setTransform(scale,0,0,scale,0,0)
 })
 c.drawImage(ov.canvas,0,0,ow,oh,area.x,area.y,ow/scale,oh/scale)
}
function paintActors(){
 const actors=[p,...objects.filter(o=>o.npc)]
 actors.sort((a,b)=>a.y-b.y)
 for(const o of actors)paintActor(o)
}
function paintAtmosphere(){
  // Screen-space darkening is a CSS compositor gradient, not a 4 MP
  // canvas blend on every frame. Dust still drifts in the world.
  c.save();c.translate(cam.x,cam.y)
  for(let i=0;i<25;i++){c.fillStyle=`rgba(255,215,136,${.13+.13*Math.sin(i+t)})`;c.beginPath();c.arc(((i*197+Math.sin(t*.5+i)*14-cam.x*.4)%W+W)%W,((i*53-t*6-cam.y*.45)%H+H)%H,1.0,0,Math.PI*2);c.fill()}
  c.restore()
}

/* Mouth overlays follow the same animated transform as the eyes and face. */
function paintDialogueMouth(id){
 const d=dialogue,now=performance.now()
 if(d?.id!==id||!d.typing||now>=d.mouthUntil||document.hidden)return
 const progress=clamp((now-d.mouthFrom)/Math.max(1,d.mouthUntil-d.mouthFrom),0,1)
 // Brief opening, sustained vowel, soft closing; no head/body rotation.
 const open=Math.min(1,progress*7,(1-progress)*5)
 if(open<.13)return
 const nav=d.id==='navigator',shape=d.mouthShape
 const gape=(shape==='open'?9:shape==='round'?7:4.7)*open
 c.save()
 c.lineJoin='round';c.lineCap='round';c.lineWidth=.85
 // Exact lip contour of each approved sprite, with a different lower
 // silhouette for each vowel. The resting line remains unaltered.
 c.beginPath()
 if(nav){
  c.moveTo(116.3,80.1);c.bezierCurveTo(121.5,81.7,130.3,79.4,136.6,77.2)
  c.bezierCurveTo(132.4,80.7+gape*.58,123.1,82.0+gape,116.3,80.1)
 }else{
  c.moveTo(105.4,79.0);c.bezierCurveTo(109.8,75.5,115.5,75.0,119.7,76.8)
  c.bezierCurveTo(118.2,79.1+gape*.58,110.7,79.0+gape,105.4,79.0)
 }
 c.closePath();c.fillStyle='#321e24';c.fill();c.strokeStyle=nav?'#63352e':'#49302c';c.stroke()
 if(gape>4.5){
  c.beginPath()
  if(nav){c.moveTo(121,81.6+gape*.43);c.quadraticCurveTo(125.1,82.3+gape*.65,130,80.7+gape*.26)}
  else{c.moveTo(109.4,79.2+gape*.46);c.quadraticCurveTo(112.6,79.8+gape*.67,116.0,78.4+gape*.23)}
  c.strokeStyle=nav?'#ab6259':'#8c5550';c.lineWidth=1.2;c.stroke()
 }
 c.restore()
}
