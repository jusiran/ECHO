/* Browser speech, public browser-local neural mode and optional localhost backend. */
let voiceCleanup = null
const voiceIsLocal = () => state.speechMode === 'local'
const localServing = () => ['http:','https:'].includes(location.protocol) && ['127.0.0.1','localhost','[::1]'].includes(location.hostname)
function cancelExtraVoice(){if(voiceCleanup){const cleanup=voiceCleanup;voiceCleanup=null;try{cleanup()}catch{}}}
function browserVoices(){return (window.speechSynthesis?.getVoices?.()||[]).filter(v=>/^ru\b/i.test(v.lang))}
function selectBrowserVoice(){const list=browserVoices();return list.find(v=>v.voiceURI===state.voiceURI)||list.find(v=>v.localService&&/enhanced|premium|улучш/i.test(v.name))||list.find(v=>v.localService)||list[0]}
function renderVoiceSettings(parent){
  parent.innerHTML='<p><label>Голосовая система <select id="speechMode"><option value="browser">Браузер и системные голоса</option><option value="web">Нейросеть на сайте · Whisper + Piper</option><option value="local">Локальная нейросеть · Whisper + Piper</option></select></label></p><p id="browserVoiceRow"><label>Русский голос <select id="voiceChoice"></select></label></p><p id="webVoiceRow"><label>Распознавание <select id="webWhisperModel"><option value="base">Whisper Base · быстрый (рекомендуем)</option><option value="tiny">Whisper Tiny · самый быстрый</option><option value="small">Whisper Small · точнее, медленнее</option></select></label></p><p id="webDeviceRow"><label>Ускорение <select id="webWhisperDevice"><option value="wasm">CPU · надёжный</option><option value="webgpu">GPU · экспериментально (не для Mac)</option></select></label></p><p class="sub" id="voiceHelp"></p><p><label><input id="micConsent" type="checkbox"> Разрешить выбранной системе использовать микрофон</label></p><button id="voiceCheck" type="button">Проверить систему</button><button id="voiceCancel" type="button" hidden>Отменить</button><p id="voiceCheckResult" role="status" class="sub"></p>'
  const mode=parent.querySelector('#speechMode'), choice=parent.querySelector('#voiceChoice'), row=parent.querySelector('#browserVoiceRow'), help=parent.querySelector('#voiceHelp'), consent=parent.querySelector('#micConsent'), result=parent.querySelector('#voiceCheckResult')
  function updateVoices(){if(!parent.isConnected)return;choice.replaceChildren();let def=new Option('Автовыбор русского голоса','');choice.append(def);for(const v of browserVoices())choice.append(new Option(v.name+(v.localService?' · локальный':''),v.voiceURI));choice.value=state.voiceURI; if(choice.selectedIndex<0)choice.value=''}
  const cancel=parent.querySelector('#voiceCancel'),check=parent.querySelector('#voiceCheck'),webModel=parent.querySelector('#webWhisperModel'),webRow=parent.querySelector('#webVoiceRow'),webDevice=parent.querySelector('#webWhisperDevice'),deviceRow=parent.querySelector('#webDeviceRow')
  const consentKey=()=>voiceIsLocal()?'localMicConsent':voiceIsWeb()?'webMicConsent':'browserMicConsent'
  function update(){cancel.hidden=true;check.disabled=false;mode.querySelector('option[value=web]').disabled=!voiceWebAvailable();mode.querySelector('option[value=local]').disabled=!localServing();mode.value=state.speechMode;row.hidden=voiceIsNeural();webRow.hidden=deviceRow.hidden=!voiceIsWeb();webModel.value=state.webWhisperModel;webDevice.value=state.webWhisperDevice;consent.checked=!!state[consentKey()];result.textContent='';check.textContent=voiceIsWeb()?'Подготовить нейросети':'Проверить систему';help.textContent=voiceIsWeb()?'Whisper распознаёт русскую речь, Piper озвучивает определения (голос Денис). Модели скачиваются с Hugging Face и CDN при первом запуске и кешируются (Base с озвучкой около 180 МБ, Tiny около 145 МБ, Small около 350 МБ; объём зависит от кеша). Base теперь распознаёт быстрее. Small точнее, но медленнее; Tiny быстрее, но чаще ошибается. По умолчанию CPU: он не использует проблемный GPU-режим. Если экспериментальный GPU зависнет или вернёт повреждённый текст, повторим запись на CPU. Распознавание ограничено 35 секундами (GPU с повтором CPU — до 40); можно отменить. Проверь текст перед ответом. Без API-ключа, записи и определения не отправляются на сервер. На слабом устройстве загрузка и распознавание могут занять время. Можно отменить или переключиться на обычную систему.':voiceIsLocal()?'Нейросети работают на твоём компьютере, без API-ключа. Для этого запусти локальный сервер из ECHO-source.zip по инструкции README. Только адрес localhost, запись отправляется только локальному серверу.':'Выбери русский голос. Браузерное распознавание может передавать речь сетевому сервису браузера.'+(!localServing()?' На публичном сайте выбери «Нейросеть на сайте»; локальный Python-сервер доступен только на localhost.':'')+(!voiceWebAvailable()?' Для нейросети на сайте открой игру по HTTPS.':'');updateVoices()}
  mode.onchange=()=>{state.speechMode=mode.value;stopVoice();save();update()};webModel.onchange=()=>{stopVoice();disposeWebVoice('asr');state.webWhisperModel=webModel.value;save();update()};webDevice.onchange=()=>{stopVoice();disposeWebVoice('asr');state.webWhisperDevice=webDevice.value;save();update()};choice.onchange=()=>{state.voiceURI=choice.value;save()};consent.onchange=()=>{state[consentKey()]=consent.checked;save()}
  if(window.speechSynthesis?.addEventListener){const listener=()=>{if(parent.isConnected)updateVoices();else speechSynthesis.removeEventListener('voiceschanged',listener)};speechSynthesis.addEventListener('voiceschanged',listener)}
  cancel.onclick=()=>{stopVoice();cancel.hidden=true;check.disabled=false;result.textContent='Загрузка отменена.'}
  check.onclick=async()=>{
    stopVoice();result.textContent='Проверяю…'
    if(voiceIsWeb()){
      check.disabled=true;cancel.hidden=false;musicSetVoicePreview(true)
      const done=msg=>{if(!parent.isConnected)return;musicSetVoicePreview(false);result.textContent=msg;check.disabled=false;cancel.hidden=true}
      webVoicePrepare(msg=>{if(parent.isConnected)result.textContent=msg},done,done)
      return
    }
    if(voiceIsLocal()){
      if(!localServing()){result.textContent='Открой игру по адресу локального сервера (см. README).';return}
      try{const r=await fetch('/api/health',{cache:'no-store'});if(!r.ok)throw Error();const v=await r.json();if(v.echo!==true)throw Error();result.textContent='Whisper: '+(v.stt?'готов':'не установлен')+' · Piper: '+(v.tts?'готов':'не настроен')+'. '+(v.model||'')}
      catch{result.textContent='Нейросетевой сервер не найден. Запусти его по README или выбери браузерную систему.'}
    }else{
      const v=selectBrowserVoice();result.textContent='Озвучка: '+(v?v.name:'русский голос не найден')+' · Микрофон: '+((window.SpeechRecognition||window.webkitSpeechRecognition)?'браузерный доступен':'недоступен')
      if(v&&window.speechSynthesis){speechSynthesis.cancel();musicSetVoicePreview(true);const u=new SpeechSynthesisUtterance('Это голос для изучения определений.');u.lang='ru-RU';u.voice=v;u.rate=state.rate;u.onend=u.onerror=()=>musicSetVoicePreview(false);try{speechSynthesis.speak(u)}catch{musicSetVoicePreview(false)}}
    }
  };update()
}
function ensureMicConsent(retry){
  const key=voiceIsLocal()?'localMicConsent':voiceIsWeb()?'webMicConsent':'browserMicConsent'
  if(state[key])return true
  const message=voiceIsWeb()?'Разрешить микрофон? Запись обрабатывается Whisper прямо в браузере и не отправляется на сервер. Можно ввести ответ вручную.':voiceIsLocal()?'Разрешить использовать микрофон и отправлять запись только локальной нейросети на твоём компьютере?':'Разрешить микрофон? Браузерное распознавание может отправлять запись своему сетевому сервису. Можно отказаться и ввести ответ вручную.'
  if(padState.active){padAskMicConsent(key,message,retry);return false}
  const accepted=window.confirm(message)
  if(accepted){state[key]=true;save()}return accepted
}
async function neuralSpeak(text,onend,onerror){
  if(!localServing()){onerror('Запусти локальный сервер ECHO (см. README) или выбери браузерную систему.');return}
  const token=session, controller=new AbortController();let audio=null,url=null
  const cleanup=()=>{controller.abort();if(audio){audio.onended=null;audio.onerror=null;audio.pause();audio.removeAttribute('src')}if(url){URL.revokeObjectURL(url);url=null}}
  voiceCleanup=cleanup
  try{
    const r=await fetch('/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,rate:state.rate}),signal:controller.signal})
    if(!r.ok)throw Error('Синтез недоступен. Проверь Piper и модель в локальном сервере.')
    let blob=await r.blob();if(token!==session)return
    if(!/^audio\//.test(blob.type))throw Error('Локальный сервер не вернул аудио.')
    url=URL.createObjectURL(blob);audio=new Audio(url)
    audio.onended=()=>{if(token!==session)return;cancelExtraVoice();onend()};audio.onerror=()=>{if(token===session){cancelExtraVoice();onerror('Не удалось воспроизвести нейросетевое аудио.')}}
    await audio.play()
  }catch(e){if(token===session){cancelExtraVoice();onerror(e.message||'Нейросетевая озвучка недоступна.')}}
}
async function neuralListen({onactive,onprocessing,onresult,onerror,onrecorded=()=>{}}){
  if(!localServing()){onerror('Запусти локальный сервер ECHO (см. README) или выбери браузерную систему.');return}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){onerror('Микрофон или запись недоступны в браузере.');return}
  const token=session, controller=new AbortController();let stream=null,rec=null,chunks=[],timeout=null,stopped=false,bytes=0
  let finish=()=>{if(rec&&rec.state==='recording')rec.stop()}
  function cleanup(){controller.abort();clearTimeout(timeout);if(rec&&rec.state==='recording'){rec.onstop=null;rec.stop()}stream?.getTracks().forEach(x=>x.stop());chunks=[];stopped=true}
  voiceCleanup=cleanup;onactive(finish)
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
    if(token!==session||stopped){stream.getTracks().forEach(x=>x.stop());return}
    const mime=['audio/webm;codecs=opus','audio/webm','audio/mp4'].find(x=>MediaRecorder.isTypeSupported(x))
    rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined)
    rec.ondataavailable=e=>{if(e.data.size){chunks.push(e.data);bytes+=e.data.size;if(bytes>12*1024*1024)finish()}}
    rec.onerror=()=>{if(token===session){cancelExtraVoice();onerror('Не удалось записать голос.')}}
    rec.onstop=async()=>{
      stream.getTracks().forEach(x=>x.stop());clearTimeout(timeout);if(token!==session||stopped)return
      onprocessing();try{
        const body=new Blob(chunks,{type:rec.mimeType||'audio/webm'});chunks=[]
        if(!body.size)throw Error('Запись пуста. Попробуй ещё раз.')
        onrecorded(body)
        const r=await fetch('/api/stt',{method:'POST',headers:{'Content-Type':body.type},body,signal:controller.signal})
        if(!r.ok)throw Error('Whisper недоступен. Проверь локальный сервер.')
        const data=await r.json();if(token!==session)return;if(typeof data.text!=='string')throw Error('Сервер не вернул текст.')
        cancelExtraVoice();onresult(data.text.trim())
      }catch(e){if(token===session){cancelExtraVoice();onerror(e.message||'Не удалось распознать речь.')}}
    }
    rec.start(500);timeout=setTimeout(finish,120000)
  }catch(e){if(token===session){cancelExtraVoice();onerror('Не удалось включить микрофон. Проверь разрешение браузера.')}}
}
