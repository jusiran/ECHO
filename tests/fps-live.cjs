/* Actual browser entry and full controller-driven expedition. The pilot reads
   game positions to choose inputs but never changes gameplay state/health/map.
   Every action is delivered through navigator.getGamepads() and real RAF. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url')
;(async()=>{const browser=await chromium.launch({executablePath:process.env.ECHO_CHROMIUM||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
const p=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1}),errors=[]
p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')console.log('browser',m.text().slice(0,200))})
await p.addInitScript(()=>{window.mockPads=[];window.rumbles=[];window.mockPad={id:'Xbox Wireless Controller',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false})),vibrationActuator:{effects:['dual-rumble'],playEffect(type,args){rumbles.push({type,...args});return Promise.resolve('complete')},reset(){return Promise.resolve('complete')}}};Object.defineProperty(navigator,'getGamepads',{value:()=>mockPads})})
await p.goto(process.env.ECHO_TEST_URL||pathToFileURL(process.cwd()+'/ECHO.html').href);await p.waitForFunction(()=>$('#new').onclick);await p.click('#new');await p.waitForFunction(()=>!paused)
await p.keyboard.down('d');await p.waitForTimeout(875);await p.keyboard.up('d');assert.equal(await p.evaluate(()=>near()?.id),'map')
await p.keyboard.press('e');assert.equal(await p.locator('.action-map-card').count(),2);await p.getByRole('button',{name:'Войти в Собор резонанса'}).click();await p.waitForFunction(()=>fpsGame.active&&fpsGame.mode==='intro')
await p.screenshot({path:'/tmp/v21-intro.png'})
await p.evaluate(()=>{mockPads=[mockPad]});await p.waitForFunction(()=>padState.connected&&padState.active&&padState.armed&&padState.context==='fps-intro')
const press=async i=>{await p.evaluate(i=>{mockPad.buttons[i].pressed=true;mockPad.buttons[i].value=1},i);await p.waitForFunction(i=>padState.prev[i]===true,i);await p.evaluate(i=>{mockPad.buttons[i].pressed=false;mockPad.buttons[i].value=0},i);await p.waitForFunction(i=>padState.prev[i]===false,i);await p.waitForTimeout(75)}
await press(0);await p.waitForFunction(()=>fpsGame.mode==='play'&&!fpsSession.audio.paused)
await p.screenshot({path:'/tmp/v21-live-arena-1.png'})
const pilot=async(seconds)=>{
 let start=Date.now(),lastArena=-1,lastKills=-1,lastProgress=Date.now(),lastPos=null,stuck=0,steps=0
 while(Date.now()-start<seconds*1000){
 const info=await p.evaluate(({steps,stuck})=>{
 const g=fpsGame,pl=g.player;if(g.mode!=='play')return {mode:g.mode,arena:g.arenaIndex,hp:pl.hp,kills:g.totalKilled,score:g.score}
 const alive=g.enemies.filter(e=>e.hp>0),origin={x:pl.x,y:pl.y+pl.eyeHeight,z:pl.z}
 const dist=e=>Math.hypot(e.x-pl.x,e.z-pl.z),visible=e=>fpsLineClear(origin,{x:e.x,y:e.y+e.height*.58,z:e.z},0)
 const seen=alive.filter(visible).sort((a,b)=>dist(a)-dist(b)),enemy=seen[0]||alive.sort((a,b)=>dist(a)-dist(b))[0]
 const target=enemy||g.arena.gate
 const canSee=!!enemy&&seen.includes(enemy),range=dist(target)
 let dx=target.x-pl.x,dz=target.z-pl.z,dy=(target.y||0)+(enemy?enemy.height*.58:0)-origin.y
 let aimYaw=Math.atan2(dx,-dz),aimPitch=enemy?Math.atan2(dy,Math.hypot(dx,dz)):0
 let yawErr=fpsNormAngle(aimYaw-pl.yaw),pitchErr=aimPitch-pl.pitch
 let tx=target.x,tz=target.z
 if(!canSee){
  const path=fpsPath(pl,target)
  const waypoint=path.find(q=>Math.hypot(q.x-pl.x,q.z-pl.z)>.72)||path[0]
  if(waypoint){tx=waypoint.x;tz=waypoint.z}
 }
 let mx=tx-pl.x,mz=tz-pl.z,n=Math.hypot(mx,mz)||1
 // With a visible opponent, keep moving and circle their attacks; close distance
 // for recovery, retreat briefly when a hound or brute is about to strike.
 if(canSee&&enemy){
  const ux=dx/(range||1),uz=dz/(range||1),circle=(Math.floor(steps/40)%2?1:-1)*.52
  const approach=range>8?.72:range<2.6?-.95:pl.hp<70?.43:.1
  mx=ux*approach-uz*circle;mz=uz*approach+ux*circle;n=Math.max(1,Math.hypot(mx,mz))
  if(fpsBodyBlocked(pl.x+mx*1.1,pl.y,pl.z+mz*1.1,.35,pl.height)){mx=ux*(range<3?-.8:.7);mz=uz*(range<3?-.8:.7);n=Math.max(1,Math.hypot(mx,mz))}
 }
 let localX=(Math.cos(pl.yaw)*mx+Math.sin(pl.yaw)*mz)/n,localY=(Math.sin(pl.yaw)*mx-Math.cos(pl.yaw)*mz)/n
 if(range<.9&&!enemy)localX=localY=0
 const invert=(x,y,dead)=>{let m=Math.min(1,Math.hypot(x,y));if(m<.01)return [0,0];let r=dead+(1-dead)*m;return [x*r/(Math.hypot(x,y)||1),y*r/(Math.hypot(x,y)||1)]}
 const [ax,ay]=invert(localX*.84,localY*.84,.22),[rx,ry]=invert(fpsClamp(yawErr*4.5,-1,1),fpsClamp(pitchErr*5.2,-1,1),.24)
 const fire=canSee&&Math.abs(yawErr)<.14&&Math.abs(pitchErr)<.12
 const switchWeapon=canSee&&range<5&&g.weapon==='pulse'||canSee&&range>11&&g.weapon==='scatter'
 const dodge=canSee&&range<3.6&&g.dashCooldown<=0&&(enemy.phase==='windup'||enemy.phase==='attack')
 const jump=pl.grounded&&(dodge||stuck>12&&steps%5===0)
 return {mode:g.mode,arena:g.arenaIndex,hp:pl.hp,kills:g.totalKilled,remaining:alive.length,score:g.score,shots:g.shots,hits:g.hits,x:pl.x,y:pl.y,z:pl.z,gate:g.gateOpen,axes:[ax,-ay,rx,-ry],fire,switchWeapon,dodge,jump,slide:steps%67===0&&range>5&&canSee}
 },{steps,stuck})
 if(info.mode==='win'||info.mode==='dead'){console.log('pilot result',info);return info}
 if(info.arena!==lastArena){console.log('arena',info.arena+1,'hp',info.hp,'kills',info.kills);lastArena=info.arena;lastProgress=Date.now();await p.screenshot({path:'/tmp/v21-live-arena-'+(info.arena+1)+'.png'})}
 if(info.kills!==lastKills){console.log('kill',info.kills,'hp',info.hp,'remaining',info.remaining);lastKills=info.kills;lastProgress=Date.now()}
 if(lastPos&&Math.hypot(info.x-lastPos.x,info.z-lastPos.z)<.025)stuck++;else stuck=Math.max(0,stuck-1)
 lastPos=info
 await p.evaluate(q=>{mockPad.axes=q.axes;for(const [i,val] of [[7,q.fire],[3,q.switchWeapon],[1,q.dodge],[0,q.jump],[2,q.slide]]){mockPad.buttons[i].pressed=!!val;mockPad.buttons[i].value=val?1:0}},info)
 steps++;await p.waitForTimeout(55)
 if(Date.now()-lastProgress>43000){console.log('pilot stalled',info);return {mode:'stalled',...info}}
 }
 return p.evaluate(()=>({mode:fpsGame.mode,arena:fpsGame.arenaIndex,hp:fpsGame.player.hp,kills:fpsGame.totalKilled,score:fpsGame.score}))
}
let outcome=await pilot(Number(process.env.ECHO_FPS_PILOT_SECONDS||150))
if(outcome.mode==='dead'){await p.evaluate(()=>{mockPad.axes=[0,0,0,0];mockPad.buttons.forEach(b=>{b.pressed=false;b.value=0})});await p.waitForFunction(()=>padState.armed&&padState.context==='fps-dead');await press(3);await p.waitForFunction(()=>fpsGame.mode==='play');outcome=await pilot(140)}
await p.evaluate(()=>{mockPad.axes=[0,0,0,0];mockPad.buttons.forEach(b=>{b.pressed=false;b.value=0})})
assert.equal(outcome.mode,'win',JSON.stringify(outcome));assert.ok(outcome.kills>=29)
assert.ok(await p.evaluate(()=>state.fpsClears>=1&&state.fpsBest>0&&state.fpsCheckpoint===0&&rumbles.some(r=>r.duration===125)))
await p.waitForFunction(()=>padState.armed&&padState.context==='fps-win');await press(0);await p.waitForFunction(()=>!fpsGame.active&&!paused&&!musicState.audio.paused)
await p.keyboard.press('e');assert.equal(await p.locator('.action-map-card').count(),2);await p.getByRole('button',{name:'Отправиться в архив'}).click();await p.click('#actionPrimary');await p.waitForFunction(()=>act.active&&act.mode==='play'&&!act.audio.paused)
assert.deepEqual(errors,[]);await browser.close();console.log('PASS real Navigator, controller full three-arena clearance, haptics, save, hub and original 2D expedition',outcome)
})().catch(e=>{console.error(e);process.exit(1)})
