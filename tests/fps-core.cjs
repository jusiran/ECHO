const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const ctx=vm.createContext({console,Math});const root=path.join(__dirname,'../echo')
vm.runInContext(fs.readFileSync(path.join(root,'fps-layout.js'),'utf8')+fs.readFileSync(path.join(root,'fps-core.js'),'utf8'),ctx)
const run=s=>vm.runInContext(s,ctx)
const json=s=>JSON.parse(JSON.stringify(run(s)))
run('fpsStart()')
assert.equal(run('fpsGame.enemies.length'),7)
run('for(let i=0;i<35;i++)fpsUpdate(1/60,{moveX:1})')
assert.ok(run('fpsGame.player.x')>3)
run('fpsUpdate(1/60,{jump:true})')
assert.ok(run('fpsGame.player.y')>0)
run('for(let i=0;i<20;i++)fpsUpdate(1/60,{})')
assert.ok(run('fpsGame.player.y')>.9)
run('fpsUpdate(1/60,{dash:true,moveY:1})')
assert.ok(run('fpsGame.dashCooldown')>1)
assert.ok(run('fpsGame.player.dashTime')>0)
assert.ok(run('fpsDrainEvents().some(e=>e.type==="dash")'))
// Verify slide is a real low-profile moving state, not a camera-only effect.
run('fpsStart();for(let i=0;i<30;i++)fpsUpdate(1/60,{moveX:1});fpsUpdate(1/60,{moveX:1,slide:true})')
assert.ok(run('fpsGame.player.sliding&&fpsGame.player.height===.95'))
assert.ok(run('fpsDrainEvents().some(e=>e.type==="slide")'))
// Walls stop movement, even during sustained forward impulses.
run('fpsStart();for(let i=0;i<260;i++)fpsUpdate(1/60,{moveY:-1})')
assert.ok(run('fpsGame.player.z<=fpsGame.arena.bounds[3]-.34'))
// Test the actual first arena's visible left ramp and platform, using normal
// input directions from a setup at the ramp's foot (no position teleport in trace).
run('fpsStart();for(const e of fpsGame.enemies){e.awake=false;e.hp=0};Object.assign(fpsGame.player,{x:-8.05,y:0,z:7.7,yaw:0,vx:0,vz:0});for(let i=0;i<100;i++)fpsUpdate(1/60,{moveY:1})')
assert.ok(run('fpsGame.player.y')>2.0,JSON.stringify(json('fpsGame.player')))
assert.ok(run('fpsGame.player.z')<1)
console.log('PASS player momentum, jump, dash, physical slide, walls, actual ramp and platform')
// Arrange one fictional monster behind an actual solid column. Ray origin
// and target positioning are test fixtures; shooting is through the public input.
run('fpsStart();for(const e of fpsGame.enemies)e.hp=0;let e=fpsGame.enemies[0];Object.assign(e,{hp:58,maxHp:58,type:"shade",radius:.42,height:1.65,x:-3.8,z:1,y:0,phase:"recover",recover:99});Object.assign(fpsGame.player,{x:-3.8,y:0,z:6,yaw:0,pitch:Math.atan2(-.8,5)});fpsDrainEvents();fpsUpdate(1/60,{fire:true})')
assert.equal(run('fpsGame.enemies[0].hp'),58);assert.equal(run('fpsDrainEvents().some(e=>e.type==="hit")'),false)
run('Object.assign(fpsGame.player,{x:-2,y:0,z:6,yaw:0,pitch:Math.atan2(-.8,5)});Object.assign(fpsGame.enemies[0],{x:-2,z:1});fpsGame.cooldown=0;fpsUpdate(1/60,{fire:true})')
assert.ok(run('fpsGame.enemies[0].hp')<58)
assert.ok(run('fpsDrainEvents().some(e=>e.type==="hit")'))
// Close scatter shot kills a monster; heal is limited to 8, not unlimited.
run('fpsStart();for(const e of fpsGame.enemies)e.hp=0;Object.assign(fpsGame.enemies[0],{hp:35,maxHp:35,x:0,y:0,z:9,phase:"recover",recover:99});fpsGame.player.hp=75;fpsGame.weapon="scatter";fpsGame.player.pitch=Math.atan2(-1.15,2.6);fpsDrainEvents();fpsUpdate(1/60,{fire:true})')
assert.equal(run('fpsGame.enemies[0].hp'),0);assert.equal(run('fpsGame.player.hp'),83)
assert.ok(run('fpsDrainEvents().some(e=>e.type==="pickup")'))
console.log('PASS real shot wall occlusion, confirmed hit events, close-range scatter recovery')
run('fpsStart(1,1500);for(let i=0;i<60*28&&fpsGame.mode==="play";i++)fpsUpdate(1/60,{})')
assert.equal(run('fpsGame.mode'),'dead');assert.equal(run('fpsGame.player.hp'),0)
run('fpsRetry()')
assert.equal(run('fpsGame.mode'),'play');assert.equal(run('fpsGame.player.hp'),100);assert.equal(run('fpsGame.arenaIndex'),1);assert.equal(run('fpsGame.score'),1500);assert.equal(run('fpsGame.deaths'),1)
console.log('PASS enemy pressure, death and arena checkpoint retry')
// Complete all three actual levels without mutating HP, positions or enemies:
// a deterministic input bot aims normal view deltas, moves, switches weapons,
// fires, jumps and dashes. This is a feasibility test, not a human skill test.
const result=json(`(()=>{fpsStart(); let prior=-1,frames=0,path=[],pathDelay=0,visited=[]
 for(let i=0;i<60*220&&fpsGame.mode==='play';i++){
  const p=fpsGame.player,live=fpsGame.enemies.filter(e=>e.hp>0)
  if(prior!==fpsGame.arenaIndex){prior=fpsGame.arenaIndex;visited.push(prior);path=[];pathDelay=0}
  const visible=live.filter(e=>fpsLineClear({x:p.x,y:p.y+p.eyeHeight,z:p.z},{x:e.x,y:e.y+e.height*.55,z:e.z})).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))
  const e=visible[0];let tx,tz
  if(e){const dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz)||.01,side=Math.sin(i/110)>0?1:-1;tx=p.x;tz=p.z
   if(d<6){tx+=-dx/d*3+dz/d*side*1.6;tz+=-dz/d*3-dx/d*side*1.6}else{tx+=dz/d*side*2;tz-=dx/d*side*2}
  }else{const goal=live.length?live.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z,a.y-p.y)-Math.hypot(b.x-p.x,b.z-p.z,b.y-p.y))[0]:fpsGame.arena.gate
   if(--pathDelay<=0||!path.length){path=fpsPath(p,goal);pathDelay=24}
   while(path.length&&Math.hypot(path[0].x-p.x,path[0].z-p.z)<.43)path.shift()
   const t=path[0]||goal;tx=t.x;tz=t.z
  }
  const ax=e?e.x:tx,az=e?e.z:tz,ay=e?e.y+e.height*.58:p.y+p.eyeHeight,dy=ay-p.y-p.eyeHeight,dx=ax-p.x,dz=az-p.z,yaw=Math.atan2(dx,-dz),pitch=Math.atan2(dy,Math.hypot(dx,dz))
  let mx=tx-p.x,mz=tz-p.z,mag=Math.hypot(mx,mz)||1;mx/=mag;mz/=mag
  fpsUpdate(1/60,{moveX:mx*Math.cos(yaw)+mz*Math.sin(yaw),moveY:mx*Math.sin(yaw)-mz*Math.cos(yaw),lookX:fpsNormAngle(yaw-p.yaw),lookY:pitch-p.pitch,fire:!!e,weapon:e&&Math.hypot(dx,dz)<5?'scatter':'pulse',jump:i%173===0,dash:!!e&&e.phase==='windup'&&Math.hypot(dx,dz)<3&&fpsGame.dashCooldown<=0})
  frames=i
 }
 return {mode:fpsGame.mode,arena:fpsGame.arenaIndex,kills:fpsGame.totalKilled,score:fpsGame.score,hp:fpsGame.player.hp,seconds:frames/60,visited}
})()`)
assert.equal(result.mode,'win',JSON.stringify(result));assert.equal(result.kills,29);assert.deepEqual(result.visited,[0,1,2]);assert.ok(result.score>1000)
console.log('PASS all three actual arenas completed using ordinary input controls',result)
