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
// Sweep using only player inputs. Skip the enemies, including the last guards.
const result=json(`(()=>{
 fpsStart()
 const visited=[],route=[[0,6.4],[8,7.3],[8,-3],[-8,-3],[-6,-10],[0,-12]]
 const relay=[[-3,11],[-7,10],[-7,4],[-9.25,2],[-9.25,-2],[-2,-1],[0,.65]]
 const exit=[[2.65,-4],[2.65,-7],[0,-9],[0,-13]]
 let frame=0
 for(;frame<7200&&fpsGame.mode==='play';frame++){
  const g=fpsGame,p=g.player,r=g.choir,i=g.arenaIndex
  if(!visited.includes(i))visited.push(i)
  let q=!i?route:r.relay?relay:i===1&&g.gateOpen?exit:null
  if(q?.length&&Math.hypot(p.x-q[0][0],p.z-q[0][1])<.63)q.shift()
  let target=q?.length?{x:q[0][0],z:q[0][1]}:g.gateOpen?g.arena.gate:null
  let shoot=!target&&i&&!r.preview&&!r.lock&&!r.relay
  if(shoot)target=r.exposed?r.core:r.notes[choirOrder(g)[r.step]]
  let input={}
  if(target){
   const dx=target.x-p.x,dz=target.z-p.z,dist=Math.hypot(dx,dz)
   const yaw=Math.atan2(dx,-dz)
   input={lookX:fpsNormAngle(yaw-p.yaw),lookY:(shoot?Math.atan2(target.y-p.y-p.eyeHeight,dist):0)-p.pitch,
   moveY:shoot?0:1,fire:!!shoot,jump:i===2&&r.wave<.35&&p.grounded,
   dash:!shoot&&dist>4&&!g.dashCooldown}
  }
  fpsUpdate(1/60,input)
 }
 return {mode:fpsGame.mode,visited,frame,score:fpsGame.score,kills:fpsGame.totalKilled,pos:[fpsGame.player.x,fpsGame.player.z],r:fpsGame.choir,route,relay,exit}
})()`)
assert.equal(result.mode,'win',JSON.stringify(result))
assert.deepEqual(result.visited,[0,1,2])
assert.ok(result.kills<29)
console.log('PASS three arenas, guarded exits, score',result.score,'kills',result.kills,'seconds',result.frame/60)
// Memory, recovery and replay cannot be bypassed by clearing monsters.
run('fpsStart(1,0,[2,0,1]);fpsGame.enemies.forEach(e=>e.hp=0);fpsUpdate(.1,{})')
assert.equal(run('fpsGame.gateOpen'),false)
assert.deepEqual(json('choirOrder(fpsGame)'),[2,0,1])
run('fpsSetPaused(true);fpsUpdate(.1,{fire:true})')
assert.equal(run('fpsGame.choir.age').toFixed(2),'0.10')
run('fpsSetPaused(false);for(let i=0;i<42;i++)fpsUpdate(.1,{});choirNote(fpsGame,fpsGame.choir.notes[1])')
assert.equal(run('fpsGame.choir.faults'),1)
assert.ok(run('fpsGame.choir.show>0&&fpsGame.choir.step===0'))
run('fpsRetry()')
assert.deepEqual(json('choirOrder(fpsGame)'),[2,0,1])
run('fpsStart(2,0,[2,0,1]);fpsGame.enemies=[];for(let i=0;i<115;i++)fpsUpdate(.1,{})')
assert.deepEqual(json('choirOrder(fpsGame)'),[1,0,2])
assert.ok(run('fpsGame.choir.quiet>7&&fpsGame.player.hp<100'))
run('for(const k of choirOrder(fpsGame))choirNote(fpsGame,fpsGame.choir.notes[k]);for(let i=0;i<80;i++)fpsUpdate(.1,{})')
assert.equal(run('fpsGame.choir.life'),360)
assert.equal(run('fpsGame.score'),0)
assert.equal(run('fpsGame.gateOpen'),false)
console.log('PASS custom phrase, missed note, pause, slow recall, failed damage window, no score farming')
