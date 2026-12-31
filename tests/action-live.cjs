const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url')
;(async()=>{const browser=await chromium.launch({executablePath:process.env.ECHO_CHROMIUM||undefined,args:['--no-sandbox']})
 const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(String(e)))
 await page.goto(process.env.ECHO_TEST_URL||pathToFileURL(process.cwd()+'/ECHO.html').href);await page.waitForFunction(()=>$('#new').onclick);await page.click('#new');await page.waitForFunction(()=>!paused)
 await page.keyboard.down('d');await page.waitForTimeout(875);await page.keyboard.up('d')
 let hub=await page.evaluate(()=>({x:p.x,y:p.y,near:near()?.id,xp:state.xp}));console.log('Real hub route',hub)
 assert.equal(hub.near,'map');await page.keyboard.press('e');await page.getByRole('button',{name:'Отправиться в архив'}).click();await page.click('#actionPrimary')
 await page.waitForFunction(()=>act.active&&act.audio&&!act.audio.paused)
 const held=new Set(),release=async()=>{for(const k of held)await page.keyboard.up(k);held.clear()}
 const move=async(dx,dy)=>{const wanted=new Set();let d=Math.hypot(dx,dy);if(d>4){if(dx/d>.32)wanted.add('d');if(dx/d<-.32)wanted.add('a');if(dy/d>.32)wanted.add('s');if(dy/d<-.32)wanted.add('w')}for(const k of held)if(!wanted.has(k)){await page.keyboard.up(k);held.delete(k)}for(const k of wanted)if(!held.has(k)){await page.keyboard.down(k);held.add(k)}}
 // Target movement decisions use only observations; no writes to game state.
 const observe=()=>page.evaluate(()=>{
  let {x,y}=act,alive=act.enemies.filter(e=>e.hp>0),enemies=alive.map(e=>({id:e.id,x:e.x,y:e.y,type:e.type,hp:e.hp,phase:e.phase,timer:e.timer,alert:e.alert,angle:e.angle,d:Math.hypot(e.x-x,e.y-y),los:actionLOS(x,y,e.x,e.y)})).sort((a,b)=>a.d-b.d)
  let target=enemies[0]||null,route=[],exit=actionRooms[act.room].exit
  if(target&&!target.los){let choices=enemies.map(e=>({e,path:actionPath(x,y,e.x,e.y)})).filter(o=>o.path.length).sort((a,b)=>a.path.length-b.path.length);if(choices.length){target=choices[0].e;route=choices[0].path}}
  if(!target)route=actionPath(x,y,...exit)
  const moves=[];for(let i=0;i<16;i++){let a=i*Math.PI/8,xx=x+Math.cos(a)*60,yy=y+Math.sin(a)*60;if(actionValid(xx,yy,act.playerR)&&actionLOS(x,y,xx,yy))moves.push({x:xx,y:yy,safety:enemies.reduce((m,e)=>Math.min(m,Math.hypot(xx-e.x,yy-e.y)),Infinity)})}
  return {x,y,mode:act.mode,room:act.room,hp:act.hp,inv:act.inv,cool:act.cool,dash:act.dashCool,attackCount:act.attackCount,score:act.score,deaths:act.deaths,target,enemies,route,exit,moves,cam:act.cam,projectiles:act.projectiles.map(q=>({x:q.x,y:q.y,vx:q.vx,vy:q.vy}))}
 })
 const start=Date.now();let lastRoom=-1,retries=0,steps=0,lastStats=0,kills=0,maxScore=0,lastPos=null,stuck=0
 while(Date.now()-start<165000){
  let o=await observe();steps++;if(o.score>maxScore)maxScore=o.score
  if(o.mode==='victory'){await release();console.log('VICTORY',o);break}
  if(o.mode==='dead'){await release();console.log('DEATH',o.room,o.x,o.y,o.enemies.length,o.score);retries++;if(retries>20)break;await page.keyboard.press('r');continue}
  if(o.mode==='intro'){await release();await page.click('#actionPrimary');continue}
  if(o.mode!=='play'){await page.waitForTimeout(60);continue}
  if(o.room!==lastRoom){lastRoom=o.room;await page.screenshot({path:'/tmp/v12-live-level'+(o.room+1)+'.jpg'});console.log('Entered',o.room,'enemies',o.enemies.length)}
  if(Date.now()-lastStats>4000){console.log('LIVE',o.room,'hp',o.hp,'enemies',o.enemies.length,'score',o.score,'atk',o.attackCount,'xy',Math.round(o.x),Math.round(o.y),'target',o.target?.type,Math.round(o.target?.d||0));lastStats=Date.now()}
  let t=o.target,dx=0,dy=0
  if(t){
    if(t.los&&t.d<(t.type==='hound'&&t.phase==='lunge'?155:102)&&o.cool<.008){const sx=o.cam.x+t.x*o.cam.s,sy=o.cam.y+t.y*o.cam.s;if(sx>=0&&sx<1280&&sy>=0&&sy<800){await move(0,0);await page.mouse.click(sx,sy);await page.waitForTimeout(22);continue}}
    let danger=o.enemies.filter(e=>e.los&&e.d<(e.type==='hound'?235:165)&&(e.phase==='lunge'||(o.cool>.08&&e.d<165))).length
    const projectile=o.projectiles.some(q=>Math.hypot(q.x-o.x,q.y-o.y)<120)
    if((danger||projectile)&&o.cool>.025||projectile){
      let ms=o.moves.slice().sort((a,b)=>b.safety-a.safety);if(ms.length){dx=ms[0].x-o.x;dy=ms[0].y-o.y;if((danger||projectile)&&o.dash<.01&&o.cool<.22){await move(dx,dy);await page.keyboard.press('Shift');await page.waitForTimeout(70);continue}}
    }else if(t.los){dx=t.x-o.x;dy=t.y-o.y;if(t.d<190&&t.alert&&o.cool>.025){dx=-dx;dy=-dy}else if(t.d<190&&t.alert&&t.type==='hound'){dx=dy=0}else if(t.d<135&&t.alert&&t.type!=='ranged'){dx=dy=0}}
    else{let wp=o.route.find(q=>Math.hypot(q.x-o.x,q.y-o.y)>20);if(wp){dx=wp.x-o.x;dy=wp.y-o.y}else{dx=t.x-o.x;dy=t.y-o.y}}
  }else{let wp=o.route.find(q=>Math.hypot(q.x-o.x,q.y-o.y)>20)||{x:o.exit[0],y:o.exit[1]};dx=wp.x-o.x;dy=wp.y-o.y}
  if(lastPos&&Math.hypot(o.x-lastPos.x,o.y-lastPos.y)<2)stuck++;else stuck=0;lastPos=o
  if(stuck>7&&o.moves.length){let q=o.moves[Math.floor(Math.random()*o.moves.length)];dx=q.x-o.x;dy=q.y-o.y;stuck=0}
  await move(dx,dy);await page.waitForTimeout(33)
 }
 await release();let final=await observe();console.log('RESULT',JSON.stringify({mode:final.mode,level:final.room,alive:final.enemies.length,hp:final.hp,score:final.score,deaths:final.deaths,retries,maxScore,steps,errors}));assert.equal(errors.length,0)
 if(final.mode==='victory'){await page.click('#actionPrimary');assert.equal(await page.evaluate(()=>act.active),false);assert.equal(await page.evaluate(()=>state.xp),hub.xp);console.log('PASS actual complete route from hub through two levels and returned without XP change')}
 else {console.log('Incomplete run; input replay reached level',final.room+1,'score',maxScore);process.exitCode=2}
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
