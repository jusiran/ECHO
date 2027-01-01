/* Local, CC0 foley. No remote requests at runtime. */
const sfx={ctx:null,bus:null,buffers:{},loading:null,live:new Set(),fire:null,fireGain:null,distance:0,walking:false,lastStep:{},lastCue:-Infinity,ambientElapsed:0,speech:new Map(),speechBuffers:new Map()}
function effectsVolume(){const n=Number(state.effectsVolume);return Number.isFinite(n)?clamp(n,0,1):.32}
function effectsBlocked(){return !!(document.hidden||state.effectsMuted||effectsVolume()===0||musicState.lesson||musicState.preview)}
function effectsSync(){
  if(!sfx.ctx)return
  sfx.bus.gain.setTargetAtTime(effectsBlocked()?0:effectsVolume(),sfx.ctx.currentTime,.015)
  if(effectsBlocked()){for(const source of sfx.live){try{source.stop()}catch{}}sfx.live.clear();effectsSpeechStop()}
  if(menu.hidden&&(!paused||dialogue)&&!effectsBlocked())effectsAmbient(true)
  else effectsStopFire()
}
function effectsUnlock(){
  if(!sfx.ctx){
    try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return
      sfx.ctx=new Audio();sfx.bus=sfx.ctx.createGain();sfx.bus.gain.value=effectsBlocked()?0:effectsVolume();sfx.bus.connect(sfx.ctx.destination)
    }catch{return}
  }
  if(sfx.ctx.state==='suspended')sfx.ctx.resume().catch(()=>{})
  if(!sfx.loading)sfx.loading=Promise.all(Object.entries(bundledEffects).map(async([name,url])=>{
    try{let bytes
      if(url.startsWith('data:')){const raw=atob(url.slice(url.indexOf(',')+1));bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer}
      else{const response=await fetch(url);if(!response.ok)return;bytes=await response.arrayBuffer()}
      sfx.buffers[name]=await sfx.ctx.decodeAudioData(bytes)
    }catch{}
  })).then(()=>effectsSync())
}
function effectsPlay(name,level=.25,rate=1){
  if(effectsBlocked()||sfx.ctx?.state!=='running'||!sfx.buffers[name])return false
  if(sfx.live.size>=8)return false
  const source=sfx.ctx.createBufferSource(), gain=sfx.ctx.createGain()
  source.buffer=sfx.buffers[name];source.playbackRate.value=rate;gain.gain.value=level;source.connect(gain);gain.connect(sfx.bus)
  sfx.live.add(source);source.onended=()=>{sfx.live.delete(source);source.disconnect();gain.disconnect()};source.start()
  return true
}
function effectsCue(name){
  effectsUnlock()
  const now=performance.now(),delta=now-sfx.lastCue
  // A click that opens a panel must not be followed by two cues.
  if(delta<90)return
  if(effectsPlay(name,name==='page-turn'?.32:.22))sfx.lastCue=now
}
function effectsSurface(){
  const local=((p.y%1100)+1100)%1100
  return ((local<455||local>1015)&&Math.abs(p.x-stairs)<96)?'wood':'stone'
}
function effectsTravel(delta,dt){
  if(!delta||paused||!menu.hidden||effectsBlocked()){sfx.walking=false;sfx.distance=0}
  else{
    // One footfall every 90 world units (300ms at full walking speed).
    // First step is after real displacement, even at a collision boundary.
    if(!sfx.walking){sfx.walking=true;sfx.distance=58}
    sfx.distance+=delta
    if(sfx.distance>=90){
      sfx.distance%=90;const surface=effectsSurface(),n=surface==='stone'?6:4,prev=sfx.lastStep[surface]||0
      let i=1+Math.floor(Math.random()*(prev?n-1:n));if(i>=prev&&prev)i++;sfx.lastStep[surface]=i
      effectsPlay(surface+'-'+i,.47,.94+Math.random()*.12)
    }
  }
  sfx.ambientElapsed+=dt
  if(sfx.ambientElapsed>=.12){sfx.ambientElapsed=0;effectsAmbient()}
}
function effectsFireLevel(){
  const f=floor(),local=p.y-f*1100
  if(local<455||local>1015)return 0
  let nearest=Infinity
  for(const [x,y] of lights[f])nearest=Math.min(nearest,Math.hypot(p.x-x,(local-y)*1.1))
  return .25*Math.pow(clamp(1-nearest/290,0,1),2)
}
function effectsStopFire(){
  if(!sfx.fire)return
  let source=sfx.fire,gain=sfx.fireGain;sfx.fire=null;sfx.fireGain=null
  try{source.stop()}catch{}source.onended=()=>{source.disconnect();gain.disconnect()}
}
function effectsAmbient(force=false){
  if(sfx.ctx?.state!=='running'||(paused&&!dialogue)||!menu.hidden||effectsBlocked()||!sfx.buffers.campfire){effectsStopFire();return}
  const level=effectsFireLevel()
  if(!sfx.fire&&level>.001){
    const source=sfx.ctx.createBufferSource(),gain=sfx.ctx.createGain();source.buffer=sfx.buffers.campfire;source.loop=true;gain.gain.value=0;source.connect(gain);gain.connect(sfx.bus);source.start(0,Math.random()*source.buffer.duration);sfx.fire=source;sfx.fireGain=gain
  }
  if(sfx.fireGain)sfx.fireGain.gain.setTargetAtTime(level,sfx.ctx.currentTime,.10)
  if(level===0&&sfx.fireGain?.gain.value<.001)effectsStopFire()
}
function effectsBoot(){
  document.addEventListener('pointerdown',effectsUnlock,{passive:true})
  document.addEventListener('keydown',effectsUnlock)
  document.addEventListener('click',e=>{
    if(e.target.closest?.('button:not(:disabled)')&&!e.target.closest('#close'))effectsCue('click')
  })
  document.addEventListener('visibilitychange',effectsSync)
  window.addEventListener('pagehide',()=>{effectsStopFire();try{sfx.ctx?.suspend()}catch{}})
}
function renderEffectsSettings(parent){
  parent.innerHTML='<fieldset class="music-settings"><legend>Звуки игры</legend><p><label>Громкость эффектов <input id="effectsVolume" type="range" min="0" max="100" step="1" aria-label="Громкость эффектов"><span id="effectsVolumeLabel"></span></label></p><label><input id="effectsMute" type="checkbox"> Отключить эффекты</label><p class="sub">Шаги, тихий огонь, страницы, голоса персонажей, меню и контакт катаны. Во время занятия и проверки голоса эффекты отключаются. Независимо от музыки.</p></fieldset>'
  const volume=$('#effectsVolume'),label=$('#effectsVolumeLabel'),mute=$('#effectsMute')
  volume.value=Math.round(effectsVolume()*100);label.textContent=' '+volume.value+'%';mute.checked=!!state.effectsMuted
  volume.oninput=()=>{state.effectsVolume=Number(volume.value)/100;label.textContent=' '+volume.value+'%';save();effectsUnlock();effectsSync()}
  mute.onchange=()=>{state.effectsMuted=mute.checked;save();effectsUnlock();effectsSync()}
}

