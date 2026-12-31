const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url')
;(async()=>{const browser=await chromium.launch({executablePath:process.env.ECHO_CHROMIUM||undefined,args:['--no-sandbox']})
 const p=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1}),errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.goto(process.env.ECHO_TEST_URL||pathToFileURL(process.cwd()+'/ECHO.html').href);await p.waitForFunction(()=>$('#new').onclick);await p.click('#new');await p.waitForFunction(()=>!paused)
 await p.keyboard.down('d');await p.waitForTimeout(875);await p.keyboard.up('d');assert.equal(await p.evaluate(()=>near()?.id),'map')
 await p.keyboard.press('e');await p.getByRole('button',{name:'Отправиться в архив'}).click();await p.click('#actionPrimary')
 await p.waitForFunction(()=>act.active&&act.audio&&!act.audio.paused)
 const setup=()=>p.evaluate(()=>{
  actionRoom(0);act.mode='play';act.x=135;act.y=515;act.aim=null;act.screenAim=null;act.angle=0;act.lastVX=act.lastVY=0;act.hitStop=0
  for(const e of act.enemies){e.phase='recover';e.timer=30;e.alert=false;e.hp=0}
  const coords=[[-1.40,65],[-.78,67],[0,71],[.78,67],[1.40,65],[Math.PI,45],[0,150]]
  coords.forEach(([a,r],i)=>{const e=act.enemies[i];e.hp=1;e.x=act.x+Math.cos(a)*r;e.y=act.y+Math.sin(a)*r;e.type=['hound','shade','brute','ranged'][i%4]})
  actionCamera(1,true);actionVisionUpdate(1,true)
  return coords.map((_,i)=>({x:act.enemies[i].x,y:act.enemies[i].y,valid:actionValid(act.enemies[i].x,act.enemies[i].y,actionEnemyStats[act.enemies[i].type].r)}))
 })
 let coords=await setup();assert.ok(coords.slice(0,5).every(e=>e.valid),'targets at legal walkable positions')
 let aim=await p.evaluate(()=>({x:act.cam.x+(act.x+150)*act.cam.s,y:act.cam.y+act.y*act.cam.s}))
 await p.mouse.click(aim.x,aim.y)
 // Move pointer immediately behind hero: direction committed to the original click.
 await p.mouse.move(aim.x-300,aim.y)
 await p.waitForFunction(()=>act.sweepHits>=1)
 const early=await p.evaluate(()=>({hits:act.sweepHits,hp:act.enemies.slice(0,7).map(e=>e.hp),angle:act.slashAngle}));assert.ok(early.hits>=1&&early.hits<5,'hits proceed over time, not one instantaneous whole cone')
 await p.screenshot({path:'/tmp/v15-sweep-live-early.jpg'})
 await p.waitForFunction(()=>act.slash<=0&&act.wind<=0)
 const final=await p.evaluate(()=>({hp:act.enemies.slice(0,7).map(e=>e.hp),hits:act.sweepHits,score:act.score,angle:act.slashAngle,trace:act.sweepTrace.length}))
 assert.deepEqual(final.hp,[0,0,0,0,0,1,1],'all five positions across broad arc, rear/out-of-range survive')
 assert.equal(final.hits,5);assert.equal(final.score,1500);assert.ok(Math.abs(final.angle)<.05)
 console.log('PASS actual mouse: both outer edges, center and intermediate positions, five kills, no rear/far hit, aim lock, no stacked score',final)
 // Existing real wall block: horizontal wall x48..250 y400..424.
 await p.evaluate(()=>{actionRoom(0);act.x=135;act.y=456;act.angle=-Math.PI/2;act.screenAim=null;act.aim=null;act.enemies.forEach(e=>{e.hp=0;e.phase='recover';e.timer=30});const e=act.enemies[0];e.hp=1;e.x=135;e.y=381;e.type='shade';actionSlash();for(let i=0;i<35;i++)actionUpdate(.012)})
 assert.equal(await p.evaluate(()=>act.enemies[0].hp),1,'wall blocks the swept blade')
 // Fast moving target crosses the blade between sampled positions; frozen at start
 // outside attack area, enters center as actual sweep advances in the same interval.
 let crossed=await p.evaluate(()=>{
  actionRoom(0);act.x=135;act.y=515;act.angle=act.slashAngle=0;act.enemies.forEach(e=>{e.hp=0;e.phase='recover';e.timer=30});const e=act.enemies[0];e.type='hound';e.hp=1;e.x=235;e.y=443;act.sweepHits=0;act.sweepTrace=[]
  actionAdvanceSweep(.25,.65,0,1,135,515,135,515)
  const before=e.hp;e.x=204;e.y=515;const hit=actionSweepContact(e,235,443)
  return {before,hit,hp:e.hp,hits:act.sweepHits}
 })
 assert.equal(crossed.before,1);assert.equal(crossed.hit,true);assert.equal(crossed.hp,0);assert.equal(crossed.hits,1)
 // Deliberate full skipped animation step exercises both endpoints and all samples.
 await setup();let skipped=await p.evaluate(()=>{act.angle=0;actionSlash();actionUpdate(.27);return {hp:act.enemies.slice(0,7).map(e=>e.hp),hits:act.sweepHits,trace:act.sweepTrace.length,cool:act.cool}})
 assert.deepEqual(skipped.hp,[0,0,0,0,0,1,1]);assert.equal(skipped.hits,5);assert.ok(skipped.trace>=30&&skipped.cool>0)
 console.log('PASS wall block, moving-target crossing, skipped-frame whole sweep',crossed,skipped)
 // Screenshot the actual renderer at three active progress points, using recorded contact samples.
 await setup();await p.evaluate(()=>{act.mode='pause';act.angle=act.slashAngle=0;act.sweepTrace=[];act.sweepHits=0;act.wind=0;act.cool=.5;act.lastVX=act.lastVY=0})
 for(const t of [.18,.52,.86]){
 await p.evaluate(t=>{act.sweepTrace=[];act.slash=ACTION_SWING*(1-t);actionAdvanceSweep(0,t,0,1,act.x,act.y,act.x,act.y);actionDraw(performance.now()/1000)},t)
 await p.screenshot({path:'/tmp/v15-sweep-phase-'+Math.round(t*100)+'.jpg'})
 }
 assert.deepEqual(errors,[]);await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
