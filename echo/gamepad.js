/* Standard browser Gamepad API, single player. No device-specific drivers or
   synthetic keyboard events; existing gameplay methods are invoked directly. */
const padState={index:null,id:'',mapping:'',family:'xbox',connected:false,active:false,armed:false,context:'',contextToken:null,prev:[],axes:[0,0,0,0],move:{x:0,y:0},nav:'',repeatAt:0,lastPoll:0,notice:'',noticeUntil:0,available:false,unsupported:false,blocked:false,consent:null}
// A tactile confirmation for real combat impacts. Browser and OS support
// varies even between controllers with physically identical motors.
// See MDN GamepadHapticActuator.playEffect(), pulse(), and W3C Gamepad API.
const padRumble={actuator:null,method:null,lastAt:-Infinity,token:0,duration:125,cooldown:175,kind:'',settled:false,until:0,padIndex:null,padId:'',result:'',resultKey:'',diagAt:-Infinity}
function padRumbleSafe(effect){try{Promise.resolve(effect()).catch(()=>{})}catch{}}
function padRumblePads(){
 try{return Array.from(navigator.getGamepads()||[]).filter(p=>p&&p.connected!==false)}catch{return []}
}
function padRumbleController(test=false){
 const list=padRumblePads(),current=list.find(p=>p.index===padState.index&&(p.id||'')===padState.id)
 const choice=state.padRumbleDevice
 if(choice&&typeof choice.id==='string'){
  const exact=list.find(p=>p.index===choice.index&&(p.id||'')===choice.id)
  if(exact)return exact
  // USB/Bluetooth reconnect may shift the slot. Keep an explicit device
  // only if its ID uniquely identifies a currently visible controller.
  const same=list.filter(p=>(p.id||'')===choice.id)
  return same.length===1?same[0]:null
 }
 // No automatic rumbling of another logical/physical controller. The
 // source pad can be inactive in the settings test, unlike during play.
 if(test)return current||(list.length===1?list[0]:null)
 return current?.mapping==='standard'?current:null
}
function padRumbleMethods(g){
 const out=[]
 if(!g)return out
 // Known effects take precedence. Older Chromium exposes playEffect without
 // the effects list; optimistically try dual-rumble there.
 let a,legacy=[]
 try{a=g.vibrationActuator;legacy=Array.from(g.hapticActuators||[]).filter(Boolean)}catch{}
 const actuators=[...new Set([a,...legacy].filter(Boolean))]
 for(const actuator of actuators){
  let effects=[]
  try{effects=Array.from(actuator.effects||[])}catch{}
  if(typeof actuator.playEffect==='function'&&(!effects.length||effects.includes('dual-rumble')))out.push({actuator,type:'dual-rumble',label:'playEffect: dual-rumble'})
 }
 for(const actuator of actuators){
  let effects=[]
  try{effects=Array.from(actuator.effects||[])}catch{}
  if(typeof actuator.playEffect==='function'&&effects.includes('trigger-rumble'))out.push({actuator,type:'trigger-rumble',label:'playEffect: trigger-rumble'})
 }
 for(const actuator of actuators)if(typeof actuator.pulse==='function')out.push({actuator,type:'pulse',label:'pulse: legacy hapticActuator'})
 return out
}
function padRumbleKey(g){return g?String(g.index)+'|'+String(g.id||''):''}
function padRumbleResult(message,g){
 padRumble.result=String(message);padRumble.resultKey=padRumbleKey(g);padRefreshRumbleDiagnostics(true)
}
function padRumbleReset(a,method,token){
 if(!a)return
 const zero=()=>{
  // Never send a delayed zero command over a newly started pulse.
  if(token!==padRumble.token)return
  if(method==='pulse'&&typeof a.pulse==='function'){padRumbleSafe(()=>a.pulse(0,0));return}
  if(typeof a.playEffect==='function'){
   const params={startDelay:0,duration:0,weakMagnitude:0,strongMagnitude:0}
   if(method==='trigger-rumble'){params.leftTrigger=0;params.rightTrigger=0}
   padRumbleSafe(()=>a.playEffect(method||'dual-rumble',params))
  }
 }
 if(typeof a.reset==='function'){try{Promise.resolve(a.reset()).then(result=>{if(result===false)zero()},zero)}catch{zero()}return}
 zero()
}
function padRumbleExpire(){
 if(padRumble.kind&&padRumble.settled&&performance.now()>=padRumble.until){
  padRumble.actuator=null;padRumble.method=null;padRumble.kind='';padRumble.padIndex=null;padRumble.padId='';padRumble.settled=false;padRumble.until=0
 }
}
function padStopRumble(){
 padRumbleExpire()
 const a=padRumble.actuator,method=padRumble.method,hadTest=padRumble.kind==='test',key=padRumble.resultKey
 padRumble.actuator=null;padRumble.method=null;padRumble.kind='';padRumble.padIndex=null;padRumble.padId='';padRumble.lastAt=-Infinity;padRumble.settled=false;padRumble.until=0;++padRumble.token
 padRumbleReset(a,method,padRumble.token)
 if(hadTest&&key){padRumble.result='Проверка прервана.';padRefreshRumbleDiagnostics(true)}
}
function padCombatPlaying(){return (act.active&&act.mode==='play')||(typeof fpsGame!=='undefined'&&fpsGame.active&&fpsGame.mode==='play')}
function padRumbleAllowed(g,kind,token){
 if(token!==padRumble.token||document.hidden||!document.hasFocus()||state.padRumble===false)return false
 if(kind==='hit'&&(!padState.active||!padCombatPlaying()))return false
 return padRumblePads().some(p=>padRumbleKey(p)===padRumbleKey(g))
}
function padRumbleStart(g,kind,forcedType="auto"){
 if(!g){padRumbleResult(padRumblePads().length?'Выбери подключённое устройство в списке.':'Геймпад не обнаружен. Нажми на нём кнопку на активной странице.',null);return false}
 if(document.hidden||!document.hasFocus()){padRumbleResult('Активируй окно браузера.',g);return false}
 if(state.padRumble===false){padRumbleResult('Включи тактильный отклик перед проверкой.',g);return false}
 const methods=padRumbleMethods(g).filter(m=>forcedType==='auto'||m.type===forcedType)
 if(!methods.length){padRumbleResult('Браузер не предоставляет вибромоторы для этого геймпада. Попробуй Chrome и другое подключение (USB/Bluetooth).',g);return false}
 const now=performance.now();padRumbleExpire()
 if(kind==='hit'&&now-padRumble.lastAt<padRumble.cooldown)return false
 // Avoid cancelling/restarting a pulse on each simultaneous impact.
 if(padRumble.kind)padStopRumble()
 padRumble.kind=kind;padRumble.settled=false;padRumble.until=0;padRumble.padIndex=g.index;padRumble.padId=g.id||'';padRumble.lastAt=now;const token=++padRumble.token
 const duration=kind==='test'?300:padRumble.duration,weak=kind==='test'?1:.92,strong=kind==='test'?1:.85
 const failures=[]
 const finish=(message)=>{
  if(token!==padRumble.token)return
  // Legacy drivers may resolve before their motor actually stops. Retain the
  // actuator for best-effort cancellation until the requested duration ends.
  padRumble.settled=true;padRumbleExpire();padRumbleResult(message,g)
 }
 const attempt=i=>{
  if(!padRumbleAllowed(g,kind,token))return
  const m=methods[i]
  if(!m){finish('Не удалось запустить вибрацию: '+failures.join('; '));return}
  padRumble.actuator=m.actuator;padRumble.method=m.type;padRumble.until=performance.now()+duration
  padRumbleResult('Запуск '+m.label+' ('+duration+' мс)…',g)
  let result
  try{
   if(m.type==='pulse')result=m.actuator.pulse(weak,duration)
   else{
    const params={startDelay:0,duration,weakMagnitude:weak,strongMagnitude:strong}
    if(m.type==='trigger-rumble'){params.leftTrigger=weak;params.rightTrigger=weak}
    result=m.actuator.playEffect(m.type,params)
   }
  }catch(error){failures.push(m.label+': '+(error?.name||'ошибка'));attempt(i+1);return}
  Promise.resolve(result).then(value=>{
   if(!padRumbleAllowed(g,kind,token))return
   if(value==='complete'||value===true){finish(m.label+' → '+String(value)+'. Браузер завершил команду; проверь, ощущалась ли вибрация.');return}
   if(value==='preempted'){finish(m.label+' → preempted (команда прервана).');return}
   // Some old drivers return no outcome. Report uncertainty, don't extend
   // a possibly running pulse by blindly falling through to another API.
   if(value===undefined||value===null){finish(m.label+' → результат не сообщён браузером. Проверь ощущение вибрации.');return}
   failures.push(m.label+': '+String(value));attempt(i+1)
  },error=>{
   if(!padRumbleAllowed(g,kind,token))return
   failures.push(m.label+': '+(error?.name||'ошибка'));attempt(i+1)
  })
 }
 attempt(0);return true
}
function padImpactRumble(){
 // A hit is committed several frames after controller input. The poller's
 // armed/context fields can lag behind; the live scene and input ownership
 // are authoritative here. Never pulse on keyboard/mouse-only play.
 if(state.padRumble===false||!padState.active||!padCombatPlaying()||document.hidden||!document.hasFocus())return false
 return padRumbleStart(padRumbleController(), 'hit')
}
function padTestRumble(type='auto'){return padRumbleStart(padRumbleController(true),'test',type)}
function padRefreshRumbleDiagnostics(force=false){
 if(typeof document.querySelectorAll!=='function')return
 const now=performance.now()
 if(!force&&now-padRumble.diagAt<350)return
 padRumble.diagAt=now
 const panels=Array.from(document.querySelectorAll('[data-pad-rumble-diagnostic]')).filter(el=>!el.closest('[hidden]'))
 if(!panels.length)return
 const pads=padRumblePads(),g=padRumbleController(true),methods=padRumbleMethods(g),choice=state.padRumbleDevice
 const info=(g?'Выход: '+(g.id||'Без названия')+' (#'+g.index+'). API: '+(methods.length?methods.map(m=>m.label).join(', '):'вибромоторы не доступны браузеру')+'.':pads.length?'Выбери устройство для проверки.':'Контроллер не обнаружен. Подключи его и нажми кнопку на активной странице.')
 const all=pads.length?'Обнаружено браузером: '+pads.map(p=>'#'+p.index+' '+(p.id||'Без названия')+' ['+(p.mapping||'нестандартная раскладка')+']; '+(padRumbleMethods(p).map(m=>m.type).join('/')||'нет API вибрации')).join(' · '):''
 const result=padRumble.result&&(padRumble.resultKey===padRumbleKey(g))?padRumble.result:'Нажми «Проверить вибрацию» и проверь, ощущалась ли она.'
 const options=[['auto','Авто: управляющий геймпад'],...pads.map(p=>[padRumbleKey(p),'#'+p.index+' '+(p.id||'Без названия')+' · '+(padRumbleMethods(p).map(m=>m.type).join('/')||'нет вибромоторов')])]
 let selected='auto'
 if(choice&&typeof choice.id==='string'){
  selected=g?padRumbleKey(g):String(choice.index)+'|'+choice.id
  if(!options.some(o=>o[0]===selected))options.push([selected,'Отключён: '+choice.id])
 }
 const sig=JSON.stringify(options)
 for(const panel of panels){
  const a=panel.querySelector('[data-pad-rumble-info]'),b=panel.querySelector('[data-pad-rumble-result]'),c=panel.querySelector('[data-pad-rumble-all]'),picker=panel.querySelector('[data-pad-rumble-device]'),effect=panel.querySelector('[data-pad-rumble-effect]')
  if(a.textContent!==info)a.textContent=info;if(b.textContent!==result)b.textContent=result;if(c.textContent!==all)c.textContent=all
  if(picker.dataset.signature!==sig){picker.replaceChildren();for(const [value,text] of options){const o=document.createElement('option');o.value=value;o.textContent=text;picker.append(o)}picker.dataset.signature=sig}
  if(picker.value!==selected)picker.value=selected
  for(const opt of effect.options)if(opt.value!=='auto')opt.disabled=!methods.some(m=>m.type===opt.value)
  if(effect.selectedOptions[0]?.disabled)effect.value='auto'
 }
}
function padRenderRumbleSettings(host=null,withToggle=true){
 const row=$('#settingsActions'),group=host||row?.previousElementSibling
 if(!group||group.querySelector('[data-pad-rumble-diagnostic]'))return
 if(withToggle){
  const label=document.createElement('label'),input=document.createElement('input')
  input.id=host?'padRumbleSettingExtra':'padRumbleSetting';input.type='checkbox';input.checked=state.padRumble!==false
  label.append(input,document.createTextNode(' Тактильный отклик при попадании (если поддерживается)'))
  input.onchange=()=>{state.padRumble=input.checked;if(!input.checked)padStopRumble();save();padRefreshRumbleDiagnostics(true)}
  group.append(label)
 }
 const panel=document.createElement('div');panel.setAttribute('data-pad-rumble-diagnostic','')
 const device=document.createElement('select');device.setAttribute('data-pad-rumble-device','');device.setAttribute('aria-label','Устройство вибрации');device.style.maxWidth='100%'
 const deviceLabel=document.createElement('label');deviceLabel.append(document.createTextNode(' Устройство вибрации: '),device);panel.append(deviceLabel)
 device.onchange=()=>{
  padStopRumble();const selected=padRumblePads().find(p=>padRumbleKey(p)===device.value)
  if(device.value==='auto')delete state.padRumbleDevice
  else if(selected)state.padRumbleDevice={id:selected.id||'',index:selected.index}
  padRumble.result='';padRumble.resultKey='';save();padRefreshRumbleDiagnostics(true)
 }
 const effect=document.createElement('select');effect.setAttribute('data-pad-rumble-effect','');effect.setAttribute('aria-label','Режим проверки вибрации')
 for(const [value,text] of [['auto','Авто: доступные эффекты'],['dual-rumble','Моторы рукояток'],['trigger-rumble','Моторы курков'],['pulse','Legacy pulse']]){const opt=document.createElement('option');opt.value=value;opt.textContent=text;effect.append(opt)}
 const modeLabel=document.createElement('label');modeLabel.append(document.createTextNode(' Режим теста: '),effect);panel.append(modeLabel)
 const button=document.createElement('button');button.type='button';button.textContent='Проверить вибрацию (300 мс)';button.onclick=()=>padTestRumble(effect.value);panel.append(button)
 const info=document.createElement('p');info.className='sub';info.setAttribute('data-pad-rumble-info','');panel.append(info)
 const all=document.createElement('p');all.className='sub';all.setAttribute('data-pad-rumble-all','');panel.append(all)
 const result=document.createElement('p');result.className='sub';result.setAttribute('data-pad-rumble-result','');result.setAttribute('role','status');result.setAttribute('aria-live','polite');panel.append(result)
 const help=document.createElement('small');help.className='sub';help.textContent='Если на macOS Xbox управляет игрой по USB, но вибрации нет, попробуй Bluetooth (поддержка зависит от Chrome, macOS и контроллера). Если команда complete, а вибрации нет, браузер не может подтвердить физический отклик.';panel.append(help)
 group.append(panel);padRefreshRumbleDiagnostics(true)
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
function padClearMotion(){padState.move={x:0,y:0};padState.nav='';padState.repeatAt=0;if(typeof fpsClearPad==='function')fpsClearPad()}
function padUseNative(e){
 if(e&&e.isTrusted===false)return
 if(e&&padUIActive()&&(e.target?.closest?.('#padKeyboard')||e.target===padUI.field))return
 // A real keyboard or pointer action takes priority. A held stick must move
 // again before it can reclaim ownership and cannot leave held movement.
 if(padRumble.kind==='test')padStopRumble()
 if(padState.active){
  padStopRumble();padState.active=false;padClearMotion();act.padAim=false;padUIReset();padRefresh()
 }
}
function padMovement(context){
 return padState.active&&padState.armed&&padState.context===context?padState.move:{x:0,y:0}
}
function padContext(){
 if(padState.consent&&!$('#padConsent')?.hidden)return {key:'consent',root:$('#padConsent')}
 if(padUIActive())return {key:'keyboard',root:fpsModeActive()?$('#fpsOverlay'):act.active?$('#actionOverlay'):(!veil.hidden?veil:menu)}
 if(fpsModeActive()){if(fpsGame.mode==='play')return {key:'fps',root:null};return {key:'fps-'+fpsGame.mode,root:$('#fpsOverlay')}}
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
 padRefreshRumbleDiagnostics()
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
  else if(key==='fps')guide='Левый стик: движение · правый: обзор · '+l.rt+'/'+l.rb+': атака · '+l.a+': прыжок · '+l.b+'/'+l.lt+': рывок · '+l.x+'/'+l.lb+': скольжение · '+l.y+': оружие · '+l.start+': пауза'
  else if(key==='action')guide='Левый стик: движение · правый: прицел · '+l.x+'/'+l.rt+': катана · '+l.b+'/'+l.lt+': рывок · '+l.y+': повтор · '+l.start+': пауза'
  else if(key==='keyboard')guide='Крестовина / левый стик: клавиши · '+l.a+': ввод · '+l.b+': закрыть'
  else if(key==='transition')guide='Переход между этажами…'
  else guide='Крестовина / левый стик: выбор · '+l.a+': подтвердить · '+l.b+': назад · '+l.start+': пауза / назад'
 }
 if(hints.textContent!==guide)hints.textContent=guide
 hints.hidden=!guide
 document.body.classList.toggle('pad-mode',padState.active)
 const help=$('#actionHelp');if(help)help.hidden=padState.active;const fHelp=$('#fpsControls');if(fHelp)fHelp.hidden=padState.active
}
function padBack(context){
 if(padUIBack())return
 if(context.key==='consent'){padCloseMicConsent(false);return}
 if(fpsModeActive()){if(['play','pause'].includes(fpsGame.mode))fpsPause();else fpsLeave();return}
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
 const wasActive=padState.active,wasCombat=padState.context==='action',wasFPS=padState.context==='fps'
 padState.index=null;padState.id='';padState.connected=false;padState.active=false;padState.mapping='';padState.armed=false;padState.prev=[];padState.axes=[0,0,0,0];padState.context='';padState.contextToken=null;padClearMotion();act.padAim=false;padUIReset()
 if(padState.consent)padCloseMicConsent(false)
 if(wasActive&&wasCombat&&act.active&&act.mode==='play')actionPause()
 if(wasActive&&wasFPS&&fpsPlaying())fpsPause()
 if(wasActive)padNotice('Геймпад отключён. Движение остановлено; клавиатура и мышь доступны.')
 padRefresh()
}
function padBoot(){
 padState.available=typeof navigator.getGamepads==='function'&&window.isSecureContext!==false
 const status=document.createElement('div');status.id='padStatus';status.setAttribute('role','status');status.setAttribute('aria-live','polite');document.body.append(status)
 const hints=document.createElement('div');hints.id='padHints';hints.hidden=true;document.body.append(hints)
 const consent=document.createElement('section');consent.id='padConsent';consent.hidden=true;consent.setAttribute('role','dialog');consent.setAttribute('aria-modal','true');consent.setAttribute('aria-label','Разрешение микрофона');consent.innerHTML='<div class="action-card"><span class="act-eyebrow">E C H O / МИКРОФОН</span><h2>Разрешить микрофон?</h2><p></p><div class="row"><button id="padMicAllow" class="prime">Разрешить</button><button id="padMicDeny">Не разрешать</button></div><small>Системный запрос браузера может потребовать мышь или клавиатуру.</small></div>';document.body.append(consent)
 $('#padMicAllow').onclick=()=>padCloseMicConsent(true);$('#padMicDeny').onclick=()=>padCloseMicConsent(false)
 addEventListener('gamepaddisconnected',e=>{if(e.gamepad?.index===padRumble.padIndex)padStopRumble();if(e.gamepad?.index===padState.index)padDisconnect();else padRefreshRumbleDiagnostics(true)})
 addEventListener('gamepadconnected',()=>{padState.lastPoll=0;padRefreshRumbleDiagnostics(true)})
 addEventListener('blur',()=>{padStopRumble();padClearMotion();padState.armed=false;act.padAim=false})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){padStopRumble();padClearMotion();padState.armed=false;act.padAim=false}})
 document.addEventListener('pointerdown',padUseNative,true)
 document.addEventListener('keydown',e=>{
  if(!e.isTrusted)return
  padUseNative(e)
  // Keyboard activation is real browser activation, unlike a polled gamepad
  // button. Let the existing audio code retry from this trusted gesture.
  if(!menu.hidden)return
  if(fpsModeActive()){fpsMusicSync();effectsUnlock()}else if(act.active){actionMusicSync();effectsUnlock()}else{musicSync(true);effectsUnlock();effectsSync()}
 },true)
 padRefresh()
}
function padButton(g,i,previous){
 const b=g.buttons?.[i];return !!(b&&(b.pressed||b.value>(previous?.[i] ? .40 : .55)))
}
function padPoll(ms){
 padRumbleExpire()
 if(!padState.available||document.hidden){padStopRumble();padClearMotion();return}
 if(!document.hasFocus()){padStopRumble();padState.armed=false;padClearMotion();return}
 let list
 try{list=Array.from(navigator.getGamepads()||[]).filter(g=>g&&g.connected!==false)}catch{padStopRumble();padState.available=false;padClearMotion();padRefresh();return}
 if(padRumble.kind&&!list.some(p=>p.index===padRumble.padIndex&&(p.id||'')===padRumble.padId))padStopRumble()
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
  padState.index=g.index;padState.id=g.id||'';padState.family=padFamily(padState.id);padState.mapping=g.mapping;padState.connected=true;padState.active=true;padState.armed=neutral;padState.context=context.key;padState.contextToken=context.token||null;padState.prev=buttons;padState.axes=axes;padClearMotion();if(typeof fpsOnPadActive==='function')fpsOnPadActive()
  if(context.root)padUIUpdate(context.root,context.key);padRefresh();return
 }
 const edges=buttons.map((b,i)=>b&&!padState.prev[i]),axisChanged=axes.some((a,i)=>Math.abs(a-padState.axes[i])>.08)
 const meaningful=edges.some(Boolean)||(axisChanged&&(Math.hypot(l.x,l.y)>.07||Math.hypot(r.x,r.y)>.07))
 padState.prev=buttons;padState.axes=axes
 if(context.key!==padState.context||(context.token||null)!==padState.contextToken){
  if(!['action','fps'].includes(context.key)||padRumble.kind==='test')padStopRumble()
  padState.context=context.key;padState.contextToken=context.token||null;padState.armed=neutral;padClearMotion()
  if(padState.active){if(context.root)padUIUpdate(context.root,context.key);else padUIReset()}
  padRefresh();return
 }
 if(!padState.armed){if(neutral)padState.armed=true;padClearMotion();padRefresh();return}
 if(meaningful&&!padState.active){padState.active=true;if(typeof fpsOnPadActive==='function')fpsOnPadActive();padRefresh()}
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
  else if(edges[9]){if(context.key==='action-pause')actionPause();else if(context.key==='fps-pause')fpsPause();else padBack(context)}
  else if(context.key==='action-dead'&&edges[3])$('#actionPrimary').click()
  else if(context.key==='fps-dead'&&edges[3])fpsRestart()
  else if(context.key==='panel'&&((edges[2]&&panelKey==='KeyI')||(edges[3]&&panelKey==='KeyB')))closePanel()
  else if(edges[4]||edges[5]){const article=context.root.querySelector('article')||context.root;article.scrollBy?.({top:edges[4]?-Math.min(460,innerHeight*.65):Math.min(460,innerHeight*.65),behavior:'smooth'})}
 }else if(context.key==='fps'){fpsPadInput(l,r,digital,buttons,edges)}else if(context.key==='hub'||context.key==='action'){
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
 const next=padContext();if(next.key!==context.key||(next.token||null)!==(context.token||null)){if(!['action','fps'].includes(next.key)||padRumble.kind==='test')padStopRumble();padState.context=next.key;padState.contextToken=next.token||null;padState.armed=false;padClearMotion();if(next.root)padUIUpdate(next.root,next.key);else padUIReset()}
 padRefresh()
}
