/* Standard browser Gamepad API, single player. No device-specific drivers or
   synthetic keyboard events; existing gameplay methods are invoked directly. */
const padState={index:null,id:'',mapping:'',family:'xbox',connected:false,active:false,armed:false,context:'',contextToken:null,prev:[],axes:[0,0,0,0],move:{x:0,y:0},nav:'',repeatAt:0,lastPoll:0,notice:'',noticeUntil:0,available:false,unsupported:false,blocked:false,consent:null}
// A short, discrete tactile confirmation for real combat impacts. This is
// independent of keyboard/mouse input, voices, music and sound settings.
const padRumble={actuator:null,lastAt:-Infinity,token:0,duration:65,cooldown:110}
function padRumbleSafe(effect){
 try{Promise.resolve(effect()).catch(()=>{})}catch{}
}
function padStopRumble(){
 const actuator=padRumble.actuator;padRumble.actuator=null;padRumble.lastAt=-Infinity;++padRumble.token
 if(!actuator)return
 // Standard dual-rumble reset is preferred; a zero-strength effect is a
 // best-effort fallback for implementations that expose playEffect only.
 if(typeof actuator.reset==='function'){padRumbleSafe(()=>actuator.reset());return}
 if(typeof actuator.playEffect==='function')padRumbleSafe(()=>actuator.playEffect('dual-rumble',{startDelay:0,duration:0,weakMagnitude:0,strongMagnitude:0}))
}
function padImpactRumble(){
 if(state.padRumble===false||!padState.connected||!padState.active||!padState.armed||padState.context!=='action'||!act.active||act.mode!=='play'||document.hidden||!document.hasFocus())return false
 const now=performance.now()
 // Merge overlapping/multi-target impacts rather than extending a rumble
 // indefinitely or issuing multiple device commands within a frame.
 if(now-padRumble.lastAt<padRumble.cooldown)return false
 let g,a
 try{
  g=Array.from(navigator.getGamepads()||[]).find(p=>p&&p.connected!==false&&p.index===padState.index&&p.id===padState.id&&p.mapping==='standard')
  a=g?.vibrationActuator
  if(!a||typeof a.playEffect!=='function'||(a.effects?.length&&!Array.from(a.effects).includes('dual-rumble')))return false
  if(padRumble.actuator&&padRumble.actuator!==a)padStopRumble()
  padRumble.actuator=a;padRumble.lastAt=now;const token=++padRumble.token
  Promise.resolve(a.playEffect('dual-rumble',{startDelay:0,duration:padRumble.duration,weakMagnitude:.72,strongMagnitude:.5})).catch(()=>{
   if(token===padRumble.token)padRumble.actuator=null
  })
 }catch{padRumble.actuator=null;return false}
 return true
}
function padRenderRumbleSettings(){
 if($('#padRumbleSetting'))return
 const row=$('#settingsActions'),group=row?.previousElementSibling
 if(!row||!group)return
 const label=document.createElement('label'),input=document.createElement('input')
 input.id='padRumbleSetting';input.type='checkbox';input.checked=state.padRumble!==false
 label.append(input,document.createTextNode(' Тактильный отклик при попадании (если поддерживается)'))
 input.onchange=()=>{state.padRumble=input.checked;if(!input.checked)padStopRumble();save()}
 group.append(label)
}
function padRadial(x,y,dead=.22){
 x=Number.isFinite(x)?clamp(x,-1,1):0;y=Number.isFinite(y)?clamp(y,-1,1):0
 const m=Math.hypot(x,y);if(m<=dead)return {x:0,y:0}
 const mag=clamp((m-dead)/(1-dead),0,1)/m;return {x:x*mag,y:y*mag}
}
function padFamily(id){return /nintendo|switch|057e/i.test(id)?'nintendo':/playstation|dualshock|dualsense|054c|wireless controller/i.test(id)&&!/xbox|xinput/i.test(id)?'ps':'xbox'}
function padLabels(){
 if(padState.family==='ps')return {a:'×',b:'○',x:'□',y:'△',rt:'R2',lt:'L2',lb:'L1',rb:'R1',start:'Options'}
 if(padState.family==='nintendo')return {a:'B',b:'A',x:'Y',y:'X',rt:'ZR',lt:'ZL',lb:'L',rb:'R',start:'+'}
 return {a:'A',b:'B',x:'X',y:'Y',rt:'RT',lt:'LT',lb:'LB',rb:'RB',start:'Menu'}
}
function padNotice(message,duration=5500){
 padState.notice=String(message);padState.noticeUntil=performance.now()+duration;padRefresh()
}
function padClearMotion(){padState.move={x:0,y:0};padState.nav='';padState.repeatAt=0}
function padUseNative(e){
 if(e&&e.isTrusted===false)return
 if(e&&padUIActive()&&(e.target?.closest?.('#padKeyboard')||e.target===padUI.field))return
 // A real keyboard or pointer action takes priority. A held stick must move
 // again before it can reclaim ownership and cannot leave held movement.
 if(padState.active){
  padStopRumble();padState.active=false;padClearMotion();act.padAim=false;padUIReset();padRefresh()
 }
}
function padMovement(context){
 return padState.active&&padState.armed&&padState.context===context?padState.move:{x:0,y:0}
}
function padContext(){
 if(padState.consent&&!$('#padConsent')?.hidden)return {key:'consent',root:$('#padConsent')}
 if(padUIActive())return {key:'keyboard',root:act.active?$('#actionOverlay'):(!veil.hidden?veil:menu)}
 if(act.active){
  if(act.mode==='play')return {key:'action',root:null}
  if(act.mode==='transition')return {key:'transition',root:null}
  return {key:'action-'+act.mode,root:$('#actionOverlay')}
 }
 if(!$('#end').hidden)return {key:'end',root:$('#end')}
 if(!veil.hidden)return {key:'panel',root:veil,token:main.firstElementChild}
 if(!menu.hidden)return {key:'menu',root:menu}
 return {key:'hub',root:null}
}
function padRefresh(){
 const status=$('#padStatus'),hints=$('#padHints');if(!status||!hints)return
 const l=padLabels(),key=padContext().key
 let message=''
 if(padState.unsupported&&!padState.connected)message='Геймпад обнаружен, но нет стандартной раскладки. Проверь подключение через ОС/Chrome; клавиатура работает.'
 else if(padState.notice&&performance.now()<padState.noticeUntil)message=padState.notice
 else if(!padState.available)message='Геймпад: браузер не предоставляет Gamepad API. Используй Chrome или другой совместимый браузер.'
 else if(!padState.connected)message='Геймпад: подключи Xbox / PlayStation / Switch и нажми кнопку на активной странице.'
 else if(!padState.armed)message='Геймпад подключён · отпусти кнопки и стики.'
 else if(!navigator.userActivation?.hasBeenActive)message='Геймпад подключён · для звука/микрофона браузер может потребовать один реальный клик или клавишу.'
 else message='Геймпад подключён'+(padState.active?' · используется':' · клавиатура/мышь активны')
 if(status.textContent!==message)status.textContent=message
 if(status.hidden!==(!padState.connected&&menu.hidden&&(!padState.notice||performance.now()>=padState.noticeUntil)&&!padState.unsupported))status.hidden=!padState.connected&&menu.hidden&&(!padState.notice||performance.now()>=padState.noticeUntil)&&!padState.unsupported
 let guide=''
 if(padState.active){
  if(key==='hub')guide='Левый стик / крестовина: движение · '+l.a+': действие · '+l.x+': изученное · '+l.y+': карта · '+l.start+': пауза'
  else if(key==='action')guide='Левый стик: движение · правый: прицел · '+l.x+'/'+l.rt+': катана · '+l.b+'/'+l.lt+': рывок · '+l.y+': повтор · '+l.start+': пауза'
  else if(key==='keyboard')guide='Крестовина / левый стик: клавиши · '+l.a+': ввод · '+l.b+': закрыть'
  else if(key==='transition')guide='Переход между этажами…'
  else guide='Крестовина / левый стик: выбор · '+l.a+': подтвердить · '+l.b+': назад · '+l.start+': пауза / назад'
 }
 if(hints.textContent!==guide)hints.textContent=guide
 hints.hidden=!guide
 document.body.classList.toggle('pad-mode',padState.active)
 const help=$('#actionHelp');if(help)help.hidden=padState.active
}
function padBack(context){
 if(padUIBack())return
 if(context.key==='consent'){padCloseMicConsent(false);return}
 if(act.active){
  if(act.mode==='play'||act.mode==='pause')actionPause()
  else if(['intro','dead','victory'].includes(act.mode))actionLeave()
  return
 }
 if(!$('#end').hidden){$('#end').hidden=true;return}
 if(!veil.hidden){closePanel();return}
}
function padAskMicConsent(key,text,retry){
 if(padState.consent||!padState.active)return false
 padState.consent={key,retry}
 let root=$('#padConsent')
 root.querySelector('p').textContent=text
 root.hidden=false
 padClearMotion()
 return true
}
function padCloseMicConsent(accept){
 const pending=padState.consent
 if(!pending)return
 padState.consent=null;$('#padConsent').hidden=true;padClearMotion();padUIReset()
 if(accept){
  state[pending.key]=true;save()
  if(!navigator.userActivation?.hasBeenActive)padNotice('Если браузер запросит доступ к микрофону, подтверди системное окно мышью/клавиатурой.')
  pending.retry?.()
 }else if($('#status'))$('#status').textContent='Микрофон не включён. Можно напечатать ответ.'
}
function padDisconnect(){
 padStopRumble()
 const wasActive=padState.active,wasCombat=padState.context==='action'
 padState.index=null;padState.id='';padState.connected=false;padState.active=false;padState.mapping='';padState.armed=false;padState.prev=[];padState.axes=[0,0,0,0];padState.context='';padState.contextToken=null;padClearMotion();act.padAim=false;padUIReset()
 if(padState.consent)padCloseMicConsent(false)
 if(wasActive&&wasCombat&&act.active&&act.mode==='play')actionPause()
 if(wasActive)padNotice('Геймпад отключён. Движение остановлено; клавиатура и мышь доступны.')
 padRefresh()
}
function padBoot(){
 padState.available=typeof navigator.getGamepads==='function'&&window.isSecureContext!==false
 const status=document.createElement('div');status.id='padStatus';status.setAttribute('role','status');status.setAttribute('aria-live','polite');document.body.append(status)
 const hints=document.createElement('div');hints.id='padHints';hints.hidden=true;document.body.append(hints)
 const consent=document.createElement('section');consent.id='padConsent';consent.hidden=true;consent.setAttribute('role','dialog');consent.setAttribute('aria-modal','true');consent.setAttribute('aria-label','Разрешение микрофона');consent.innerHTML='<div class="action-card"><span class="act-eyebrow">E C H O / МИКРОФОН</span><h2>Разрешить микрофон?</h2><p></p><div class="row"><button id="padMicAllow" class="prime">Разрешить</button><button id="padMicDeny">Не разрешать</button></div><small>Системный запрос браузера может потребовать мышь или клавиатуру.</small></div>';document.body.append(consent)
 $('#padMicAllow').onclick=()=>padCloseMicConsent(true);$('#padMicDeny').onclick=()=>padCloseMicConsent(false)
 addEventListener('gamepaddisconnected',e=>{if(e.gamepad?.index===padState.index)padDisconnect()})
 addEventListener('gamepadconnected',()=>{padState.lastPoll=0})
 addEventListener('blur',()=>{padStopRumble();padClearMotion();padState.armed=false;act.padAim=false})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){padStopRumble();padClearMotion();padState.armed=false;act.padAim=false}})
 document.addEventListener('pointerdown',padUseNative,true)
 document.addEventListener('keydown',e=>{
  if(!e.isTrusted)return
  padUseNative(e)
  // Keyboard activation is real browser activation, unlike a polled gamepad
  // button. Let the existing audio code retry from this trusted gesture.
  if(!menu.hidden)return
  if(act.active){actionMusicSync();effectsUnlock()}else{musicSync(true);effectsUnlock();effectsSync()}
 },true)
 padRefresh()
}
function padButton(g,i,previous){
 const b=g.buttons?.[i];return !!(b&&(b.pressed||b.value>(previous?.[i] ? .40 : .55)))
}
function padPoll(ms){
 if(!padState.available||document.hidden){padStopRumble();padClearMotion();return}
 if(!document.hasFocus()){padStopRumble();padState.armed=false;padClearMotion();return}
 let list
 try{list=Array.from(navigator.getGamepads()||[]).filter(g=>g&&g.connected!==false)}catch{padStopRumble();padState.available=false;padClearMotion();padRefresh();return}
 const good=list.filter(g=>g.mapping==='standard'&&g.buttons?.length>=16&&g.axes?.length>=4)
 padState.unsupported=list.length>0&&good.length===0
 let g=good.find(g=>g.index===padState.index)||good[0]
 if(!g){if(padState.connected)padDisconnect();else if(ms-padState.lastPoll>500){padState.lastPoll=ms;padRefresh()}return}
 const changed=!padState.connected||g.index!==padState.index||g.id!==padState.id
 const axes=Array.from({length:4},(_,i)=>Number.isFinite(g.axes[i])?clamp(g.axes[i],-1,1):0)
 const buttons=Array.from({length:17},(_,i)=>padButton(g,i,padState.prev))
 const l=padRadial(axes[0],axes[1]),r=padRadial(axes[2],axes[3],.24)
 const digital={x:+buttons[15]-+buttons[14],y:+buttons[13]-+buttons[12]}
 const neutral=!buttons.some(Boolean)&&Math.hypot(l.x,l.y)<.05&&Math.hypot(r.x,r.y)<.05
 const context=padContext()
 if(changed){
  if(padState.connected)padDisconnect()
  padState.index=g.index;padState.id=g.id||'';padState.family=padFamily(padState.id);padState.mapping=g.mapping;padState.connected=true;padState.active=true;padState.armed=neutral;padState.context=context.key;padState.contextToken=context.token||null;padState.prev=buttons;padState.axes=axes;padClearMotion()
  if(context.root)padUIUpdate(context.root,context.key);padRefresh();return
 }
 const edges=buttons.map((b,i)=>b&&!padState.prev[i]),axisChanged=axes.some((a,i)=>Math.abs(a-padState.axes[i])>.08)
 const meaningful=edges.some(Boolean)||(axisChanged&&(Math.hypot(l.x,l.y)>.07||Math.hypot(r.x,r.y)>.07))
 padState.prev=buttons;padState.axes=axes
 if(context.key!==padState.context||(context.token||null)!==padState.contextToken){
  if(context.key!=='action')padStopRumble()
  padState.context=context.key;padState.contextToken=context.token||null;padState.armed=neutral;padClearMotion()
  if(padState.active){if(context.root)padUIUpdate(context.root,context.key);else padUIReset()}
  padRefresh();return
 }
 if(!padState.armed){if(neutral)padState.armed=true;padClearMotion();padRefresh();return}
 if(meaningful&&!padState.active){padState.active=true;padRefresh()}
 if(!padState.active){padClearMotion();return}
 if(context.root){
  padState.move={x:0,y:0};padUIUpdate(context.root,context.key)
  // Digital and analog navigation are single-direction with deliberate menu repeat.
  let x=digital.x||l.x,y=digital.y||l.y,nav=''
  if(Math.max(Math.abs(x),Math.abs(y))>.48)nav=Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up')
  if(nav&&(nav!==padState.nav||ms>=padState.repeatAt)){
   const first=nav!==padState.nav;padState.nav=nav;padState.repeatAt=ms+(first?320:115)
   padUIMove(nav==='right'?1:nav==='left'?-1:0,nav==='down'?1:nav==='up'?-1:0)
  }else if(!nav){padState.nav='';padState.repeatAt=0}
  if(edges[1])padBack(context)
  else if(edges[0])padUIConfirm()
  else if(edges[9]){if(context.key==='action-pause')actionPause();else padBack(context)}
  else if(context.key==='action-dead'&&edges[3])$('#actionPrimary').click()
  else if(context.key==='panel'&&((edges[2]&&panelKey==='KeyI')||(edges[3]&&panelKey==='KeyB')))closePanel()
  else if(edges[4]||edges[5]){const article=context.root.querySelector('article')||context.root;article.scrollBy?.({top:edges[4]?-Math.min(460,innerHeight*.65):Math.min(460,innerHeight*.65),behavior:'smooth'})}
 }else if(context.key==='hub'||context.key==='action'){
  const x=digital.x||l.x,y=digital.y||l.y,m=Math.max(1,Math.hypot(x,y));padState.move={x:x/m,y:y/m}
  if(context.key==='hub'){
   if(edges[9])action({code:'Escape'})
   else if(edges[0])action({code:'KeyE',preventDefault(){}})
   else if(edges[2])action({code:'KeyI',preventDefault(){}})
   else if(edges[3])action({code:'KeyB',preventDefault(){}})
  }else{
   if(Math.hypot(r.x,r.y)>.08){act.screenAim=null;act.aim=null;act.padAim=true;act.padAngle=Math.atan2(r.y,r.x);act.angle=act.padAngle}
   if(edges[9])actionPause()
   else if(edges[3]){act.deaths++;actionRoom(act.room)}
   else if(edges[1]||edges[6]||edges[4])actionDash()
   else if(edges[2]||edges[7]||edges[5])actionSlash()
  }
 }else padClearMotion()
 // One context-changing press cannot activate the next panel until released.
 const next=padContext();if(next.key!==context.key||(next.token||null)!==(context.token||null)){if(next.key!=='action')padStopRumble();padState.context=next.key;padState.contextToken=next.token||null;padState.armed=false;padClearMotion();if(next.root)padUIUpdate(next.root,next.key);else padUIReset()}
 padRefresh()
}
