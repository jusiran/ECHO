const fs=require('fs'),path=require('path'),read=p=>fs.readFileSync('echo/'+p,'utf8')
const inline={},external={}
for(const file of fs.readdirSync('echo/art')){
 const key=file.split('.')[0],ext=file.split('.')[1];inline[key]='data:image/'+ext+';base64,'+fs.readFileSync('echo/art/'+file).toString('base64');external[key]='echo/art/'+encodeURIComponent(file)
}
// Do not ship an invented or unauthorised recording. Only place an actual
// verified CC0 artist-distributed Quiet Village 1 MP3 at this explicit path.
const soundtrack='echo/audio/quiet-village-1.mp3',hasTrack=fs.existsSync(soundtrack)
const bundledInline=hasTrack?{url:'data:audio/mpeg;base64,'+fs.readFileSync(soundtrack).toString('base64')}:null
const bundledExternal=hasTrack?{url:soundtrack}:null
const fxInline={},fxExternal={}
for(const file of fs.readdirSync('echo/audio/sfx').filter(x=>x.endsWith('.ogg'))){
 const name=file.slice(0,-4),filePath='echo/audio/sfx/'+file;fxInline[name]='data:audio/ogg;base64,'+fs.readFileSync(filePath).toString('base64');fxExternal[name]=filePath
}
const code=['world','hub','render','music','sfx','action-layout','action-level','fps-layout','fps-art','fps-render','fps-core','fps-ui','dialogue','ui','word','web-voice','voice','voice-review','study','gamepad-ui','gamepad'].map(x=>read(x+'.js')).join('\n')
const levelSounds=['echo/audio/black-relay.mp3','echo/audio/second-floor.mp3','echo/audio/choir-breaker.mp3']
const levelInline=levelSounds.map(file=>fs.existsSync(file)?'data:audio/mpeg;base64,'+fs.readFileSync(file).toString('base64'):null)
const levelExternal=levelSounds.map(file=>fs.existsSync(file)?file:null)
function build(assets,music,fx,level){return read('index.html').replace('/*ASSETS*/',JSON.stringify(assets)).replace('/*MUSIC*/',JSON.stringify(music)).replace('/*EFFECTS*/',JSON.stringify(fx)).replace('/*ACTION_MUSIC*/',JSON.stringify(level)).replace('/*ACTION_CSS*/',read('action.css')+'\n'+read('fps.css')+'\n'+read('gamepad-ui.css')+'\n'+read('gamepad.css')+'\n'+read('dialogue.css')).replace('/*VOICE_WORKER*/',()=>JSON.stringify(read('web-voice-worker.js')).replace(/<\/script/gi,'<\\/script')).replace('/*GAME*/',code)}
fs.writeFileSync('ECHO.html',build(inline,bundledInline,fxInline,levelInline))
// Static web entry: the same game, but browser-cacheable same-origin images
// and soundtrack rather than a 13+ MB single inline resource.
fs.writeFileSync('index.html',build(external,bundledExternal,fxExternal,levelExternal))
