/* ECHO — Пепельный архив. Original top-down action scene. */
const act={active:false,hp:2,wind:0,attackPhase:"ready",attackCount:0,misses:0,projectiles:[],cameraX:0,cameraY:0,screenAim:null,redFlash:0,hitStop:0,noise:null,exitReady:false,room:0,mode:'',x:115,y:400,angle:0,aim:null,keys:new Set(),playerR:16,slash:0,slashAngle:0,cool:0,dash:0,dashCool:0,inv:0,particles:[],enemies:[],solids:[],score:0,combo:0,comboTime:0,elapsed:0,deaths:0,shake:0,last:0,cam:{x:0,y:0,s:1},touch:{x:0,y:0},audio:null,paint:null,step:0}
const A_CELL=20, ACTION_CD=.60, ACTION_WIND=.085, ACTION_SWING=.12, ACTION_REACH=82, ACTION_DASH_CD=1.35
function actionBoot(){
 const root=document.createElement('section');root.id='actionScene';root.hidden=true
 root.innerHTML='<canvas id="actionBackground" aria-hidden="true"></canvas><canvas id="actionCanvas" aria-label="Пепельный архив"></canvas><div id="actionHud"><div><span class="act-eyebrow">E C H O  /  ЭКСПЕДИЦИЯ</span><strong id="actionRoom"></strong><small id="actionObjective"></small></div><div class="act-right"><strong id="actionScore"></strong><small id="actionCombo"></small><span id="actionHealth"></span></div></div><div id="actionMeters"><div><span id="bladeLabel">КАТАНА</span><i><b id="bladeMeter"></b></i></div><div><span id="dashLabel">РЫВОК</span><i><b id="dashMeter"></b></i></div></div><div id="actionHelp">WASD · курсор · ЛКМ / пробел — катана · Shift — рывок · Esc — пауза</div><div id="actionTouch"><div id="actionJoystick"><i></i></div><button id="actionDash">Рывок</button><button id="actionStrike">Удар</button><button id="actionPause">Ⅱ</button></div><div id="actionOverlay" hidden><div class="action-card"><span class="act-eyebrow">E C H O  /  ПЕПЕЛЬНЫЙ АРХИВ</span><h1 id="actionTitle"></h1><p id="actionText"></p><div class="row"><button id="actionPrimary" class="prime"></button><button id="actionLeave">В хаб</button></div><label class="action-motion"><input type="checkbox" id="actionLowMotion"> Меньше тряски камеры</label></div></div>'
 document.body.append(root)
 const cv=$('#actionCanvas')
 cv.addEventListener('pointermove',e=>{if(act.active&&e.pointerType!=='touch'){act.screenAim={x:e.clientX,y:e.clientY};act.aim=actionPoint(e);act.angle=Math.atan2(act.aim.y-act.y,act.aim.x-act.x)}})
 cv.addEventListener('pointerdown',e=>{if(!act.active||act.mode!=='play'||e.button!==0)return;act.screenAim={x:e.clientX,y:e.clientY};act.aim=actionPoint(e);act.angle=Math.atan2(act.aim.y-act.y,act.aim.x-act.x);actionSlash();e.preventDefault()})
 $('#actionPrimary').onclick=()=>{if(act.mode==='dead')actionRoom(act.room);else if(act.mode==='pause'){act.mode='play';$('#actionOverlay').hidden=true;actionMusicSync()}else if(act.mode==='victory')actionLeave();else if(act.mode==='intro'){act.mode='play';$('#actionOverlay').hidden=true;actionMusicSync()}}
 $('#actionLeave').onclick=actionLeave
 const motion=$('#actionLowMotion');motion.checked=state.archiveLowMotion??matchMedia('(prefers-reduced-motion: reduce)').matches;motion.onchange=()=>{state.archiveLowMotion=motion.checked;save()}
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
 const card=document.createElement('div');card.className='action-map-card';card.innerHTML='<span class="act-eyebrow">ДОСТУПНАЯ ЭКСПЕДИЦИЯ　✦</span><h2>Пепельный архив</h2><p>Два связанных лабиринта. Тени охотятся за тобой. Удар требует точности, рывок — времени на восстановление.</p><small>Победи в библиотеке, чтобы открыть ритуальные руины. Учебный прогресс не теряется.</small>'
 main.append(card);const b=btn('I · Запретная библиотека',()=>actionEnter(0),card);b.classList.add('prime')
 const c=btn((state.archiveV12Unlocked?'II · Подземное святилище':'II · Подземное святилище • закрыто'),()=>actionEnter(1),card);c.disabled=!state.archiveV12Unlocked
 if(state.archiveV12Best)card.insertAdjacentHTML('beforeend','<small>Лучший результат: '+Number(state.archiveV12Best)+' очков</small>')
}
function actionEnter(startRoom=0){
 if(act.active)return
 save();closePanel();act.active=true;paused=true;keys.clear();quick.hidden=true;act.keys.clear();act.score=0;act.deaths=0;act.elapsed=0;act.combo=0;act.lastScore=0
 $('#actionScene').hidden=false;musicSync();effectsSync();effectsUnlock();actionResize();actionRoom(startRoom)
 act.mode='intro';actionMessage(actionRooms[startRoom].name,'Катана: прицелься и нажми ЛКМ / пробел. Следующий удар только после восстановления. Shift — короткий рывок. Два попадания теней — поражение. Очищай комнаты и ищи золотую дверь. R — мгновенный повтор этажa.','Войти')
 act.last=performance.now();let token=act.frameToken=(act.frameToken||0)+1;requestAnimationFrame(ms=>actionFrame(ms,token))
}
function actionLeave(){
 if(!act.active)return
 act.active=false;act.mode='';act.keys.clear();act.touch={x:0,y:0};$('#actionScene').hidden=true;$('#actionOverlay').hidden=true
 actionMusicSync();paused=false;quick.hidden=false;keys.clear();snap();musicSync(true);effectsSync();save()
}
function actionMusicSync(){
 if(!act.audio&&bundledActionMusic){const a=act.audio=new Audio(bundledActionMusic);a.loop=true;a.preload='metadata'}
 const a=act.audio;if(!a)return
 a.volume=musicVolume();a.muted=!!state.musicMuted
 if(act.active&&act.mode==='play'&&!document.hidden&&!state.musicMuted&&musicVolume()>0){a.play().catch(()=>{})}
 else{a.pause();if(!act.active||act.mode==='dead'||act.mode==='victory')try{a.currentTime=0}catch{}}
}
function actionMessage(title,body,button){
 $('#actionTitle').textContent=title;$('#actionText').textContent=body;$('#actionPrimary').textContent=button;$('#actionOverlay').hidden=false;act.keys.clear();act.touch={x:0,y:0};actionMusicSync()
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
function actionRoom(i){
 const room=actionRooms[i]
 act.room=i;act.mode='play';[act.x,act.y]=room.spawn;act.angle=0;act.aim=null;act.screenAim=null;act.cool=act.slash=act.wind=act.dash=act.dashCool=act.shake=act.combo=act.comboTime=act.redFlash=act.hitStop=0;act.attackPhase='ready';act.inv=.65;act.hp=2;act.step=0;act.score=act.lastScore;act.attackCount=0;act.misses=0;act.exitReady=false;act.noise=null
 act.keys.clear();act.touch={x:0,y:0};act.particles=[];act.projectiles=[]
 act.solids=[...room.walls,...room.cover];act.enemies=room.enemies.map(([x,y,type],id)=>({id,x,y,homeX:x,homeY:y,type,hp:type==='brute'?2:1,phase:'patrol',timer:0,angle:(id*2.39)%6.28,alert:false,path:[],pathTime:0,stagger:0,hit:false,patrolTime:0,patrolTarget:null,lastX:x,lastY:y,flash:0,walk:0}))
 actionBuildGrid();actionBuildScene();act.bgKey='';actionCamera(1,true);$('#actionOverlay').hidden=true;actionHUD();actionMusicSync()
}
function actionResize(){
 const cv=$('#actionCanvas'),d=Math.min(devicePixelRatio||1,2);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);const bg=$('#actionBackground');bg.width=cv.width;bg.height=cv.height;act.bgKey=''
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
 let k=act.keys,x=+(k.has('KeyD')||k.has('ArrowRight'))-(k.has('KeyA')||k.has('ArrowLeft'))+act.touch.x,y=+(k.has('KeyS')||k.has('ArrowDown'))-(k.has('KeyW')||k.has('ArrowUp'))+act.touch.y,d=Math.max(1,Math.hypot(x,y));return {x:x/d,y:y/d}
}
const actionEnemyStats={
 hound:{r:14,speed:235,range:82,wind:.25,lunge:.20,burst:490,recover:.42,sight:435,patrol:92},
 shade:{r:16,speed:193,range:75,wind:.32,lunge:.19,burst:430,recover:.49,sight:470,patrol:83},
 brute:{r:21,speed:147,range:104,wind:.48,lunge:.25,burst:420,recover:.73,sight:420,patrol:65},
 ranged:{r:15,speed:165,range:295,wind:.52,lunge:.10,burst:0,recover:.86,sight:495,patrol:72}
}
function actionNoise(radius){
 act.noise={x:act.x,y:act.y,radius}
 for(const e of act.enemies)if(e.hp>0&&Math.hypot(e.x-act.x,e.y-act.y)<radius){e.alert=true;e.lastX=act.x;e.lastY=act.y}
}
function actionDash(){
 if(act.mode!=='play'||act.dashCool>0||act.cool>0.22||act.dash>0)return false
 let v=actionDir();if(Math.hypot(v.x,v.y)<.1)v={x:Math.cos(act.angle),y:Math.sin(act.angle)}
 act.dashDir=v;act.dash=.145;act.dashCool=ACTION_DASH_CD;act.inv=Math.max(act.inv,.195)
 effectsPlay('archive-dash',.65,1.02);return true
}
function actionSlash(){
 if(act.mode!=='play'||act.cool>0||act.dash>0)return false
 act.wind=ACTION_WIND;act.cool=ACTION_CD;act.attackPhase='wind';act.slashAngle=act.angle;act.attackCount++
 actionNoise(305)
 return true
}
function actionDoStrike(){
 act.slash=ACTION_SWING;act.attackPhase='swing';act.shake=Math.max(act.shake,2);effectsPlay('archive-slash',.84,.96+Math.random()*.08)
 const candidates=act.enemies.filter(e=>{
 if(e.hp<=0)return false
 const dx=e.x-act.x,dy=e.y-act.y,dist=Math.hypot(dx,dy),diff=Math.atan2(Math.sin(Math.atan2(dy,dx)-act.slashAngle),Math.cos(Math.atan2(dy,dx)-act.slashAngle))
 return dist<ACTION_REACH+(e.type==='brute'?9:0)&&Math.abs(diff)<.86&&actionLOS(act.x,act.y,e.x,e.y)
 }).sort((a,b)=>Math.hypot(a.x-act.x,a.y-act.y)-Math.hypot(b.x-act.x,b.y-act.y))
 // A single committed directional cut, two targets only if they genuinely overlap the arc.
 if(!candidates.length)act.misses++
 for(const e of candidates.slice(0,2)){
 let dx=e.x-act.x,dy=e.y-act.y,dist=Math.max(1,Math.hypot(dx,dy));e.hp--;e.stagger=.19;e.phase='recover';e.timer=e.hp?.42:.15;e.flash=.16
 act.shake=Math.max(act.shake,5);act.hitStop=.026;actionBurst(e.x,e.y,e.hp?'#e4be88':'#8c4a4b',e.hp?13:24);effectsPlay('archive-hit',.76,.92+Math.random()*.12)
 for(let j=0;j<4;j++)actionMove(e,dx/dist*7,dy/dist*7,actionEnemyStats[e.type]?.r||16)
 if(!e.hp){act.combo=act.comboTime>0?act.combo+1:1;act.comboTime=2.3;act.score+=100*act.combo;act.shake=6}
 }
}
function actionBurst(x,y,color,n){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,v=38+Math.random()*190;act.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.15+Math.random()*.32,color})}}
function actionHurt(e){
 if(act.mode!=='play'||act.inv>0)return false
 act.hp--;act.inv=.8;act.redFlash=.22;act.shake=7;actionBurst(act.x,act.y,'#b86f63',15)
 const dx=act.x-e.x,dy=act.y-e.y,d=Math.max(1,Math.hypot(dx,dy));for(let j=0;j<4;j++)actionMove(act,dx/d*9,dy/d*9,act.playerR)
 effectsPlay('archive-hit',.75,.65)
 if(act.hp<=0)actionDeath()
 return true
}
function actionDeath(){
 if(act.mode!=='play')return
 act.mode='dead';act.deaths++;act.shake=8;act.projectiles=[];actionMessage('Тень забрала тебя','R / пробел — мгновенный повтор текущего уровня. Прогресс обучения сохранён. Не маши клинком без паузы: дождись восстановления, уклоняйся от бросков.','Повторить уровень')
}
function actionGate(){
 const room=actionRooms[act.room],exit=room.exit
 if(act.mode!=='play'||!act.exitReady||Math.hypot(act.x-exit[0],act.y-exit[1])>69)return
 if(act.room<actionRooms.length-1){
  state.archiveV12Unlocked=true;save();act.lastScore=act.score;actionRoom(act.room+1);effectsPlay('page-turn',.5)
  act.mode='intro';actionMessage(actionRooms[act.room].name,'Библиотека очищена. Держись за укрытиями: в руинах есть дальнобойные тени, а тяжёлый страж выдерживает два удара.','Спуститься');return
 }
 act.mode='victory';state.archiveV12Best=Math.max(state.archiveV12Best||0,act.score);state.archiveV12Clears=(state.archiveV12Clears||0)+1;state.archiveV12Unlocked=true;state.archiveBest=Math.max(state.archiveBest||0,act.score);state.archiveClears=(state.archiveClears||0)+1;save()
 actionMessage('Архив очищен','Счёт: '+act.score+' · падений: '+act.deaths+' · время: '+Math.round(act.elapsed)+' сек. Рукописи снова в безопасности.','Вернуться к Навигатору')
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
 e.timer-=dt;e.flash=Math.max(0,e.flash-dt);e.stagger=Math.max(0,e.stagger-dt)
 if(e.stagger>0)return
 if(los&&d<spec.sight){e.alert=true;e.lastX=act.x;e.lastY=act.y}
 if(e.phase==='wind'){
  if(e.timer<=0){
   if(e.type==='ranged'){act.projectiles.push({x:e.x+Math.cos(e.angle)*22,y:e.y+Math.sin(e.angle)*22,vx:Math.cos(e.angle)*430,vy:Math.sin(e.angle)*430,life:1.55});e.phase='recover';e.timer=spec.recover;effectsPlay('archive-dash',.30,.72)}
   else{e.phase='lunge';e.timer=spec.lunge;e.hit=false}
  }return
 }
 if(e.phase==='lunge'){
  const oldX=e.x,oldY=e.y;actionMove(e,Math.cos(e.angle)*spec.burst*dt,Math.sin(e.angle)*spec.burst*dt,r);e.walk+=Math.hypot(e.x-oldX,e.y-oldY)
  if(!e.hit&&Math.hypot(e.x-act.x,e.y-act.y)<r+act.playerR+12&&actionLOS(e.x,e.y,act.x,act.y))e.hit=actionHurt(e)
  if(e.timer<=0||Math.hypot(e.x-oldX,e.y-oldY)<.05){e.phase='recover';e.timer=spec.recover}return
 }
 if(e.phase==='recover'){if(e.timer<=0)e.phase=e.alert?'chase':'patrol';else return}
 if(los&&d<r+act.playerR+5&&e.alert&&e.type!=='ranged'&&act.inv<=0){actionHurt(e);e.phase='recover';e.timer=.5;return}
 // Telegraph points are locked, allowing a real reaction/punish window.
 if(e.alert&&los&&d<spec.range&&(e.type!=='ranged'||d>90)){e.angle=Math.atan2(dy,dx);e.phase='wind';e.timer=spec.wind;return}
 let tx,ty,patrol=!e.alert
 if(patrol){e.patrolTime-=dt;if(!e.patrolTarget||e.patrolTime<=0||Math.hypot(e.patrolTarget.x-e.x,e.patrolTarget.y-e.y)<14){actionPatrol(e);e.patrolTime=.8+Math.random()*1.7}
  ({x:tx,y:ty}=e.patrolTarget)
 }else{
  tx=e.lastX;ty=e.lastY
  if(los){
   tx=act.x;ty=act.y
   if(e.type==='ranged'&&d<125){tx=e.x-dx;ty=e.y-dy}
   // Enemies choose opposite sides rather than share a single centre.
   else if(d>105&&d<300){const a=Math.atan2(dy,dx)+Math.PI/2*(e.id%2?1:-1),offset=48+(e.id%3)*12,fx=tx+Math.cos(a)*offset,fy=ty+Math.sin(a)*offset;if(actionValid(fx,fy,r)&&actionLOS(e.x,e.y,fx,fy)){tx=fx;ty=fy}}
  }else if(Math.hypot(tx-e.x,ty-e.y)<28){tx=act.x;ty=act.y}
 }
 if(!actionLOS(e.x,e.y,tx,ty)||(!patrol&&!los)){
  e.pathTime-=dt;if(e.pathTime<=0||!e.path.length){e.path=actionPath(e.x,e.y,tx,ty);e.pathTime=.27+(e.id%4)*.045}
  while(e.path.length&&Math.hypot(e.path[0].x-e.x,e.path[0].y-e.y)<13)e.path.shift()
  if(e.path.length)({x:tx,y:ty}=e.path[0]);else {if(patrol)e.patrolTime=0;return}
 }
 let a=Math.atan2(ty-e.y,tx-e.x),speed=patrol?spec.patrol:spec.speed;e.angle=a
 let vx=Math.cos(a)*speed,vy=Math.sin(a)*speed
 // Strong soft-body separation and wall-aware axis motion prevent bunching.
 for(const o of act.enemies){if(o===e||!o.hp)continue;let dd=Math.hypot(e.x-o.x,e.y-o.y),gap=r+(actionEnemyStats[o.type]?.r||16)+9;if(dd<gap&&dd>.01){vx+=(e.x-o.x)/dd*(gap-dd)*10;vy+=(e.y-o.y)/dd*(gap-dd)*10}}
 let mag=Math.max(1,Math.hypot(vx,vy)/speed);let xx=e.x,yy=e.y
 actionMove(e,vx/mag*dt,vy/mag*dt,r);e.walk+=Math.hypot(e.x-xx,e.y-yy)
 if(Math.hypot(e.x-xx,e.y-yy)<.08){e.pathTime=0;if(patrol)e.patrolTime=0}
}
function actionUpdate(dt){
 if(act.mode!=='play')return
 act.elapsed+=dt
 if(act.hitStop>0){act.hitStop=Math.max(0,act.hitStop-dt);return}
 act.cool=Math.max(0,act.cool-dt);act.slash=Math.max(0,act.slash-dt);act.dashCool=Math.max(0,act.dashCool-dt);act.inv=Math.max(0,act.inv-dt);act.shake=Math.max(0,act.shake-dt*28);act.redFlash=Math.max(0,act.redFlash-dt);act.comboTime-=dt
 if(act.wind>0){act.wind-=dt;if(act.wind<=0){act.wind=0;actionDoStrike()}}
 if(act.cool<=0)act.attackPhase='ready';else if(act.wind<=0&&act.slash<=0)act.attackPhase='recover'
 let v=actionDir(),speed=295
 if(act.dash>0){act.dash=Math.max(0,act.dash-dt);v=act.dashDir;speed=780;actionBurst(act.x,act.y,'#c7a185',Math.random()<.38?1:0)}
 else if(act.cool>0)speed*=act.wind>0||act.slash>0?.36:.74
 const xx=act.x,yy=act.y;actionMove(act,v.x*speed*dt,v.y*speed*dt,act.playerR)
 // Solid bodies: dash can thread past a monster but normal walking cannot.
 if(act.dash<=0)for(const e of act.enemies){if(e.hp<=0)continue;let dx=act.x-e.x,dy=act.y-e.y,d=Math.hypot(dx,dy),r=act.playerR+(actionEnemyStats[e.type]?.r||16)-2;if(d<r&&d>.01){actionMove(act,dx/d*(r-d),dy/d*(r-d),act.playerR);if(e.phase==='lunge')actionHurt(e)}}
 actionCamera(dt)
 if(act.screenAim){act.aim={x:(act.screenAim.x-act.cam.x)/act.cam.s,y:(act.screenAim.y-act.cam.y)/act.cam.s};act.angle=Math.atan2(act.aim.y-act.y,act.aim.x-act.x)}else if(Math.hypot(v.x,v.y)>.1)act.angle=Math.atan2(v.y,v.x)
 act.step+=Math.hypot(act.x-xx,act.y-yy);if(act.step>95){act.step=0;effectsPlay('stone-'+(1+Math.floor(Math.random()*6)),.25,1.1)}
 for(let e of act.enemies){actionEnemy(e,dt);if(act.mode!=='play')break}
 for(const q of act.projectiles){q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(!actionValid(q.x,q.y,5))q.life=0;else if(Math.hypot(q.x-act.x,q.y-act.y)<act.playerR+8){actionHurt(q);q.life=0}}
 act.projectiles=act.projectiles.filter(q=>q.life>0)
 for(const q of act.particles){q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt}act.particles=act.particles.filter(q=>q.life>0)
 if(!act.exitReady&&act.enemies.every(e=>!e.hp)){act.exitReady=true;effectsPlay('page-turn',.65,1.12)}
 actionGate();actionHUD()
}
function actionHUD(){
 const alive=act.enemies.filter(e=>e.hp>0).length, room=actionRooms[act.room];let vals=[room.name,alive?'Осталось теней: '+alive+' / '+act.enemies.length:'Путь открыт. К золотой двери ◆',String(act.score).padStart(6,'0')+' очков',act.comboTime>0&&act.combo>1?'Серия ×'+act.combo:'Два удара тени — поражение',Array.from({length:2},(_,i)=>i<act.hp?'♥':'♡').join(' ')]
 for(let [i,id] of ['actionRoom','actionObjective','actionScore','actionCombo','actionHealth'].entries())if($('#'+id).textContent!==vals[i])$('#'+id).textContent=vals[i]
 const blade=clamp(1-act.cool/ACTION_CD,0,1),dash=clamp(1-act.dashCool/ACTION_DASH_CD,0,1)
 $('#bladeMeter').style.width=Math.round(blade*100)+'%';$('#dashMeter').style.width=Math.round(dash*100)+'%'
 const status=act.wind>0?'ЗАМАХ':act.slash>0?'УДАР':act.cool>0?'ВОССТАНОВЛЕНИЕ '+act.cool.toFixed(1)+'с':'КАТАНА ГОТОВА'
 if($('#bladeLabel').textContent!==status)$('#bladeLabel').textContent=status
 const ds=act.dashCool>0?'РЫВОК '+act.dashCool.toFixed(1)+'с':'РЫВОК ГОТОВ'
 if($('#dashLabel').textContent!==ds)$('#dashLabel').textContent=ds
}
function actionFrame(ms,token){if(!act.active||act.frameToken!==token)return;let dt=Math.min(.05,Math.max(0,(ms-act.last)/1000));act.last=ms;const n=Math.max(1,Math.ceil(dt/.015));for(let i=0;i<n;i++)actionUpdate(dt/n);actionDraw(ms/1000);requestAnimationFrame(next=>actionFrame(next,token))}
const actorInkCache=new Map()
function actionActorInk(key,width,flash=false){
 const hash=key+':'+width+':'+flash;if(actorInkCache.has(hash))return actorInkCache.get(hash)
 const img=art[key];if(!img)return null
 const out=document.createElement('canvas'),d=3
 out.width=Math.round(width*d);out.height=Math.round(width*img.height/img.width*.82*d)
 const g=out.getContext('2d');g.imageSmoothingQuality='high'
 // Cached local tone lift makes dark ink sprites legible on dark floors without a neon outline.
 g.filter=flash?'brightness(1.95) contrast(1.04)':key==='action_hero'?'brightness(1.20) contrast(1.05)':'brightness(1.31) contrast(1.07)'
 g.drawImage(img,0,0,out.width,out.height);actorInkCache.set(hash,out);return out
}
function actionDraw(time){
 const cv=$('#actionCanvas'),g=cv.getContext('2d'),bg=$('#actionBackground'),b=bg.getContext('2d'),{x,y,s,d}=act.cam
 const low=state.archiveLowMotion??matchMedia('(prefers-reduced-motion: reduce)').matches
 const shake=low?0:Math.min(5,act.shake),sx=shake?Math.sin(time*93)*shake:0,sy=shake?Math.cos(time*87)*shake*.65:0
 const key=[Math.round((x+sx)*d),Math.round((y+sy)*d),s,d,act.room,bg.width,bg.height].join('|')
 if(key!==act.bgKey){
  b.setTransform(1,0,0,1,0,0);b.fillStyle='#100b12';b.fillRect(0,0,bg.width,bg.height)
  b.setTransform(s*d,0,0,s*d,(x+sx)*d,(y+sy)*d);b.imageSmoothingEnabled=true;b.imageSmoothingQuality='medium';b.drawImage(act.paint,0,0,A_W,A_H);act.bgKey=key
 }
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.setTransform(s*d,0,0,s*d,(x+sx)*d,(y+sy)*d)
 const oval=(x,y,rx,ry,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
 const polygon=(points,fill,stroke='#171016',lw=2)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}
 const vis=(x,y,pad=110)=>x*s+act.cam.x>-pad&&x*s+act.cam.x<innerWidth+pad&&y*s+act.cam.y>-pad&&y*s+act.cam.y<innerHeight+pad
 const room=actionRooms[act.room],exit=room.exit
 if(vis(...exit)){const [ex,ey]=exit,glow=g.createRadialGradient(ex,ey,4,ex,ey,88);glow.addColorStop(0,act.exitReady?'#f0c77b95':'#4c253846');glow.addColorStop(1,'#c59c5b00');g.fillStyle=glow;g.fillRect(ex-88,ey-88,176,176);g.fillStyle=act.exitReady?'#e6bf79':'#816453';g.font='600 14px Georgia';g.textAlign='center';g.fillText(act.exitReady?'ВЫХОД ◆':'ЗАПЕРТО',ex,ey-34);g.strokeStyle=act.exitReady?'#dec17c':'#74514d';g.lineWidth=2;g.beginPath();g.arc(ex,ey,28,0,Math.PI*2);g.stroke();polygon([[ex,ey-13],[ex+12,ey],[ex,ey+13],[ex-12,ey]],act.exitReady?'#e5bf7d':'#3e2e35',act.exitReady?'#ffe6b0':'#986951')}
 for(const e of act.enemies){
 if(!vis(e.x,e.y))continue
 if(!e.hp){oval(e.x,e.y,22,12,'#150c17aa');g.save();g.translate(e.x,e.y);g.rotate(e.angle+1.1);const img=art['action_'+e.type];if(img){g.globalAlpha=.52;g.drawImage(img,-24,-17,48,34)}else polygon([[-17,-5],[4,-10],[15,6],[-7,10]],'#36242f','#20141a');g.restore();continue}
 const spec=actionEnemyStats[e.type]||actionEnemyStats.shade
 if(e.phase==='wind'||e.phase==='lunge'){
  const alpha=e.phase==='wind'?clamp(1-e.timer/spec.wind,0,1):1,range=e.type==='ranged'?320:spec.range+spec.burst*spec.lunge*.6
  g.beginPath();g.moveTo(e.x,e.y);g.arc(e.x,e.y,range,e.angle-(e.type==='ranged'?.045:.28),e.angle+(e.type==='ranged'?.045:.28));g.closePath();g.fillStyle='rgba(190,71,51,'+(.11+alpha*.22)+')';g.fill();g.strokeStyle='#c98565';g.lineWidth=1.5;g.stroke()
 }
 const size=e.type==='brute'?90:e.type==='ranged'?76:e.type==='hound'?76:76
 oval(e.x+5,e.y+8,spec.r+7,spec.r*.66,'#09060cbc')
 g.save();g.translate(e.x,e.y);g.rotate(e.angle+Math.sin(e.walk*.115)*.045)
 const img=art['action_'+e.type], bob=e.type==='ranged'?Math.sin(time*4+e.id)*3:Math.sin(e.walk*.12)*1.5
 if(img){
  const w=size,h=size*img.height/img.width*.82,anchor=({hound:[.498,.497],shade:[.498,.513],brute:[.520,.500],ranged:[.521,.453]})[e.type]||[.5,.5],sprite=actionActorInk('action_'+e.type,w,e.flash>0);g.translate(0,bob);if(e.phase==='lunge')g.scale(1.10,.93);else if(e.phase==='wind')g.scale(.94,1.04);g.drawImage(sprite,-w*anchor[0],-h*anchor[1],w,h)
 }else{
  let brute=e.type==='brute',hound=e.type==='hound'
  if(hound){polygon([[-27,-10],[-13,-16],[4,-9],[17,-17],[13,-4],[26,0],[13,4],[17,17],[3,9],[-11,14],[-27,8]],'#49343f');polygon([[-17,-8],[-4,-3],[6,-8],[13,0],[6,8],[-4,3],[-17,8]],'#77584c');oval(14,-4,2,2,'#f2be83');oval(14,4,2,2,'#f2be83')}
  else if(brute){polygon([[-22,-22],[0,-25],[15,-14],[23,-7],[19,16],[0,25],[-22,20],[-28,0]],'#4d4045');polygon([[-15,-21],[10,-20],[18,-12],[4,-7],[-13,-11]],'#8b7060');polygon([[-15,21],[10,20],[18,12],[4,7],[-13,11]],'#8b7060');oval(10,0,12,10,'#27202b');oval(16,-4,3,2,'#efc084');oval(16,4,3,2,'#efc084')}
  else {polygon([[-27,-11],[-12,-17],[3,-12],[18,-8],[22,0],[18,8],[3,12],[-12,17],[-27,11],[-15,0]],e.type==='ranged'?'#6a5451':'#302235');polygon([[-15,-8],[6,-11],[17,0],[6,11],[-15,8]],'#594657');oval(10,0,10,8,'#2b1d2b');oval(15,-3,2,2,'#edc083');oval(15,3,2,2,'#edc083')}
 }
 g.restore()
 if(e.alert&&e.phase!=='wind'&&e.phase!=='lunge'){g.fillStyle='#d5a77c';g.fillRect(e.x-1.5,e.y-spec.r-12,3,4)}
 if(e.phase==='wind'){g.strokeStyle='#f0b27b';g.lineWidth=2.5;g.beginPath();g.arc(e.x,e.y,spec.r+11,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-clamp(e.timer/spec.wind,0,1)));g.stroke()}
 if(e.type==='brute'){for(let i=0;i<2;i++){g.fillStyle=i<e.hp?'#dca76e':'#45242e';g.fillRect(e.x-13+i*14,e.y-43,11,4)}}
 }
 for(const q of act.projectiles){if(!vis(q.x,q.y))continue;oval(q.x,q.y,8,8,'#8e3e3a');oval(q.x,q.y,4,4,'#eed0a6');g.strokeStyle='#c88a67';g.lineWidth=2;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x-q.vx*.052,q.y-q.vy*.052);g.stroke()}
 oval(act.x+5,act.y+10,20,14,'#0b070baa')
 g.save();g.translate(act.x,act.y);g.rotate(act.wind>0?act.slashAngle-.30:act.slash>0?act.slashAngle:act.angle)
 if(act.inv>0)g.globalAlpha=low?.86:.68+Math.sin(time*21)*.17
 const hero=art.action_hero
 if(hero){const w=83,h=w*hero.height/hero.width*.82;g.drawImage(actionActorInk('action_hero',w),-w*.408,-h*.483+Math.sin(act.step*.1)*1.1,w,h)}
 else{
 polygon([[-21,-11],[-12,-17],[2,-16],[11,-8],[10,8],[2,16],[-13,17],[-21,11]],'#422c33');polygon([[-16,-12],[-8,-16],[3,-11],[2,11],[-8,16],[-16,12]],'#b39a88');polygon([[-21,-5],[-8,-4],[-8,4],[-21,6]],'#211a23');polygon([[0,-12],[10,-12],[18,-8],[22,-2],[18,8],[8,12],[-2,10],[-5,1]],'#a9513b');polygon([[-6,-11],[9,-14],[16,-6],[13,-2],[6,-5],[-3,5],[-6,11],[-9,0]],'#d77d50');oval(8,-11,5,4,'#282630');oval(8,11,5,4,'#282630');oval(8,-12,2.7,2.3,'#c8b7ab');oval(8,12,2.7,2.3,'#c8b7ab')
 }
 if(!hero){g.rotate(act.wind>0?-0.7:0);g.strokeStyle='#21151c';g.lineWidth=6;g.beginPath();g.moveTo(12,13);g.lineTo(53,15);g.stroke();g.strokeStyle='#dacfc0';g.lineWidth=2.5;g.beginPath();g.moveTo(18,13);g.lineTo(53,15);g.stroke()}
 g.restore()
 if(act.wind>0){g.save();g.translate(act.x,act.y);g.rotate(act.slashAngle);g.strokeStyle='#d0a47a99';g.lineWidth=1;g.setLineDash([5,4]);g.beginPath();g.arc(0,0,ACTION_REACH,-.86,.86);g.stroke();g.restore()}
 if(act.slash>0){
 const a=act.slashAngle,alpha=act.slash/ACTION_SWING,progress=1-alpha;g.save();g.translate(act.x,act.y);g.rotate(a);g.globalAlpha=alpha
 const start=-.92+Math.max(0,progress-.55)*1.2,end=Math.min(.92,start+.63+progress*1.35)
 g.fillStyle='#ebc694';g.beginPath();g.arc(0,0,ACTION_REACH+3,start,end);g.arc(0,0,ACTION_REACH-21,end,start,true);g.closePath();g.fill();g.strokeStyle='#fff0c8';g.lineWidth=2;g.stroke();g.restore()
 }
 for(const q of act.particles){if(!vis(q.x,q.y))continue;g.globalAlpha=Math.min(1,q.life*4);g.fillStyle=q.color;g.fillRect(q.x,q.y,2.6,2.6)}g.globalAlpha=1
 if(act.aim&&act.mode==='play'){const {x,y}=act.aim;g.strokeStyle=act.cool>0?'#ab756c':'#efcf9b';g.lineWidth=1.3;g.beginPath();g.arc(x,y,7,0,Math.PI*2);g.moveTo(x-12,y);g.lineTo(x-5,y);g.moveTo(x+5,y);g.lineTo(x+12,y);g.moveTo(x,y-12);g.lineTo(x,y-5);g.moveTo(x,y+5);g.lineTo(x,y+12);g.stroke()}
 // screen-space vignette and mini map; no gameplay coordinates are distorted.
 g.setTransform(d,0,0,d,0,0)
 if(act.redFlash>0){g.fillStyle='rgba(102,22,30,'+(act.redFlash*(low?.35:1.05))+')';g.fillRect(0,0,innerWidth,innerHeight)}
 if(innerWidth>=640){const mw=Math.min(166,innerWidth*.15),mh=mw*A_H/A_W,mx=innerWidth-mw-20,my=115;g.fillStyle='#100b13dd';g.fillRect(mx-5,my-5,mw+10,mh+10);g.strokeStyle='#82614e';g.strokeRect(mx-5,my-5,mw+10,mh+10);g.fillStyle='#6b5146';for(const [x,y,w,h] of act.solids)g.fillRect(mx+x/A_W*mw,my+y/A_H*mh,w/A_W*mw,h/A_H*mh);g.fillStyle=act.exitReady?'#efc17d':'#826c53';g.fillRect(mx+exit[0]/A_W*mw-2,my+exit[1]/A_H*mh-2,4,4);for(let e of act.enemies)if(e.hp>0&&(e.alert||act.enemies.filter(o=>o.hp>0).length<=2)){g.fillStyle='#b46150';g.fillRect(mx+e.x/A_W*mw-1.5,my+e.y/A_H*mh-1.5,3,3)}oval(mx+act.x/A_W*mw,my+act.y/A_H*mh,3,3,'#f5d6a5')}
}
