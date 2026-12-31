const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url')
;(async()=>{const browser=await chromium.launch({executablePath:process.env.ECHO_CHROMIUM||undefined,args:['--no-sandbox']})
const p=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1}),errors=[]
p.on('pageerror',e=>errors.push(String(e)))
await p.addInitScript(()=>{window.rumbleLog=[];window.mockPads=[];window.mockPad={id:'Xbox Wireless Controller',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false})),vibrationActuator:{effects:['dual-rumble'],playEffect(type,args){rumbleLog.push({type,...args});return Promise.resolve('complete')},reset(){rumbleLog.push({reset:true});return Promise.resolve('complete')}}};Object.defineProperty(navigator,'getGamepads',{value:()=>mockPads})})
await p.goto(process.env.ECHO_TEST_URL||pathToFileURL(process.cwd()+'/ECHO.html').href);await p.waitForFunction(()=>$('#new').onclick);await p.click('#new');await p.waitForFunction(()=>!paused)
await p.keyboard.down('d');await p.waitForTimeout(875);await p.keyboard.up('d');assert.equal(await p.evaluate(()=>near()?.id),'map')
await p.keyboard.press('e');await p.getByRole('button',{name:'Отправиться в архив'}).click();await p.click('#actionPrimary')
await p.waitForFunction(()=>act.active&&act.audio&&!act.audio.paused&&sfx.ctx?.state==='running'&&['1','2','3'].every(i=>sfx.buffers['archive-contact-'+i]))
// Count real renderer calls, including a creature across a physical wall and all dots.
for(const room of [0,1]){
 const map=await p.evaluate(room=>{actionRoom(room);act.mode='pause';act.enemies.forEach(e=>{e.phase='recover';e.timer=30});const ctx=$('#actionCanvas').getContext('2d'),rg=$('#actionRadar').getContext('2d'),real=ctx.drawImage,arc=rg.arc,live=[],dots=[]
 ctx.drawImage=function(...args){const found=act.enemies.find(e=>e.hp&&Math.abs(this.getTransform().e-(act.cam.x+e.x*act.cam.s)*act.cam.d)<1.5&&Math.abs(this.getTransform().f-(act.cam.y+e.y*act.cam.s)*act.cam.d)<7);if(found&&[...actorInkCache.values()].includes(args[0]))live.push(found.id);return real.apply(this,args)}
 rg.arc=function(x,y,r,...rest){if(r===2.7)dots.push([x,y]);return arc.call(this,x,y,r,...rest)}
 try{actionDraw(performance.now()/1000)}finally{ctx.drawImage=real;rg.arc=arc}
 const expected=act.enemies.filter(e=>e.x*act.cam.s+act.cam.x>-110&&e.x*act.cam.s+act.cam.x<innerWidth+110&&e.y*act.cam.s+act.cam.y>-110&&e.y*act.cam.s+act.cam.y<innerHeight+110)
 return {dots,live,expected:expected.map(e=>e.id),blocked:expected.filter(e=>!actionSightLOS(act.x,act.y,e.x,e.y)).map(e=>e.id),count:act.enemies.length,allVisible:act.enemies.every(e=>actionVisible(e.x,e.y)),fog:!!$('#actionFog')}
 },room)
 assert.equal(map.dots.length,map.count);assert.ok(map.allVisible&&!map.fog);assert.ok(map.blocked.length>0&&map.blocked.every(id=>map.live.includes(id)),JSON.stringify(map));assert.ok(map.expected.every(id=>map.live.includes(id)),JSON.stringify(map))
 await p.screenshot({path:'/tmp/v19-map-floor-'+(room+1)+'.png'})
 console.log('PASS floor',room+1,'all radar dots',map.count,'visible across walls',map.blocked.length)
}
await p.evaluate(()=>{window.sfxLog=[];const real=effectsPlay;effectsPlay=(name,level,rate)=>{const played=real(name,level,rate);sfxLog.push({name,played});return played};mockPads=[mockPad]})
await p.waitForFunction(()=>padState.connected&&padState.armed)
const setup=async mode=>{await p.evaluate(mode=>{
 actionRoom(0);act.mode='play';act.x=135;act.y=mode==='wall'?456:515;act.angle=mode==='wall'?-Math.PI/2:0;act.aim=null;act.screenAim=null;act.padAim=true;act.padAngle=act.angle;act.hitStop=0
 for(const e of act.enemies){e.hp=0;e.phase='recover';e.timer=30;e.alert=false}
 const e=act.enemies[0];e.hp=1;e.type='shade';e.x=mode==='wall'?135:mode==='whiff'?300:199;e.y=mode==='wall'?381:515
 if(mode==='multi'){const z=act.enemies[1];z.hp=1;z.type='hound';z.x=157;z.y=act.y-58}
 actionCamera(1,true);sfxLog=[];rumbleLog=[]
 },mode);await p.waitForFunction(()=>padState.active&&padState.armed&&padState.context==='action')}
