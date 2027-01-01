/* ECHO — Пепельный архив. Original top-down action scene. */
const act={active:false,hp:1,blood:[],facing:1,lastVX:0,lastVY:0,grazeFlash:0,grazeCount:0,slow:0,transition:0,visionWalls:[],wind:0,attackPhase:"ready",attackCount:0,misses:0,projectiles:[],cameraX:0,cameraY:0,screenAim:null,redFlash:0,hitStop:0,noise:null,exitReady:false,room:0,mode:'',x:115,y:400,angle:0,aim:null,keys:new Set(),playerR:16,slash:0,slashAngle:0,cool:0,dash:0,dashCool:0,inv:0,particles:[],impacts:[],lastImpactSound:-Infinity,impactVariant:0,impactX:0,impactY:0,enemies:[],solids:[],score:0,combo:0,comboTime:0,elapsed:0,deaths:0,shake:0,last:0,cam:{x:0,y:0,s:1},touch:{x:0,y:0},audio:null,audioTracks:[],paint:null,step:0}
const A_CELL=20, ACTION_CD=.60, ACTION_WIND=.085, ACTION_SWING=.16, ACTION_REACH=90, ACTION_SWEEP_HALF=1.48, ACTION_BLADE_LENGTH=60, ACTION_BLADE_PAD=8, ACTION_DASH_CD=1.35
function actionBoot(){
 const root=document.createElement('section');root.id='actionScene';root.hidden=true
 root.innerHTML='<canvas id="actionBackground" aria-hidden="true"></canvas><canvas id="actionCanvas" aria-label="Пепельный архив"></canvas><canvas id="actionRadar" aria-label="Мини-карта этажа: красные точки — противники, светлая — игрок"></canvas><div id="actionHud"><div><span class="act-eyebrow">E C H O  /  ЭКСПЕДИЦИЯ</span><strong id="actionRoom"></strong><small id="actionObjective"></small></div><div class="act-right"><strong id="actionScore"></strong><small id="actionCombo"></small><span id="actionHealth"></span></div></div><div id="actionMeters"><div><span id="bladeLabel">КАТАНА</span><i><b id="bladeMeter"></b></i></div><div><span id="dashLabel">РЫВОК</span><i><b id="dashMeter"></b></i></div></div><div id="actionHelp">WASD · курсор · ЛКМ / пробел — катана · Shift — рывок · Esc — пауза</div><div id="actionTouch"><div id="actionJoystick"><i></i></div><button id="actionDash">Рывок</button><button id="actionStrike">Удар</button><button id="actionPause">Ⅱ</button></div><div id="actionFade" hidden></div><div id="actionOverlay" hidden><div class="action-card"><span class="act-eyebrow">E C H O  /  ПЕПЕЛЬНЫЙ АРХИВ</span><h1 id="actionTitle"></h1><p id="actionText"></p><div class="row"><button id="actionPrimary" class="prime"></button><button id="actionLeave">В хаб</button></div><label class="action-motion"><input type="checkbox" id="actionLowMotion"> Меньше тряски камеры</label><label class="action-motion"><input type="checkbox" id="actionLessBlood"> Убрать следы крови</label><label class="action-motion"><input type="checkbox" id="actionRumble"> Вибрация геймпада при попадании</label><div id="actionRumbleDiagnostics" hidden></div></div></div>'
 document.body.append(root)
 const cv=$('#actionCanvas')
 cv.addEventListener('pointermove',e=>{if(act.active&&e.pointerType!=='touch'){padUseNative(e);act.padAim=false;act.screenAim={x:e.clientX,y:e.clientY};act.aim=actionPoint(e);act.angle=Math.atan2(act.aim.y-act.y,act.aim.x-act.x)}})
 cv.addEventListener('pointerdown',e=>{if(!act.active||act.mode!=='play'||e.button!==0)return;actionMusicSync();effectsUnlock();padUseNative(e);act.padAim=false;act.screenAim={x:e.clientX,y:e.clientY};act.aim=actionPoint(e);act.angle=Math.atan2(act.aim.y-act.y,act.aim.x-act.x);actionSlash();e.preventDefault()})
 $('#actionPrimary').onclick=()=>{if(act.mode==='dead')actionRoom(act.room);else if(act.mode==='pause'){act.mode='play';$('#actionOverlay').hidden=true;actionMusicSync()}else if(act.mode==='victory')actionLeave();else if(act.mode==='intro'){act.mode='play';$('#actionOverlay').hidden=true;actionMusicSync()}}
 $('#actionLeave').onclick=actionLeave
 const motion=$('#actionLowMotion');motion.checked=state.archiveLowMotion??matchMedia('(prefers-reduced-motion: reduce)').matches;motion.onchange=()=>{state.archiveLowMotion=motion.checked;save()}
 const blood=$('#actionLessBlood');blood.checked=!!state.archiveLessBlood;blood.onchange=()=>{state.archiveLessBlood=blood.checked;save()}
 const rumble=$('#actionRumble');rumble.checked=state.padRumble!==false;rumble.onchange=()=>{state.padRumble=rumble.checked;if(!rumble.checked)padStopRumble();save()}
 $('#actionDash').onclick=actionDash;$('#actionStrike').onclick=()=>{act.screenAim=null;act.aim=null;const e=act.enemies.filter(e=>e.hp>0&&actionLOS(act.x,act.y,e.x,e.y)).sort((a,b)=>Math.hypot(a.x-act.x,a.y-act.y)-Math.hypot(b.x-act.x,b.y-act.y))[0];if(e)act.angle=Math.atan2(e.y-act.y,e.x-act.x);actionSlash()}
 $('#actionPause').onclick=actionPause
 const joy=$('#actionJoystick'), reset=()=>{act.touch={x:0,y:0};joy.firstElementChild.style.transform='translate(0,0)'}
 const steer=e=>{let b=joy.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,d=Math.max(1,Math.hypot(x,y)/(b.width*.32));act.touch={x:x/d/(b.width*.32),y:y/d/(b.width*.32)};joy.firstElementChild.style.transform='translate('+x/d+'px,'+y/d+'px)'}
 joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);steer(e)};joy.onpointermove=e=>{if(joy.hasPointerCapture(e.pointerId))steer(e)};joy.onpointerup=joy.onpointercancel=reset
 addEventListener('visibilitychange',()=>{if(document.hidden&&act.active&&act.mode==='play')actionPause();actionMusicSync()})
 addEventListener('blur',()=>{act.keys.clear();reset();if(act.active&&act.mode==='play')actionPause()})
 addEventListener('resize',()=>{if(act.active)actionResize()})
}
function actionMap(){
 guide('KeyE')
 const card=document.createElement('div');card.className='action-map-card';card.dataset.expedition='archive';card.innerHTML='<span class="act-eyebrow">ДОСТУПНАЯ ЭКСПЕДИЦИЯ　✦</span><h2>Пепельный архив</h2><p>Спустись по лестнице в подземное святилище и очисти оба этажа. Все противники видны на карте этажа. Стены блокируют атаки. Один прямой удар смертелен.</p><small>Одна экспедиция · два этажа · без потери учебного прогресса</small>'
 main.append(card);const resume=state.archiveV13Checkpoint===1
 const b=btn(resume?'Продолжить экспедицию':'Отправиться в архив',()=>actionEnter(resume?1:0),card);b.classList.add('prime')
 if(resume)btn('Начать заново',()=>{state.archiveV13Checkpoint=0;state.archiveV13CheckpointScore=0;save();actionEnter(0)},card)
 if(state.archiveV13Best)card.insertAdjacentHTML('beforeend','<small>Лучший результат: '+Number(state.archiveV13Best)+' очков</small>')
 fpsMapCard()
 // Both excursions are visible immediately, with the original hub guide below.
 const grid=document.createElement('div');grid.className='expedition-grid';grid.setAttribute('aria-label','Выбор экспедиции')
 main.insertBefore(grid,main.children[1]||null);for(const item of Array.from(main.querySelectorAll(':scope > .action-map-card')))grid.append(item)
 main.querySelector('h1').textContent='Карта Навигатора'
}
function actionEnter(startRoom=0){
 if(act.active||fpsModeActive())return
 save();closePanel();act.active=true;paused=true;keys.clear();quick.hidden=true;act.keys.clear();act.score=0;act.deaths=0;act.elapsed=0;act.combo=0;act.lastScore=startRoom===1?Number(state.archiveV13CheckpointScore)||0:0
 $('#actionScene').hidden=false;$('#actionFade').hidden=true;musicSync();effectsSync();effectsUnlock();actionResize();actionRoom(startRoom,'intro')
 act.mode='intro';actionMessage('Пепельный архив','Катана: прицелься и нажми ЛКМ / пробел. Следующий удар после восстановления. Shift — рывок. Тени убивают одним прямым попаданием; уходи с линии атаки. Красные точки на мини-карте — все живые тени этажа. Найди лестницу после зачистки. R — мгновенный повтор этажа. Геймпад: левый стик — движение, правый — прицел, X / □ или RT / R2 — катана, B / ○ или LT / L2 — рывок, Y / △ — повтор, Menu / Options — пауза.','Войти')
 act.last=performance.now();let token=act.frameToken=(act.frameToken||0)+1;requestAnimationFrame(ms=>actionFrame(ms,token))
}
function actionLeave(){
 if(!act.active)return
 padStopRumble();act.active=false;act.mode='';act.keys.clear();act.touch={x:0,y:0};$('#actionScene').hidden=true;$('#actionOverlay').hidden=true;$('#actionFade').hidden=true
 actionMusicSync();paused=false;quick.hidden=false;keys.clear();snap();musicSync(true);effectsSync();save()
}
function actionMusicTrack(room){
 const url=bundledActionMusic?.[room]
 if(!url)return null
 if(!act.audioTracks[room]){const a=act.audioTracks[room]=new Audio();a.loop=true;a.preload='auto';a.src=url}
 return act.audioTracks[room]
}
function actionMusicVolume(){
 const a=act.audio;if(!a)return
 // Fade the current floor into black, switch only at full blackout, then
 // fade in the new floor. The two tracks never play at the same time.
 let gain=1
 if(act.mode==='transition')gain=act.room===0?clamp(1-act.transition/.28,0,1):clamp((act.transition-.46)/.34,0,1)
 a.volume=musicVolume()*gain;a.muted=!!state.musicMuted
}
function actionMusicSync(){
 if(act.active){
  act.audio=actionMusicTrack(act.room)
  // Prebuffer the next floor without starting the other track.
  if(act.room===0)actionMusicTrack(1)
 }
 const a=act.audio,desired=!!(act.active&&a&&(act.mode==='play'||act.mode==='transition')&&!document.hidden&&!state.musicMuted&&musicVolume()>0)
 for(const track of act.audioTracks){
  if(!track)continue
  if(track!==a||!desired){track.pause();if(!act.active||(track===a&&['dead','victory'].includes(act.mode)))try{track.currentTime=0}catch{}}
 }
 if(!a)return
 actionMusicVolume()
 if(desired&&a.paused)a.play().catch(()=>{})
}
function actionMessage(title,body,button){
 padStopRumble();$('#actionRumble').checked=state.padRumble!==false;
 const diagnostics=$('#actionRumbleDiagnostics');diagnostics.hidden=act.mode!=='pause'
 $('#actionTitle').textContent=title;$('#actionText').textContent=body;$('#actionPrimary').textContent=button;$('#actionOverlay').hidden=false
 if(!diagnostics.hidden){padRenderRumbleSettings(diagnostics,false);padRefreshRumbleDiagnostics(true)}
 act.keys.clear();act.touch={x:0,y:0};actionMusicSync()
}
function actionPause(){
 if(!act.active)return
 if(act.mode==='play'){act.mode='pause';actionMessage('Передышка','Экспедиция приостановлена. Можно продолжить или вернуться в Дом странников.','Продолжить')}
 else if(act.mode==='pause')$('#actionPrimary').click()
}
function actionKey(e){
 if(!act.active)return false
 if(e.type==='keyup'){act.keys.delete(e.code);return true}
 if(e.ctrlKey||e.metaKey||e.altKey)return true
 if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','Escape','KeyR','KeyE'].includes(e.code))e.preventDefault()
 act.keys.add(e.code)
 if(!e.repeat){if(e.code==='Escape')actionPause();if(e.code==='KeyR'&&(act.mode==='dead'||act.mode==='play')){if(act.mode==='play')act.deaths++;actionRoom(act.room)};if(e.code==='Space'){if(act.mode==='dead'||act.mode==='intro')$('#actionPrimary').click();else actionSlash()}if(e.code.startsWith('Shift'))actionDash();if(e.code==='KeyE'&&act.mode==='play')actionGate()}
 return true
}
function actionRoom(i,mode='play'){
 padStopRumble();
 const room=actionRooms[i]
 act.room=i;act.mode=mode;[act.x,act.y]=room.spawn;act.angle=0;act.aim=null;act.screenAim=null;act.padAim=false;act.padAngle=0;act.cool=act.slash=act.wind=act.dash=act.dashCool=act.shake=act.combo=act.comboTime=act.redFlash=act.hitStop=0;act.attackPhase='ready';act.inv=0;act.hp=1;act.slow=0;act.grazeFlash=0;act.grazeCount=0;act.lastVX=act.lastVY=0;act.facing=1;act.entrySafe=true;act.blood=[];act.step=0;act.score=act.lastScore;act.attackCount=0;act.misses=0;act.sweepHits=0;act.sweepStep=[];act.sweepTrace=[];act.exitReady=false;act.noise=null
 act.keys.clear();act.touch={x:0,y:0};act.particles=[];act.impacts=[];act.lastImpactSound=-Infinity;act.impactX=act.impactY=0;act.projectiles=[];act.transition=0
 act.solids=[...room.walls,...room.cover];act.enemies=room.enemies.map(([x,y,type],id)=>({id,x,y,homeX:x,homeY:y,type,hp:1,phase:'patrol',timer:0,facing:id%2?1:-1,angle:(id*2.39)%6.28,alert:false,path:[],pathTime:0,stagger:0,hit:false,patrolTime:0,patrolTarget:null,lastX:x,lastY:y,flash:0,walk:0}))
 actionBuildGrid();actionBuildScene();actionVisionInit();act.bgKey='';actionCamera(1,true);$('#actionOverlay').hidden=true;actionHUD();actionMusicSync()
}
function actionResize(){
 const cv=$('#actionCanvas'),d=Math.min(devicePixelRatio||1,2);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d)
 const radar=$('#actionRadar'),mw=Math.min(166,Math.max(108,innerWidth*.15)),mh=mw*A_H/A_W;radar.width=Math.ceil(mw+12);radar.height=Math.ceil(mh+12);radar.style.width=radar.width+'px';radar.style.height=radar.height+'px';radar.hidden=false
 act.bgKey=''
 const s=Math.min(innerWidth/1120,innerHeight/700);act.cam={x:0,y:0,s,d};actionCamera(1,true)
}
function actionCamera(dt,snap=false){
 const vW=innerWidth/act.cam.s,vH=innerHeight/act.cam.s
 const ox=act.screenAim?(act.screenAim.x-innerWidth/2)/act.cam.s*.13:0,oy=act.screenAim?(act.screenAim.y-innerHeight/2)/act.cam.s*.13:0
 const tx=clamp(act.x-vW/2+ox,0,Math.max(0,A_W-vW)),ty=clamp(act.y-vH/2+oy,0,Math.max(0,A_H-vH))
 let k=snap?1:1-Math.exp(-14*dt);act.cameraX+=(tx-act.cameraX)*k;act.cameraY+=(ty-act.cameraY)*k
 act.cam.x=(vW>A_W?(vW-A_W)*.5: -act.cameraX)*act.cam.s
 act.cam.y=(vH>A_H?(vH-A_H)*.5: -act.cameraY)*act.cam.s
}
function actionPoint(e){return {x:(e.clientX-act.cam.x)/act.cam.s,y:(e.clientY-act.cam.y)/act.cam.s}}
function actionValid(x,y,r=act.playerR){
 const b=actionRooms[act.room].bounds||[48,96,A_W-48,A_H-64]
 if(x<b[0]+r||x>b[2]-r||y<b[1]+r||y>b[3]-r)return false
 return !act.solids.some(([a,b,w,h])=>{let dx=x-clamp(x,a,a+w),dy=y-clamp(y,b,b+h);return dx*dx+dy*dy<r*r})
}
function actionMove(o,dx,dy,r){if(actionValid(o.x+dx,o.y,r))o.x+=dx;if(actionValid(o.x,o.y+dy,r))o.y+=dy}
function actionLOS(x,y,xx,yy){
 const d=Math.hypot(xx-x,yy-y),n=Math.ceil(d/14)
 for(let i=1;i<n;i++)if(!actionValid(x+(xx-x)*i/n,y+(yy-y)*i/n,2))return false
 return true
}
function actionBuildGrid(){
 const nx=Math.ceil(A_W/A_CELL),ny=Math.ceil(A_H/A_CELL),pass=new Uint8Array(nx*ny)
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)pass[y*nx+x]=actionValid(x*A_CELL+A_CELL/2,y*A_CELL+A_CELL/2,20)?1:0
 act.grid={nx,ny,pass}
}
function actionPath(x,y,tx,ty){
 const {nx,ny,pass}=act.grid,idx=(x,y)=>clamp(Math.floor(y/A_CELL),0,ny-1)*nx+clamp(Math.floor(x/A_CELL),0,nx-1)
 const start=idx(x,y),end=idx(tx,ty),prev=new Int16Array(nx*ny);prev.fill(-1);prev[start]=start
 let q=[start],best=start,dist=Infinity
 for(let k=0;k<q.length;k++){let a=q[k],ax=a%nx,ay=Math.floor(a/nx),d=Math.hypot(ax-end%nx,ay-Math.floor(end/nx));if(d<dist){best=a;dist=d}if(a===end)break
 for(let [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let bx=ax+dx,by=ay+dy,b=by*nx+bx;if(bx>=0&&bx<nx&&by>=0&&by<ny&&pass[b]&&prev[b]<0){prev[b]=a;q.push(b)}}}
 const out=[];for(let a=best;a!==start&&a>=0;a=prev[a])out.push({x:a%nx*A_CELL+A_CELL/2,y:Math.floor(a/nx)*A_CELL+A_CELL/2});return out.reverse()
}
function actionDir(){
 let k=act.keys,pad=padMovement('action'),x=+(k.has('KeyD')||k.has('ArrowRight'))-(k.has('KeyA')||k.has('ArrowLeft'))+act.touch.x+pad.x,y=+(k.has('KeyS')||k.has('ArrowDown'))-(k.has('KeyW')||k.has('ArrowUp'))+act.touch.y+pad.y,d=Math.max(1,Math.hypot(x,y));return {x:x/d,y:y/d}
}
const actionEnemyStats={
 hound:{r:14,speed:210,range:135,lunge:.20,burst:650,recover:.72,sight:415,patrol:92},
 shade:{r:16,speed:190,range:49,lunge:.10,burst:290,recover:.56,sight:425,patrol:83},
 brute:{r:21,speed:141,range:58,lunge:.12,burst:300,recover:.82,sight:405,patrol:65},
 ranged:{r:15,speed:158,range:300,lunge:.10,burst:0,recover:1.04,sight:450,patrol:72}
}
function actionAlertAt(e,x,y,reaction=false){
 if(!e.hp)return false
 if(!e.alert||reaction)e.alertFlash=reaction?.75:.4
 e.alert=true;e.lastX=x;e.lastY=y;e.searchTime=3.2;e.searchTarget=null;e.pathTime=0
 if(e.phase==='patrol')e.phase='chase'
 return true
}
function actionHear(e,x,y,radius){
 const d=Math.hypot(e.x-x,e.y-y)
 if(d>radius)return false
 if(actionSightLOS(e.x,e.y,x,y))return true
 if(d>radius*.62)return false
 // Hearing through a nearby open passage, not through an arbitrary solid wall.
 const path=actionPath(e.x,e.y,x,y);if(!path.length)return false
 let len=0,px=e.x,py=e.y;for(const q of path){len+=Math.hypot(q.x-px,q.y-py);px=q.x;py=q.y;if(len>radius*1.12)return false}
 return Math.hypot(px-x,py-y)<32
}
function actionNoise(radius){
 act.noise={x:act.x,y:act.y,radius}
 for(const e of act.enemies)if(e.hp>0&&actionHear(e,act.x,act.y,radius))actionAlertAt(e,act.x,act.y)
}
function actionKillReaction(dead){
 let alerted=0
 for(const e of act.enemies){
  if(e===dead||!e.hp)continue
  const d=Math.hypot(e.x-dead.x,e.y-dead.y)
  if(d<=325&&(actionSightLOS(e.x,e.y,dead.x,dead.y)||actionHear(e,dead.x,dead.y,230))){actionAlertAt(e,dead.x,dead.y,true);alerted++}
 }
 // Alert markers and enemy movement already convey this reaction; do not layer
 // the player's contact sound onto a nearby witness.
 return alerted
}
function actionDash(){
 if(act.mode!=='play'||act.dashCool>0||act.cool>0.22||act.dash>0)return false
 let v=actionDir();if(Math.hypot(v.x,v.y)<.1)v={x:Math.cos(act.angle),y:Math.sin(act.angle)}
 act.entrySafe=false;act.dashDir=v;act.dash=.145;act.dashCool=ACTION_DASH_CD;act.inv=0
 effectsPlay('archive-dash',.65,1.02);return true
}
function actionSlash(){
 if(act.mode!=='play'||act.cool>0||act.dash>0)return false
 act.entrySafe=false;act.wind=ACTION_WIND;act.cool=ACTION_CD;act.attackPhase='wind';act.slashAngle=act.angle;act.attackCount++;act.sweepHits=0;act.sweepStep=[];act.sweepTrace=[]
 actionNoise(155)
 return true
}
function actionDoStrike(){
 // Damage begins only when the visible blade starts moving from the wind-up edge.
 act.slash=ACTION_SWING;act.attackPhase='swing';act.shake=Math.max(act.shake,2);effectsPlay('archive-slash',.84,.96+Math.random()*.08)
}
function actionSlashClear(x,y,xx,yy){
 // Exact slab segment/rectangle intersections, including thin walls and low cover.
 // Unlike coarse marching, a large time step cannot step across a narrow obstacle.
 const len=Math.hypot(xx-x,yy-y);if(len<.01)return true
 if(!actionValid(x,y,1))return false
 const dx=(xx-x)/len,dy=(yy-y)/len
 for(const r of act.solids)if(actionRayRect(x,y,dx,dy,r,len)<len-.1)return false
 return true
}
function actionBladeSample(progress,x,y,u=0){
 const t=clamp(progress,0,1),p=actionHeroPose({frame:t<.5?2:3,progress:t,x,y,dir:act.slashAngle})
 const dx=Math.cos(p.weaponAngle),dy=Math.sin(p.weaponAngle)
 let len=ACTION_BLADE_LENGTH
 if(!actionValid(p.gripX,p.gripY,1)||!actionSlashClear(x,y,p.gripX,p.gripY))len=0
 else for(const r of act.solids)len=actionRayRect(p.gripX,p.gripY,dx,dy,r,len)
 return {t,u,x,y,gx:p.gripX,gy:p.gripY,dx,dy,len,tipX:p.gripX+dx*len,tipY:p.gripY+dy*len}
}
function actionSweepContact(e,fromX=e.x,fromY=e.y){
 if(!e.hp||!act.sweepStep?.length)return false
 const r=(actionEnemyStats[e.type]?.r||16)+ACTION_BLADE_PAD
 for(const b of act.sweepStep){
  if(b.len<6)continue
  // Sample target movement at the same instant as the blade, including a hound
  // rushing across the arc before its own contact attack is allowed to resolve.
  const ex=fromX+(e.x-fromX)*b.u,ey=fromY+(e.y-fromY)*b.u
  const dx=ex-b.x,dy=ey-b.y
  if(dx*dx+dy*dy>(ACTION_REACH+r)*(ACTION_REACH+r))continue
  // The committed half-plane is forward-facing; no hit on a target behind the player.
  if(dx*Math.cos(act.slashAngle)+dy*Math.sin(act.slashAngle)<-1)continue
  const along=clamp((ex-b.gx)*b.dx+(ey-b.gy)*b.dy,6,b.len)
  const cx=b.gx+b.dx*along,cy=b.gy+b.dy*along
  if((ex-cx)*(ex-cx)+(ey-cy)*(ey-cy)>r*r)continue
  if(!actionSlashClear(b.x,b.y,ex,ey)||!actionSlashClear(b.gx,b.gy,cx,cy))continue
  // Contact on the same substep wins over the enemy's subsequent direct attack.
  e.x=ex;e.y=ey;actionKillFromSweep(e,b,cx,cy);return true
 }
 return false
}
function actionKillFromSweep(e,b,cx=e.x,cy=e.y){
 if(!e.hp)return
 let dx=e.x-b.x,dy=e.y-b.y,dist=Math.max(1,Math.hypot(dx,dy));e.hp=0;e.stagger=.19;e.phase='recover';e.timer=.15;e.flash=.16;act.sweepHits++
 // Contact feedback is emitted only here, after the exact blade/wall test.
 // Existing knockback and one-hit lethality are unchanged.
 const first=act.sweepHits===1
 act.shake=Math.max(act.shake,first?7:5);act.hitStop=Math.max(act.hitStop,first?.038:.026)
 act.impactX=dx/dist;act.impactY=dy/dist
 act.impacts.push({x:cx,y:cy,dx:dx/dist,dy:dy/dist,life:.15,enemy:e.id})
 if(act.impacts.length>16)act.impacts.shift()
 actionBurst(cx,cy,'#f3d9ae',6);actionBurst(cx,cy,'#8c4a4b',16)
 if(act.elapsed-act.lastImpactSound>=.045){
  const n=1+Math.floor(Math.random()*(act.impactVariant?2:3)),next=n>=act.impactVariant&&act.impactVariant?n+1:n
  act.impactVariant=next;act.lastImpactSound=act.elapsed
  effectsPlay('archive-contact-'+next,.96,.97+Math.random()*.06)
 }
 padImpactRumble()
 for(let j=0;j<4;j++)actionMove(e,dx/dist*7,dy/dist*7,actionEnemyStats[e.type]?.r||16)
 actionBlood(e.x,e.y,act.slashAngle);actionKillReaction(e);act.combo=act.comboTime>0?act.combo+1:1;act.comboTime=2.3;act.score+=100*act.combo
}
function actionAdvanceSweep(start,end,u0,u1,x0,y0,x1,y1){
 // Angular samples and the actual hand poses are shared with rendering. Always
 // include both interval endpoints and the hand-pose discontinuity at mid-sweep.
 const n=Math.max(1,Math.ceil((end-start)*2*ACTION_SWEEP_HALF/.075)),times=[]
 for(let i=0;i<=n;i++)times.push(start+(end-start)*i/n)
 if(start<.5&&end>=.5)times.push(.5-.00001,.5)
 times.sort((a,b)=>a-b)
 act.sweepStep=times.map(t=>{
  const u=u0+(u1-u0)*(end>start?(t-start)/(end-start):0)
  return actionBladeSample(t,x0+(x1-x0)*u,y0+(y1-y0)*u,u)
 })
 for(const b of act.sweepStep){act.sweepTrace.push(b);if(act.sweepTrace.length>56)act.sweepTrace.shift()}
 // Every valid target is evaluated, not only the two closest to a cursor ray.
 for(const e of act.enemies)actionSweepContact(e)
}
function actionBurst(x,y,color,n){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,v=38+Math.random()*190;act.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.15+Math.random()*.32,color})}}
function actionBlood(x,y,angle){
 // Persist stylized, non-graphic crimson ink marks, scoped to this floor.
 let seed=(Math.random()*1e9)>>>0;act.blood.push({x,y,angle,seed})
 if(!state.archiveLessBlood)actionBurst(x,y,'#8e303d',14)
}
function actionGraze(source){
 if(act.mode!=='play')return false
 act.grazeFlash=.38;act.grazeCount++;act.slow=.10;act.shake=Math.max(act.shake,3);effectsPlay('archive-hit',.30,1.35)
 actionBurst(act.x,act.y,'#ba8267',6);return true
}
function actionHurt(source,core=true){
 if(act.mode!=='play')return false
 // A solid hit is lethal regardless of dash state. Edge contact may graze only when moving away/across.
 if(!core){
 const dx=act.x-source.x,dy=act.y-source.y,d=Math.max(1,Math.hypot(dx,dy)),speed=Math.hypot(act.lastVX,act.lastVY)
 const radial=(act.lastVX*dx+act.lastVY*dy)/d
 if(speed>95&&(radial>=-speed*.17||act.dash>0))return actionGraze(source)
 }
 act.hp=0;act.redFlash=.22;act.shake=6;actionBlood(act.x,act.y,Math.atan2(act.y-source.y,act.x-source.x));effectsPlay('archive-hit',.75,.65);actionDeath();return true
}
function actionDeath(){
 if(act.mode!=='play')return
 act.mode='dead';act.deaths++;act.shake=8;act.projectiles=[];actionMessage('Тень забрала тебя','Прямое попадание смертельно. R / пробел — мгновенный повтор текущего этажа. Прогресс обучения сохранён. Уходи с линии броска, не надейся на рывок сквозь удар.','Повторить этаж')
}
function actionGate(){
 const room=actionRooms[act.room],exit=room.exit
 if(act.mode!=='play'||!act.exitReady||Math.hypot(act.x-exit[0],act.y-exit[1])>57)return
 padStopRumble();
 if(act.room<actionRooms.length-1){
  state.archiveV13Checkpoint=1;state.archiveV13CheckpointScore=act.score;save();act.lastScore=act.score;act.mode='transition';act.transition=0;act.keys.clear();act.touch={x:0,y:0}
  const fade=$('#actionFade');fade.hidden=false;fade.style.opacity='0';return
 }
 act.mode='victory';state.archiveV13Best=Math.max(state.archiveV13Best||0,act.score);state.archiveV13Clears=(state.archiveV13Clears||0)+1;state.archiveV13Checkpoint=0;state.archiveV13CheckpointScore=0;state.archiveBest=Math.max(state.archiveBest||0,act.score);state.archiveClears=(state.archiveClears||0)+1;save()
 actionMessage('Архив очищен','Счёт: '+act.score+' · падений: '+act.deaths+' · время: '+Math.round(act.elapsed)+' сек. Рукописи снова в безопасности.','Вернуться к Навигатору')
}
function actionTransition(dt){
 act.transition+=dt;actionMusicVolume()
 const fade=$('#actionFade')
 if(act.transition<.32){fade.style.opacity=String(Math.min(1,act.transition/.28));return}
 if(act.room===0){const carry=act.transition;actionRoom(1,'transition');act.transition=carry;actionMusicVolume();fade.style.opacity='1';effectsPlay('wood-1',.38,.8)}
 if(act.transition<.46){fade.style.opacity='1';return}
 fade.style.opacity=String(Math.max(0,1-(act.transition-.46)/.34))
 if(act.transition>=.80){act.mode='play';act.transition=0;fade.hidden=true;act.keys.clear();actionMusicSync()}
}
function actionPatrol(e){
 for(let attempt=0;attempt<12;attempt++){
 let ang=e.angle+1.1+attempt*1.72+(e.id%3)*.2,d=65+Math.random()*95,x=e.homeX+Math.cos(ang)*d,y=e.homeY+Math.sin(ang)*d
 if(actionValid(x,y,actionEnemyStats[e.type]?.r||16)&&actionLOS(e.x,e.y,x,y)){e.patrolTarget={x,y};return}
 }
 e.patrolTarget={x:e.homeX,y:e.homeY}
}
function actionEnemy(e,dt){
 if(e.hp<=0)return
 const spec=actionEnemyStats[e.type]||actionEnemyStats.shade,dx=act.x-e.x,dy=act.y-e.y,d=Math.hypot(dx,dy),r=spec.r,los=actionLOS(e.x,e.y,act.x,act.y)
 e.timer-=dt;e.flash=Math.max(0,e.flash-dt);e.alertFlash=Math.max(0,(e.alertFlash||0)-dt);e.stagger=Math.max(0,e.stagger-dt)
 if(e.stagger>0)return
 if(!act.entrySafe&&los&&d<spec.sight){if(!e.alert)e.alertFlash=.4;e.alert=true;e.lastX=act.x;e.lastY=act.y;e.searchTime=3.2;e.searchTarget=null}
 if(e.phase==='lunge'){
  const oldX=e.x,oldY=e.y;actionMove(e,Math.cos(e.angle)*spec.burst*dt,Math.sin(e.angle)*spec.burst*dt,r);e.walk+=Math.hypot(e.x-oldX,e.y-oldY)
  if(actionSweepContact(e,oldX,oldY))return
  if(e.type==='hound')actionBurst(e.x,e.y,'#9b7866',Math.random()<.30?1:0)
  const near=Math.hypot(e.x-act.x,e.y-act.y),core=r+act.playerR+3
  if(!e.hit&&near<core+12&&actionLOS(e.x,e.y,act.x,act.y))e.hit=actionHurt(e,near<=core)
  if(e.timer<=0||Math.hypot(e.x-oldX,e.y-oldY)<.05){e.phase='recover';e.timer=spec.recover}return
 }
 if(e.phase==='recover'){if(e.timer<=0)e.phase=e.alert?'chase':'patrol';else return}
 if(e.alert&&los){
  if(e.type==='ranged'&&d<spec.range&&d>82){e.angle=Math.atan2(dy,dx);e.facing=Math.cos(e.angle)>=0?1:-1;act.projectiles.push({x:e.x+Math.cos(e.angle)*22,y:e.y+Math.sin(e.angle)*22,vx:Math.cos(e.angle)*470,vy:Math.sin(e.angle)*470,life:1.45});e.phase='recover';e.timer=spec.recover;e.flash=.10;effectsPlay('archive-dash',.32,.72);return}
  if(e.type==='hound'&&d<spec.range){e.angle=Math.atan2(dy,dx);e.facing=Math.cos(e.angle)>=0?1:-1;e.phase='lunge';e.timer=spec.lunge;e.hit=false;actionBurst(e.x,e.y,'#c29b79',7);effectsPlay('archive-dash',.58,1.16);return}
  if(e.type!=='hound'&&e.type!=='ranged'&&d<spec.range+7){
   // Melee hits happen immediately (no idle/windup timer); attack direction and close range are real geometry.
   e.angle=Math.atan2(dy,dx);e.facing=Math.cos(e.angle)>=0?1:-1;e.phase='lunge';e.timer=spec.lunge;e.hit=actionHurt(e,d<=spec.range);e.flash=.09;return
  }
  if(e.type==='ranged'&&d<r+act.playerR+4){e.phase='recover';e.timer=.55;actionHurt(e,true);return}
 }
 let tx,ty,patrol=!e.alert
 if(patrol){e.patrolTime-=dt;if(!e.patrolTarget||e.patrolTime<=0||Math.hypot(e.patrolTarget.x-e.x,e.patrolTarget.y-e.y)<14){actionPatrol(e);e.patrolTime=.8+Math.random()*1.7}
  ({x:tx,y:ty}=e.patrolTarget)
 }else{
  tx=e.lastX;ty=e.lastY
  if(los){
   tx=act.x;ty=act.y
   if(e.type==='ranged'&&d<105){tx=e.x-dx;ty=e.y-dy}
   else if(d>105&&d<260){const a=Math.atan2(dy,dx)+Math.PI/2*(e.id%2?1:-1),offset=40+(e.id%3)*12,fx=tx+Math.cos(a)*offset,fy=ty+Math.sin(a)*offset;if(actionValid(fx,fy,r)&&actionLOS(e.x,e.y,fx,fy)){tx=fx;ty=fy}}
  }else if(Math.hypot(tx-e.x,ty-e.y)<30||e.searchTarget){
   e.searchTime=(e.searchTime??3.2)-dt;if(e.searchTime<=0){e.alert=false;e.phase='patrol';e.searchTarget=null;e.patrolTime=0;return}
   if(!e.searchTarget||Math.hypot(e.searchTarget.x-e.x,e.searchTarget.y-e.y)<18){let a=e.angle+1.6,x=e.lastX+Math.cos(a)*60,y=e.lastY+Math.sin(a)*60;e.searchTarget=actionValid(x,y,r)?{x,y}:{x:e.lastX,y:e.lastY}}
   ({x:tx,y:ty}=e.searchTarget)
  }
 }
 if(!actionLOS(e.x,e.y,tx,ty)||(!patrol&&!los)){
  e.pathTime-=dt;if(e.pathTime<=0){e.path=actionPath(e.x,e.y,tx,ty);e.pathTime=.27+(e.id%4)*.045}
  while(e.path.length&&Math.hypot(e.path[0].x-e.x,e.path[0].y-e.y)<13)e.path.shift()
  if(e.path.length)({x:tx,y:ty}=e.path[0]);else {if(patrol)e.patrolTime=0;return}
 }
 let a=Math.atan2(ty-e.y,tx-e.x),speed=patrol?spec.patrol:spec.speed;e.angle=a;if(Math.abs(Math.cos(a))>.15)e.facing=Math.cos(a)>=0?1:-1
 let vx=Math.cos(a)*speed,vy=Math.sin(a)*speed
 for(const o of act.enemies){if(o===e||!o.hp)continue;let dd=Math.hypot(e.x-o.x,e.y-o.y),gap=r+(actionEnemyStats[o.type]?.r||16)+9;if(dd<gap&&dd>.01){vx+=(e.x-o.x)/dd*(gap-dd)*10;vy+=(e.y-o.y)/dd*(gap-dd)*10}}
 let mag=Math.max(1,Math.hypot(vx,vy)/speed);let xx=e.x,yy=e.y
 actionMove(e,vx/mag*dt,vy/mag*dt,r);e.walk+=Math.hypot(e.x-xx,e.y-yy)
 if(actionSweepContact(e,xx,yy))return
 if(Math.hypot(e.x-xx,e.y-yy)<.08){e.pathTime=0;if(patrol)e.patrolTime=0}
}
function actionUpdate(dt){
 if(act.mode==='transition'){actionTransition(dt);return}
 if(act.mode!=='play')return
 act.elapsed+=dt;act.sweepStep=[]
 for(const q of act.impacts)q.life-=dt;act.impacts=act.impacts.filter(q=>q.life>0)
 if(act.hitStop>0){act.hitStop=Math.max(0,act.hitStop-dt);return}
 let sweepStart=null,sweepEnd=null,sweepU0=0,sweepU1=1
 if(act.slash>0){const prev=act.slash;sweepStart=1-prev/ACTION_SWING;sweepU1=Math.min(1,prev/Math.max(dt,.0001));act.slash=Math.max(0,prev-dt);sweepEnd=1-act.slash/ACTION_SWING}
 act.cool=Math.max(0,act.cool-dt);act.dashCool=Math.max(0,act.dashCool-dt);act.inv=Math.max(0,act.inv-dt);act.shake=Math.max(0,act.shake-dt*28);act.redFlash=Math.max(0,act.redFlash-dt);act.grazeFlash=Math.max(0,act.grazeFlash-dt);act.slow=Math.max(0,act.slow-dt);act.comboTime-=dt
 if(act.wind>0){const prev=act.wind;act.wind-=dt;if(act.wind<=0){act.wind=0;actionDoStrike();sweepStart=0;sweepU0=clamp(prev/Math.max(dt,.0001),0,1);const active=Math.max(0,dt-prev);act.slash=Math.max(0,ACTION_SWING-active);sweepEnd=1-act.slash/ACTION_SWING;sweepU1=Math.min(1,sweepU0+ACTION_SWING/Math.max(dt,.0001))}}
 if(act.cool<=0)act.attackPhase='ready';else if(act.wind<=0&&act.slash<=0)act.attackPhase='recover'
 let v=actionDir(),speed=act.slow>0?235:295;if(Math.hypot(v.x,v.y)>.05||act.dash>0)act.entrySafe=false
 if(act.dash>0){act.dash=Math.max(0,act.dash-dt);v=act.dashDir;speed=780;actionBurst(act.x,act.y,'#c7a185',Math.random()<.38?1:0)}
 else if(act.cool>0)speed*=act.wind>0||act.slash>0||sweepStart!==null?.36:.74
 const xx=act.x,yy=act.y;actionMove(act,v.x*speed*dt,v.y*speed*dt,act.playerR)
 // Solid bodies: dash can thread past a monster but normal walking cannot.
 if(act.dash<=0)for(const e of act.enemies){if(e.hp<=0)continue;let dx=act.x-e.x,dy=act.y-e.y,d=Math.hypot(dx,dy),r=act.playerR+(actionEnemyStats[e.type]?.r||16)-2;if(d<r&&d>.01){actionMove(act,dx/d*(r-d),dy/d*(r-d),act.playerR);}}
 act.lastVX=(act.x-xx)/Math.max(dt,.0001);act.lastVY=(act.y-yy)/Math.max(dt,.0001);actionCamera(dt)
 if(act.padAim&&padState.active){act.angle=act.padAngle}else if(act.screenAim){act.aim={x:(act.screenAim.x-act.cam.x)/act.cam.s,y:(act.screenAim.y-act.cam.y)/act.cam.s};act.angle=Math.atan2(act.aim.y-act.y,act.aim.x-act.x)}else if(Math.hypot(v.x,v.y)>.1)act.angle=Math.atan2(v.y,v.x)
 if(Math.abs(Math.cos(act.angle))>.17)act.facing=Math.cos(act.angle)>=0?1:-1
 act.step+=Math.hypot(act.x-xx,act.y-yy);if(act.step>95){act.step=0;effectsPlay('stone-'+(1+Math.floor(Math.random()*6)),.25,1.1)}
 if(sweepStart!==null)actionAdvanceSweep(sweepStart,sweepEnd,sweepU0,sweepU1,xx,yy,act.x,act.y)
 for(let e of act.enemies){actionEnemy(e,dt);if(act.mode!=='play')break}
 if(sweepEnd!==null&&sweepEnd>=1&&act.sweepHits===0)act.misses++
 for(const q of act.projectiles){q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(!actionValid(q.x,q.y,5))q.life=0;else if(Math.hypot(q.x-act.x,q.y-act.y)<act.playerR+12){const dist=Math.hypot(q.x-act.x,q.y-act.y);actionHurt(q,dist<=act.playerR+2);q.life=0}}
 act.projectiles=act.projectiles.filter(q=>q.life>0)
 for(const q of act.particles){q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt}act.particles=act.particles.filter(q=>q.life>0)
 if(!act.exitReady&&act.enemies.every(e=>!e.hp))act.exitReady=true
 actionGate();actionHUD()
}
function actionHUD(){
 const room=actionRooms[act.room],objective=act.exitReady?(act.room===0?'Лестница открыта':'Выход открыт'):'Устрани всех теней · красные точки на карте'
 let vals=[room.name,objective,String(act.score).padStart(6,'0')+' очков',act.comboTime>0&&act.combo>1?'Серия ×'+act.combo:'Прямой удар смертелен',act.grazeFlash>0?'ЗАДЕЛО — УСПЕЛА УКЛОНИТЬСЯ':act.hp?'◆':'◇']
 for(let [i,id] of ['actionRoom','actionObjective','actionScore','actionCombo','actionHealth'].entries())if($('#'+id).textContent!==vals[i])$('#'+id).textContent=vals[i]
 const blade=clamp(1-act.cool/ACTION_CD,0,1),dash=clamp(1-act.dashCool/ACTION_DASH_CD,0,1)
 $('#bladeMeter').style.width=Math.round(blade*100)+'%';$('#dashMeter').style.width=Math.round(dash*100)+'%'
 const status=act.wind>0?'ЗАМАХ':act.slash>0?'УДАР':act.cool>0?'ВОССТАНОВЛЕНИЕ '+act.cool.toFixed(1)+'с':'КАТАНА ГОТОВА'
 if($('#bladeLabel').textContent!==status)$('#bladeLabel').textContent=status
 const ds=act.dashCool>0?'РЫВОК '+act.dashCool.toFixed(1)+'с':'РЫВОК ГОТОВ'
 if($('#dashLabel').textContent!==ds)$('#dashLabel').textContent=ds
}
function actionFrame(ms,token){if(!act.active||act.frameToken!==token)return;let dt=Math.min(.05,Math.max(0,(ms-act.last)/1000));act.last=ms;const n=Math.max(1,Math.ceil(dt/.015));for(let i=0;i<n;i++)actionUpdate(dt/n);actionDraw(ms/1000);requestAnimationFrame(next=>actionFrame(next,token))}
const VISION_SCALE=.35
function actionVisionInit(){
 const room=actionRooms[act.room]
 // Retain physical line-of-sight for enemy awareness/hearing only.
 act.visionWalls=[...room.walls,...room.cover.filter(o=>['shelf','broken_shelf','statue'].includes(o[4]))]
 act.miniMap=document.createElement('canvas');act.miniMap.width=Math.ceil(A_W*VISION_SCALE);act.miniMap.height=Math.ceil(A_H*VISION_SCALE)
 const m=act.miniMap.getContext('2d');m.fillStyle='#392d39';m.fillRect(0,0,act.miniMap.width,act.miniMap.height)
 m.fillStyle='#b49b81';for(const [x,y,w,h] of act.visionWalls)m.fillRect(x*VISION_SCALE,y*VISION_SCALE,w*VISION_SCALE,h*VISION_SCALE)
 m.fillStyle='#71626a';for(const [x,y,w,h] of room.cover.filter(o=>!act.visionWalls.includes(o)))m.fillRect(x*VISION_SCALE,y*VISION_SCALE,w*VISION_SCALE,h*VISION_SCALE)
}
function actionRayRect(x,y,dx,dy,rect,max){
 const [rx,ry,rw,rh]=rect
 let lo=0,hi=max
 if(Math.abs(dx)<1e-8){if(x<rx||x>rx+rw)return max}
 else{let a=(rx-x)/dx,b=(rx+rw-x)/dx;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))}
 if(Math.abs(dy)<1e-8){if(y<ry||y>ry+rh)return max}
 else{let a=(ry-y)/dy,b=(ry+rh-y)/dy;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))}
 return hi>=lo&&lo>.01&&lo<max?lo:max
}
function actionSightLOS(x,y,xx,yy){
 const dist=Math.hypot(xx-x,yy-y);if(dist<.01)return true
 const dx=(xx-x)/dist,dy=(yy-y)/dist
 for(const r of act.visionWalls)if(actionRayRect(x,y,dx,dy,r,dist)<dist-.5)return false
 return true
}
// Rendering no longer uses player light or wall LOS. Camera culling is independent.
function actionVisible(x,y){return x>=0&&y>=0&&x<=A_W&&y<=A_H}
// Existing isolated collision/animation tests call this legacy hook; visibility is static.
function actionVisionUpdate(){}
function actionDrawBlood(g,mark){
 if(state.archiveLessBlood)return
 let seed=mark.seed,rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 g.save();g.translate(mark.x,mark.y);g.rotate(mark.angle);g.fillStyle='#702f39b5';g.beginPath();for(let i=0;i<17;i++){let a=i*Math.PI*2/17,rr=12+rnd()*7,x=Math.cos(a)*rr*1.35,y=Math.sin(a)*rr*.68;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.fill()
 for(let j=0;j<12;j++){let a=(rnd()-.5)*Math.PI*1.55,d=9+rnd()*35,rx=1+rnd()*3;g.fillStyle=j%3?'#71303aa3':'#a34e52a0';g.beginPath();g.ellipse(Math.cos(a)*d,Math.sin(a)*d,rx*1.6,rx*.75,a,0,Math.PI*2);g.fill()}
 g.restore()
}
const actorInkCache=new Map()
function actionActorInk(key,width,flash=false){
 const hash=key+':'+width+':'+flash;if(actorInkCache.has(hash))return actorInkCache.get(hash)
 const img=art[key];if(!img)return null
 const out=document.createElement('canvas'),d=3
 out.width=Math.round(width*d);out.height=Math.round(width*img.height/img.width*(key.startsWith('action_hero')||key.startsWith('step')?1:.82)*d)
 const g=out.getContext('2d');g.imageSmoothingQuality='high'
 // Cached local tone lift makes dark ink sprites legible on dark floors without a neon outline.
 g.filter=flash?'brightness(1.95) contrast(1.04)':key.startsWith('action_hero')||key.startsWith('step')?'brightness(1.08)':'brightness(1.31) contrast(1.07)'
 g.drawImage(img,0,0,out.width,out.height);actorInkCache.set(hash,out);return out
}
// Deliberate low-frame-count swing animation: no interpolation or body spin.
// 1: pulled back, 2: leading cut, 3: second discrete impact pose, 4: follow-through.
function actionBladeFrame(){
 if(act.wind>0)return 1
 if(act.slash>ACTION_SWING*.5)return 2
 if(act.slash>0)return 3
 if(act.cool>ACTION_CD-ACTION_WIND-ACTION_SWING-.11)return 4
 return 0
}
// Grip coordinates measured directly in the original transparent sprite pixels.
// These are the visible forward fists (or the cuff on rear-facing art), not body-centre guesses.
const HERO_GRIPS={
 action_hero:[136,235],action_hero_up:[27,245],action_hero_down:[35,257],
 step0:[176,205],step1:[132,223],step2:[202,182],step3:[108,227]
}
function actionHeroPose(sample=null){
 const frame=sample?.frame??actionBladeFrame(),dir=sample?.dir??(frame?act.slashAngle:act.angle),progress=sample?.progress??(act.slash>0?1-act.slash/ACTION_SWING:frame===4?1:0)
 let pose='action_hero',side=true
 if(Math.sin(dir)<-.72&&art.action_hero_up){pose='action_hero_up';side=false}
 else if(Math.sin(dir)>.72&&art.action_hero_down){pose='action_hero_down';side=false}
 if(side&&frame)pose=['action_hero','step1','step0','step2','step3'][frame]
 else if(side&&Math.hypot(act.lastVX,act.lastVY)>20&&act.dash<=0){const step='step'+Math.floor(act.step/24)%4;if(art[step])pose=step}
 if(!art[pose])pose='action_hero'
 const hero=art[pose],h=77,w=h*hero.width/hero.height,offset=[0,-3,3,5,2][frame]
 const flip=side?(Math.abs(Math.cos(dir))>.17?(Math.cos(dir)>=0?1:-1):(act.facing||1)):1
 const sx=frame===1?1.02:1,sy=frame===1?.96:1
 const x=(sample?.x??act.x)+Math.cos(dir)*offset,y=(sample?.y??act.y)+Math.sin(dir)*offset
 const [px,py]=HERO_GRIPS[pose]||HERO_GRIPS.action_hero
 // Mirror/scale relative to exactly the same origin as the body draw.
 const gripX=x+(px/hero.width-.5)*w*flip*sx,gripY=y+(py/hero.height-.54)*h*sy
 return {frame,dir,pose,hero,side,flip,sx,sy,x,y,h,w,gripX,gripY,weaponAngle:dir+(frame===0?0:frame===1?-ACTION_SWEEP_HALF:frame===4?ACTION_SWEEP_HALF:(2*clamp(progress,0,1)-1)*ACTION_SWEEP_HALF)}
}
function actionDrawGrippedSword(g,p){
 // Handle passes through actual grip. Blade roots at guard, and fist pixels overlay
 // center of hilt so no gap remains at any facing or keyframe.
 const {gripX:x,gripY:y,weaponAngle:a,flip}=p
 g.save();g.translate(x,y);g.rotate(a)
 g.lineCap='round';g.strokeStyle='#21161a';g.lineWidth=5.5;g.beginPath();g.moveTo(-5.4,0);g.lineTo(5.5,0);g.stroke()
 g.strokeStyle='#825a43';g.lineWidth=2.4;g.beginPath();g.moveTo(-4.6,0);g.lineTo(4.5,0);g.stroke()
 for(let n=-4;n<5;n+=2.6){g.strokeStyle='#c8a47a';g.lineWidth=.85;g.beginPath();g.moveTo(n,-1);g.lineTo(n+.7,1);g.stroke()}
 g.fillStyle='#22404a';g.strokeStyle='#120e12';g.lineWidth=1.2;g.beginPath();g.ellipse(5.6,0,1.7,4.0,0,0,Math.PI*2);g.fill();g.stroke()
 // A slender, slightly curved katana; exact point at hilt never translates along the blade.
 g.beginPath();g.moveTo(6,-1.8);g.quadraticCurveTo(29,-2.3,55,-4.2);g.lineTo(60,-5.7);g.quadraticCurveTo(57,-1,50,.0);g.quadraticCurveTo(25,2.4,6,1.5);g.closePath();g.fillStyle='#e2d4b8';g.fill();g.strokeStyle='#24202a';g.lineWidth=.9;g.stroke()
 g.beginPath();g.moveTo(7,-.8);g.quadraticCurveTo(30,-1.3,57,-4.1);g.strokeStyle='#fff0ce';g.lineWidth=.85;g.stroke();g.restore()
 // Use the approved existing clenched-hand pixels from step2 as a tiny grip overlay.
 // For an idle/back/open-palm pose this also visibly closes the hand around the handle.
 g.save();g.translate(x,y);if(p.pose==='action_hero_up'||p.pose==='action_hero_down')g.scale(-1,1);else g.scale(flip,1)
 const fist=art.step2
 if(fist)g.drawImage(fist,190,168,24,29,-2.65,-3.15,5.3,6.3)
 g.restore()
}
function actionDraw(time){
 const cv=$('#actionCanvas'),g=cv.getContext('2d'),bg=$('#actionBackground'),{x,y,s,d}=act.cam
 const low=state.archiveLowMotion??matchMedia('(prefers-reduced-motion: reduce)').matches
 const shake=low||act.mode!=='play'?0:Math.min(7,act.shake),sx=shake?(Math.sin(time*93)*shake*.58-act.impactX*shake*.42):0,sy=shake?(Math.cos(time*87)*shake*.42-act.impactY*shake*.42):0
 // Static architecture retains its own painted light and shadow, no player mask.
 if(act.bgPaint!==act.paint){bg.width=A_W;bg.height=A_H;bg.style.width=A_W+'px';bg.style.height=A_H+'px';bg.getContext('2d').drawImage(act.paint,0,0);act.bgPaint=act.paint}
 const transform='translate3d('+(x+sx).toFixed(2)+'px,'+(y+sy).toFixed(2)+'px,0) scale('+s+')'
 if(act.layerTransform!==transform){bg.style.transform=transform;act.layerTransform=transform}
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.setTransform(s*d,0,0,s*d,(x+sx)*d,(y+sy)*d)
 const oval=(x,y,rx,ry,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
 const polygon=(points,fill,stroke='#171016',lw=2)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}
 const vis=(x,y,pad=110)=>x*s+act.cam.x>-pad&&x*s+act.cam.x<innerWidth+pad&&y*s+act.cam.y>-pad&&y*s+act.cam.y<innerHeight+pad
 const room=actionRooms[act.room],exit=room.exit
 if(vis(...exit)){const [ex,ey]=exit,glow=g.createRadialGradient(ex,ey,4,ex,ey,88);glow.addColorStop(0,act.exitReady?'#f0c77b95':'#4c253846');glow.addColorStop(1,'#c59c5b00');g.fillStyle=glow;g.fillRect(ex-88,ey-88,176,176);g.fillStyle=act.exitReady?'#e6bf79':'#816453';g.font='600 14px Georgia';g.textAlign='center';g.fillText(act.exitReady?(act.room===0?'ЛЕСТНИЦА ↓':'ВЫХОД ◆'):'ЗАПЕРТО',ex,ey-34);g.strokeStyle=act.exitReady?'#dec17c':'#74514d';g.lineWidth=2;g.beginPath();g.arc(ex,ey,28,0,Math.PI*2);g.stroke();polygon([[ex,ey-13],[ex+12,ey],[ex,ey+13],[ex-12,ey]],act.exitReady?'#e5bf7d':'#3e2e35',act.exitReady?'#ffe6b0':'#986951')}
 for(const mark of act.blood)if(vis(mark.x,mark.y))actionDrawBlood(g,mark)
 for(const e of act.enemies){
 if(!vis(e.x,e.y))continue
 if(!e.hp){oval(e.x,e.y,22,10,'#150c17aa');g.save();g.translate(e.x,e.y);g.scale(e.facing||1,1);const img=art['action_'+e.type];if(img){g.globalAlpha=.54;g.drawImage(img,-25,-12,50,24)}else polygon([[-17,-5],[4,-10],[15,6],[-7,10]],'#36242f','#20141a');g.restore();continue}
 const spec=actionEnemyStats[e.type]||actionEnemyStats.shade
 // Rush trails are directional world-space effects, never rotating the actual model.
 if(e.phase==='lunge'){
  const range=e.type==='hound'?85:spec.range,dx=Math.cos(e.angle),dy=Math.sin(e.angle)
  g.save();g.globalAlpha=.58;g.strokeStyle='#c19a7b';g.lineWidth=e.type==='hound'?2.5:1.6;g.beginPath();g.moveTo(e.x-dx*range,e.y-dy*range);g.lineTo(e.x+dx*18,e.y+dy*18);g.stroke();g.restore()
  if(e.type!=='hound'){g.beginPath();g.moveTo(e.x,e.y);g.arc(e.x,e.y,range,e.angle-.55,e.angle+.55);g.closePath();g.fillStyle='#b54a372f';g.fill()}
 }
 const size=e.type==='brute'?90:e.type==='ranged'?76:e.type==='hound'?76:76
 oval(e.x+5,e.y+8,spec.r+7,spec.r*.66,'#09060cbc')
 g.save();g.translate(e.x,e.y);g.scale(e.facing||1,1)
 const img=art['action_'+e.type],bob=e.type==='ranged'?Math.sin(time*4+e.id)*3:Math.sin(e.walk*.12)*1.5
 if(img){
  const w=size,h=size*img.height/img.width*.82,anchor=({hound:[.498,.497],shade:[.498,.513],brute:[.520,.500],ranged:[.521,.453]})[e.type]||[.5,.5],sprite=actionActorInk('action_'+e.type,w,e.flash>0);g.translate(0,bob);if(e.phase==='lunge')g.scale(1.08,.94);g.drawImage(sprite,-w*anchor[0],-h*anchor[1],w,h)
 }else polygon([[-22,-12],[4,-20],[21,-7],[21,7],[4,20],[-22,12]],'#4d4045')
 g.restore()
 if(e.alertFlash>0){g.fillStyle='#edc18a';g.font='bold 17px Georgia';g.textAlign='center';g.fillText('!',e.x,e.y-spec.r-15)}else if(e.alert&&e.phase!=='lunge'){g.fillStyle='#d5a77c';g.fillRect(e.x-1.5,e.y-spec.r-12,3,4)}

 }
 for(const q of act.projectiles){if(!vis(q.x,q.y))continue;oval(q.x,q.y,8,8,'#8e3e3a');oval(q.x,q.y,4,4,'#eed0a6');g.strokeStyle='#c88a67';g.lineWidth=2;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x-q.vx*.052,q.y-q.vy*.052);g.stroke()}
  // The exact approved character pixels stay upright. Pose and weapon share one transform/grip.
 oval(act.x+2,act.y+23,15,7,'#0b070baa')
 const heroPose=actionHeroPose(),{frame:bladeFrame,dir,pose,hero,side,flip,sx:hsx,sy:hsy,x:hx,y:hy,h,w,gripX,gripY}=heroPose
 g.save();g.translate(hx,hy);g.scale(hsx*flip,hsy)
 if(hero)g.drawImage(actionActorInk(pose,w),-w*.5,-h*.54,w,h)
 else polygon([[-11,-26],[11,-26],[15,22],[-13,22]],'#7c4c49')
 g.restore()
 actionDrawGrippedSword(g,heroPose)
 if(act.wind>0){g.save();g.translate(act.x,act.y);g.rotate(act.slashAngle);g.strokeStyle='#d0a47a99';g.lineWidth=1;g.setLineDash([5,4]);g.beginPath();g.arc(0,0,ACTION_REACH,-ACTION_SWEEP_HALF,ACTION_SWEEP_HALF);g.stroke();g.restore()}
 if((act.slash>0||bladeFrame===4)&&act.sweepTrace?.length>1){
 // The ribbon uses recorded collision samples (same grip, angle and wall-limited tip),
 // rather than a second, unrelated decorative cone.
 const progress=act.slash>0?1-act.slash/ACTION_SWING:1,fade=act.slash>0?1:clamp((act.cool-(ACTION_CD-ACTION_WIND-ACTION_SWING-.11))/.11,0,1)*.52
 g.save();const trace=act.sweepTrace
 for(let i=1;i<trace.length;i++){
  const a=trace[i-1],b=trace[i],age=progress-b.t
  if(age>.57||Math.abs(b.t-a.t)>.16||a.len<10||b.len<10)continue
  const iA=Math.max(6,a.len-19),iB=Math.max(6,b.len-19)
  g.globalAlpha=fade*(.16+.42*(1-clamp(age/.57,0,1)))
  g.beginPath();g.moveTo(a.tipX,a.tipY);g.lineTo(b.tipX,b.tipY);g.lineTo(b.gx+b.dx*iB,b.gy+b.dy*iB);g.lineTo(a.gx+a.dx*iA,a.gy+a.dy*iA);g.closePath();g.fillStyle='#e6c594';g.fill()
  g.strokeStyle='#fff0c8';g.lineWidth=1.2;g.beginPath();g.moveTo(a.tipX,a.tipY);g.lineTo(b.tipX,b.tipY);g.stroke()
 }
 g.restore()
 }
 // Blade contact flash: small warm ink/sparks at the real contact, not a cursor hit marker.
 for(const q of act.impacts){if(!vis(q.x,q.y))continue
  const t=1-q.life/.15,alpha=clamp(1-t,0,1);g.save();g.translate(q.x,q.y);g.rotate(Math.atan2(q.dy,q.dx))
  g.globalAlpha=alpha;g.strokeStyle='#ffddb0';g.lineWidth=2
  for(let i=0;i<5;i++){const a=(i-2)*.49,r=5+t*20;g.beginPath();g.moveTo(Math.cos(a)*r,Math.sin(a)*r);g.lineTo(Math.cos(a)*(r+9),Math.sin(a)*(r+9));g.stroke()}
  if(t<.5){g.strokeStyle='#fff0c8';g.lineWidth=1.6;g.beginPath();g.ellipse(0,0,5+t*13,3+t*8,0,0,Math.PI*2);g.stroke()}
  g.restore()
 }
 for(const q of act.particles){if(!vis(q.x,q.y))continue;g.globalAlpha=Math.min(1,q.life*4);g.fillStyle=q.color;g.fillRect(q.x,q.y,2.6,2.6)}g.globalAlpha=1
 if(act.padAim&&padState.active&&act.mode==='play'){const a=act.angle,x=act.x+Math.cos(a)*92,y=act.y+Math.sin(a)*92;g.strokeStyle=act.cool>0?'#ab756c':'#efcf9b';g.lineWidth=1.6;g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(x-Math.cos(a)*10,y-Math.sin(a)*10);g.lineTo(x-Math.cos(a)*6,y-Math.sin(a)*6);g.stroke()}
 if(act.aim&&act.mode==='play'){const {x,y}=act.aim;g.strokeStyle=act.cool>0?'#ab756c':'#efcf9b';g.lineWidth=1.3;g.beginPath();g.arc(x,y,7,0,Math.PI*2);g.moveTo(x-12,y);g.lineTo(x-5,y);g.moveTo(x+5,y);g.lineTo(x+12,y);g.moveTo(x,y-12);g.lineTo(x,y-5);g.moveTo(x,y+5);g.lineTo(x,y+12);g.stroke()}
 // Full floor radar: static architectural base plus live enemies (not other floors).
 g.setTransform(d,0,0,d,0,0)
 if(act.redFlash>0){g.fillStyle='rgba(102,22,30,'+(act.redFlash*(low?.35:1.05))+')';g.fillRect(0,0,innerWidth,innerHeight)}
 if(act.grazeFlash>0){g.fillStyle='rgba(170,105,66,'+(act.grazeFlash*.19)+')';g.fillRect(0,0,innerWidth,innerHeight)}
 if(act.miniMap){
 const radar=$('#actionRadar'),rg=radar.getContext('2d'),mw=radar.width-12,mh=radar.height-12,mx=6,my=6
 rg.clearRect(0,0,radar.width,radar.height);rg.fillStyle='#100b13ed';rg.fillRect(1,1,mw+10,mh+10);rg.strokeStyle='#82614e';rg.strokeRect(1,1,mw+10,mh+10)
 rg.drawImage(act.miniMap,mx,my,mw,mh)
 rg.fillStyle=act.exitReady?'#efc17d':'#826c53';rg.fillRect(mx+exit[0]/A_W*mw-2,my+exit[1]/A_H*mh-2,4,4)
 for(const e of act.enemies){if(!e.hp)continue;const ex=mx+e.x/A_W*mw,ey=my+e.y/A_H*mh;rg.beginPath();rg.arc(ex,ey,2.7,0,Math.PI*2);rg.fillStyle='#ed796c';rg.fill();rg.strokeStyle='#31151e';rg.lineWidth=.85;rg.stroke()}
 rg.fillStyle='#f5d6a5';rg.beginPath();rg.arc(mx+act.x/A_W*mw,my+act.y/A_H*mh,3,0,Math.PI*2);rg.fill()
 }

}
