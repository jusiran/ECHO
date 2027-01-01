/* Сable-bound expedition UI, input and game lifecycle. The simulation and
   WebGL renderer are independent from the hub and the top-down archive. */
const fpsSession={keys:new Set(),fire:false,drag:null,lookX:0,lookY:0,mouseLocked:false,lockPending:false,pad:{},touchMove:{x:0,y:0},touchLook:null,touchButtons:{},last:0,token:0,audio:null,rendererReady:false,drawDirty:true,lastRenderedMode:'',lastViewport:'',hudKey:'',lastEvent:'',eventUntil:0,hitUntil:0,damageUntil:0,rendererFailed:false}
const fpsModeActive=()=>typeof fpsGame!=='undefined'&&fpsGame.active
const fpsPlaying=()=>fpsModeActive()&&fpsGame.mode==='play'
function fpsBoot(){
 const root=document.createElement('section');root.id='fpsScene';root.hidden=true
 root.innerHTML=`<canvas id="fpsCanvas" aria-label="Трёхмерная экспедиция Собор резонанса"></canvas><div id="fpsVignette"></div><div id="fpsHit" aria-hidden="true"></div><div id="fpsCross" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div id="fpsHud"><header><span class="fps-eyebrow">E C H O  /  ЭКСПЕДИЦИЯ   •   3D</span><strong id="fpsArenaName"></strong><small id="fpsObjective"></small></header><aside><span class="fps-eyebrow">РЕЗОНАНС</span><strong id="fpsStyle"></strong><small id="fpsScore"></small></aside></div><div id="choirPanel"><div id="choirHint"></div><div id="choirCode"></div></div><div id="choirAlert" hidden></div><div id="fpsEvent" hidden></div><div id="fpsMeters"><div class="fps-meter hp"><span>ЦЕЛОСТНОСТЬ <b id="fpsHealth"></b></span><i><em id="fpsHealthBar"></em></i></div><div class="fps-meter movement"><span>ИМПУЛЬС <b id="fpsDashValue"></b></span><i><em id="fpsDashBar"></em></i></div><div class="fps-meter weapon"><span id="fpsWeapon"></span><i><em id="fpsWeaponBar"></em></i><small id="fpsWeaponHint"></small></div></div><div id="fpsControls">WASD · мышь / стрелки — обзор · ЛКМ / F — атака · пробел — прыжок · Shift — рывок · C — скольжение · Q / 1 / 2 — оружие · R — повтор · Esc — пауза</div><div id="fpsLockNotice" hidden>Нажми на сцену для захвата мыши, либо веди мышью с зажатой кнопкой / используй стрелки.</div><div id="fpsTouch"><div id="fpsMoveTouch"><i></i></div><div id="fpsLookTouch"></div><button data-fps-button="fire" id="fpsFireTouch">Атака</button><button data-fps-button="jump" id="fpsJumpTouch">↑</button><button data-fps-button="dash" id="fpsDashTouch">Рывок</button><button data-fps-button="slide" id="fpsSlideTouch">Скольж.</button><button data-fps-button="switch" id="fpsSwitchTouch">↔</button><button id="fpsPauseTouch">Ⅱ</button></div><div id="fpsOverlay" hidden><div class="fps-card"><span class="fps-eyebrow">E C H O   /   СОБОР РЕЗОНАНСА</span><h1 id="fpsTitle"></h1><p id="fpsMessage"></p><div class="row"><button id="fpsPrimary" class="prime"></button><button id="fpsLeave">В хаб</button><button id="fpsRetryButton" hidden>Повторить арену</button></div><div id="fpsOptions"><label><input id="fpsLowMotion" type="checkbox"> Меньше движения камеры и вспышек</label><label><input id="fpsRumble" type="checkbox"> Вибрация при попадании</label><label><input id="fpsLowResolution" type="checkbox"> Низкое разрешение 3D (быстрее)</label><div id="fpsRumbleDiagnostics" hidden></div></div></div></div>`
 document.body.append(root)
 const cv=$('#fpsCanvas')
 $('#fpsPrimary').onclick=()=>{if(fpsGame.mode==='win')fpsLeave();else if(fpsGame.mode==='dead'){fpsRetry();fpsResume()}else fpsResume()}
 $('#fpsLeave').onclick=fpsLeave;$('#fpsRetryButton').onclick=fpsRestart
 $('#fpsLowMotion').onchange=e=>{state.fpsLowMotion=e.target.checked;save()}
 $('#fpsLowResolution').onchange=e=>{state.fpsLowResolution=e.target.checked;fpsSession.drawDirty=true;save()}
 $('#fpsRumble').onchange=e=>{state.padRumble=e.target.checked;if(!e.target.checked)padStopRumble();save()}
 cv.addEventListener('contextmenu',e=>e.preventDefault())
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fpsSession.rendererFailed=true;if(fpsModeActive()){fpsGame.mode='win';fpsShowOverlay('Графика недоступна','WebGL потерял контекст. Вернись в хаб и попробуй открыть экспедицию снова.','В хаб')}})
 cv.addEventListener('webglcontextrestored',()=>{fpsSession.rendererReady=false;fpsSession.rendererFailed=false;fpsSession.drawDirty=true})
 cv.addEventListener('pointerdown',e=>{
  if(!fpsPlaying()||e.pointerType==='touch'||e.button>2)return
  padUseNative(e);fpsMusicSync();effectsUnlock()
  if(e.button===0)fpsSession.fire=true
  if(!fpsSession.mouseLocked){
   fpsSession.drag={id:e.pointerId,x:e.clientX,y:e.clientY}
   try{cv.setPointerCapture(e.pointerId)}catch{}
   if(e.button===0)fpsRequestLock()
  }
  e.preventDefault()
 })
 cv.addEventListener('pointermove',e=>{
  const drag=fpsSession.drag
  if(!fpsPlaying()||fpsSession.mouseLocked||!drag||drag.id!==e.pointerId)return
  fpsSession.lookX+=(e.clientX-drag.x)*.0032;fpsSession.lookY-=(e.clientY-drag.y)*.0032;drag.x=e.clientX;drag.y=e.clientY
 })
 const release=e=>{if(e?.button===0||e?.type==='pointercancel')fpsSession.fire=false;if(!e||fpsSession.drag?.id===e.pointerId)fpsSession.drag=null}
 addEventListener('pointerup',release);addEventListener('pointercancel',release)
 document.addEventListener('mousemove',e=>{if(!fpsPlaying()||document.pointerLockElement!==cv)return;const dx=clamp(e.movementX||0,-150,150),dy=clamp(e.movementY||0,-150,150);if(!dx&&!dy)return;padUseNative(e);fpsSession.lookX+=dx*.00235;fpsSession.lookY-=dy*.00235})
 document.addEventListener('pointerlockchange',()=>{const was=fpsSession.mouseLocked;fpsSession.mouseLocked=document.pointerLockElement===cv;fpsSession.lockPending=false;fpsSession.drag=null;if(was&&!fpsSession.mouseLocked&&fpsPlaying()&&!padState.active)fpsPause();fpsLockHint()})
 document.addEventListener('pointerlockerror',()=>{fpsSession.lockPending=false;fpsLockHint()})
 const joy=$('#fpsMoveTouch'),reset=()=>{fpsSession.touchMove={x:0,y:0};joy.firstElementChild.style.transform='translate(0,0)'}
 const steer=e=>{const b=joy.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,d=Math.max(1,Math.hypot(x,y)/(b.width*.32));fpsSession.touchMove={x:x/d/(b.width*.32),y:-y/d/(b.width*.32)};joy.firstElementChild.style.transform='translate('+x/d+'px,'+y/d+'px)'}
 joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);steer(e)};joy.onpointermove=e=>{if(joy.hasPointerCapture(e.pointerId))steer(e)};joy.onpointerup=joy.onpointercancel=reset
 const touch=$('#fpsLookTouch');touch.onpointerdown=e=>{touch.setPointerCapture(e.pointerId);fpsSession.touchLook={id:e.pointerId,x:e.clientX,y:e.clientY}};touch.onpointermove=e=>{const q=fpsSession.touchLook;if(q?.id!==e.pointerId)return;fpsSession.lookX+=(e.clientX-q.x)*.005;fpsSession.lookY-=(e.clientY-q.y)*.005;q.x=e.clientX;q.y=e.clientY};touch.onpointerup=touch.onpointercancel=()=>{fpsSession.touchLook=null}
 for(const button of root.querySelectorAll('[data-fps-button]')){const name=button.dataset.fpsButton;button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);fpsSession.touchButtons[name]=true;e.preventDefault()};button.onpointerup=button.onpointercancel=()=>{fpsSession.touchButtons[name]=false}}
 $('#fpsPauseTouch').onclick=fpsPause
 addEventListener('blur',()=>{fpsClearInput();if(fpsPlaying())fpsPause()})
 addEventListener('visibilitychange',()=>{if(document.hidden&&fpsPlaying())fpsPause();fpsMusicSync()})
 addEventListener('pagehide',()=>{fpsSession.audio?.pause()})
}
function fpsMapCard(){
 const card=document.createElement('div');card.className='action-map-card fps-map-card';card.dataset.expedition='fps';card.innerHTML='<span class="act-eyebrow">НОВАЯ ЭКСПЕДИЦИЯ　✦ 3D</span><h2>Собор резонанса</h2><p>Собери три печати в своём порядке. Повтори их мелодию выстрелами и разбей механическое сердце Регента. Тени можно обойти.</p><small>3D · динамичный бой · контрольные точки · учебный прогресс сохраняется</small>'
 main.append(card);const checkpoint=clamp(Number(state.fpsCheckpoint)||0,0,fpsArenas.length-1)
 const b=btn(checkpoint?'Продолжить Собор резонанса':'Войти в Собор резонанса',()=>fpsEnter(checkpoint),card);b.classList.add('prime')
 if(checkpoint)btn('Начать Собор заново',()=>{state.fpsCheckpoint=0;state.fpsCheckpointScore=0;save();fpsEnter(0)},card)
 if(state.fpsBest)card.insertAdjacentHTML('beforeend','<small>Лучший результат: '+Number(state.fpsBest)+' очков</small>')
}
function fpsEnter(index=0){
 if(act.active||fpsModeActive())return
 const root=$('#fpsScene'),cv=$('#fpsCanvas');root.hidden=false
 try{if(!fpsSession.rendererReady){const ready=fpsRendererInit(cv);if(ready===false||ready===null)throw Error('WebGL недоступен');fpsSession.rendererReady=true;fpsSession.rendererFailed=false}}
 catch(e){root.hidden=true;notice('3D требует WebGL. Проверь аппаратное ускорение браузера; Пепельный архив по-прежнему доступен.');return}
 save();closePanel();document.body.classList.add('fps-mode');paused=true;quick.hidden=true;keys.clear();fpsClearInput();fpsSession.hudKey='';fpsSession.drawDirty=true;fpsSession.lastEvent='';fpsSession.eventUntil=0;fpsSession.hitUntil=0;fpsSession.damageUntil=0
 fpsStart(index,index?Number(state.fpsCheckpointScore)||0:0,state.fpsPhrase);fpsGame.mode='intro'
 fpsMusicSync();musicSync();effectsSync();effectsUnlock()
 fpsShowOverlay('Собор резонанса','I. Пробеги через три знака. К боковым ведут пандусы. II. Запомни порядок и попади по знакам одиночными выстрелами. III. Сними щит и стреляй в сердце. Перепрыгивай удары на красный сигнал. Каждый верный знак лечит и возвращает рывок.','Войти')
 fpsSession.last=performance.now();const token=++fpsSession.token;requestAnimationFrame(ms=>fpsFrame(ms,token))
}
function fpsShowOverlay(title,msg,button){
 $('#fpsTitle').textContent=title;$('#fpsMessage').textContent=msg;$('#fpsPrimary').textContent=button;$('#fpsRetryButton').hidden=fpsGame.mode!=='pause'||fpsSession.rendererFailed;$('#fpsOverlay').hidden=false
 $('#fpsLowMotion').checked=state.fpsLowMotion??matchMedia('(prefers-reduced-motion: reduce)').matches
 $('#fpsRumble').checked=state.padRumble!==false;$('#fpsLowResolution').checked=!!state.fpsLowResolution;const diag=$('#fpsRumbleDiagnostics');diag.hidden=fpsGame.mode!=='pause'
 if(!diag.hidden){padRenderRumbleSettings(diag,false);padRefreshRumbleDiagnostics(true)}
 fpsClearInput();fpsReleaseLock();padStopRumble();fpsMusicSync()
}
function fpsResume(){
 if(!fpsModeActive()||fpsSession.rendererFailed){fpsLeave();return}
 fpsSetPaused(false);fpsGame.mode='play';$('#fpsOverlay').hidden=true;fpsClearInput();fpsMusicSync();effectsUnlock();if(!padState.active&&navigator.maxTouchPoints<=0)fpsRequestLock();fpsLockHint()
}
function fpsPause(){
 if(!fpsModeActive())return
 if(fpsGame.mode==='pause'){fpsResume();return}
 if(fpsGame.mode!=='play')return
 fpsSetPaused(true);fpsGame.mode='pause';fpsShowOverlay('Передышка','Экспедиция приостановлена; контрольная точка остаётся.','Продолжить')
}
function fpsRestart(){if(!fpsModeActive())return;fpsRetry();fpsResume()}
function fpsLeave(){
 if(!fpsModeActive()&&!fpsSession.rendererFailed)return
 fpsExit();fpsClearInput();fpsReleaseLock();padStopRumble();fpsSession.token++;$('#fpsOverlay').hidden=true;$('#fpsScene').hidden=true
 fpsMusicSync();document.body.classList.remove('fps-mode');paused=false;quick.hidden=false;keys.clear();snap();musicSync(true);effectsSync();save()
}
function fpsMusicSync(){
 if(fpsModeActive()&&!fpsSession.audio&&bundledActionMusic?.[2]){const a=fpsSession.audio=new Audio(bundledActionMusic[2]);a.loop=true;a.preload='auto'}
 const a=fpsSession.audio;if(!a)return
 a.volume=musicVolume();a.muted=!!state.musicMuted
 if(fpsPlaying()&&!document.hidden&&!state.musicMuted&&musicVolume()>0){if(a.paused)a.play().catch(()=>{})}
 else{a.pause();if(!fpsModeActive()||fpsGame.mode==='dead'||fpsGame.mode==='win')try{a.currentTime=0}catch{}}
}
function fpsRequestLock(){
 if(!fpsPlaying()||padState.active||fpsSession.mouseLocked||fpsSession.lockPending)return
 const cv=$('#fpsCanvas');if(!cv.requestPointerLock)return
 fpsSession.lockPending=true
 try{Promise.resolve(cv.requestPointerLock()).catch(()=>{fpsSession.lockPending=false;fpsLockHint()})}catch{fpsSession.lockPending=false;fpsLockHint()}
 setTimeout(()=>{fpsSession.lockPending=false;fpsLockHint()},500)
}
function fpsReleaseLock(){if(document.pointerLockElement===$('#fpsCanvas'))try{document.exitPointerLock()}catch{}fpsSession.mouseLocked=false;fpsSession.lockPending=false}
function fpsLockHint(){if(!$('#fpsLockNotice'))return;$('#fpsLockNotice').hidden=!fpsPlaying()||fpsSession.mouseLocked||padState.active||matchMedia('(pointer:coarse)').matches}
function fpsOnPadActive(){if(fpsModeActive()){fpsReleaseLock();fpsSession.fire=false;fpsSession.drag=null;fpsLockHint()}}
function fpsClearPad(){fpsSession.pad={}}
function fpsClearInput(){fpsSession.keys.clear();fpsSession.fire=false;fpsSession.drag=null;fpsSession.lookX=fpsSession.lookY=0;fpsSession.touchMove={x:0,y:0};fpsSession.touchButtons={};fpsSession.touchLook=null;fpsClearPad()}
function fpsKey(e){
 if(!fpsModeActive())return false
 if(e.type==='keyup'){fpsSession.keys.delete(e.code);return true}
 const editing=e.target instanceof Element&&(e.target.matches('input,textarea,select')||e.target.isContentEditable)
 if(editing&&e.code!=='Escape')return true
 if(e.metaKey||e.altKey||e.ctrlKey&&!['ControlLeft','ControlRight'].includes(e.code))return true
 if(e.code==='Escape'&&!e.repeat){e.preventDefault();if(fpsGame.mode==='play'||fpsGame.mode==='pause')fpsPause();else fpsLeave();return true}
 if(e.code==='KeyR'&&!e.repeat&&['play','dead'].includes(fpsGame.mode)){e.preventDefault();fpsRestart();return true}
 if(!fpsPlaying())return true
 const allowed=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyC','KeyQ','Digit1','Digit2','KeyF','ControlLeft','ControlRight']
 if(allowed.includes(e.code)){e.preventDefault();fpsSession.keys.add(e.code);fpsMusicSync();effectsUnlock()}
 return true
}
function fpsPadInput(l,r,digital,buttons,edges){
 const x=digital.x||l.x,y=digital.y||l.y,m=Math.max(1,Math.hypot(x,y))
 fpsSession.pad={x:x/m,y:-y/m,lx:r.x,ly:-r.y,fire:buttons[7]||buttons[5],jump:buttons[0],dash:buttons[1]||buttons[6],slide:buttons[2]||buttons[4],switch:buttons[3],switchEdge:edges[3]}
 if(edges[9])fpsPause()
}
function fpsInput(dt){
 const k=fpsSession.keys,p=padState.active?fpsSession.pad:{},touch=fpsSession.touchButtons,tm=fpsSession.touchMove
 let x=+k.has('KeyD')-k.has('KeyA')+(p.x||0)+tm.x,y=+k.has('KeyW')-k.has('KeyS')+(p.y||0)+tm.y,m=Math.max(1,Math.hypot(x,y))
 const input={moveX:x/m,moveY:y/m,lookX:fpsSession.lookX+(p.lx||0)*2.65*dt+(+k.has('ArrowRight')-k.has('ArrowLeft'))*2.35*dt,lookY:fpsSession.lookY+(p.ly||0)*2.15*dt+(+k.has('ArrowUp')-k.has('ArrowDown'))*1.65*dt,fire:fpsSession.fire||k.has('KeyF')||!!p.fire||!!touch.fire,jump:k.has('Space')||!!p.jump||!!touch.jump,dash:k.has('ShiftLeft')||k.has('ShiftRight')||!!p.dash||!!touch.dash,slide:k.has('KeyC')||k.has('ControlLeft')||k.has('ControlRight')||!!p.slide||!!touch.slide,switch:k.has('KeyQ')||!!p.switch||!!touch.switch,weapon:k.has('Digit1')?'pulse':k.has('Digit2')?'scatter':null}
 fpsSession.lookX=fpsSession.lookY=0;return input
}
function fpsCue(name,level=.75,rate=1){effectsPlay('fps-'+name,level,rate)}
function fpsEvents(){
 for(const e of fpsDrainEvents()){
  const t=performance.now()
  if(e.type==='shot'){fpsCue(e.weapon==='scatter'?'shot-scatter':'shot-pulse',.72,.96+Math.random()*.08)}
  if(e.type==='hit'){fpsSession.hitUntil=t+110;fpsCue('hit',.91,.96+Math.random()*.08);padImpactRumble()}
  if(e.type==='kill'){fpsSession.lastEvent='РЕЗОНАНС · ЦЕЛЬ НЕЙТРАЛИЗОВАНА';fpsSession.eventUntil=t+650}
  if(e.type==='hurt'){fpsCue('hurt',.75);fpsSession.damageUntil=t+260}
  if(e.type==='jump')fpsCue('dash',.24,1.3)
  if(e.type==='dash')fpsCue('dash',.66)
  if(e.type==='weapon')fpsCue('switch',.48)
  if(e.type==='pickup'){fpsCue('pickup',.56);fpsSession.lastEvent='ЦЕЛОСТНОСТЬ +'+Math.round(e.amount||0);fpsSession.eventUntil=t+850}
  if(e.type==='combo'){fpsSession.lastEvent=e.style;fpsSession.eventUntil=t+850}
  if(e.type==='gate'){fpsCue('pickup',.62);fpsSession.lastEvent='ВРАТА ОТКРЫТЫ';fpsSession.eventUntil=t+1600}
  if(e.type==='tone')fpsCue('pickup',.85,[.74,1,1.34][e.note])
  if(e.type==='note'){padImpactRumble();fpsCue('pickup',.76,[.74,1,1.34,1.6][e.note]||1.14);fpsSession.hitUntil=t+150}
  if(e.type==='dissonance'){fpsCue('hurt',.6);fpsSession.lastEvent='ФАЛЬШЬ · ПОВТОРИ ЗНАК';fpsSession.eventUntil=t+1150}
  if(e.type==='arena'){state.fpsPhrase=fpsGame.phrase.slice();state.fpsCheckpoint=e.index;state.fpsCheckpointScore=e.score;save();if(!e.start&&!e.retry){fpsSession.lastEvent='КОНТРОЛЬНАЯ ТОЧКА';fpsSession.eventUntil=t+1800}}
  if(e.type==='dead'){fpsCue('death',.78);fpsShowOverlay('Резонанс оборвался','Ты не выдержала натиска теней. Повтори текущую арену с контрольной точки.','Повторить арену')}
  if(e.type==='win'){state.fpsBest=Math.max(Number(state.fpsBest)||0,Number(e.score)||0);state.fpsClears=(Number(state.fpsClears)||0)+1;state.fpsCheckpoint=state.fpsCheckpointScore=0;save();fpsShowOverlay('Регент повержен','Счёт: '+Math.round(e.score||fpsGame.score||0)+' · Падений: '+(e.deaths||fpsGame.deaths||0)+' · Время сессии: '+Math.round(fpsGame.elapsed)+' с · Теней побеждено: '+fpsGame.totalKilled+'.','Вернуться к Навигатору')}
 }
}
function fpsHUD(ms){
 const g=fpsGame,p=g.player,arena=g.arena,weapon=g.weapon,live=g.enemies.filter(e=>e.hp>0).length
 const health=clamp((p.hp||0)/(p.maxHp||100),0,1),dash=clamp(1-(Number(g.dashCooldown)||0)/1.15,0,1),cool=clamp(1-(Number(g.cooldown)||0)/(FPS_WEAPONS[weapon]?.cd||.25),0,1)
 const vals=[arena.name||'Собор резонанса',choirHUD(g),g.style||'ТЕМП',String(Math.round(g.score||0)).padStart(6,'0')+' очков'+(g.combo>1?' · ×'+g.combo:''),Math.ceil(p.hp||0)+' / '+(p.maxHp||100),Math.round(dash*100)+'%',weapon==='scatter'?'РАЗЛОМ • ВЕЕР':'РЕЗОНАТОР • ИМПУЛЬС',weapon==='scatter'?'Сильнее на близкой дистанции':'Точный импульс · дальняя дистанция']
 const ids=['fpsArenaName','fpsObjective','fpsStyle','fpsScore','fpsHealth','fpsDashValue','fpsWeapon','fpsWeaponHint'];for(let i=0;i<ids.length;i++){const el=$('#'+ids[i]);if(el.textContent!==vals[i])el.textContent=vals[i]}
 $('#fpsHealthBar').style.width=Math.round(health*100)+'%';$('#fpsDashBar').style.width=Math.round(dash*100)+'%';$('#fpsWeaponBar').style.width=Math.round(cool*100)+'%'
 const event=$('#fpsEvent');event.hidden=ms>fpsSession.eventUntil;if(!event.hidden)event.textContent=fpsSession.lastEvent
 $('#fpsCross').classList.toggle('contact',ms<fpsSession.hitUntil)
 $('#fpsHit').classList.toggle('hurt',ms<fpsSession.damageUntil&&!(state.fpsLowMotion??matchMedia('(prefers-reduced-motion: reduce)').matches))
 $('#fpsControls').hidden=padState.active;fpsLockHint()
}
function fpsFrame(ms,token){
 if(!fpsModeActive()||token!==fpsSession.token)return
 const dt=clamp((ms-fpsSession.last)/1000,0,.20);fpsSession.last=ms
 if(fpsPlaying()){
  // Slow frames catch up in bounded physics steps rather than freezing
  // movement/aim. A held edge remains a single action; mouse/stick look
  // deltas are distributed, not duplicated.
  const input=fpsInput(dt),n=Math.max(1,Math.ceil(dt/.045));input.lookX/=n;input.lookY/=n
  for(let i=0;i<n&&fpsPlaying();i++)fpsUpdate(dt/n,input)
  fpsEvents()
 }
 const viewport=innerWidth+'x'+innerHeight+'@'+devicePixelRatio,redraw=fpsPlaying()||fpsSession.drawDirty||fpsSession.lastRenderedMode!==fpsGame.mode||fpsSession.lastViewport!==viewport
 if(redraw&&fpsSession.rendererReady&&!fpsSession.rendererFailed){try{fpsSession.drawDirty=false;fpsSession.lastRenderedMode=fpsGame.mode;fpsSession.lastViewport=viewport;fpsGame.lowMotion=state.fpsLowMotion??matchMedia('(prefers-reduced-motion: reduce)').matches;fpsGame.lowResolution=!!state.fpsLowResolution;fpsRendererDraw(fpsGame)}catch(e){fpsSession.rendererFailed=true;fpsGame.mode='win';fpsShowOverlay('Графика недоступна','Не удалось отрисовать 3D-сцену. Вернись в хаб; прогресс сохранён.','В хаб')}}
 fpsHUD(ms);requestAnimationFrame(next=>fpsFrame(next,token))
}

