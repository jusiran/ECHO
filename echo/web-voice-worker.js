/* ECHO browser-local neural speech. Runs inside dedicated workers.
 * Only model/runtime files are fetched. Neither PCM nor definitions enter fetch.
 */
const WHISPER_MODELS={tiny:['onnx-community/whisper-tiny','ff4177021cc41f7db950912b73ea4fdf7d01d8e7'],small:['onnx-community/whisper-small','36050c46d777d46dc4b5f43f6d90574fc38f8732'],base:['onnx-community/whisper-base','27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c']}
let modelSize='base',preferredDevice='wasm'
const TRANSFORMERS='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js'
const PIPER_BASE='https://huggingface.co/diffusionstudio/piper-voices/resolve/840e38a7e26d813bd6221b78cfbaefa3585b3f71/ru/ru_RU/denis/medium/ru_RU-denis-medium.onnx'
const PHONEMIZER='https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/dist/piper-o91UDS6e.js'
const PHONEMIZER_WASM='https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/'
const ORT_ROOT='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/'
let whisper=null,piper=null,current=0
const progress=(message,phase)=>postMessage({id:current,progress:message,phase})
const mb=n=>(n/1048576).toFixed(1)+' МБ'
function modelProgress(x){
  if(x.status==='progress')progress('Whisper · '+String(x.file||'модель').split('/').pop()+' · '+mb(x.loaded)+(x.total>x.loaded?' / '+mb(x.total):''))
  else if(x.status==='initiate')progress('Whisper · загружаю '+String(x.file||'модель').split('/').pop())
}
async function loadWhisper(){
  if(whisper)return whisper
  const [WHISPER,WHISPER_REV]=WHISPER_MODELS[modelSize]
  progress('Whisper · загружаю библиотеку')
  const {pipeline,env}=await import(TRANSFORMERS)
  env.allowLocalModels=false
  env.useBrowserCache=true
  // Pages has no COOP/COEP headers. One WASM thread avoids need for SharedArrayBuffer.
  env.backends.onnx.wasm.numThreads=1
  // Only test the GPU path if a usable GPU advertises fp16; WASM is portable.
  let gpu=false
  try{const a=preferredDevice==='webgpu'?await navigator.gpu?.requestAdapter():null;gpu=!!a&&!a.isFallbackAdapter&&a.features.has('shader-f16')}catch{}
  const opts={revision:WHISPER_REV,progress_callback:modelProgress}
  if(gpu){
    try{
      progress('Whisper · инициализирую WebGPU')
      whisper=await pipeline('automatic-speech-recognition',WHISPER,{...opts,device:'webgpu',dtype:'q8'})
      whisper.echoDevice='WebGPU'
      return whisper
    }catch{progress('WebGPU недоступен · переключаюсь на WASM')}
  }
  whisper=await pipeline('automatic-speech-recognition',WHISPER,{...opts,device:'wasm',dtype:'q8'})
  whisper.echoDevice='WASM'
  return whisper
}
async function modelFile(url,label){
  let cache=null
  try{cache=await caches.open('echo-neural-piper-v1');const hit=await cache.match(url);if(hit)return await hit.arrayBuffer()}catch{}
  const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'})
  if(!r.ok||r.type==='opaque')throw Error('Не удалось загрузить '+label+' (HTTP '+r.status+')')
  const total=Number(r.headers.get('content-length'))||0
  if(!r.body)return await r.arrayBuffer()
  const chunks=[];let loaded=0;const reader=r.body.getReader()
  while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);loaded+=value.length
    progress(label+' · '+mb(loaded)+(total?' / '+mb(total)+' ('+Math.round(100*loaded/total)+'%)':''))}
  const blob=new Blob(chunks,{type:r.headers.get('content-type')||'application/octet-stream'})
  // Cache only model artifacts, not player audio or text.
  if(cache){try{await cache.put(url,new Response(blob))}catch{}}
  return await blob.arrayBuffer()
}
async function loadPiper(){
  if(piper)return piper
  progress('Piper · загружаю библиотеку')
  const [{createPiperPhonemize},ortModule,configRaw,model]=await Promise.all([
    import(PHONEMIZER),import(ORT_ROOT+'ort.wasm.min.mjs'),
    modelFile(PIPER_BASE+'.json','Piper · настройки'),modelFile(PIPER_BASE,'Piper · русский голос')
  ])
  const config=JSON.parse(new TextDecoder().decode(configRaw)),ort=ortModule.default||ortModule
  ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=ORT_ROOT
  progress('Piper · запускаю модель')
  const runtime=await ort.InferenceSession.create(model,{executionProviders:['wasm']})
  piper={createPiperPhonemize,config,ort,runtime};return piper
}
function wav(pcm,rate){
  const buf=new ArrayBuffer(44+pcm.length*2),v=new DataView(buf)
  function s(at,x){for(let i=0;i<x.length;i++)v.setUint8(at+i,x.charCodeAt(i))}
  s(0,'RIFF');v.setUint32(4,buf.byteLength-8,true);s(8,'WAVE');s(12,'fmt ');v.setUint32(16,16,true)
  v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true)
  v.setUint16(32,2,true);v.setUint16(34,16,true);s(36,'data');v.setUint32(40,pcm.length*2,true)
  for(let i=0;i<pcm.length;i++)v.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,pcm[i]))*32767),true)
  return buf
}
async function phonemes(p,text){
  let ids=[],errors=[]
  const module=await p.createPiperPhonemize({
    print:data=>{try{const x=JSON.parse(data);if(Array.isArray(x.phoneme_ids))ids.push(...x.phoneme_ids)}catch{}},
    printErr:message=>errors.push(String(message)),locateFile:url=>PHONEMIZER_WASM+url
  })
  module.callMain(['-l',p.config.espeak.voice,'--input',JSON.stringify([{text}]),'--espeak_data','/espeak-ng-data'])
  if(!ids.length)throw Error('Piper не смог разобрать текст'+(errors.length?': '+errors[0]:''))
  return ids
}
function chunks(text){
  const words=text.trim().split(/\s+/),out=[];let part=''
  for(const word of words){
    if(part&&part.length+word.length>280){out.push(part);part=''}
    part+=(part?' ':'')+word
  }
  if(part)out.push(part);return out
}
async function speak(text,rate){
  const p=await loadPiper(),{config,ort,runtime}=p,pcm=[]
  const pieces=chunks(text)
  for(let i=0;i<pieces.length;i++){
    progress('Piper · озвучиваю '+(i+1)+' / '+pieces.length)
    const ids=await phonemes(p,pieces[i])
    const feeds={input:new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length]),input_lengths:new ort.Tensor('int64',BigInt64Array.of(BigInt(ids.length)),[1]),
      scales:new ort.Tensor('float32',Float32Array.of(config.inference.noise_scale,config.inference.length_scale/rate,config.inference.noise_w),[3])}
    if(runtime.inputNames.includes('sid'))feeds.sid=new ort.Tensor('int64',BigInt64Array.of(0n),[1])
    const result=await runtime.run(feeds),data=result.output?.data||result[runtime.outputNames[0]].data
    pcm.push(data,new Float32Array(Math.round(config.audio.sample_rate*.12)))
  }
  let out=new Float32Array(pcm.reduce((s,x)=>s+x.length,0)),at=0
  for(const x of pcm){out.set(x,at);at+=x.length}
  if(!out.length)throw Error('Piper вернул пустое аудио.')
  return wav(out,config.audio.sample_rate)
}
async function transcribe(audio){
  let asr=await loadWhisper()
  const [WHISPER,WHISPER_REV]=WHISPER_MODELS[modelSize]
  const opts={language:'russian',task:'transcribe',chunk_length_s:25,stride_length_s:4,return_timestamps:false,num_beams:modelSize==='small'?2:1,do_sample:false}
  progress('Whisper · распознаю запись','inference')
  let result
  try{result=await asr(audio,opts)}catch(e){
    if(asr.echoDevice!=='WebGPU')throw e
    // A compatible adapter can still fail an ONNX kernel at inference.
    // The main thread owns the hard deadline and can terminate a stuck worker,
    // then retry the original recording on the CPU without uploading it.
    throw Error('WebGPU не справился: '+String(e?.message||e))
  }
  if(typeof result?.text!=='string')throw Error('Whisper не вернул текст')
  return result.text.trim()
}
self.onmessage=async({data})=>{
  current=data.id
  try{
    if(data.op==='loadWhisper'||data.op==='transcribe'){const wanted=['tiny','base','small'].includes(data.model)?data.model:'base',device=data.device==='webgpu'?'webgpu':'wasm';if((wanted!==modelSize||device!==preferredDevice)&&whisper){await whisper.dispose?.();whisper=null}modelSize=wanted;preferredDevice=device}
    if(data.op==='loadWhisper'){const a=await loadWhisper();postMessage({id:current,result:a.echoDevice});return}
    if(data.op==='loadPiper'){await loadPiper();postMessage({id:current,result:'WASM'});return}
    if(data.op==='transcribe'){const text=await transcribe(new Float32Array(data.audio));postMessage({id:current,result:text});return}
    if(data.op==='speak'){const audio=await speak(data.text,Math.max(.6,Math.min(1.5,Number(data.rate)||1)));postMessage({id:current,result:audio},[audio]);return}
    throw Error('Неизвестная команда')
  }catch(e){postMessage({id:current,error:String(e?.message||e).slice(0,350)})}
}
