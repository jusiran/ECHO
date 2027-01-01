/* ECHO — Dark Relay. Original, dependency-free 3D expedition simulation.
 * Axis convention: y is up, player x/z are horizontal, y is feet height,
 * yaw=0 faces -z. All physics are performed in world metres. */
const FPS_DASH_CD=1.15,FPS_STEP=.40,FPS_GRAVITY=19,FPS_PLAYER_R=.35
const FPS_WEAPONS={
 pulse:{name:'Импульс',damage:21,range:54,cd:.16,pellets:1,spread:0},
 scatter:{name:'Разлом',damage:12,range:19,cd:.62,pellets:7,spread:.074},
}
const FPS_MONSTERS={
 shade:{radius:.42,height:1.65,hp:58,speed:3.75,range:1.65,windup:.42,recover:.63,damage:13,burst:6.7},
 hound:{radius:.45,height:.82,hp:35,speed:5.8,range:1.8,windup:.29,recover:.52,damage:11,burst:10.4},
 brute:{radius:.65,height:2.15,hp:108,speed:2.75,range:2.25,windup:.65,recover:.85,damage:20,burst:6.1},
 caster:{radius:.43,height:1.8,hp:53,speed:2.9,range:16,windup:.65,recover:1.08,damage:15,burst:0},
}
const fpsGame={active:false,mode:'',arenaIndex:0,arena:null,player:null,enemies:[],projectiles:[],effects:[],events:[],weapon:'pulse',cooldown:0,dashCooldown:0,combo:0,comboTime:0,style:'',styleTime:0,score:0,checkpointScore:0,kills:0,totalKilled:0,deaths:0,gateOpen:false,elapsed:0,prevInput:{},nextId:1,grid:null,shots:0,hits:0,hitFlash:0,hurtFlash:0,recoil:0,muzzle:0,shotFlash:0,time:0}
const fpsClamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const fpsLerp=(a,b,t)=>a+(b-a)*t
const fpsNum=(v,f=0)=>Number.isFinite(v)?v:f
function fpsNormAngle(a){return Math.atan2(Math.sin(a),Math.cos(a))}
function fpsAim(yaw,pitch){const c=Math.cos(pitch);return {x:Math.sin(yaw)*c,y:Math.sin(pitch),z:-Math.cos(yaw)*c}}
function fpsEnemySpec(type){return FPS_MONSTERS[type==='stalker'?'shade':type==='warden'?'caster':type]||FPS_MONSTERS.shade}
function fpsEvent(type,data={}){fpsGame.events.push({type,...data});if(fpsGame.events.length>100)fpsGame.events.splice(0,20)}
function fpsDrainEvents(){return fpsGame.events.splice(0)}
function fpsSpawnValues(spawn){return Array.isArray(spawn)?spawn:[spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch]}
function fpsNewPlayer(spawn){
 const [x,y,z,yaw,pitch]=fpsSpawnValues(spawn)
 return {x,y:y||0,z,yaw:yaw||0,pitch:pitch||0,vx:0,vy:0,vz:0,hp:100,maxHp:100,grounded:true,sliding:false,crouched:false,height:1.8,eyeHeight:1.65,dashTime:0,dashX:0,dashZ:0,slideTime:0,slideX:0,slideZ:0,inv:0,groundTime:.1,jumpBuffer:0,walk:0}
}
function fpsInitArena(index,score){
 const arena=fpsArenas[index];if(!arena)throw Error('FPS arena missing: '+index)
 Object.assign(fpsGame,{arenaIndex:index,arena,player:fpsNewPlayer(arena.spawn),enemies:[],projectiles:[],effects:[],weapon:'pulse',cooldown:0,dashCooldown:0,combo:0,comboTime:0,style:'',styleTime:0,score,checkpointScore:score,kills:0,gateOpen:false,prevInput:{},grid:null,hitFlash:0,hurtFlash:0,recoil:0,muzzle:0,shotFlash:0,time:0})
 const spawns=arena.enemies||arena.enemySpawns||[]
 fpsGame.enemies=spawns.map(s=>{
  const [x,y,z,type]=Array.isArray(s)?s:[s.x,s.y,s.z,s.type]
  const kind=type==='stalker'?'shade':type==='warden'?'caster':type||'shade',spec=fpsEnemySpec(kind)
  return {id:fpsGame.nextId++,type:kind,x,y:y||0,z,hp:spec.hp,maxHp:spec.hp,radius:spec.radius,height:spec.height,yaw:0,phase:'idle',awake:false,windup:0,windTime:0,recover:0,attackTime:0,attackX:0,attackZ:0,attackY:0,struck:false,flash:0,walk:0,path:[],pathDelay:0,stuck:0,vx:0,vz:0}
 })
 fpsGame.player.y=fpsFloorAt(fpsGame.player.x,fpsGame.player.z,fpsGame.player.y,.5)
 fpsGame.grid=fpsBuildGrid();choirInit(fpsGame)
}
function fpsStart(index=0,score=0,phrase=[]){
 fpsGame.phrase=Array.isArray(phrase)&&phrase.length===3&&[0,1,2].every(i=>phrase.includes(i))?phrase.slice():[0,1,2]
 index=fpsClamp(Math.floor(fpsNum(index)),0,fpsArenas.length-1)
 Object.assign(fpsGame,{active:true,mode:'play',elapsed:0,deaths:0,totalKilled:0,shots:0,hits:0,nextId:1,events:[]})
 fpsInitArena(index,Math.max(0,Math.floor(fpsNum(score))))
 fpsEvent('arena',{index,score:fpsGame.score,retry:false,start:true})
 return fpsGame
}
function fpsRetry(){
 if(!fpsGame.active)return false
 fpsGame.deaths++;fpsGame.totalKilled=Math.max(0,fpsGame.totalKilled-fpsGame.kills);fpsGame.mode='play';fpsGame.events=[]
 fpsInitArena(fpsGame.arenaIndex,fpsGame.checkpointScore)
 fpsEvent('arena',{index:fpsGame.arenaIndex,score:fpsGame.score,retry:true})
 return true
}
function fpsExit(){fpsGame.active=false;fpsGame.mode='';fpsGame.events=[];fpsGame.projectiles=[];fpsGame.effects=[];fpsGame.prevInput={}}
function fpsSetPaused(value){if(!fpsGame.active||fpsGame.mode==='dead'||fpsGame.mode==='win')return;if(value&&fpsGame.mode==='play')fpsGame.mode='pause';else if(!value&&(fpsGame.mode==='pause'||fpsGame.mode==='intro'))fpsGame.mode='play';fpsGame.prevInput={}}
function fpsBounds(){
 const b=fpsGame.arena.bounds
 if(Array.isArray(b))return b
 return [b?.minX??-22,b?.maxX??22,b?.minZ??-30,b?.maxZ??12]
}
function fpsRectContains(x,z,q,pad=0){return x>=q.x-q.w/2-pad&&x<=q.x+q.w/2+pad&&z>=q.z-q.d/2-pad&&z<=q.z+q.d/2+pad}
function fpsRampHeight(r,x,z){
 let t=r.dir?.startsWith('x')?(x-r.x)/r.w+.5:(z-r.z)/r.d+.5
 if(r.dir?.endsWith('-'))t=1-t
 return r.y+fpsClamp(t,0,1)*r.rise
}
function fpsFloorAt(x,z,footY=Infinity,step=FPS_STEP){
 let best=0
 if(!fpsGame.arena)return best
 for(const f of fpsGame.arena.floors||[])if(f.y<=footY+step&&fpsRectContains(x,z,f,.045))best=Math.max(best,f.y)
 for(const r of fpsGame.arena.ramps||[])if(fpsRectContains(x,z,r,.045)){const y=fpsRampHeight(r,x,z);if(y<=footY+step)best=Math.max(best,y)}
 // Walkable solid tops: the renderer also draws these tops, never invisible steps.
 for(const s of fpsGame.arena.solids||[])if((s.kind==='platform'||s.walkable===true)&&fpsRectContains(x,z,s,.02)&&s.y+s.h<=footY+step)best=Math.max(best,s.y+s.h)
 return best
}
function fpsCylinderAABB(x,y,z,r,h,s){
 if(y+h<=s.y+.001||y>=s.y+s.h-.001)return false
 const dx=x-fpsClamp(x,s.x-s.w/2,s.x+s.w/2),dz=z-fpsClamp(z,s.z-s.d/2,s.z+s.d/2)
 return dx*dx+dz*dz<r*r-.0000001
}
function fpsBodyBlocked(x,y,z,r,h){
 const [minX,maxX,minZ,maxZ]=fpsBounds()
 if(x-r<minX||x+r>maxX||z-r<minZ||z+r>maxZ)return true
 for(const ramp of fpsGame.arena.ramps||[])if(fpsRectContains(x,z,ramp)&&y<fpsRampHeight(ramp,x,z)-.06)return true
 return (fpsGame.arena.solids||[]).some(s=>fpsCylinderAABB(x,y,z,r,h,s))
}
function fpsMoveHorizontal(a,dx,dz,r,h,step=FPS_STEP){
 let moved=0
 for(const axis of ['x','z']){
  const delta=axis==='x'?dx:dz;if(!delta)continue
  const x=a.x+(axis==='x'?delta:0),z=a.z+(axis==='z'?delta:0)
  const floor=fpsFloorAt(x,z,a.y,step),oldFloor=fpsFloorAt(a.x,a.z,a.y,step)
  // Follow slopes down while grounded; do not snap from a ledge or airborne.
  let y=a.y
  if(a.grounded||a===fpsGame.player&&a.groundTime>0&&a.vy<=0){if(floor>=a.y||a.y-oldFloor<.055&&a.y-floor<=step)y=floor}
  else if(a!==fpsGame.player&&floor>=a.y-step&&floor<=a.y+step)y=floor
  let blocked=fpsBodyBlocked(x,y,z,r,h)
  if(blocked&&(a.grounded||a!==fpsGame.player||a.groundTime>0&&a.vy<=0)){
   // At the lip of a ramp, the round body touches the platform slab before
   // its centre reaches the top. Step up the final reachable few centimetres.
   let lip=y
   for(const s of fpsGame.arena.solids||[])if(s.kind==='platform'&&s.y+s.h<=a.y+step+.02&&s.y+s.h>lip&&fpsCylinderAABB(x,y,z,r,h,s))lip=s.y+s.h
   if(lip>y&&!fpsBodyBlocked(x,lip,z,r,h)){y=lip;blocked=false}
  }
  if(!blocked){a.x=x;a.y=y;a.z=z;moved+=Math.abs(delta)}
  else if(a===fpsGame.player){if(axis==='x')a.vx=0;else a.vz=0}
 }
 return moved
}
function fpsMoveVertical(p,dt){
 const oldY=p.y,v=p.vy;let y=oldY+v*dt
 const floor=fpsFloorAt(p.x,p.z,Math.max(oldY,y),.06)
 p.grounded=false
 if(v<=0&&y<=floor+.01&&oldY>=floor-.10){y=floor;p.vy=0;p.grounded=true}
 if(fpsBodyBlocked(p.x,y,p.z,FPS_PLAYER_R,p.height)){
  // Resolve only the vertical crossing, preserving other-axis movement.
  let limit=v>0?Infinity:-Infinity
  for(const s of fpsGame.arena.solids||[]){
   const dx=p.x-fpsClamp(p.x,s.x-s.w/2,s.x+s.w/2),dz=p.z-fpsClamp(p.z,s.z-s.d/2,s.z+s.d/2)
   if(dx*dx+dz*dz>=FPS_PLAYER_R*FPS_PLAYER_R)continue
   if(v>0&&oldY+p.height<=s.y+.025&&y+p.height>s.y)limit=Math.min(limit,s.y-p.height-.003)
   if(v<=0&&oldY>=s.y+s.h-.025&&y<s.y+s.h)limit=Math.max(limit,s.y+s.h)
  }
  if(Number.isFinite(limit)){y=limit;p.vy=0;if(v<=0)p.grounded=true}else {y=oldY;p.vy=0}
 }
 p.y=Math.max(0,y)
 if(p.y<=.001&&p.vy<=0){p.y=0;p.vy=0;p.grounded=true}
}
function fpsRayBox(o,d,x0,y0,z0,x1,y1,z1,max){
 let near=0,far=max
 for(const [a,lo,hi] of [['x',x0,x1],['y',y0,y1],['z',z0,z1]]){
  if(Math.abs(d[a])<1e-8){if(o[a]<lo||o[a]>hi)return Infinity;continue}
  let l=(lo-o[a])/d[a],r=(hi-o[a])/d[a];if(l>r)[l,r]=[r,l]
  near=Math.max(near,l);far=Math.min(far,r);if(near>far)return Infinity
 }
 return near
}
function fpsRayWalls(o,d,max,extra=0){
 let best=max
 for(const s of fpsGame.arena.solids||[]){
  const t=fpsRayBox(o,d,s.x-s.w/2-extra,s.y-extra,s.z-s.d/2-extra,s.x+s.w/2+extra,s.y+s.h+extra,s.z+s.d/2+extra,best)
  if(t<best)best=t
 }
 // Ramps occupy the volume below their slope. Sample the segment at 0.16m
 // (only over a ramp footprint) so shots cannot travel through the incline.
 for(const r of fpsGame.arena.ramps||[]){
  const enter=fpsRayBox(o,d,r.x-r.w/2,r.y-extra,r.z-r.d/2,r.x+r.w/2,r.y+r.rise+extra,r.z+r.d/2,best)
  if(!Number.isFinite(enter))continue
  for(let t=enter;t<best;t+=.16){const x=o.x+d.x*t,z=o.z+d.z*t,y=o.y+d.y*t
   if(!fpsRectContains(x,z,r,extra))break
   if(y<=fpsRampHeight(r,x,z)+extra&&y>=r.y-extra){best=t;break}
  }
 }
 if(d.y<0&&o.y>=0)best=Math.min(best,-o.y/d.y)
 return best
}
function fpsLineClear(a,b,extra=0){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,dist=Math.hypot(dx,dy,dz)
 if(dist<.0001)return true
 return fpsRayWalls(a,{x:dx/dist,y:dy/dist,z:dz/dist},dist,extra)>=dist-.045
}
function fpsRayEnemy(o,d,e,max){
 const s=fpsEnemySpec(e.type),r=s.radius
 return fpsRayBox(o,d,e.x-r,e.y+.05,e.z-r,e.x+r,e.y+s.height,e.z+r,max)
}
function fpsEffect(type,x,y,z,ttl=.18,data={}){fpsGame.effects.push({type,x,y,z,ttl,maxTtl:ttl,...data});if(fpsGame.effects.length>120)fpsGame.effects.splice(0,15)}
function fpsStyle(label,score){fpsGame.style=label;fpsGame.styleTime=2.2;fpsGame.score+=score;fpsEvent('combo',{style:label,score,combo:fpsGame.combo})}
function fpsHurtEnemy(e,damage,weapon,point){
 if(!e.hp)return
 const p=fpsGame.player,dist=Math.hypot(e.x-p.x,e.z-p.z)
 e.hp=Math.max(0,e.hp-damage);e.flash=.12;e.awake=true;fpsGame.hits++;fpsGame.hitFlash=.14
 fpsEffect('spark',point.x,point.y,point.z,.17,{color:weapon==='scatter'?'#ffcf92':'#f2d2a7'})
 fpsEvent('hit',{enemyId:e.id,damage,weapon,x:point.x,y:point.y,z:point.z})
 if(e.hp>0)return
 e.phase='dead';e.windup=0;fpsGame.kills++;fpsGame.totalKilled++;fpsGame.combo=fpsGame.comboTime>0?fpsGame.combo+1:1;fpsGame.comboTime=3.1
 const bonus=1+Math.min(4,fpsGame.combo-1)*.25
 fpsGame.score+=Math.round((e.type==='brute'?180:e.type==='caster'?130:100)*bonus)
 fpsEffect('burst',e.x,e.y+e.height*.5,e.z,.45,{color:'#b48393',radius:e.radius})
 fpsEvent('kill',{enemyId:e.id,weapon,combo:fpsGame.combo,score:fpsGame.score,x:e.x,y:e.y,z:e.z})
 if(!p.grounded)fpsStyle('ВОЗДУШНЫЙ УДАР',50)
 else if(p.sliding)fpsStyle('СКОЛЬЖЕНИЕ',40)
 else if(dist<=3.8)fpsStyle('ВПЛОТНУЮ',35)
 else if(fpsGame.combo>=3)fpsStyle('СЕРИЯ ×'+fpsGame.combo,25)
 // Restore a small amount of health from close, risky kills only.
 if(dist<=4&&p.hp<p.maxHp){const n=Math.min(8,p.maxHp-p.hp);p.hp+=n;fpsEvent('pickup',{amount:n,hp:p.hp});fpsEffect('ring',p.x,p.y+.1,p.z,.35,{radius:1,color:'#b1b092'})}
}
function fpsShoot(){
 if(fpsGame.gateOpen||fpsGame.cooldown>0||fpsGame.mode!=='play')return false
 const p=fpsGame.player,w=FPS_WEAPONS[fpsGame.weapon];if(!w)return false
 const origin={x:p.x,y:p.y+p.eyeHeight,z:p.z}
 const hits=new Map()
 for(let n=0;n<w.pellets;n++){
  let yaw=p.yaw,pitch=p.pitch
  if(n>0){const a=(n-1)*Math.PI*2/(w.pellets-1);yaw+=Math.cos(a)*w.spread;pitch+=Math.sin(a)*w.spread*.78}
  const d=fpsAim(yaw,pitch);let t=fpsRayWalls(origin,d,w.range),target=null
  for(const e of fpsGame.enemies)if(e.hp>0){const hit=fpsRayEnemy(origin,d,e,t);if(hit<t){t=hit;target=e}}
  if(!n){const hit=choirShot(fpsGame,origin,d,t);if(hit){t=hit;target=null}}
  const point={x:origin.x+d.x*t,y:origin.y+d.y*t,z:origin.z+d.z*t}
  if(n===0||fpsGame.weapon==='scatter')fpsEffect('beam',origin.x,origin.y-.08,origin.z,.10,{tx:point.x,ty:point.y,tz:point.z,weapon:fpsGame.weapon,hit:!!target})
  if(target){
   const old=hits.get(target)||{damage:0,point}
   const fall=fpsGame.weapon==='scatter'?fpsClamp(1-(t-6)*.035,.52,1):1
   old.damage+=Math.round(w.damage*fall);hits.set(target,old)
  }else if(t<w.range-.1&&n===0)fpsEffect('spark',point.x,point.y,point.z,.13,{color:'#cfad91'})
 }
 fpsGame.cooldown=w.cd;fpsGame.recoil=fpsGame.weapon==='scatter'?.18:.08;fpsGame.muzzle=.08;fpsGame.shots++
 const center=fpsGame.effects.findLast?.(e=>e.type==='beam')||{}
 fpsEvent('shot',{weapon:fpsGame.weapon,x:origin.x,y:origin.y,z:origin.z,tx:center.tx??origin.x,ty:center.ty??origin.y,tz:center.tz??origin.z})
 for(const [e,v] of hits)fpsHurtEnemy(e,v.damage,fpsGame.weapon,v.point)
 for(const e of fpsGame.enemies)if(e.hp&&Math.hypot(e.x-p.x,e.z-p.z)<16)e.awake=true
 return true
}
function fpsHurt(amount,source){
 const p=fpsGame.player;if(p.inv>0||fpsGame.mode!=='play')return false
 p.hp=Math.max(0,p.hp-Math.ceil(amount*(fpsGame.deaths>=2?.65:.85)));p.inv=.65;fpsGame.hurtFlash=.35;fpsGame.combo=0;fpsGame.comboTime=0
 fpsEvent('hurt',{amount,hp:p.hp,source})
 if(p.hp<=0){fpsGame.mode='dead';fpsEvent('dead',{index:fpsGame.arenaIndex,score:fpsGame.score,deaths:fpsGame.deaths})}
 return true
}
function fpsBuildGrid(){
 const [x0,x1,z0,z1]=fpsBounds(),cell=.85,nx=Math.ceil((x1-x0)/cell),nz=Math.ceil((z1-z0)/cell),count=nx*nz
 const pass=new Uint8Array(count),elev=new Float32Array(count)
 for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){
  const i=iz*nx+ix,x=x0+(ix+.5)*cell,z=z0+(iz+.5)*cell,y=fpsFloorAt(x,z)
  elev[i]=y;pass[i]=fpsBodyBlocked(x,y,z,.50,1.7)?0:1
 }
 return {x0,z0,cell,nx,nz,pass,elev}
}
function fpsGridIndex(x,z,g){return fpsClamp(Math.floor((x-g.x0)/g.cell),0,g.nx-1)+fpsClamp(Math.floor((z-g.z0)/g.cell),0,g.nz-1)*g.nx}
function fpsGridPoint(i,g){return {x:g.x0+(i%g.nx+.5)*g.cell,z:g.z0+(Math.floor(i/g.nx)+.5)*g.cell,y:g.elev[i]}}
function fpsGridNearest(x,z,y,g){
 let start=fpsGridIndex(x,z,g),best=-1,bestD=Infinity,ix=start%g.nx,iz=Math.floor(start/g.nx)
 for(let DZ=-2;DZ<=2;DZ++)for(let DX=-2;DX<=2;DX++){
  const cx=ix+DX,cz=iz+DZ;if(cx<0||cz<0||cx>=g.nx||cz>=g.nz)continue
  const i=cz*g.nx+cx;if(!g.pass[i])continue
  const p=fpsGridPoint(i,g),d=Math.hypot(p.x-x,p.z-z,(p.y-y)*2)
  if(d<bestD){bestD=d;best=i}
 }
 return best
}
function fpsPath(e,p){
 const g=fpsGame.grid;if(!g)return []
 const start=fpsGridNearest(e.x,e.z,e.y,g),goal=fpsGridNearest(p.x,p.z,p.y,g)
 if(start<0||goal<0||start===goal)return []
 const total=g.nx*g.nz,prev=new Int32Array(total);prev.fill(-1);prev[start]=start
 const queue=new Int32Array(total);let head=0,tail=1;queue[0]=start
 let best=start,bestD=Infinity
 while(head<tail){
  const i=queue[head++],x=i%g.nx,z=Math.floor(i/g.nx),pt=fpsGridPoint(i,g)
  const d=Math.hypot(pt.x-p.x,pt.z-p.z,(pt.y-p.y)*1.5)
  if(d<bestD){bestD=d;best=i}
  if(i===goal){best=i;break}
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const xx=x+dx,zz=z+dz;if(xx<0||zz<0||xx>=g.nx||zz>=g.nz)continue
   const j=zz*g.nx+xx;if(prev[j]>=0||!g.pass[j]||Math.abs(g.elev[i]-g.elev[j])>.57)continue
   prev[j]=i;queue[tail++]=j
  }
 }
 if(best===start)return []
 const path=[];for(let i=best;i!==start&&i>=0;i=prev[i])path.push(fpsGridPoint(i,g))
 return path.reverse()
}
function fpsEnemyCanSee(e,p){
 const s=fpsEnemySpec(e.type),a={x:e.x,y:e.y+s.height*.66,z:e.z},b={x:p.x,y:p.y+p.height*.58,z:p.z}
 return fpsLineClear(a,b,.02)
}
function fpsEnemyMove(e,vx,vz,dt){
 const s=fpsEnemySpec(e.type),oldX=e.x,oldZ=e.z
 fpsMoveHorizontal(e,vx*dt,vz*dt,s.radius,s.height,.34)
 const floor=fpsFloorAt(e.x,e.z,e.y,.34)
 if(e.y>floor+.05)e.y=Math.max(floor,e.y-5.8*dt)
 else if(floor<=e.y+.34)e.y=floor
 const moved=Math.hypot(e.x-oldX,e.z-oldZ);e.walk+=moved
 e.vx=(e.x-oldX)/dt;e.vz=(e.z-oldZ)/dt
 return moved
}
function fpsCasterShot(e){
 const s=fpsEnemySpec(e.type),x=e.x,y=e.y+s.height*.73,z=e.z
 const dx=e.attackX-x,dy=e.attackY-y,dz=e.attackZ-z,n=Math.hypot(dx,dy,dz)||1,speed=11.2
 fpsGame.projectiles.push({id:fpsGame.nextId++,type:'orb',owner:e.id,x,y,z,vx:dx/n*speed,vy:dy/n*speed,vz:dz/n*speed,ttl:3.3,maxTtl:3.3,radius:.15,damage:s.damage})
 fpsEffect('ring',x,y,z,.18,{color:'#b08a9c',radius:.55})
}
function fpsEnemyUpdate(e,dt){
 if(e.hp<=0){e.flash=Math.max(0,e.flash-dt);return}
 const p=fpsGame.player,s=fpsEnemySpec(e.type),dx=p.x-e.x,dz=p.z-e.z,dist=Math.hypot(dx,dz),vertical=Math.abs((p.y+.8)-(e.y+s.height*.55))
 e.flash=Math.max(0,e.flash-dt);e.vx=0;e.vz=0
 if(dist<15||e.awake||fpsEnemyCanSee(e,p))e.awake=true
 if(!e.awake){e.phase='idle';return}
 if(e.phase==='windup'){
  e.windup=Math.max(0,e.windup-dt);e.windTime=e.windup
  if(e.windup<=0){
   if(e.type==='caster'){fpsCasterShot(e);e.phase='recover';e.recover=s.recover;return}
   e.phase='attack';e.attackTime=e.type==='brute'?.27:e.type==='hound'?.22:.18;e.struck=false
  }else return
 }
 if(e.phase==='attack'){
  e.attackTime-=dt
  const ax=e.attackX-e.x,az=e.attackZ-e.z,len=Math.hypot(ax,az)||1
  if(len>.12)fpsEnemyMove(e,ax/len*s.burst,az/len*s.burst,dt)
  if(!e.struck&&Math.hypot(p.x-e.x,p.z-e.z)<s.radius+FPS_PLAYER_R+1.00&&Math.abs((p.y+.6)-(e.y+s.height*.53))<1.10&&fpsEnemyCanSee(e,p)){
   e.struck=true;fpsHurt(s.damage,e.type)
  }
  if(e.attackTime<=0){e.phase='recover';e.recover=s.recover}
  return
 }
 if(e.phase==='recover'){
  e.recover-=dt
  if(e.recover>0)return
  e.phase='chase'
 }
 e.phase='chase'
 const clear=fpsEnemyCanSee(e,p),melee=e.type!=='caster'
 if(clear&&dist<=s.range&&(!melee||vertical<1.25)){
  e.phase='windup';e.windup=s.windup;e.windTime=e.windup;e.windMax=s.windup;e.attackX=p.x;e.attackY=p.y+p.height*.58;e.attackZ=p.z;e.yaw=Math.atan2(dx,-dz);e.struck=false
  fpsEffect('ring',e.x,e.y+.08,e.z,s.windup,{color:'#d29774',radius:e.radius+1})
  return
 }
 // Recompute routes only a few times per second per monster; direct line
 // pursuit is cheap and blends local separation between moving enemies.
 let tx=p.x,tz=p.z
 e.pathDelay-=dt
 if(!clear||vertical>1.3||e.stuck>.25){
  if(e.pathDelay<=0){e.path=fpsPath(e,p);e.pathDelay=.38+(e.id%5)*.045}
  while(e.path.length&&Math.hypot(e.x-e.path[0].x,e.z-e.path[0].z)<.38)e.path.shift()
  if(e.path.length){tx=e.path[0].x;tz=e.path[0].z}
 }
 let ax=tx-e.x,az=tz-e.z,n=Math.hypot(ax,az)||1,vx=ax/n*s.speed,vz=az/n*s.speed
 // A caster avoids getting trapped in melee while waiting for a shot.
 if(e.type==='caster'&&clear&&dist<4){vx=-dx/(dist||1)*s.speed;vz=-dz/(dist||1)*s.speed}
 for(const o of fpsGame.enemies){
  if(o===e||o.hp<=0||Math.abs(o.y-e.y)>1.4)continue
  const ox=e.x-o.x,oz=e.z-o.z,len=Math.hypot(ox,oz),gap=s.radius+o.radius+.18
  if(len>.0001&&len<gap){const f=(gap-len)/gap*4.3;vx+=ox/len*f;vz+=oz/len*f}
 }
 const speed=Math.hypot(vx,vz);if(speed>s.speed*1.12){vx*=s.speed*1.12/speed;vz*=s.speed*1.12/speed}
 if(Math.hypot(vx,vz)>.12)e.yaw=Math.atan2(vx,-vz)
 const movement=fpsEnemyMove(e,vx,vz,dt);e.stuck=movement<dt*.12?e.stuck+dt:Math.max(0,e.stuck-dt*3)
 if(e.stuck>.72){e.pathDelay=0;e.stuck=.25}
}
function fpsProjectiles(dt){
 const p=fpsGame.player,out=[]
 for(const q of fpsGame.projectiles){
  q.ttl-=dt;if(q.ttl<=0)continue
  const speed=Math.hypot(q.vx,q.vy,q.vz),dist=speed*dt,d={x:q.vx/speed,y:q.vy/speed,z:q.vz/speed},rad=q.radius||.15
  const wall=fpsRayWalls(q,d,dist,rad)
  const hit=fpsRayBox(q,d,p.x-FPS_PLAYER_R-rad,p.y-rad,p.z-FPS_PLAYER_R-rad,p.x+FPS_PLAYER_R+rad,p.y+p.height+rad,p.z+FPS_PLAYER_R+rad,dist)
  const t=Math.min(dist,wall,hit);q.x+=d.x*t;q.y+=d.y*t;q.z+=d.z*t
  if(hit<dist+.000001&&hit<=wall){fpsHurt(q.damage,'caster');fpsEffect('burst',q.x,q.y,q.z,.20,{radius:.7,color:'#b997a4'});continue}
  if(wall<dist-.00001){fpsEffect('spark',q.x,q.y,q.z,.22,{color:'#c3a2aa'});continue}
  out.push(q)
 }
 fpsGame.projectiles=out
}
function fpsInputDirection(input,p){
 let x=fpsClamp(fpsNum(input.moveX),-1,1),y=fpsClamp(fpsNum(input.moveY),-1,1),n=Math.max(1,Math.hypot(x,y));x/=n;y/=n
 return {x:Math.cos(p.yaw)*x+Math.sin(p.yaw)*y,z:Math.sin(p.yaw)*x-Math.cos(p.yaw)*y,m:Math.min(1,Math.hypot(x,y))}
}
function fpsPlayerStep(dt,input,edges){
 const p=fpsGame.player,m=fpsInputDirection(input,p)
 p.inv=Math.max(0,p.inv-dt);p.groundTime=p.grounded?.11:Math.max(0,p.groundTime-dt)
 if(edges.jump)p.jumpBuffer=.13;else p.jumpBuffer=Math.max(0,p.jumpBuffer-dt)
 if(p.jumpBuffer>0&&p.groundTime>0&&!p.crouched){p.vy=7.0;p.grounded=false;p.groundTime=0;p.jumpBuffer=0;fpsEvent('jump')}
 if(edges.dash&&fpsGame.dashCooldown<=0){
  const mag=Math.hypot(m.x,m.z);p.dashX=mag>.08?m.x/mag:Math.sin(p.yaw);p.dashZ=mag>.08?m.z/mag:-Math.cos(p.yaw);p.dashTime=.155;fpsGame.dashCooldown=FPS_DASH_CD;p.inv=Math.max(p.inv,.2);p.slideTime=0;p.sliding=false
  fpsEvent('dash',{x:p.x,y:p.y,z:p.z});fpsEffect('ring',p.x,p.y+.1,p.z,.22,{radius:1,color:'#d6b38b'})
 }
 const speed=Math.hypot(p.vx,p.vz)
 if(edges.slide&&p.grounded&&p.slideTime<=0&&speed>3.7&&p.dashTime<=0){
  p.slideX=p.vx/speed;p.slideZ=p.vz/speed;p.slideTime=.56;p.sliding=true;fpsEvent('slide')
 }
 p.crouched=p.slideTime>0||(p.crouched&&fpsBodyBlocked(p.x,p.y,p.z,FPS_PLAYER_R,1.8))
 p.height=p.crouched?.95:1.8
 p.eyeHeight=fpsLerp(p.eyeHeight,p.crouched?.82:1.65,Math.min(1,dt*15))
 if(p.dashTime>0){
  p.dashTime=Math.max(0,p.dashTime-dt);p.vx=p.dashX*19.5;p.vz=p.dashZ*19.5
 }else if(p.slideTime>0){
  p.slideTime=Math.max(0,p.slideTime-dt)
  const s=6+6.6*(p.slideTime/.56);p.vx=p.slideX*s;p.vz=p.slideZ*s
 }else{
  p.sliding=false
  const target=8.6,accel=p.grounded?(m.m>.01?13:10):4.6,a=1-Math.exp(-accel*dt)
  p.vx=fpsLerp(p.vx,m.x*target,a);p.vz=fpsLerp(p.vz,m.z*target,a)
 }
 const prevX=p.x,prevZ=p.z
 fpsMoveHorizontal(p,p.vx*dt,p.vz*dt,FPS_PLAYER_R,p.height)
 // Living monsters occupy physical space; the dash is the deliberate
 // exception, allowing an evasive slide-through without collision damage.
 if(!fpsGame.gateOpen&&p.dashTime<=0&&p.inv<=.05)for(const e of fpsGame.enemies){
  if(e.hp<=0||p.y>=e.y+e.height-.08||p.y+p.height<=e.y+.05)continue
  let dx=p.x-e.x,dz=p.z-e.z,dist=Math.hypot(dx,dz),min=FPS_PLAYER_R+e.radius
  if(dist>=min)continue
  if(dist<.01){dx=prevX-e.x;dz=prevZ-e.z;dist=Math.hypot(dx,dz)||1}
  const x=e.x+dx/dist*(min+.005),z=e.z+dz/dist*(min+.005)
  if(!fpsBodyBlocked(x,p.y,z,FPS_PLAYER_R,p.height)){p.x=x;p.z=z}
  else if(!fpsBodyBlocked(prevX,p.y,prevZ,FPS_PLAYER_R,p.height)){p.x=prevX;p.z=prevZ;p.vx*=.3;p.vz*=.3}
 }
 p.walk+=Math.hypot(p.x-prevX,p.z-prevZ)
 p.vy-=FPS_GRAVITY*dt;fpsMoveVertical(p,dt)
}
function fpsUpdate(dt,input={}){
 if(!fpsGame.active||fpsGame.mode!=='play')return fpsGame
 dt=fpsClamp(fpsNum(dt),0,.10);if(!dt)return fpsGame
 const p=fpsGame.player
 p.yaw=fpsNormAngle(p.yaw+fpsClamp(fpsNum(input.lookX),-3.15,3.15))
 p.pitch=fpsClamp(p.pitch+fpsClamp(fpsNum(input.lookY),-1.6,1.6),-1.38,1.38)
 const edges={}
 for(const k of ['jump','dash','slide','switch']){edges[k]=!!input[k]&&!fpsGame.prevInput[k];fpsGame.prevInput[k]=!!input[k]}
 let weapon=typeof input.weapon==='number'?Object.keys(FPS_WEAPONS)[input.weapon]:input.weapon
 if(edges.switch)weapon=fpsGame.weapon==='pulse'?'scatter':'pulse'
 if(FPS_WEAPONS[weapon]&&weapon!==fpsGame.weapon){fpsGame.weapon=weapon;fpsGame.cooldown=Math.max(fpsGame.cooldown,.15);fpsEvent('weapon',{weapon})}
 const n=Math.max(1,Math.ceil(dt/.0125)),step=dt/n
 for(let i=0;i<n&&fpsGame.mode==='play';i++){
  fpsGame.elapsed+=step;fpsGame.time=fpsGame.elapsed
  for(const k of ['cooldown','dashCooldown','comboTime','styleTime','hitFlash','hurtFlash','recoil','muzzle'])fpsGame[k]=Math.max(0,fpsGame[k]-step)
  fpsGame.shotFlash=fpsGame.muzzle/.08
  if(fpsGame.comboTime<=0)fpsGame.combo=0
  if(fpsGame.styleTime<=0)fpsGame.style=''
  fpsPlayerStep(step,input,i===0?edges:{})
  choirTick(fpsGame,step)
  if(fpsGame.mode!=='play')break
  if(input.fire)fpsShoot();else fpsGame.choir.held=null
  const still=fpsGame.gateOpen||fpsGame.choir.preview||fpsGame.choir.stun||fpsGame.choir.age<2.5
  if(!still)for(const e of fpsGame.enemies){if(fpsGame.mode!=='play')break;fpsEnemyUpdate(e,step)}
  if(!still)fpsProjectiles(step);fpsGame.effects=fpsGame.effects.filter(e=>(e.ttl-=step)>0)
  if(fpsGame.mode!=='play')break

  const gate=fpsGame.arena.gate
  if(fpsGame.gateOpen&&Math.hypot(p.x-gate.x,p.z-gate.z)<(gate.r||1.5)&&Math.abs(p.y-(gate.y||0))<1.0){
   if(fpsGame.arenaIndex+1<fpsArenas.length){
    const index=fpsGame.arenaIndex+1,score=fpsGame.score+250
    fpsInitArena(index,score);fpsEvent('arena',{index,score,retry:false});break
   }
   fpsGame.mode='win';fpsGame.score+=400;fpsEvent('win',{score:fpsGame.score,deaths:fpsGame.deaths,kills:fpsGame.totalKilled});break
  }
 }
 return fpsGame
}

