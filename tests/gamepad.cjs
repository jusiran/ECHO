const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url')
;(async()=>{const browser=await chromium.launch({executablePath:process.env.ECHO_CHROMIUM||undefined,args:['--no-sandbox']})
 const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1}),errors=[]
 page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>{console.error('Unexpected browser-native dialog:',d.message());d.dismiss()})
 await page.addInitScript(()=>{
  window.mockPads=[];window.mockGamepad={index:0,id:'Xbox Wireless Controller (STANDARD GAMEPAD)',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false}))}
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.mockPads})
  window.mockTTSCalls=0
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[],addEventListener(){},removeEventListener(){},cancel(){},speaking:false,pending:false,speak(u){window.mockTTSCalls++;setTimeout(()=>u.onend?.(),40)}}})
  class Rec{start(){window.mockRec=this}stop(){const r=[{transcript:'нет'}];r.isFinal=true;this.onresult?.({results:[r]});this.onend?.()}abort(){}}
  Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:Rec})
 })
 await page.goto(process.env.ECHO_TEST_URL||pathToFileURL(process.cwd()+'/ECHO.html').href);await page.waitForFunction(()=>$('#new').onclick)
 const run=s=>page.evaluate(s),wait=ms=>page.waitForTimeout(ms)
 const button=async(i,ms=75)=>{await wait(55);await page.waitForFunction(()=>padState.armed);await page.evaluate(i=>{mockGamepad.buttons[i].pressed=true;mockGamepad.buttons[i].value=1},i);await wait(ms);await page.evaluate(i=>{mockGamepad.buttons[i].pressed=false;mockGamepad.buttons[i].value=0},i);await wait(85)}
 const stick=async(i,x,y,ms)=>{await page.evaluate(({i,x,y})=>{mockGamepad.axes[i]=x;mockGamepad.axes[i+1]=y},{i,x,y});await wait(ms);await page.evaluate(i=>{mockGamepad.axes[i]=0;mockGamepad.axes[i+1]=0},i);await wait(80)}
 const connect=async()=>{await run('mockPads=[mockGamepad]');await page.waitForFunction(()=>padState.connected&&padState.armed)}
 const label=()=>run('padUI.selected?.id||padUI.selected?.textContent?.trim()')
 const nav=async(wanted,keyboard=false)=>{
  for(let tries=0;tries<2;tries++){
  const path=await page.evaluate(({wanted,keyboard})=>{
   const list=keyboard?Array.from(padUI.keyboard.querySelectorAll('button[data-key]')):padUICandidates(),start=keyboard?padUI.keySelected:padUI.selected
   const target=list.find(e=>keyboard?e.dataset.key===wanted:(e.id===wanted||e.textContent.trim()===wanted||e.textContent.trim().startsWith(wanted)))
   if(!target||!start)return {error:'missing',wanted,start:start?.id||start?.textContent,list:list.map(e=>keyboard?e.dataset.key:e.id||e.textContent.trim().slice(0,40))}
   const q=[{node:start,path:[]}],seen=new Set([start])
   while(q.length){let {node,path}=q.shift();if(node===target)return {path};for(const [dx,dy,i] of [[0,-1,12],[0,1,13],[-1,0,14],[1,0,15]]){
    if(!keyboard&&dx&&(node.tagName==='SELECT'||node.type==='range'))continue
    let n=padUISpatial(node,list,dx,dy);if(n&&!seen.has(n)){seen.add(n);q.push({node:n,path:[...path,i]})}
   }}
   return {error:'no path',wanted,start:start.id||start.textContent,list:list.map(e=>keyboard?e.dataset.key:e.id||e.textContent.trim().slice(0,40))}
  },{wanted,keyboard})
  if(path.error)throw Error(JSON.stringify(path))
  for(const i of path.path)await button(i)
  const selected=await page.evaluate(({wanted,keyboard})=>{const e=keyboard?padUI.keySelected:padUI.selected;return keyboard?e?.dataset.key===wanted:(e?.id===wanted||e?.textContent.trim()===wanted||e?.textContent.trim().startsWith(wanted))},{wanted,keyboard})
  if(selected)return
  }
  throw Error('navigation failed: '+wanted+' current '+await label())
 }
 await connect();assert.equal(await label(),'new')
 // Held confirm is consumed once and doesn't auto-confirm a resulting screen.
 await nav('load');await button(0,220);assert.equal(await run('!veil.hidden'),true)
 await nav('Добавить из файла');await button(0);assert.ok(await run('padState.notice.includes("Браузер требует")||navigator.userActivation.isActive'),'file-picker limitation disclosed')
 await page.locator('#file').setInputFiles({name:'pad-terms.txt',mimeType:'text/plain',buffer:Buffer.from('Контроллер | да')});await page.waitForFunction(()=>state.terms.some(t=>t.title==='Контроллер'))
 await button(1);assert.equal(await run('veil.hidden'),true);console.log('PASS title/import/back')
 // Navigate settings, checkbox, slider/select with actual D-pad.
 await nav('settings');await button(0);await nav('sound');assert.equal(await run('state.voice'),true);await button(0);assert.equal(await run('state.voice'),false)
 await nav('speed');let rate=await run('state.rate');await button(15);assert.ok(await run('state.rate')>rate)
 await nav('speechMode');let mode=await run('state.speechMode');await button(15);if(await run('voiceWebAvailable()')){assert.notEqual(await run('state.speechMode'),mode);await button(14);assert.equal(await run('state.speechMode'),mode)}else assert.equal(await run('state.speechMode'),mode)
 await page.screenshot({path:'/tmp/v16-settings-pad.jpg'});console.log('PASS settings controls')
 await button(1);await nav('new');await button(0,250);await page.waitForFunction(()=>menu.hidden&&!paused)
 // Browser requires native activation for audio, but this didn't block in-game play.
 const activation=await run('navigator.userActivation.hasBeenActive');if(!activation){await page.keyboard.press('Tab');await wait(120)}
 let start=await run('p.x');await stick(0,.1,0,350);assert.ok(Math.abs((await run('p.x'))-start)<2,'deadzone suppresses drift')
 await stick(0,.55,0,400);let x=await run('p.x');assert.ok(x-start>20&&x-start<110,'analog proportional speed')
 // X opens and toggles studied list, holding it does not close it.
 await button(2,450);assert.equal(await run('panelKey'),'KeyI');await button(2);assert.equal(await run('veil.hidden'),true)
 await button(3);assert.equal(await run('panelKey'),'KeyB');await button(1);assert.equal(await run('veil.hidden'),true)
 // Real controller movement to Navigator and interaction.
 x=await run('p.x');await button(15,Math.round((875-x)/300*1000));assert.equal(await run('near()?.id'),'map')
 await button(0);assert.ok(await run('!!document.querySelector(".action-map-card")'));await button(1)
 // Real controller route upstairs to the book.
 x=await run('p.x');await button(15,Math.round((1190-x)/300*1000));let y=await run('p.y');await button(12,Math.round((y-765)/300*1000));assert.equal(await run('floor()'),0);console.log('PASS controller stairs');x=await run('p.x');await button(14,Math.round((x-878)/300*1000));assert.equal(await run('near()?.id'),'book')
 await button(0);await nav('Контроллер');await button(0);await page.waitForFunction(()=>$('#answer'))
 // On-screen keyboard truly controlled via D-pad and A; type exact short fixture.
 await nav('answer');await button(0);await page.waitForFunction(()=>padUIActive())
 await nav('д',true);await button(0);await nav('а',true);await button(0);assert.equal(await run('$("#answer").value'),'да')
 await page.screenshot({path:'/tmp/v16-gamepad-keyboard.jpg'});console.log('PASS virtual keyboard input')
 await nav('submit',true);await button(0);await page.waitForFunction(()=>Object.values(state.counts).includes(1))
 // Explicit game-controlled consent (no native modal); recorded wrong transcription opens review.
 await nav('Микрофон');await button(0);await page.waitForFunction(()=>padState.consent&&!$('#padConsent').hidden)
 await nav('padMicAllow');await button(0);await page.waitForFunction(()=>window.mockRec&&$('#controls button').textContent==='Завершить запись')
 await nav('Завершить запись');await button(0);await page.waitForFunction(()=>$('#answer').value==='нет')
 await nav('Проверить');await button(0);await page.waitForFunction(()=>!$('#voiceReview').hidden)
 await nav('Ошибка распознавания · мой ответ верный');await button(0);await page.waitForFunction(()=>Object.values(state.counts).includes(2));console.log('PASS controller voice review')
 // TTS button and its associated recording flow are reachable by controller.
 await nav('Прослушать');await button(0);await page.waitForFunction(()=>window.mockTTSCalls>0)
 await button(1);assert.equal(await run('veil.hidden'),true)
 // Return down via actual controller movement; open Navigator expedition.
 x=await run('p.x');await button(15,Math.round((1190-x)/300*1000));y=await run('p.y');await button(13,Math.round((2970-y)/300*1000));assert.equal(await run('floor()'),2)
 x=await run('p.x');await button(14,Math.round((x-875)/300*1000));assert.equal(await run('near()?.id'),'map')
 await button(0);await nav('Отправиться в архив');await button(0,450);assert.equal(await run('act.mode'),'intro');await nav('actionPrimary');await button(0);await page.waitForFunction(()=>act.mode==='play')
 // Real controller analog independent aim/movement, assigned directional angle stays
 // after release; trigger invokes v15 sweep, not cursor-ray or target selection.
 await page.evaluate(()=>{act.enemies.forEach(e=>{e.phase='recover';e.timer=30;e.hp=0});const e=act.enemies[0];e.hp=1;e.x=135;e.y=451;e.type='hound';act.enemies[1].hp=1;act.enemies[1].x=520;act.enemies[1].y=530;act.x=135;act.y=515;actionCamera(1,true);actionVisionUpdate(1,true)})
 await stick(2,0,-1,160);assert.ok(Math.abs((await run('act.angle'))+Math.PI/2)<.15)
 await button(7,300);await page.waitForFunction(()=>act.enemies[0].hp===0);assert.equal(await run('act.attackCount'),1);assert.ok(Math.abs((await run('act.slashAngle'))+Math.PI/2)<.15)
 await wait(650);x=await run('act.x');await stick(0,.6,0,220);assert.ok(await run('act.x')>x+15);assert.ok(Math.abs((await run('act.angle'))+Math.PI/2)<.15)
 await button(6,250);assert.ok(await run('act.dashCool')>0)
 await button(9);assert.equal(await run('act.mode'),'pause');await button(1);assert.equal(await run('act.mode'),'play')
 // A disconnected controller cannot keep moving; combat pauses for safety.
 await run('mockGamepad.axes[0]=1');await wait(100);await run('mockPads=[]');await page.waitForFunction(()=>!padState.connected&&act.mode==='pause');x=await run('act.x');await wait(250);assert.equal(await run('act.x'),x)
 // Reconnect while held button requires neutral before accepting a new edge.
 await run('mockGamepad.axes[0]=0;mockGamepad.buttons[0].pressed=true;mockGamepad.buttons[0].value=1;mockPads=[mockGamepad]');await wait(220);assert.ok(await run('padState.connected&&!padState.armed&&act.mode==="pause"'))
 await run('mockGamepad.buttons[0].pressed=false;mockGamepad.buttons[0].value=0');await page.waitForFunction(()=>padState.armed);await button(0);assert.equal(await run('act.mode'),'play')
 await button(3);assert.equal(await run('act.attackCount'),0)
 await button(9);await nav('actionLeave');await button(0);assert.ok(await run('!act.active&&!paused&&menu.hidden'))
 // Mouse and keyboard can regain ownership seamlessly.
 await page.keyboard.down('d');await wait(200);await page.keyboard.up('d');assert.equal(await run('padState.active'),false)
 assert.deepEqual(errors,[]);console.log('PASS actual Gamepad API polling: title/settings/import, proportional analog/D-pad hub/stairs, book RU keyboard and exact answer, mic consent/review/TTS, expedition twin-stick sweep/dash/retry/pause/return, held-edge/neutral/hotplug/native switching; no physical controller or OS picker/permission dialog tested')
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
