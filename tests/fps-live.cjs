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
// Steer on every rendered frame. Read positions, send only standard axes/buttons.
await p.evaluate(()=>{
 const first=[[0,6.4],[8,7.3],[8,-3],[-8,-3],[-6,-10],[0,-12]]
 const relay=[[-3,11],[-7,10],[-7,4],[-9.25,2],[-9.25,-2],[-2,-1],[0,.65]]
 const exit=[[2.65,-4],[2.65,-7],[0,-9],[0,-13]]
 function pilot(){
  const g=fpsGame,pl=g.player,r=g.choir,i=g.arenaIndex
  if(g.mode!=='play')return
  const path=!i?first:r.relay?relay:i===1&&g.gateOpen?exit:null
  if(path?.length&&Math.hypot(pl.x-path[0][0],pl.z-path[0][1])<1.12)path.shift()
  const walk=path?.length?{x:path[0][0],z:path[0][1]}:g.gateOpen?g.arena.gate:null
  const target=walk||(!i?null:r.exposed?r.core:r.notes[choirOrder(g)[r.step]])
  const axis=(v,d)=>Math.abs(v)<.008?0:Math.sign(v)*(d+(1-d)*Math.min(1,Math.abs(v)))
  let fire=false,dash=false
  mockPad.axes=[0,0,0,0]
  if(target){
   const dx=target.x-pl.x,dz=target.z-pl.z,dist=Math.hypot(dx,dz)
   const yaw=fpsNormAngle(Math.atan2(dx,-dz)-pl.yaw)
   const pitch=(walk?0:Math.atan2(target.y-pl.y-pl.eyeHeight,dist))-pl.pitch
   if(walk){
    mockPad.axes[0]=axis(Math.sin(yaw)*.88,.22)
    mockPad.axes[1]=axis(-Math.cos(yaw)*.88,.22)
    dash=dist>4&&!g.dashCooldown
   }else{
    mockPad.axes[2]=axis(yaw*2.15,.24)
    mockPad.axes[3]=axis(-pitch*2.25,.24)
    fire=!r.preview&&!r.charged&&!r.lock&&Math.hypot(yaw,pitch)*dist<.80
   }
  }
  for(const [k,v] of [[7,fire],[1,dash],[0,r.charged&&r.wave<.44]]){
   mockPad.buttons[k].pressed=!!v;mockPad.buttons[k].value=v?1:0
  }
  requestAnimationFrame(pilot)
 }
 pilot()
})
await p.waitForFunction(()=>fpsGame.mode!=='play',null,{timeout:170000})
let outcome=await p.evaluate(()=>({mode:fpsGame.mode,kills:fpsGame.totalKilled,score:fpsGame.score,arena:fpsGame.arenaIndex,x:fpsGame.player.x,z:fpsGame.player.z}))

await p.evaluate(()=>{mockPad.axes=[0,0,0,0];mockPad.buttons.forEach(b=>{b.pressed=false;b.value=0})})
assert.equal(outcome.mode,'win',JSON.stringify(outcome));assert.ok(outcome.kills<29)
assert.ok(await p.evaluate(()=>state.fpsClears>=1&&state.fpsBest>0&&state.fpsCheckpoint===0&&rumbles.some(r=>r.duration===125)))
await p.waitForFunction(()=>padState.armed&&padState.context==='fps-win');await press(0);await p.waitForFunction(()=>!fpsGame.active&&!paused&&!musicState.audio.paused)
await p.keyboard.press('e');assert.equal(await p.locator('.action-map-card').count(),2);await p.getByRole('button',{name:'Отправиться в архив'}).click();await p.click('#actionPrimary');await p.waitForFunction(()=>act.active&&act.mode==='play'&&!act.audio.paused)
assert.deepEqual(errors,[]);await browser.close();console.log('PASS real Navigator, controller full three-arena clearance, haptics, save, hub and original 2D expedition',outcome)
})().catch(e=>{console.error(e);process.exit(1)})
