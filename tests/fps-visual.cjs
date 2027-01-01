const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url')
;(async()=>{const b=await chromium.launch({executablePath:process.env.ECHO_CHROMIUM||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
const p=await b.newPage({viewport:{width:1280,height:800}}),errors=[];p.on('pageerror',e=>errors.push(String(e)))
await p.goto(process.env.ECHO_TEST_URL||pathToFileURL(process.cwd()+'/ECHO.html').href);await p.waitForFunction(()=>$('#new').onclick);await p.click('#new');await p.keyboard.down('d');await p.waitForTimeout(875);await p.keyboard.up('d');await p.keyboard.press('e');await p.screenshot({path:'/tmp/v21-final-map.png'})
await p.getByRole('button',{name:'Войти в Собор резонанса'}).click();await p.click('#fpsPrimary');await p.waitForFunction(()=>fpsGame.mode==='play')
await p.keyboard.down('ArrowDown');await p.waitForTimeout(120);await p.keyboard.up('ArrowDown');await p.keyboard.down('f');await p.waitForFunction(()=>fpsGame.hits>0,{},{timeout:20000})
await p.screenshot({path:'/tmp/v21-final-combat.png'});await p.keyboard.up('f')
for(const i of [1,2]){
 // Isolated rendering diagnostic only: normal playthrough is in fps-live.cjs.
 await p.evaluate(i=>{fpsStart(i,0);fpsGame.mode='intro';$('#fpsOverlay').hidden=true;fpsSession.drawDirty=true;fpsRendererDraw(fpsGame);fpsHUD(performance.now())},i)
 await p.screenshot({path:'/tmp/v21-final-hud-'+(i+1)+'.png'})
}
assert.equal(await p.evaluate(()=>fpsR.gl.getError()),0);assert.deepEqual(errors,[]);await b.close();console.log('PASS final map and HUD, actual firing/hit, three arena WebGL error-free')
})().catch(e=>{console.error(e);process.exit(1)})