const strike=async()=>{await p.evaluate(()=>{mockPad.buttons[7].pressed=true;mockPad.buttons[7].value=1});await p.waitForTimeout(70);await p.evaluate(()=>{mockPad.buttons[7].pressed=false;mockPad.buttons[7].value=0})}
const result=()=>p.evaluate(()=>({hp:act.enemies[0].hp,hits:act.sweepHits,contacts:sfxLog.filter(e=>e.name.startsWith('archive-contact-')),whiffs:sfxLog.filter(e=>e.name==='archive-slash'),pulses:rumbleLog.filter(e=>e.duration>0),impact:act.impacts.length,stop:act.hitStop}))
await setup('hit');await strike();await p.waitForFunction(()=>act.sweepHits===1)
let r=await result();assert.equal(r.hp,0);assert.equal(r.contacts.length,1);assert.ok(r.contacts[0].played&&r.whiffs[0].played);assert.equal(r.pulses.length,1);assert.equal(r.pulses[0].duration,125);assert.ok(r.impact>0)
await p.screenshot({path:'/tmp/v19-contact.png'})
await p.waitForFunction(()=>act.wind===0&&act.slash===0);console.log('PASS real trigger hit with decoded contact sound, localized impact, one haptic pulse',r)
await setup('whiff');await strike();await p.waitForFunction(()=>act.misses>0);r=await result();assert.equal(r.hp,1);assert.equal(r.contacts.length,0);assert.equal(r.pulses.length,0);assert.equal(r.whiffs.length,1)
await setup('wall');await strike();await p.waitForFunction(()=>act.misses>0);r=await result();assert.equal(r.hp,1);assert.equal(r.contacts.length,0);assert.equal(r.pulses.length,0)
console.log('PASS whiff and wall block no contact audio/haptic')
await setup('multi');await strike();await p.waitForFunction(()=>act.slash===0&&act.wind===0);r=await result();assert.equal(r.hits,2);assert.ok(r.pulses.length>=1&&r.pulses.length<=2);assert.ok(r.contacts.length>=1&&r.contacts.length<=2)
await setup('hit');await p.evaluate(()=>{state.padRumble=false});await strike();await p.waitForFunction(()=>act.sweepHits===1);r=await result();assert.equal(r.contacts.length,1);assert.equal(r.pulses.length,0)
await setup('hit');await p.evaluate(()=>{state.padRumble=true;delete mockPad.vibrationActuator});await strike();await p.waitForFunction(()=>act.sweepHits===1);r=await result();assert.equal(r.contacts.length,1);assert.equal(r.pulses.length,0)
assert.deepEqual(errors,[]);await browser.close();console.log('PASS multi-hit bounded, disabled/unsupported rumble, contact independently audible')
})().catch(e=>{console.error(e);process.exit(1)})