function choirHUD(g){
 const r=g.choir,p=g.player,stage=g.arenaIndex
 const symbols=$('#choirCode'),hint=$('#choirHint'),alert=$('#choirAlert')
 const order=choirOrder(g),show=!stage||r.preview||r.show||r.quiet>7
 let text='',code='',objective=''
 if(g.gateOpen){
  text='ВРАТА ОТКРЫТЫ';objective='Пройди через светящуюся арку'
 }else if(!stage){
  text='ПРОЙДИ СКВОЗЬ ПЕЧАТИ';objective='Любой порядок · боковые печати на балконах'
 }else if(r.charged){
  text='КОНТРУДАР';objective='Прыжок в такт пробивает броню'
 }else if(r.relay){
  text='ДОСТИГНИ ЛУЧА';objective='По боковому пандусу на помост'
 }else if(r.exposed){
  text='ОГОНЬ ПО СЕРДЦУ  /  '+r.exposed.toFixed(1)+' с';objective='Сломай сегмент до возврата щита'
 }else{
  text=r.preview?'ЗАПОМНИ  /  '+Math.ceil(r.preview):'СТРЕЛЯЙ ПО ЗНАКАМ'
  objective=(stage===1?'Фраза '+(r.round+1)+' / 2':'Щит '+(r.round+1)+' / 3  ·  Сердце '+r.life+' / 360')+(r.preview?' · пауза':'')
 }
 if(!g.gateOpen&&!r.exposed&&!r.relay&&!r.charged){
  for(let i=0;i<(stage?order.length:3);i++){
   const k=order[i],done=stage?i<r.step:k!=null,visible=done||show&&k!=null
   code+='<b style="color:'+(visible?choirColors[k]:'#b59fa8')+'">'+(visible?choirMarks[k]:'·')+(done?'<i></i>':'')+'</b>'
  }
 }
 let target=null
 if(g.gateOpen)target=g.arena.gate
 else if(!stage)target=r.notes.filter(n=>!g.phrase.includes(n.i)).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]
 else if(r.relay)target=r.relay
 else if(r.exposed||r.charged)target=r.core
 else if(show&&!r.preview)target=r.notes[order[r.step]]
 if(target){
  const angle=fpsNormAngle(Math.atan2(target.x-p.x,p.z-target.z)-p.yaw)
  const dir=Math.abs(angle)<.16?'↑':angle>0?'→':'←'
  code+='<em>'+dir+' '+Math.round(Math.hypot(target.x-p.x,target.z-p.z))+' м</em>'
 }
 if(!code&&r.exposed)code='✦'
 if(symbols.dataset.key!==code){symbols.innerHTML=code;symbols.dataset.key=code}
 hint.textContent=text
 alert.hidden=!!(g.gateOpen||stage!==2||r.preview||r.exposed||r.wave>1.55)
 if(!alert.hidden)alert.textContent=(r.wave>.52?'УДАР  /  '+r.wave.toFixed(1):'ПРЫЖОК !')
 return objective
}
