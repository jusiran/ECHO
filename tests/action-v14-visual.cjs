const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),fs=require('fs')
;(async()=>{const browser=await chromium.launch({executablePath:process.env.ECHO_CHROMIUM||undefined,args:['--no-sandbox']})
 const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:2}),errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.goto(process.env.ECHO_TEST_URL||pathToFileURL(process.cwd()+'/ECHO.html').href);await page.waitForFunction(()=>$('#new').onclick);await page.click('#new');await page.waitForFunction(()=>!paused)
 await page.keyboard.down('d');await page.waitForTimeout(875);await page.keyboard.up('d');assert.equal(await page.evaluate(()=>near()?.id),'map')
 await page.keyboard.press('e');await page.getByRole('button',{name:'Отправиться в архив'}).click();await page.click('#actionPrimary')
 await page.waitForFunction(()=>act.active&&act.audio&&!act.audio.paused)
 assert.ok(await page.evaluate(()=>act.enemies.some(e=>!actionVisible(e.x,e.y))&&act.enemies.some(e=>actionVisible(e.x,e.y))))
 const alpha=await page.evaluate(()=>{let max=0;const g=act.fog.getContext('2d'),d=g.getImageData(0,0,act.fog.width,act.fog.height).data;for(let i=3;i<d.length;i+=4)max=Math.max(max,d[i]);return max})
 assert.ok(alpha<=85,'unexplored architecture opacity is no more than one third')
 await page.screenshot({path:'/tmp/v14-map-floor1.jpg'})
 await page.evaluate(()=>{act.mode='pause';act.x=520;act.y=520;actionCamera(1,true);actionVisionUpdate(1,true);act.enemies.forEach(e=>{e.phase='recover';e.timer=30});act.screenAim=null;act.aim=null;act.lastVX=act.lastVY=0})
 const crops=[]
 for(const [name,dir] of [['right',0],['left',Math.PI],['up',-Math.PI/2],['down',Math.PI/2]])for(let frame=0;frame<5;frame++){
 const info=await page.evaluate(({dir,frame})=>{act.angle=act.slashAngle=dir;act.facing=Math.cos(dir)>=0?1:-1;act.wind=act.slash=act.cool=0;if(frame===1){act.wind=.05;act.cool=.56}else if(frame===2){act.slash=.10;act.cool=.48}else if(frame===3){act.slash=.04;act.cool=.42}else if(frame===4){act.cool=.34}
 const p=actionHeroPose(),ctx=$('#actionCanvas').getContext('2d'),draw=ctx.drawImage,trans=ctx.translate
 let spriteMatrix=null,overlay=null
 ctx.drawImage=function(...args){const m=this.getTransform();if(args[0]===art.step2&&args.length===9)overlay={x:m.e,y:m.f};else if(args[0]===actionActorInk(p.pose,p.w))spriteMatrix={b:m.b,c:m.c};return draw.apply(this,args)}
 try{actionDraw(performance.now()/1000)}finally{ctx.drawImage=draw;ctx.translate=trans}
 return {pose:p.pose,frame:p.frame,x:p.x,y:p.y,gx:p.gripX,gy:p.gripY,spriteMatrix,overlay,expected:[(act.cam.x+p.gripX*act.cam.s)*act.cam.d,(act.cam.y+p.gripY*act.cam.s)*act.cam.d],cx:act.cam.x+act.x*act.cam.s,cy:act.cam.y+act.y*act.cam.s}
 },{dir,frame})
 assert.equal(info.frame,frame);assert.ok(info.spriteMatrix&&Math.abs(info.spriteMatrix.b)<.00001&&Math.abs(info.spriteMatrix.c)<.00001,'body remains upright')
 assert.ok(info.overlay&&Math.hypot(info.overlay.x-info.expected[0],info.overlay.y-info.expected[1])<8,'grip overlay at transformed pixel anchor')
 const clip={x:Math.max(0,Math.round(info.cx-115)),y:Math.max(0,Math.round(info.cy-115)),width:230,height:230}
 await page.screenshot({path:'/tmp/v14-pose-'+name+'-'+frame+'.png',clip});crops.push({name,frame,pose:info.pose,grip:[info.gx,info.gy]})
 }
 // Actual mouse clicks against one isolated same-health enemy of each type.
 for(const type of ['hound','shade','brute','ranged']){
 const hp=await page.evaluate(type=>{actionRoom(0);act.mode='play';act.x=135;act.y=515;act.aim=null;act.screenAim=null;act.cool=0;act.lastVX=act.lastVY=0;act.enemies.forEach(e=>{e.phase='recover';e.timer=20;e.alert=false});const e=act.enemies[0];e.type=type;e.x=196;e.y=515;actionCamera(1,true);actionVisionUpdate(1,true);return [e.hp,act.cam.x+e.x*act.cam.s,act.cam.y+e.y*act.cam.s]},type)
 assert.equal(hp[0],1);await page.mouse.click(hp[1],hp[2]);await page.waitForTimeout(220);assert.equal(await page.evaluate(()=>act.enemies[0].hp),0,'one valid click kills '+type)
 }
 await page.evaluate(()=>{actionRoom(1);act.mode='pause';act.x=500;act.y=500;actionCamera(1,true);actionVisionUpdate(1,true);actionDraw(performance.now()/1000)})
 await page.screenshot({path:'/tmp/v14-map-floor2.jpg'})
 assert.deepEqual(errors,[]);console.log('PASS actual UI, all 20 upright facing/keyframe grip transforms and screenshots, 4 real one-hit enemy types, readable map and strict enemy LOS',JSON.stringify(crops))
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
