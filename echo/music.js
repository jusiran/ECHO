/* Optional hub soundtrack. No streaming links, tracking, or external audio calls. */
const musicCredit = {
  title:'Quiet Village 1', artist:'HoliznaCC0', duration:'3:33', license:'CC0 1.0 Universal',
  source:'https://freemusicarchive.org/music/holiznacc0/gamer-soundtrack-quiet-towns/quiet-village-1/',
  licenseURL:'https://creativecommons.org/publicdomain/zero/1.0/'
}
const musicState={audio:null,source:null,objectURL:null,name:'',local:false,activated:false,lesson:false,preview:false,error:'',playing:false,request:0,persisted:false,selection:0}
function musicAudio(){
  if(!musicState.audio){const a=document.createElement('audio');a.id='hubMusic';a.hidden=true;a.loop=true;a.preload='metadata';a.setAttribute('aria-hidden','true');document.body.append(a);musicState.audio=a
    a.addEventListener('error',()=>{if(musicState.source){musicState.error='Не удалось открыть аудиофайл. Выбери исправный MP3 или другой поддерживаемый аудиофайл.';musicShowStatus()}})
    a.addEventListener('playing',()=>{musicState.error='';musicShowStatus()});a.addEventListener('pause',musicShowStatus)
  }return musicState.audio
}
function musicVolume(){const n=Number(state.musicVolume);return Number.isFinite(n)?Math.min(1,Math.max(0,n)):.18}
function musicDesired(){return !!(!act.active&&!fpsModeActive()&&musicState.source&&musicState.activated&&menu.hidden&&!document.hidden&&!state.musicMuted&&musicVolume()>0&&!musicState.lesson&&!musicState.preview)}
function musicShowStatus(){
  const box=$('#musicStatus');if(!box)return;const remove=$('#musicRemove');if(remove)remove.disabled=!musicState.local
  if(musicState.error){box.textContent=musicState.error;return}
  if(!musicState.source){box.textContent='Выбранный трек пока не встроен. Загрузи файл Quiet Village 1 из FMA; до этого музыка не играет.';return}
  const a=musicState.audio;const src=musicState.local?'Локальный файл: '+musicState.name:'Quiet Village 1 — HoliznaCC0';const desc=musicState.local?(musicState.persisted?' · сохранён в этом браузере':' · только текущий сеанс'):' · CC0 1.0'
  box.textContent=src+desc+(menu.hidden?(state.musicMuted||musicVolume()===0?' · выключено':musicState.lesson||musicState.preview?' · пауза для речи':a&&!a.paused?' · играет':' · нажми любой элемент игры для запуска'):' · заиграет в хабе')
}
function musicSync(gesture=false){
  if(gesture)musicState.activated=true
  const a=musicAudio();a.volume=musicVolume();a.muted=!!state.musicMuted
  if(!musicDesired()){
    musicState.request++;musicState.playing=false;a.pause()
    if(!menu.hidden&&a.readyState>0){try{a.currentTime=0}catch{}}
    musicShowStatus();return
  }
  if(a.paused&&!musicState.playing){
    const token=++musicState.request;musicState.playing=true
    try{Promise.resolve(a.play()).then(()=>{if(token!==musicState.request){if(!musicDesired())a.pause();return}musicState.playing=false;if(!musicDesired())musicSync();else musicShowStatus()}).catch(e=>{if(token!==musicState.request)return;musicState.playing=false;if(e?.name!=='AbortError'){musicState.error='Браузер не включил музыку. Нажми в игре или выбери файл заново.';musicShowStatus()}})}catch{musicState.playing=false;musicState.error='Музыка недоступна.';musicShowStatus()}
  }else musicShowStatus()
}
function musicSetLesson(blocked){musicState.lesson=!!blocked;musicSync();effectsSync()}
function musicSetVoicePreview(blocked){musicState.preview=!!blocked;musicSync();effectsSync()}
function musicUseSource(url,name,local=false,persisted=false){
  const a=musicAudio();musicState.request++;musicState.playing=false;a.pause();musicState.error='';
  const old=musicState.objectURL;musicState.objectURL=local?url:null;musicState.source=url;musicState.name=name;musicState.local=local;musicState.persisted=persisted
  if(url){a.src=url;a.loop=true;a.load()}else{a.removeAttribute('src');a.load()}
  if(old&&old!==url)URL.revokeObjectURL(old);musicSync();musicShowStatus()
}
function musicUseBundled(){musicUseSource(bundledMusic?.url||null,bundledMusic?musicCredit.title:'',false,false)}
function openMusicDB(){return new Promise(resolve=>{try{if(!window.indexedDB){resolve(null);return}const r=indexedDB.open('echo.soundtrack.v1',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('music'))r.result.createObjectStore('music')};r.onsuccess=()=>resolve(r.result);r.onerror=r.onblocked=()=>resolve(null)}catch{resolve(null)}})}
async function readMusicRecord(){const db=await openMusicDB();if(!db)return null;return new Promise(resolve=>{try{const tx=db.transaction('music','readonly'),r=tx.objectStore('music').get('selected');r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>resolve(null);tx.oncomplete=tx.onabort=()=>db.close()}catch{db.close();resolve(null)}})}
async function writeMusicRecord(value){const db=await openMusicDB();if(!db)return false;return new Promise(resolve=>{try{const tx=db.transaction('music','readwrite'),store=tx.objectStore('music');if(value)store.put(value,'selected');else store.delete('selected');tx.oncomplete=()=>{db.close();resolve(true)};tx.onabort=tx.onerror=()=>{db.close();resolve(false)}}catch{db.close();resolve(false)}})}
async function checkMusicFile(file){
  if(!file||file.size<32||file.size>100*1024*1024)throw Error('Размер аудиофайла должен быть от 32 байт до 100 МБ.')
  if(!/\.(mp3|wav|ogg|oga|m4a|aac|flac|webm|opus)$/i.test(file.name||'')&&!/^audio\//.test(file.type||''))throw Error('Выбери аудиофайл MP3, WAV, OGG, M4A, FLAC или WebM.')
  const url=URL.createObjectURL(file),probe=new Audio();probe.preload='metadata'
  try{const duration=await new Promise((resolve,reject)=>{let timer=setTimeout(()=>reject(Error('Браузер не смог прочитать аудиофайл.')),10000);const done=(fn,arg)=>{clearTimeout(timer);probe.onloadedmetadata=probe.onerror=null;fn(arg)};probe.onloadedmetadata=()=>done(resolve,probe.duration);probe.onerror=()=>done(reject,Error('Аудиофайл повреждён или формат не поддерживается.'));probe.src=url;probe.load()});if(!Number.isFinite(duration)||duration<=0)throw Error('Не удалось определить длительность аудиофайла.');return {url,duration}}catch(e){URL.revokeObjectURL(url);throw e}finally{probe.removeAttribute('src');probe.load()}
}
async function musicSelect(file){
  const token=++musicState.selection;musicState.error='';musicShowStatus()
  let parsed=null
  try{parsed=await checkMusicFile(file);if(token!==musicState.selection){URL.revokeObjectURL(parsed.url);return}
    musicUseSource(parsed.url,file.name,true,false);musicState.activated=true;musicSync(true)
    const stored=await writeMusicRecord({blob:file,name:file.name,duration:parsed.duration});if(token!==musicState.selection)return;musicState.persisted=stored;musicShowStatus()
  }catch(e){if(token!==musicState.selection)return;musicState.error=e.message||'Не удалось открыть запись.';musicShowStatus()}
}
async function musicRemove(){++musicState.selection;musicUseBundled();const removed=await writeMusicRecord(null);if(!removed){musicState.error='Локальный файл отключён на этот сеанс. Если браузер восстановит его после перезагрузки, очисти данные сайта.';musicShowStatus()}}
function musicBoot(){
  musicUseBundled();
  // The actual recording is read from the user's own browser storage only.
  const token=musicState.selection;readMusicRecord().then(record=>{if(token!==musicState.selection||!record?.blob)return;try{const url=URL.createObjectURL(record.blob);musicUseSource(url,record.name||'Локальный аудиофайл',true,true)}catch{}})
  document.addEventListener('visibilitychange',()=>musicSync());window.addEventListener('pagehide',()=>{musicState.request++;musicState.audio?.pause()})
  // A retry only follows a real user gesture, never an autoplay loop.
  document.addEventListener('click',()=>{if(!menu.hidden)return;if(!musicState.activated||musicState.audio?.paused)musicSync(true)})
}
function renderMusicSettings(parent){
  parent.innerHTML='<fieldset class="music-settings"><legend>Музыка хаба</legend><p><label>Громкость музыки <input id="musicVolume" type="range" min="0" max="100" step="1" aria-label="Громкость музыки"><span id="musicVolumeLabel"></span></label></p><p><label><input id="musicMute" type="checkbox"> Выключить музыку</label></p><p id="musicStatus" role="status" class="sub"></p><div class="row"><input id="musicFile" type="file" hidden accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.opus,.webm"><button id="musicChoose" type="button">Выбрать аудиофайл</button><button id="musicRemove" type="button">Убрать локальный файл</button></div><p class="sub">Выбранный саундтрек: <strong>Quiet Village 1 — HoliznaCC0</strong> (Gamer Soundtrack: Quiet Towns, 3:33). <a href="'+musicCredit.source+'" target="_blank" rel="noopener noreferrer">FMA</a> · <a href="'+musicCredit.licenseURL+'" target="_blank" rel="noopener noreferrer">CC0 1.0</a>. Музыка только в хабе, на занятии автоматически останавливается. Локальный файл не отправляется на сайт или сервер.</p></fieldset>'
  const volume=$('#musicVolume'),mute=$('#musicMute'),label=$('#musicVolumeLabel'),file=$('#musicFile')
  function update(){volume.value=Math.round(musicVolume()*100);label.textContent=' '+volume.value+'%';mute.checked=!!state.musicMuted;musicShowStatus()}
  volume.oninput=()=>{state.musicVolume=Number(volume.value)/100;label.textContent=' '+volume.value+'%';save();musicSync(true)}
  mute.onchange=()=>{state.musicMuted=mute.checked;save();musicSync(true)}
  $('#musicChoose').onclick=()=>file.click();file.onchange=()=>{if(file.files[0])musicSelect(file.files[0]);file.value=''}
  $('#musicRemove').onclick=musicRemove;update()
}