// The route through the foundry is also the musical phrase for this run.
const choirMarks=['△','◇','○']
const choirColors=['#45f9ed','#ffbd41','#f590ff']
function choirInit(g){
 const rooms=[
  [[-8,3.35,-3],[0,1.35,6.4],[8,3.35,-3]],
  [[-9,4.2,-7],[0,5.25,-3],[9,4.2,-7]],
  [[-4.1,5.1,-4],[0,7.2,-6],[4.1,5.1,-4]]
 ]
 g.choir={notes:rooms[g.arenaIndex].map(([x,y,z],i)=>({x,y,z,i})),core:{x:0,y:4.85,z:-5.5,i:3},
  round:0,step:0,age:0,preview:g.arenaIndex?4:0,quiet:0,faults:0,lock:0,
  exposed:0,life:360,wave:3.2,stun:0,clean:true,show:0,last:-10,charged:false}
 if(!g.arenaIndex)g.phrase=[]
}
function choirOrder(g){
 const [a,b,c]=g.phrase
 if(!g.arenaIndex)return g.phrase
 if(g.arenaIndex===1)return g.choir.round?[b,c,a,b]:[a,b,c]
 return [[c,b,a],[a,c,b],[b,a,c,b]][g.choir.round]
}
function choirFinish(g){
 let r=g.choir
 g.gateOpen=true;g.projectiles.length=0
 g.score+=Math.max(0,600-Math.floor(r.age*8))+(r.faults?0:250)
 fpsEvent('gate',{index:g.arenaIndex,...g.arena.gate})
}
function choirBurst(g,n){
 const r=g.choir
 g.player.hp=Math.min(100,g.player.hp+10)
 g.dashCooldown=0;r.stun=1.1;g.projectiles.length=0
 fpsEffect('ring',n.x,n.y,n.z,.45,{radius:3,color:choirColors[n.i]||'#fff3cb'})
 fpsEvent('note',{note:n.i})
}
function choirNote(g,n){
 const r=g.choir
 if(!g.arenaIndex){
  if(g.phrase.includes(n.i))return
  g.phrase.push(n.i)
  const fast=r.age-r.last<3.6
  fpsStyle(fast?'БЫСТРАЯ СВЯЗКА +350':'ПЕЧАТЬ +200',fast?350:200)
  r.last=r.age;choirBurst(g,n)
  if(g.phrase.length===3)choirFinish(g)
  return
 }
 const order=choirOrder(g)
 if(order[r.step]!==n.i){
  r.faults++;r.clean=false;r.show=2.4;r.lock=.55
  fpsEvent('dissonance');fpsHurt(6,'discord')
  return
 }
 r.step++;r.lock=.32;r.quiet=0
 fpsStyle('В ТОН +120',120);choirBurst(g,n)
 if(r.step!==order.length)return
 if(r.clean&&g.arenaIndex===1)g.score+=250
 r.held=null
 if(g.arenaIndex===1)r.clean=true
 r.step=0;r.show=0
 if(g.arenaIndex===2){r.charged=true;r.wave=1.55;r.stun=1.6;return}
 if(++r.round===2)choirFinish(g)
 else r.relay={x:0,y:2.6,z:.65}
}
// Use the central ray only. The scatter cone must never trigger two bells.
function choirShot(g,o,d,limit){
 const r=g.choir
 if(!g.arenaIndex||g.gateOpen||r.lock||r.preview||r.relay||r.charged)return
 let best=limit,pick=null
 for(const n of r.exposed?[r.core]:r.notes){
  let x=n.x-o.x,y=n.y-o.y,z=n.z-o.z,t=x*d.x+y*d.y+z*d.z
  const rad=n.i===3?1.32:1.04
  if(t>0&&t<best&&x*x+y*y+z*z-t*t<rad*rad){best=t;pick=n}
 }
 if(!pick){r.held=null;return}
 if(pick.i!==3){if(r.held===pick.i)return best;r.held=pick.i;choirNote(g,pick)}
 else{
  const cap=240-r.round*120
  r.life=Math.max(cap,r.life-(g.weapon==='pulse'?24:best<12?75:44))
  fpsEvent('hit');r.flash=.12
  if(r.life===cap){
   if(r.clean)g.score+=250;choirBurst(g,pick);r.exposed=0;r.round++;r.clean=true;g.score+=450
   if(!r.life)choirFinish(g)
   else {r.preview=4;r.wave=3.2}
  }
 }
 return best
}
function choirTick(g,dt){
 const r=g.choir,p=g.player
 if(g.gateOpen)return
 r.age+=dt
 for(const k of ['lock','stun','show','flash'])r[k]=Math.max(0,(r[k]||0)-dt)
 if(!g.arenaIndex){
  for(const n of r.notes)if(Math.hypot(n.x-p.x,n.z-p.z)<1.65&&Math.abs(n.y-p.y-1.3)<1.45)choirNote(g,n)
  return
 }
 if(r.relay){
  if(Math.abs(p.y-2.6)<.8&&Math.hypot(p.x,p.z-.65)<1.9){
   choirBurst(g,r.relay);r.relay=null;r.preview=4;r.quiet=0
   fpsStyle('КАМЕРТОН +300',300)
  }
  return
 }
 if(r.preview){
  const idx=Math.floor((4-r.preview)/.94)
  const note=choirOrder(g)[idx]
  if(note!=null&&idx!==r.played){r.played=idx;fpsEvent('tone',{note})}
  r.preview=Math.max(0,r.preview-dt)
  if(!r.preview)r.played=-1
  return
 }
 r.quiet+=dt
 if(g.arenaIndex!==2)return
 if(r.exposed){
  r.exposed=Math.max(0,r.exposed-dt)
  if(!r.exposed){r.life=360-120*r.round;r.preview=4;r.quiet=0;r.wave=3.2;r.faults++;r.clean=false;g.score-=choirOrder(g).length*120}
  return
 }
 // The conductor strikes the whole nave. Timing works on balconies as well.
 r.wave-=dt
 if(r.wave<=0){
  if(p.dashTime>0||p.vy!==0&&p.y-fpsFloorAt(p.x,p.z,p.y,.1)>.38){
   if(r.charged){r.life-=24;fpsStyle('ПАРИРОВАНИЕ',0)}else fpsStyle('В ТАКТ',0)
  }else fpsHurt(13,'wave')
  if(r.charged&&g.mode==='play'){
   r.charged=false;r.exposed=6;r.stun=1.3
   fpsEvent('tone',{note:2})
  }
  r.wave=4.8-.65*r.round
 }
}
