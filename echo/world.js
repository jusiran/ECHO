const canvas = $('#world'), keys = new Set(), hudCanvas=document.createElement('canvas'), worldShade=document.createElement('div'), sceneCanvas=document.createElement('canvas')
sceneCanvas.id='sceneCanvas';sceneCanvas.setAttribute('aria-hidden','true');sceneCanvas.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;display:block';canvas.style.position='fixed';canvas.style.inset='0';canvas.before(sceneCanvas);hudCanvas.id='hudCanvas';hudCanvas.setAttribute('aria-hidden','true');hudCanvas.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;display:block';worldShade.id='worldShade';worldShade.setAttribute('aria-hidden','true');worldShade.style.cssText='position:fixed;inset:0;pointer-events:none';canvas.after(worldShade,hudCanvas)
const hudContext=hudCanvas.getContext('2d'), sceneContext=sceneCanvas.getContext('2d',{alpha:false})
let c = canvas.getContext('2d'), renderScale=1, lastHudAt=-Infinity, lastHudState='', lastSceneKey=''
const spawn = () => ({ x: 610, y: 2970, face: 1 }),
  cam = { x: 0, y: 0 }
let p = spawn(),
  objects = [],
  paused = false,
  W,
  H,
  last = 0,
  t = 0,
  stride = 0,
  moving = false
function resize() {
  let scale = Math.max(
    innerWidth / 1800,
    innerHeight / 1040,
    Math.min(innerWidth / 1600, innerHeight / 880),
  )
  W = innerWidth / scale
  H = innerHeight / scale
  let d = Math.min(2, devicePixelRatio) * scale
  renderScale=d
  canvas.width = W * d
  canvas.height = H * d
  hudCanvas.width=canvas.width;hudCanvas.height=canvas.height;sceneCanvas.width=canvas.width;sceneCanvas.height=canvas.height;lastSceneKey='';lastHudAt=-Infinity;lastHudState=''
  sceneContext.setTransform(d,0,0,d,0,0);sceneContext.imageSmoothingEnabled=true;sceneContext.imageSmoothingQuality='low'
  worldShade.style.background=`radial-gradient(circle at 50% 55%,rgba(16,5,24,0) ${innerHeight*.34}px,rgba(14,6,19,.49) ${innerWidth*.74}px)`
  hudContext.setTransform(d,0,0,d,0,0);hudContext.imageSmoothingEnabled=true;hudContext.imageSmoothingQuality='low'
  c.setTransform(d, 0, 0, d, 0, 0)
  c.imageSmoothingEnabled = true
  // World images are pre-rasterized at display density. Bilinear sampling
  // here is just for fractional-pixel camera translations.
  c.imageSmoothingQuality = 'low'
}
resize()
onresize = resize
onblur = () => keys.clear()
onkeyup = (e) => {if(fpsKey(e)||actionKey(e))return;keys.delete(e.code)}
onkeydown = (e) => {
  if(padState.consent&&e.code==='Escape'){e.preventDefault();padCloseMicConsent(false);return}
  if(padUIActive()&&e.code==='Escape'){e.preventDefault();padUIBack();return}
  if(fpsKey(e)||actionKey(e))return
  const editing = e.target instanceof Element && (e.target.matches('input,textarea,select') || e.target.isContentEditable)
  if (editing && e.code !== 'Escape') return
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
  if (!e.repeat && dialogueKey(e)) return
  if (!paused) keys.add(e.code)
  if (!e.repeat) action(e)
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
function update(dt) {
  let pad=padMovement('hub'),dx = (+keys.has('KeyD') - keys.has('KeyA'))+pad.x,
    dy = (+keys.has('KeyS') - keys.has('KeyW'))+pad.y
  let dist = (dt * 300) / Math.max(1,Math.hypot(dx, dy)),
    x = p.x,
    y = p.y
  if (dx) p.face = dx>0?1:-1
  if (valid(x + dx * dist, y)) p.x += dx * dist
  if (valid(p.x, y + dy * dist)) p.y += dy * dist
  let delta = Math.hypot(x - p.x, y - p.y)
  moving = delta > 0
  stride += delta / 30
  effectsTravel(delta,dt)
  let k = 1 - Math.exp(-10 * dt)
  cam.x += (clamp(p.x - W / 2, 0, 1800 - W) - cam.x) * k
  cam.y += (roomCameraY() - cam.y) * k
}
function frame(ms) {
  padPoll(ms)
  let dt = Math.min(.12, Math.max(0, (ms - last) / 1000))
  last = ms
  if (!paused) {
    t += dt
    // Movement advances in bounded collision-safe substeps instead of
    // slowing to half speed whenever a frame exceeds 34 ms.
    const n=Math.max(1,Math.ceil(dt/.025));for(let i=0;i<n;i++)update(dt/n)
    draw()
  } else if (dialogue && !veil.hidden && menu.hidden) {
    // Conversations lock locomotion, not the hub's visual clock or ambience.
    t += dt
    moving = false
    stride = 0
    effectsTravel(0,dt)
    draw()
  }
  requestAnimationFrame(frame)
}
function glow(x,y,r,a=.25){cachedGlow(x,y,r,a)}
function actor(o){paintInfo(spriteInfo(o))}
function draw(){
  paintSceneLayer();c.clearRect(0,0,W,H);c.save();c.translate(-cam.x,-cam.y)
  paintDialogueMouth();paintPlayer();paintAtmosphere();c.restore();paintHUD()
}

function paintHUD(){
  // HUD has an independent compositor layer. Canvas text/measureText can
  // otherwise force the large Retina world to finish rasterizing after
  // every frame. Static HUD stays untouched; only changes update it.
  const now=performance.now(), o=near(), key=[floor(),state.xp,Math.round(p.x/9),Math.round(p.y/9),Math.round(cam.x/10),Math.round(cam.y/10),o?.id||'',padState.active?padState.family:'native'].join('|')
  if(key===lastHudState || now-lastHudAt<1000/30)return
  lastHudState=key;lastHudAt=now
  const previous=c;c=hudContext
  try{c.setTransform(renderScale,0,0,renderScale,0,0);c.clearRect(0,0,W,H);hud()}finally{c=previous}
}

function paintSceneLayer(){
  // When the camera is settled, the 4-megapixel room texture is identical.
  // Keep that layer on the compositor and update only the much smaller
  // moving actor and dust layer. Subpixel lerp jitter is bounded to <1px.
  const key=[Math.round(cam.x*renderScale),Math.round(cam.y*renderScale),sceneCanvas.width,sceneCanvas.height].join('|')
  if(key===lastSceneKey&&sceneCache)return
  ensureSceneCache();lastSceneKey=key
  const previous=c;c=sceneContext;c.save();c.translate(-cam.x,-cam.y)
  try{paintCachedWorld()}finally{c.restore();c=previous}
}
