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
function webVoiceJob(kind,op,payload={},onprogress=()=>{},transfer=[]){
  let cancel=()=>{}
  const promise=new Promise((resolve,reject)=>{
    if(!voiceWebAvailable()){reject(Error('Нейросеть доступна на HTTPS-сайте или localhost.'));return}
    let slot=browserNeuralWorkers[kind]
    if(slot?.busy){disposeWebVoice(kind);slot=null}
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
    let ended=false,timeout=null
    function finish(err,value){
      if(ended)return;ended=true;clearTimeout(timeout)
      slot.worker.onmessage=slot.worker.onerror=slot.worker.onmessageerror=null
      if(err){disposeWebVoice(kind);reject(err)}
      else{slot.busy=false;slot.idle=setTimeout(()=>disposeWebVoice(kind),90000);resolve(value)}
    }
    cancel=()=>finish(new DOMException('Отменено','AbortError'))
    timeout=setTimeout(()=>finish(Error('Модель не ответила за пять минут. Проверь интернет, попробуй снова или переключись на браузер.')),300000)
    slot.worker.onmessage=e=>{
      if(e.data.id!==id)return
      if(e.data.progress){onprogress(e.data.progress);return}
      if(e.data.error){finish(Error(e.data.error));return}
      finish(null,e.data.result)
    }
    slot.worker.onerror=e=>finish(Error(e.message||'Не удалось запустить голосовую модель.'))
    slot.worker.onmessageerror=()=>finish(Error('Не удалось получить ответ голосовой модели.'))
    try{slot.worker.postMessage({id,op,...payload},transfer)}catch(e){finish(e)}
  })
  return {promise,cancel:()=>cancel()}
}
async function webVoicePrepare(onprogress,onfinish,onerror){
  const token=session;let job=null,cancelled=false
  const cleanup=()=>{cancelled=true;job?.cancel()}
  voiceCleanup=cleanup
  try{
    job=webVoiceJob('asr','loadWhisper',{model:state.webWhisperModel},onprogress)
    const device=await job.promise;if(cancelled||token!==session)return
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
  const pcm=(await offline.startRendering()).getChannelData(0).slice()
  let energy=0;for(let i=0;i<pcm.length;i++)energy+=pcm[i]*pcm[i]
  if(Math.sqrt(energy/pcm.length)<.0008||pcm.length<3200)throw Error('Запись слишком тихая или короткая. Попробуй ещё раз.')
  return pcm
}
async function webVoiceListen({onactive,onprocessing,onresult,onerror,onprogress=()=>{}}){
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){onerror('Нет доступа к микрофону. Открой сайт по HTTPS и проверь браузер.');return}
  const token=session;let stream=null,rec=null,chunks=[],timeout=null,cancelled=false,stopRequested=false,job=null,bytes=0
  const cleanup=()=>{cancelled=true;job?.cancel();clearTimeout(timeout);if(rec?.state==='recording'){rec.onstop=null;rec.stop()}stream?.getTracks().forEach(x=>x.stop());chunks=[]}
  voiceCleanup=cleanup
  const finish=()=>{stopRequested=true;if(rec?.state==='recording')rec.stop()}
  try{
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
        const pcm=await webVoicePCM(blob);if(cancelled||token!==session)return
        job=webVoiceJob('asr','transcribe',{audio:pcm.buffer,model:state.webWhisperModel},onprogress,[pcm.buffer])
        const transcript=await job.promise
        if(cancelled||token!==session)return
        voiceCleanup=null;onresult(typeof transcript==='string'?transcript.trim():'')
      }catch(e){if(!cancelled&&token===session){cancelExtraVoice();onerror('Whisper: '+(e.message||'не удалось распознать'))}}
    }
    rec.start(500);timeout=setTimeout(finish,120000);onactive(finish)
    if(stopRequested)finish()
  }catch(e){if(!cancelled&&token===session){cancelExtraVoice();onerror('Не удалось включить микрофон. Проверь разрешение браузера.')}}
}

addEventListener('pagehide',()=>{if(voiceIsWeb()){stopVoice();disposeWebVoice('asr');disposeWebVoice('tts')}})
