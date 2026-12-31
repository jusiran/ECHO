/* ECHO — Пепельный архив. Original top-down action scene. */
const actionRooms=[
 {name:'I / Вестибюль',hint:'Зачисти вестибюль. Удары быстрые, но чудовища предупреждают о броске.',walls:[[325,100,24,290],[325,520,24,180],[720,100,25,200],[720,450,25,250]],cover:[[480,185,160,52],[470,555,180,60],[960,320,115,75]],enemies:[[540,325,'hound'],[900,155,'shade'],[1080,575,'hound']]},
 {name:'II / Запретная библиотека',hint:'Книжные стеллажи укрывают от бросков. Следи за красными секторами.',walls:[[430,100,24,240],[430,480,24,220],[800,100,24,110],[800,360,24,340]],cover:[[170,210,210,44],[170,515,210,44],[535,180,180,44],[540,560,180,44],[910,275,175,54],[1010,530,100,54]],enemies:[[270,385,'shade'],[630,310,'hound'],[680,480,'shade'],[995,160,'hound'],[1090,620,'brute']]},
 {name:'III / Сердце архива',hint:'Страж выдерживает два удара. Ускользай от тяжёлой атаки и контратакуй.',walls:[[370,100,22,150],[370,515,22,185],[900,100,22,150],[900,515,22,185]],cover:[[200,230,110,65],[200,510,110,65],[525,165,230,55],[525,590,230,55],[970,230,110,65],[970,510,110,65]],enemies:[[520,325,'hound'],[760,480,'hound'],[1010,390,'shade'],[650,390,'brute'],[1095,150,'shade'],[1080,630,'hound']]}
]
const act={active:false,room:0,mode:'',x:115,y:400,angle:0,aim:null,keys:new Set(),playerR:16,slash:0,slashAngle:0,cool:0,dash:0,dashCool:0,inv:0,particles:[],enemies:[],solids:[],score:0,combo:0,comboTime:0,elapsed:0,deaths:0,shake:0,last:0,cam:{x:0,y:0,s:1},touch:{x:0,y:0},audio:null,paint:null,step:0}
const A_W=1280,A_H=800, A_CELL=40
function actionBoot(){
 const root=document.createElement('section');root.id='actionScene';root.hidden=true
 root.innerHTML='<canvas id="actionCanvas" aria-label="Пепельный архив"></canvas><div id="actionHud"><div><span class="act-eyebrow">E C H O  /  ЭКСПЕДИЦИЯ</span><strong id="actionRoom"></strong><small id="actionObjective"></small></div><div class="act-right"><strong id="actionScore"></strong><small id="actionCombo"></small></div></div><div id="actionHelp">WASD · курсор · ЛКМ / пробел — катана · Shift — рывок · Esc — пауза</div><div id="actionTouch"><div id="actionJoystick"><i></i></div><button id="actionDash">Рывок</button><button id="actionStrike">Удар</button><button id="actionPause">Ⅱ</button></div><div id="actionOverlay" hidden><div class="action-card"><span class="act-eyebrow">E C H O  /  ПЕПЕЛЬНЫЙ АРХИВ</span><h1 id="actionTitle"></h1><p id="actionText"></p><div class="row"><button id="actionPrimary" class="prime"></button><button id="actionLeave">В хаб</button></div></div></div>'
 document.body.append(root)
 const cv=$('#actionCanvas')
 cv.addEventListener('pointermove',e=>{if(act.active&&e.pointerType!=='touch'){act.aim=actionPoint(e);act.angle=Math.atan2(act.aim.y-act.y,act.aim.x-act.x)}})
 cv.addEventListener('pointerdown',e=>{if(!act.active||act.mode!=='play')return;act.aim=actionPoint(e);act.angle=Math.atan2(act.aim.y-act.y,act.aim.x-act.x);actionSlash();e.preventDefault()})
 $('#actionPrimary').onclick=()=>{if(act.mode==='dead')actionRoom(act.room);else if(act.mode==='pause'){act.mode='play';$('#actionOverlay').hidden=true;actionMusicSync()}else if(act.mode==='victory')actionLeave();else if(act.mode==='intro'){act.mode='play';$('#actionOverlay').hidden=true;actionMusicSync()}}
 $('#actionLeave').onclick=actionLeave
 $('#actionDash').onclick=actionDash;$('#actionStrike').onclick=()=>{const e=act.enemies.filter(e=>e.hp>0).sort((a,b)=>Math.hypot(a.x-act.x,a.y-act.y)-Math.hypot(b.x-act.x,b.y-act.y))[0];if(e)act.angle=Math.atan2(e.y-act.y,e.x-act.x);actionSlash()}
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
 const card=document.createElement('div');card.className='action-map-card';card.innerHTML='<span class="act-eyebrow">ДОСТУПНАЯ ЭКСПЕДИЦИЯ　✦</span><h2>Пепельный архив</h2><p>За стенами старой крепости исчезают рукописи. Спустись в три зала, очисти их от теней и вернись к Навигатору.</p><small>Вид сверху · катана · быстрые сражения · без потери учебного прогресса</small>'
 main.append(card);const b=btn('Отправиться в архив',actionEnter,card);b.classList.add('prime')
 if(state.archiveBest)card.insertAdjacentHTML('beforeend','<small>Лучший результат: '+Number(state.archiveBest)+' очков</small>')
}
function actionEnter(){
 if(act.active)return
 save();closePanel();act.active=true;paused=true;keys.clear();quick.hidden=true;act.keys.clear();act.score=0;act.deaths=0;act.elapsed=0;act.combo=0;act.lastScore=0
 $('#actionScene').hidden=false;musicSync();effectsSync();effectsUnlock();actionResize();actionRoom(0)
 act.mode='intro';actionMessage('Пепельный архив','Три зала. Один клинок. Уклоняйся от атак, направляй удар курсором, очищай комнаты и выходи через золотые двери. Пробел / ЛКМ — удар, Shift — рывок. После гибели можно мгновенно повторить текущий зал.','Войти')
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
 if(!e.repeat){if(e.code==='Escape')actionPause();if(e.code==='KeyR'&&act.mode==='dead')actionRoom(act.room);if(e.code==='Space'){if(act.mode==='dead'||act.mode==='intro')$('#actionPrimary').click();else actionSlash()}if(e.code.startsWith('Shift'))actionDash();if(e.code==='KeyE'&&act.mode==='play')actionGate()}
 return true
}
function actionRoom(i){
 act.room=i;act.mode='play';act.x=110;act.y=400;act.angle=0;act.aim=null;act.cool=act.slash=act.dash=act.dashCool=act.inv=act.shake=act.combo=act.comboTime=0;act.step=0;act.score=act.lastScore
 act.keys.clear();act.touch={x:0,y:0};act.particles=[]
 const room=actionRooms[i]
 act.solids=[...room.walls,...room.cover];act.enemies=room.enemies.map(([x,y,type],id)=>({id,x,y,type,hp:type==='brute'?2:1,phase:'idle',timer:.3+id*.14,angle:0,alert:false,path:[],pathTime:0,stagger:0,hit:false}))
 actionBuildGrid();actionBuildScene();$('#actionOverlay').hidden=true;actionHUD();actionMusicSync()
}
function actionResize(){
 const cv=$('#actionCanvas'),d=Math.min(devicePixelRatio||1,2);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d)
 const s=Math.min(innerWidth/A_W,innerHeight/A_H);act.cam={x:(innerWidth-A_W*s)/2,y:(innerHeight-A_H*s)/2,s,d}
}
function actionPoint(e){return {x:(e.clientX-act.cam.x)/act.cam.s,y:(e.clientY-act.cam.y)/act.cam.s}}
function actionValid(x,y,r=act.playerR){
 if(x<55+r||x>1225-r||y<96+r||y>704-r)return false
 return !act.solids.some(([a,b,w,h])=>{let dx=x-clamp(x,a,a+w),dy=y-clamp(y,b,b+h);return dx*dx+dy*dy<r*r})
}
function actionMove(o,dx,dy,r){if(actionValid(o.x+dx,o.y,r))o.x+=dx;if(actionValid(o.x,o.y+dy,r))o.y+=dy}
function actionLOS(x,y,xx,yy){
 const d=Math.hypot(xx-x,yy-y),n=Math.ceil(d/14)
 for(let i=1;i<n;i++)if(!actionValid(x+(xx-x)*i/n,y+(yy-y)*i/n,2))return false
 return true
}
function actionBuildGrid(){
 const nx=32,ny=20,pass=new Uint8Array(nx*ny)
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)pass[y*nx+x]=actionValid(x*A_CELL+20,y*A_CELL+20,17)?1:0
 act.grid={nx,ny,pass}
}
function actionPath(x,y,tx,ty){
 const {nx,ny,pass}=act.grid,idx=(x,y)=>clamp(Math.floor(y/A_CELL),0,ny-1)*nx+clamp(Math.floor(x/A_CELL),0,nx-1)
 const start=idx(x,y),end=idx(tx,ty),prev=new Int16Array(nx*ny);prev.fill(-1);prev[start]=start
 let q=[start],best=start,dist=Infinity
 for(let k=0;k<q.length;k++){let a=q[k],ax=a%nx,ay=Math.floor(a/nx),d=Math.hypot(ax-end%nx,ay-Math.floor(end/nx));if(d<dist){best=a;dist=d}if(a===end)break
 for(let [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let bx=ax+dx,by=ay+dy,b=by*nx+bx;if(bx>=0&&bx<nx&&by>=0&&by<ny&&pass[b]&&prev[b]<0){prev[b]=a;q.push(b)}}}
 const out=[];for(let a=best;a!==start&&a>=0;a=prev[a])out.push({x:a%nx*A_CELL+20,y:Math.floor(a/nx)*A_CELL+20});return out.reverse()
}
function actionDir(){
 let k=act.keys,x=+(k.has('KeyD')||k.has('ArrowRight'))-(k.has('KeyA')||k.has('ArrowLeft'))+act.touch.x,y=+(k.has('KeyS')||k.has('ArrowDown'))-(k.has('KeyW')||k.has('ArrowUp'))+act.touch.y,d=Math.max(1,Math.hypot(x,y));return {x:x/d,y:y/d}
}
function actionDash(){if(act.mode!=='play'||act.dashCool>0)return;let v=actionDir();if(Math.hypot(v.x,v.y)<.1)v={x:Math.cos(act.angle),y:Math.sin(act.angle)};act.dashDir=v;act.dash=.15;act.dashCool=.8;act.inv=.2;effectsPlay('archive-dash',.65,1.02)}
function actionSlash(){
 if(act.mode!=='play'||act.cool>0)return
 act.slash=.16;act.cool=.30;act.slashAngle=act.angle;act.shake=2;effectsPlay('archive-slash',.78,.96+Math.random()*.08)
 for(const e of act.enemies){if(e.hp<=0)continue;let dx=e.x-act.x,dy=e.y-act.y,dist=Math.hypot(dx,dy),diff=Math.atan2(Math.sin(Math.atan2(dy,dx)-act.angle),Math.cos(Math.atan2(dy,dx)-act.angle))
 if(dist<105&&Math.abs(diff)<1.02&&actionLOS(act.x,act.y,e.x,e.y)){e.hp--;e.stagger=.36;e.phase='recover';e.timer=.42;act.shake=5;actionBurst(e.x,e.y,e.hp?'#c9aa75':'#7b3440',e.hp?9:20);effectsPlay('archive-hit',.68,.92+Math.random()*.12)
 if(!e.hp){act.combo=act.comboTime>0?act.combo+1:1;act.comboTime=2.2;act.score+=100*act.combo;actionHUD()}else actionMove(e,dx/dist*17,dy/dist*17,19)}}
}
function actionBurst(x,y,color,n){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,v=30+Math.random()*160;act.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.2+Math.random()*.35,color})}}
function actionDeath(){
 if(act.mode!=='play')return
 act.mode='dead';act.deaths++;act.shake=9;effectsPlay('stone-5',.7,.65);actionMessage('Тень забрала тебя','Зал можно повторить сразу. Учебный прогресс сохранён. Нажми R или пробел.','Повторить зал')
}
function actionGate(){
 if(act.mode!=='play'||act.enemies.some(e=>e.hp>0)||act.x<1130||Math.abs(act.y-400)>125)return
 if(act.room<actionRooms.length-1){act.lastScore=act.score;actionRoom(act.room+1);effectsPlay('page-turn',.5);return}
 act.mode='victory';state.archiveBest=Math.max(state.archiveBest||0,act.score);state.archiveClears=(state.archiveClears||0)+1;save()
 actionMessage('Архив очищен','Счёт: '+act.score+' · падений: '+act.deaths+' · время: '+Math.round(act.elapsed)+' сек. Рукописи снова в безопасности.','Вернуться к Навигатору')
}
function actionEnemy(e,dt){
 if(e.hp<=0)return;const dx=act.x-e.x,dy=act.y-e.y,d=Math.hypot(dx,dy),r=e.type==='brute'?19:14,los=actionLOS(e.x,e.y,act.x,act.y)
 e.timer-=dt
 if(e.stagger>0){e.stagger-=dt;return}
 if(e.phase==='wind'){if(e.timer<=0){e.phase='lunge';e.timer=e.type==='brute'?.20:.23;e.hit=false}return}
 if(e.phase==='lunge'){
 const speed=e.type==='brute'?310:480;actionMove(e,Math.cos(e.angle)*speed*dt,Math.sin(e.angle)*speed*dt,r)
 if(!e.hit&&Math.hypot(e.x-act.x,e.y-act.y)<r+act.playerR+9&&act.inv<=0&&actionLOS(e.x,e.y,act.x,act.y)){e.hit=true;actionDeath()}
 if(e.timer<=0){e.phase='recover';e.timer=e.type==='brute'?.65:.42}return
 }
 if(e.phase==='recover'){if(e.timer<=0)e.phase='idle';else return}
 if(los&&d<(e.type==='brute'?100:88)){e.angle=Math.atan2(dy,dx);e.phase='wind';e.timer=e.type==='brute'?.58:.35;return}
 if(d<330&&los)e.alert=true;if(!e.alert&&d>240)return
 e.alert=true;let tx=act.x,ty=act.y
 if(!los){e.pathTime-=dt;if(e.pathTime<=0){e.path=actionPath(e.x,e.y,act.x,act.y);e.pathTime=.35}while(e.path.length&&Math.hypot(e.path[0].x-e.x,e.path[0].y-e.y)<15)e.path.shift();if(!e.path.length)return;({x:tx,y:ty}=e.path[0])}
 const a=Math.atan2(ty-e.y,tx-e.x),speed=e.type==='hound'?155:e.type==='shade'?120:80
 e.angle=a;let vx=Math.cos(a)*speed,vy=Math.sin(a)*speed
 for(const o of act.enemies){if(o===e||!o.hp)continue;let dd=Math.hypot(e.x-o.x,e.y-o.y);if(dd<32&&dd>.01){vx+=(e.x-o.x)/dd*(32-dd)*5;vy+=(e.y-o.y)/dd*(32-dd)*5}}
 actionMove(e,vx*dt,vy*dt,r)
}
function actionUpdate(dt){
 if(act.mode!=='play')return
 act.elapsed+=dt;act.cool=Math.max(0,act.cool-dt);act.slash=Math.max(0,act.slash-dt);act.dashCool=Math.max(0,act.dashCool-dt);act.inv=Math.max(0,act.inv-dt);act.shake=Math.max(0,act.shake-dt*23);act.comboTime-=dt
 let v=actionDir(),speed=285;if(act.dash>0){act.dash=Math.max(0,act.dash-dt);v=act.dashDir;speed=735;actionBurst(act.x,act.y,'#b88c69',1)}
 const xx=act.x,yy=act.y;actionMove(act,v.x*speed*dt,v.y*speed*dt,act.playerR)
 if(act.aim)act.angle=Math.atan2(act.aim.y-act.y,act.aim.x-act.x);else if(Math.hypot(v.x,v.y)>.1)act.angle=Math.atan2(v.y,v.x)
 act.step+=Math.hypot(act.x-xx,act.y-yy);if(act.step>95){act.step=0;effectsPlay('stone-'+(1+Math.floor(Math.random()*6)),.3,1)}
 for(let e of act.enemies)actionEnemy(e,dt)
 for(const q of act.particles){q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt}act.particles=act.particles.filter(q=>q.life>0)
 actionGate();actionHUD()
}
function actionHUD(){
 const alive=act.enemies.filter(e=>e.hp>0).length, room=actionRooms[act.room];let vals=[room.name,alive?'Осталось теней: '+alive:'Путь открыт. К золотой двери →',String(act.score).padStart(6,'0')+' очков',act.comboTime>0&&act.combo>1?'Серия ×'+act.combo:'Рывок '+(act.dashCool<=0?'готов':'…')]
 for(let [id,val] of [['actionRoom',vals[0]],['actionObjective',vals[1]],['actionScore',vals[2]],['actionCombo',vals[3]]])if($('#'+id).textContent!==val)$('#'+id).textContent=val
}
function actionFrame(ms,token){if(!act.active||act.frameToken!==token)return;let dt=Math.min(.05,Math.max(0,(ms-act.last)/1000));act.last=ms;const n=Math.max(1,Math.ceil(dt/.015));for(let i=0;i<n;i++)actionUpdate(dt/n);actionDraw(ms/1000);requestAnimationFrame(next=>actionFrame(next,token))}
function actionBuildScene(){
 const cv=document.createElement('canvas');cv.width=A_W;cv.height=A_H;const g=cv.getContext('2d'),room=actionRooms[act.room];act.paint=cv
 let seed=13579+act.room*721;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 const rect=(x,y,w,h,fill,stroke)=>{g.fillStyle=fill;g.fillRect(x,y,w,h);if(stroke){g.strokeStyle=stroke;g.strokeRect(x+.5,y+.5,w-1,h-1)}}
 const line=(x,y,xx,yy,col,w=1)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke()}
 const oval=(x,y,rx,ry,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
 rect(0,0,A_W,A_H,'#100d10');rect(45,85,1190,630,'#332d2c','#745244')
 // Worn stone mosaic, variations, fractures, diagonal chisel hatching.
 for(let y=88;y<710;y+=47)for(let x=45-(Math.floor(y/47)%2)*35;x<1235;x+=74){
 let xx=Math.max(45,x),w=Math.min(x+73,1235)-xx;if(w<1)continue
 let t=34+Math.floor(rnd()*16),palette=[[10,4,3],[6,1,7],[13,1,1]][act.room];rect(xx,y,w,46,'rgb('+(t+palette[0])+','+(t+palette[1])+','+(t+palette[2])+')','#211b1e')
 line(xx+2,y+2,xx+w-3,y+2,'#76625355');line(xx+2,y+5,xx+2,y+42,'#69554b55')
 for(let j=0;j<3;j++){let u=xx+rnd()*w,v=y+rnd()*44;line(u,v,Math.min(xx+w,u+3+rnd()*10),v+1+rnd()*3,'#a5866640')}
 if(rnd()<.18){let u=xx+w*.25+rnd()*w*.4;line(u,y,u+6,y+14,'#140f13');line(u+6,y+14,u-3,y+26,'#140f13');line(u-3,y+26,u+12,y+46,'#140f13')}
 }
 // Rug runners, embossed borders and original circular archive seals.
 function carpet(x,y,w,h){rect(x,y,w,h,'#4e252d','#9d6650');rect(x+5,y+5,w-10,h-10,'#542932','#28191d');g.strokeStyle='#9a6b55';g.strokeRect(x+12,y+12,w-24,h-24);for(let j=0;j<12;j++){let u=x+20+j*(w-40)/11;line(u,y+15,u,y+h-15,'#85524525')}
 for(let a=0;a<8;a++){let rr=Math.min(w,h)*.32;g.save();g.translate(x+w/2,y+h/2);g.rotate(a*Math.PI/4);rect(-rr/2,-rr/2,rr,rr,'#602e3750','#b17c5755');g.restore()}}
 carpet(68,325,245,150);carpet(968,320,244,160);if(act.room===2)carpet(440,275,398,250);else carpet(act.room===0?452:510,345,act.room===0?250:235,110)
 // Distinct tracery and floor decoration in each chamber.
 g.save();g.translate(640,400);g.strokeStyle=act.room===2?'#a16a4e90':'#8c68555c';g.lineWidth=2
 const radius=act.room===2?174:act.room===1?98:115
 for(const r of [radius,radius-7,radius*.65]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}
 for(let j=0;j<12;j++){g.save();g.rotate(j*Math.PI/6);g.beginPath();g.moveTo(-7,-radius+14);g.lineTo(0,-radius+3);g.lineTo(7,-radius+14);g.stroke();line(0,-radius+20,0,-radius*.74,'#b17f565a');g.restore()}
 if(act.room===2){g.beginPath();for(let j=0;j<8;j++){let a=j*Math.PI/4-Math.PI/2,r=j%2?54:126;g[j?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.stroke()}
 g.restore()
 // Worn floor edges: ash marks and bundles of loose parchment.
 for(let j=0;j<18;j++){let x=74+rnd()*1130,y=125+rnd()*550;if(!actionValid(x,y,16))continue;let r=5+rnd()*12;oval(x,y,r*1.35,r*.55,'#1b111b55');if(j%3===0){g.save();g.translate(x,y);g.rotate(rnd()*6.28);rect(-6,-5,12,10,'#b89a734d','#392b27');for(let z=-2;z<4;z+=2)line(-4,z,3,z,'#47342c90');g.restore()}}
 // Heavy cast shadows; gothic wall caps physically coincide with blockers.
 for(const [x,y,w,h] of act.solids){g.fillStyle='#10090edc';g.beginPath();g.moveTo(x+w,y);g.lineTo(x+w+23,y+25);g.lineTo(x+w+23,y+h+24);g.lineTo(x+20,y+h+24);g.lineTo(x,y+h);g.closePath();g.fill()}
 for(const [x,y,w,h] of room.walls){
 rect(x,y,w,h,'#504a43','#160e13');rect(x+3,y+4,w-6,h-8,'#676051','#9a7958')
 for(let z=y+10;z<y+h-8;z+=26){line(x+4,z,x+w-4,z,'#30262a',2);line(x+5,z+2,x+w-4,z+2,'#93816b55')}
 rect(x-3,y-3,w+6,10,'#514039','#a7835e');rect(x-3,y+h-7,w+6,10,'#514039','#a7835e')
 }
 for(const [coverIndex,[x,y,w,h]] of room.cover.entries()){
 rect(x,y,w,h,'#392420','#120d0e');rect(x+3,y+3,w-6,h-6,'#624637','#9c7450');rect(x+8,y+7,w-16,h-14,'#302027','#80573d')
 for(let u=x+11;u<x+w-10;){let ww=6+rnd()*12,hh=h-20-rnd()*8;rect(u,y+10,Math.min(ww,x+w-10-u),hh,['#753b3b','#746042','#4d5450','#42313d','#987550'][Math.floor(rnd()*5)],'#24181b');u+=ww+2}
 line(x+3,y+h-5,x+w-3,y+h-5,'#bc8d52',2)
 if(act.room===0&&coverIndex===2){rect(x+7,y+6,w-14,h-12,'#574033','#ad8256');for(let k=0;k<4;k++)line(x+10,y+12+k*(h-22)/4,x+w-10,y+12+k*(h-22)/4,'#352322');rect(x+w*.43,y+8,w*.13,h-16,'#3b3d3b','#b7935c')}
 if(act.room===2&&coverIndex%3===0){rect(x+6,y+5,w-12,h-10,'#3e2d38','#b08460');rect(x+10,y+9,w-20,h-18,'#52242d','#8c5a49');g.save();g.translate(x+w/2,y+h/2);g.rotate(Math.PI/4);rect(-9,-9,18,18,'#69423c','#d4ad75');g.restore()}
 for(let j=0;j<2;j++){let u=x+9+j*(w-18);rect(u-3,y+h-9,6,6,'#a7794d','#24151a')}

 }
 // Perimeter stone with deep inset arch panels, brass sconces and doors.
 for(let x=44;x<1236;x+=73){rect(x,72,72,23,'#52483f','#140f12');rect(x,705,72,23,'#463c37','#140f12')}
 for(let y=95;y<704;y+=58){rect(35,y,20,57,'#51423a','#181216');rect(1225,y,20,57,'#51423a','#181216')}
 for(let x=120;x<1190;x+=210){for(let y of [111,690]){let l=g.createRadialGradient(x,y,6,x,y,145);l.addColorStop(0,'#e0a05f45');l.addColorStop(.38,'#b56b3530');l.addColorStop(1,'#c27b3c00');g.fillStyle=l;g.fillRect(x-145,y-145,290,290);oval(x,y,6,9,'#171015');oval(x,y,3,6,'#e8bd77');oval(x,y-2,1.8,4,'#fff0c1')}}
 for(let x of [51,1219]){rect(x-7,348,14,104,'#25151c','#ac7b50');for(let z=357;z<451;z+=18)line(x-4,z,x+4,z,'#76513e',2)}
 g.lineWidth=2;g.strokeStyle='#be9060';g.strokeRect(45,85,1190,630)
 // Loose papers, shards and debris on nonblocking floor.
 for(let j=0;j<125;j++){let x=64+rnd()*1150,y=116+rnd()*568;if(!actionValid(x,y,6))continue;g.save();g.translate(x,y);g.rotate(rnd()*6.28);rect(-3,-2,3+rnd()*7,2+rnd()*5,rnd()<.3?'#a6957755':'#12101665');g.restore()}
 const shade=g.createRadialGradient(640,395,180,640,395,725);shade.addColorStop(0,'#10081000');shade.addColorStop(.75,'#160b1430');shade.addColorStop(1,'#0e0716b0');g.fillStyle=shade;g.fillRect(0,0,A_W,A_H)
}
function actionDraw(time){
 const cv=$('#actionCanvas'),g=cv.getContext('2d'),{x,y,s,d}=act.cam
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#100b12';g.fillRect(0,0,cv.width,cv.height);g.setTransform(s*d,0,0,s*d,x*d,y*d)
 g.save();if(act.shake)g.translate((Math.random()-.5)*act.shake,(Math.random()-.5)*act.shake);g.drawImage(act.paint,0,0)
 const oval=(x,y,rx,ry,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
 const polygon=(points,fill,stroke='#171016',lw=2)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}
 if(act.enemies.every(e=>!e.hp)){let glow=g.createRadialGradient(1193,400,4,1193,400,95);glow.addColorStop(0,'#eac58c70');glow.addColorStop(1,'#c59c5b00');g.fillStyle=glow;g.fillRect(1090,300,150,200);g.fillStyle='#e6bf79';g.font='600 14px Georgia';g.textAlign='center';g.fillText('ВЫХОД  →',1170,335);g.strokeStyle='#dec17c';g.lineWidth=3;g.strokeRect(1200,350,18,100)}
 for(const e of act.enemies){
 if(!e.hp){oval(e.x,e.y,22,12,'#150c17aa');polygon([[e.x-17,e.y-5],[e.x+4,e.y-10],[e.x+15,e.y+6],[e.x-7,e.y+10]],'#36242f','#20141a');continue}
 if(e.phase==='wind'||e.phase==='lunge'){g.beginPath();g.moveTo(e.x,e.y);g.arc(e.x,e.y,e.type==='brute'?118:125,e.angle-.33,e.angle+.33);g.closePath();g.fillStyle=e.phase==='wind'?'#ad44323d':'#c95b4750';g.fill();g.strokeStyle='#d27b62';g.lineWidth=2;g.stroke()}
 oval(e.x+6,e.y+10,e.type==='brute'?26:19,15,'#09060cbb')
 g.save();g.translate(e.x,e.y);g.rotate(e.angle);let brute=e.type==='brute',hound=e.type==='hound'
 if(hound){polygon([[-22,-8],[-11,-14],[4,-9],[17,-15],[13,-4],[24,0],[13,4],[17,15],[3,9],[-11,14],[-22,8]],'#49343f');polygon([[-17,-8],[-4,-3],[6,-8],[13,0],[6,8],[-4,3],[-17,8]],'#77584c');oval(14,-4,2,2,'#f2be83');oval(14,4,2,2,'#f2be83')}
 else if(brute){polygon([[-22,-22],[0,-25],[15,-14],[23,-7],[19,16],[0,25],[-22,20],[-28,0]],'#4d4045');polygon([[-15,-21],[10,-20],[18,-12],[4,-7],[-13,-11]],'#8b7060');polygon([[-15,21],[10,20],[18,12],[4,7],[-13,11]],'#8b7060');oval(10,0,12,10,'#27202b');oval(16,-4,3,2,'#efc084');oval(16,4,3,2,'#efc084')}
 else {polygon([[-22,-11],[-12,-17],[3,-12],[18,-8],[22,0],[18,8],[3,12],[-12,17],[-22,11],[-15,0]],'#302235');polygon([[-15,-8],[6,-11],[17,0],[6,11],[-15,8]],'#594657');oval(10,0,10,8,'#2b1d2b');oval(15,-3,2,2,'#edc083');oval(15,3,2,2,'#edc083')}
 if(e.phase==='wind'){g.strokeStyle='#e3a06d';g.lineWidth=2;g.beginPath();g.arc(0,0,brute?29:23,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-clamp(e.timer/(brute?.58:.35),0,1)));g.stroke()}
 g.restore();if(brute){for(let i=0;i<2;i++){g.fillStyle=i<e.hp?'#dca76e':'#45242e';g.fillRect(e.x-13+i*14,e.y-36,11,3)}}
 }
 // Original heroine: angular red hair, silver earcups, ivory/black jacket, katana.
 oval(act.x+5,act.y+10,21,15,'#0b070baa')
 g.save();g.translate(act.x,act.y);g.rotate(act.angle)
 if(act.inv>0)g.globalAlpha=.66+Math.sin(time*28)*.2
 polygon([[-21,-11],[-12,-17],[2,-16],[11,-8],[10,8],[2,16],[-13,17],[-21,11]],'#422c33')
 polygon([[-16,-12],[-8,-16],[3,-11],[2,11],[-8,16],[-16,12]],'#b39a88')
 polygon([[-21,-5],[-8,-4],[-8,4],[-21,6]],'#211a23')
 polygon([[0,-12],[10,-12],[18,-8],[22,-2],[18,8],[8,12],[-2,10],[-5,1]],'#a9513b')
 polygon([[-6,-11],[9,-14],[16,-6],[13,-2],[6,-5],[-3,5],[-6,11],[-9,0]],'#d77d50')
 oval(8,-11,5,4,'#282630');oval(8,11,5,4,'#282630');oval(8,-12,2.7,2.3,'#c8b7ab');oval(8,12,2.7,2.3,'#c8b7ab')
 polygon([[12,-5],[20,-3],[20,3],[12,5]],'#d8b49b')
 polygon([[1,12],[11,15],[18,10],[14,6],[4,9]],'#b29b8d')
 g.strokeStyle='#21151c';g.lineWidth=7;g.beginPath();g.moveTo(12,13);g.lineTo(57,15);g.stroke();g.strokeStyle='#dacfc0';g.lineWidth=3;g.beginPath();g.moveTo(18,13);g.lineTo(57,15);g.stroke();g.strokeStyle='#ad7743';g.lineWidth=4;g.beginPath();g.moveTo(17,8);g.lineTo(17,18);g.stroke()
 g.restore()
 if(act.slash>0){let a=act.slashAngle,alpha=act.slash/.16;g.save();g.translate(act.x,act.y);g.rotate(a);g.globalAlpha=alpha;g.fillStyle='#f6d8a2';g.beginPath();g.arc(0,0,103,-1.04,1.04);g.arc(0,0,76,1.04,-1.04,true);g.closePath();g.fill();g.strokeStyle='#fff0c8';g.lineWidth=2;g.stroke();g.restore()}
 for(const q of act.particles){g.globalAlpha=Math.min(1,q.life*3);g.fillStyle=q.color;g.fillRect(q.x,q.y,3,3)}g.globalAlpha=1
 if(act.aim&&act.mode==='play'){const {x,y}=act.aim;g.strokeStyle='#efcf9b';g.lineWidth=1.2;g.beginPath();g.arc(x,y,8,0,Math.PI*2);g.moveTo(x-13,y);g.lineTo(x-5,y);g.moveTo(x+5,y);g.lineTo(x+13,y);g.moveTo(x,y-13);g.lineTo(x,y-5);g.moveTo(x,y+5);g.lineTo(x,y+13);g.stroke()}
 g.restore()
}