// Original formant-synthesized fictional character murmurs. No speech API,
// samples, downloads or music; they use the same local game effects bus.
function speechBuffer(id,shape,variant,duration){
 const ctx=sfx.ctx,key=id+'|'+shape+'|'+variant
 if(sfx.speechBuffers.has(key))return sfx.speechBuffers.get(key)
 const nav=id==='navigator',rate=22050,n=Math.ceil(duration*rate),buffer=ctx.createBuffer(1,n,rate),out=buffer.getChannelData(0)
 const base=(nav?187:112)*[.96,1.04,1][variant]
 const f=shape==='round'?[420,960]:shape==='wide'?[380,2240]:[770,1370]
 const formants=f.map(v=>v*(nav?1.07:.91)),harmonics=[]
 for(let h=1;h*base<3800;h++){
  let hz=h*base,weight=(.27*Math.exp(-(((hz-formants[0])/270)**2))+.18*Math.exp(-(((hz-formants[1])/440)**2))+.08*Math.exp(-(((hz-2700)/530)**2))+.09)/Math.pow(h,.62)
  harmonics.push({h,weight,phase:h*.21})
 }
 let peak=0
 for(let i=0;i<n;i++){
  const t=i/rate,x=i/n,phase=2*Math.PI*base*(t+(.07-.03*variant)*t*(1-x))
  let v=0
  for(const {h,weight,phase:offset} of harmonics)v+=Math.sin(phase*h+offset)*weight
  const env=Math.min(1,x/.09)*Math.pow(Math.max(0,1-x),.85)*(.90+.10*Math.sin(x*11))
  out[i]=v*env;peak=Math.max(peak,Math.abs(out[i]))
 }
 for(let i=0;i<n;i++)out[i]*=.74/Math.max(.001,peak)
 sfx.speechBuffers.set(key,buffer);return buffer
}
function effectsSpeech(id,shape,index,duration){
 if(effectsBlocked()||sfx.ctx?.state!=='running'||sfx.speech.size>=2)return false
 try{
  const ctx=sfx.ctx,source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=speechBuffer(id,shape,index%3,duration)
  gain.gain.value=id==='navigator'?.27:.31
  source.connect(gain);gain.connect(sfx.bus)
  sfx.speech.set(source,gain)
  source.onended=()=>{sfx.speech.delete(source);source.disconnect();gain.disconnect()}
  source.start();return true
 }catch{return false}
}
function effectsSpeechStop(){
 for(const [source,gain] of sfx.speech){
  try{const now=sfx.ctx.currentTime;gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(0,now,.004);source.stop(now+.018)}catch{}
 }
 sfx.speech.clear()
}
