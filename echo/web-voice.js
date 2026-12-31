/* Browser-local neural speech; no key/backend, opt-in and cancellable. */
const voiceWebAvailable=()=>window.isSecureContext&&['https:','http:'].includes(location.protocol)&&!!window.Worker&&!!window.WebAssembly
const voiceIsWeb=()=>state.speechMode==='web'
const voiceIsNeural=()=>voiceIsWeb()||voiceIsLocal()
const browserNeuralWorkers={}
let webVoiceRequest=0,webVoiceTTSActivated=false
function disposeWebVoice(kind){
  const w=browserNeuralWorkers[kind];if(!w)return
  clearTimeout(w.idle);w.worker.terminate();URL.revokeObjectURL(w.url);delete browserNeuralWorkers[kind]
}
function webVoiceJob(kind,op,payload={},onprogress=()=>{},transfer=[],limits={}){
  let cancel=()=>{}
  const promise=new Promise((resolve,reject)=>{
    if(!voiceWebAvailable()){reject(Error('Нейросеть доступна на HTTPS-сайте или localhost.'));return}
    let slot=browserNeuralWorkers[kind]
    if(slot?.busy){slot.cancel?.();disposeWebVoice(kind);slot=null}
    if(!slot){
      try{
        const url=URL.createObjectURL(new Blob([webVoiceWorkerSource],{type:'text/javascript'}))
        const worker=new Worker(url,{type:'module'})
        slot=browserNeuralWorkers[kind]={worker,url,idle:null,busy:false}
      }catch(e){reject(e);return}
    }
    clearTimeout(slot.idle)
    const id=++webVoiceRequest
    slot.busy=true
    let ended=false,timeout=null,clock=null,when=performance.now(),message=op==='transcribe'?'Whisper · распознаю запись':kind==='asr'?'Whisper · подготовка модели':'Piper · подготовка модели'
    const budget=limits.ms||(op==='transcribe'?35000:op==='loadWhisper'?150000:120000)
    const show=()=>onprogress(message+' · '+Math.floor((performance.now()-when)/1000)+' с')
    function timeoutError(){const error=Error(op==='transcribe'?'Распознавание не уложилось в '+Math.round(budget/1000)+' с. Выбери более лёгкую модель или напечатай ответ.':'Загрузка модели заняла слишком много времени. Проверь интернет, выбери более лёгкую модель или повтори.');error.code='ECHO_TIMEOUT';return error}
    function finish(err,value){
      if(ended)return;ended=true;clearTimeout(timeout);clearInterval(clock);slot.cancel=null
      slot.worker.onmessage=slot.worker.onerror=slot.worker.onmessageerror=null
      if(err){disposeWebVoice(kind);reject(err)}
      else{slot.busy=false;slot.idle=setTimeout(()=>disposeWebVoice(kind),360000);resolve(value)}
    }
    cancel=()=>finish(new DOMException('Отменено','AbortError'))
    slot.cancel=cancel;timeout=setTimeout(()=>finish(timeoutError()),budget);clock=setInterval(show,1000);show()
    slot.worker.onmessage=e=>{
      if(e.data.id!==id)return
      if(e.data.progress){message=e.data.progress;show();return}
      if(e.data.error){finish(Error(e.data.error));return}
      finish(null,e.data.result)
    }
    slot.worker.onerror=e=>finish(Error(e.message||'Не удалось запустить голосовую модель.'))
    slot.worker.onmessageerror=()=>finish(Error('Не удалось получить ответ голосовой модели.'))
    try{slot.worker.postMessage({id,op,...payload},transfer)}catch(e){finish(e)}
  })
  return {promise,cancel:()=>cancel()}
}
const webASRModel=()=>['tiny','base','small'].includes(state.webWhisperModel)?state.webWhisperModel:'base'
const webASRPreference=()=>state.webWhisperDevice==='webgpu'?'webgpu':'wasm'
function webASRReady(){
  const slot=browserNeuralWorkers.asr
  return !!(slot&&!slot.busy&&slot.ready&&slot.model===webASRModel()&&slot.preference===webASRPreference())
}
async function prepareASR(onprogress,setJob){
  if(webASRReady()){const slot=browserNeuralWorkers.asr;clearTimeout(slot.idle);slot.idle=setTimeout(()=>disposeWebVoice('asr'),360000);return slot.device}
  disposeWebVoice('asr')
  const model=webASRModel(),preference=webASRPreference()
  let requested=preference,device
  try{
    const j=webVoiceJob('asr','loadWhisper',{model,device:requested},onprogress,[],{ms:requested==='webgpu'?60000:150000});setJob(j);device=await j.promise
  }catch(e){
    if(e.name==='AbortError'||requested!=='webgpu')throw e
    requested='wasm';onprogress('GPU не ответил · запускаю надёжный режим CPU')
    const j=webVoiceJob('asr','loadWhisper',{model,device:requested},onprogress,[],{ms:90000});setJob(j);device=await j.promise
  }
  Object.assign(browserNeuralWorkers.asr,{ready:true,model,preference,requested,device})
  return device
}
function validateWebTranscript(result){
  const text=typeof result==='string'?result.trim():''
  const invalid=message=>{const e=Error(message+' Запиши ещё раз или напечатай ответ.');e.code='ECHO_BAD_TEXT';throw e}
  if(!text)invalid('Whisper не обнаружил речь.')
  // Russian definitions can contain Latin variable names and Greek symbols.
  // Never "correct" a transcript into the expected answer; reject clear decoder
  // corruption instead, keeping the strict word check untouched.
  if(/[\uFFFD\u0000-\u0008\u000B\u000C\u000E-\u001F]/u.test(text)||/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(text))invalid('Whisper вернул повреждённый текст.')
  const letters=text.match(/\p{L}/gu)||[],ru=text.match(/\p{Script=Cyrillic}/gu)||[]
  if(!letters.length)invalid('Whisper не обнаружил разборчивую речь.')
  if(!ru.length&&text.match(/[A-Za-z]+/g)?.length>=4)invalid('Whisper вернул фразу не на русском.')
  if(/^(?:[\[({*\s]*(?:музыка|смех|тишина|аплодисменты|шум|music|laughter|silence|applause|noise)[\])}*.,!?\s]*)+$/iu.test(text))invalid('Whisper не обнаружил разборчивую речь.')
  return text
}
async function webVoiceTranscribe(pcm,onprogress,setJob,isCancelled){
  const model=webASRModel(),preference=webASRPreference(),slot=browserNeuralWorkers.asr
  const started=performance.now(),gpu=slot?.device==='WebGPU',requested=slot?.requested||'wasm'
  const run=async(device,ms)=>{
    const copy=pcm.slice()
    const j=webVoiceJob('asr','transcribe',{audio:copy.buffer,model,device},onprogress,[copy.buffer],{ms});setJob(j)
    return validateWebTranscript(await j.promise)
  }
  try{return await run(requested,gpu?12000:35000)}catch(e){
    if(e.name==='AbortError'||isCancelled()||!gpu)throw e
    disposeWebVoice('asr');onprogress('GPU не справился · повторяю ту же запись на CPU')
    const budget=Math.max(1000,40000-(performance.now()-started))
    const result=await run('wasm',budget)
    Object.assign(browserNeuralWorkers.asr,{ready:true,model,preference,requested:'wasm',device:'WASM'})
    return result
  }
}
async function webVoicePrepare(onprogress,onfinish,onerror){
  const token=session;let job=null,cancelled=false
  const cleanup=()=>{cancelled=true;job?.cancel()}
  voiceCleanup=cleanup
  try{
    const device=await prepareASR(onprogress,j=>{job=j});if(cancelled||token!==session)return
    job=webVoiceJob('tts','loadPiper',{},onprogress)
    await job.promise;if(cancelled||token!==session)return
    voiceCleanup=null;webVoiceTTSActivated=true;onfinish('Whisper ('+device+') и Piper готовы. Записи не отправляются в сеть.')
  }catch(e){if(!cancelled&&token===session){voiceCleanup=null;onerror('Не удалось подготовить нейросеть. Проверь соединение и попробуй снова. '+e.message)}}
}
async function webVoiceSpeak(text,onend,onerror,onprogress=()=>{}){
  const token=session;let job=null,audio=null,url=null,cancelled=false
  const cleanup=()=>{cancelled=true;job?.cancel();if(audio){audio.onended=audio.onerror=null;audio.pause();audio.removeAttribute('src')}if(url){URL.revokeObjectURL(url);url=null}}
  voiceCleanup=cleanup
  try{
    job=webVoiceJob('tts','speak',{text,rate:state.rate},onprogress)
    const wav=await job.promise;if(cancelled||token!==session)return
    webVoiceTTSActivated=true
    if(!(wav instanceof ArrayBuffer)||wav.byteLength<=44)throw Error('Модель вернула пустой звук.')
    url=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}));audio=new Audio(url)
    audio.onended=()=>{if(token===session&&!cancelled){cancelExtraVoice();onend()}}
    audio.onerror=()=>{if(token===session&&!cancelled){cancelExtraVoice();onerror('Не удалось воспроизвести нейросетевое аудио.')}}
    try{await audio.play()}catch(e){
      if(e.name!=='NotAllowedError')throw e
      throw Error('Браузер заблокировал автовоспроизведение. Нажми «Прослушать» ещё раз.')
    }
  }catch(e){if(!cancelled&&token===session){cancelExtraVoice();onerror('Piper: '+(e.message||'не удалось озвучить'))}}
}
async function webVoicePCM(blob){
  const AC=window.AudioContext||window.webkitAudioContext,OC=window.OfflineAudioContext||window.webkitOfflineAudioContext
  if(!AC||!OC)throw Error('Браузер не поддерживает обработку записи.')
  const context=new AC();let decoded
  try{decoded=await context.decodeAudioData(await blob.arrayBuffer())}finally{await context.close().catch(()=>{})}
  if(!decoded.duration||decoded.duration>125)throw Error('Запись должна быть короче двух минут.')
  // OfflineAudioContext downmixes and resamples to Whisper's fixed 16 kHz.
  const offline=new OC(1,Math.ceil(decoded.duration*16000),16000)
  const src=offline.createBufferSource();src.buffer=decoded;src.connect(offline.destination);src.start()
  let pcm=(await offline.startRendering()).getChannelData(0).slice()
  let energy=0;for(let i=0;i<pcm.length;i++)energy+=pcm[i]*pcm[i]
  if(Math.sqrt(energy/pcm.length)<.0008||pcm.length<3200)throw Error('Запись слишком тихая или короткая. Попробуй ещё раз.')
  // Only remove clearly silent leading/trailing frames; retain 500 ms padding,
  // and do not cut inside the speech or truncate long definitions.
  const frame=320,frames=Math.floor(pcm.length/frame),levels=new Float32Array(frames)
  let peak=0
  for(let n=0;n<frames;n++){let sum=0;for(let i=n*frame;i<(n+1)*frame;i++)sum+=pcm[i]*pcm[i];levels[n]=Math.sqrt(sum/frame);peak=Math.max(peak,levels[n])}
  const threshold=Math.max(.001,Math.min(.004,peak*.025))
  let first=0,last=frames-1
  while(first<frames&&levels[first]<threshold)first++
  while(last>=0&&levels[last]<threshold)last--
  if(first<=last){
    const from=first>50?Math.max(0,first*frame-8000):0,to=frames-last>50?Math.min(pcm.length,(last+1)*frame+8000):pcm.length
    if(to>from)pcm=pcm.slice(from,to)
  }
  return pcm
}
async function webVoiceListen({onactive,onprocessing,onresult,onerror,onrecorded=()=>{},onready=()=>{},onprogress=()=>{}}){
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){onerror('Нет доступа к микрофону. Открой сайт по HTTPS и проверь браузер.');return}
  const token=session;let stream=null,rec=null,chunks=[],timeout=null,cancelled=false,stopRequested=false,job=null,bytes=0
  const cleanup=()=>{cancelled=true;job?.cancel();clearTimeout(timeout);if(rec?.state==='recording'){rec.onstop=null;rec.stop()}stream?.getTracks().forEach(x=>x.stop());chunks=[]}
  voiceCleanup=cleanup
  const finish=()=>{stopRequested=true;if(rec?.state==='recording')rec.stop()}
  try{
    if(!webASRReady()){
      onprogress('Готовлю Whisper перед записью. Микрофон пока выключен.')
      let device
      try{device=await prepareASR(onprogress,j=>{job=j})}catch(e){if(!cancelled&&token===session){cancelExtraVoice();onerror(e.message)}return}
      if(cancelled||token!==session)return
      voiceCleanup=null;onready('Whisper '+webASRModel()+' ('+device+') готов. Нажми «Микрофон», чтобы записать ответ.')
      return
    }
    const warm=browserNeuralWorkers.asr;clearTimeout(warm.idle);warm.idle=setTimeout(()=>disposeWebVoice('asr'),360000)
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
    if(cancelled||token!==session){stream.getTracks().forEach(x=>x.stop());return}
    const mime=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg'].find(x=>MediaRecorder.isTypeSupported(x))
    rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined)
    rec.ondataavailable=e=>{if(e.data.size){chunks.push(e.data);bytes+=e.data.size;if(bytes>12*1024*1024)finish()}}
    rec.onerror=()=>{if(!cancelled&&token===session){cancelExtraVoice();onerror('Не удалось записать голос.')}}
    rec.onstop=async()=>{
      stream.getTracks().forEach(x=>x.stop());clearTimeout(timeout)
      if(cancelled||token!==session)return
      onprocessing()
      try{
        const blob=new Blob(chunks,{type:rec.mimeType||'audio/webm'});chunks=[]
        if(!blob.size)throw Error('Запись пуста. Попробуй ещё раз.')
        onrecorded(blob)
        onprogress('Подготавливаю записанное аудио…')
        let decodeTimer
        const pcm=await Promise.race([webVoicePCM(blob),new Promise((_,reject)=>{decodeTimer=setTimeout(()=>reject(Error('Браузер слишком долго обрабатывает аудио. Повтори запись.')),10000)})]).finally(()=>clearTimeout(decodeTimer))
        if(cancelled||token!==session)return
        onprogress('Whisper · запись '+(pcm.length/16000).toFixed(1)+' с · начинаю распознавание')
        const transcript=await webVoiceTranscribe(pcm,onprogress,j=>{job=j},()=>cancelled||token!==session)
        if(cancelled||token!==session)return
        voiceCleanup=null;onresult(typeof transcript==='string'?transcript.trim():'')
      }catch(e){if(!cancelled&&token===session){cancelExtraVoice();onerror('Whisper: '+(e.message||'не удалось распознать'))}}
    }
    rec.start(500);timeout=setTimeout(finish,120000);onactive(finish)
    if(stopRequested)finish()
  }catch(e){if(!cancelled&&token===session){cancelExtraVoice();onerror('Не удалось включить микрофон. Проверь разрешение браузера.')}}
}

addEventListener('pagehide',()=>{if(voiceIsWeb()){stopVoice();disposeWebVoice('asr');disposeWebVoice('tts')}})
