const canvas = $('#world'),
  c = canvas.getContext('2d'),
  keys = new Set()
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
  canvas.width = W * d
  canvas.height = H * d
  c.setTransform(d, 0, 0, d, 0, 0)
  c.imageSmoothingEnabled = true
  c.imageSmoothingQuality = 'high'
}
resize()
onresize = resize
onblur = () => keys.clear()
onkeyup = (e) => keys.delete(e.code)
onkeydown = (e) => {
  const editing = e.target instanceof Element && (e.target.matches('input,textarea,select') || e.target.isContentEditable)
  if (editing && e.code !== 'Escape') return
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
  if (!paused) keys.add(e.code)
  if (!e.repeat) action(e)
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
function update(dt) {
  let dx = +keys.has('KeyD') - keys.has('KeyA'),
    dy = +keys.has('KeyS') - keys.has('KeyW')
  let dist = (dt * 300) / (Math.hypot(dx, dy) || 1),
    x = p.x,
    y = p.y
  if (dx) p.face = dx
  if (valid(x + dx * dist, y)) p.x += dx * dist
  if (valid(p.x, y + dy * dist)) p.y += dy * dist
  let delta = Math.hypot(x - p.x, y - p.y)
  moving = delta > 0
  stride += delta / 30
  let k = 1 - Math.exp(-10 * dt)
  cam.x += (clamp(p.x - W / 2, 0, 1800 - W) - cam.x) * k
  cam.y += (roomCameraY() - cam.y) * k
}
function frame(ms) {
  let dt = Math.min(0.034, (ms - last) / 1000)
  last = ms
  if (!paused) {
    t += dt
    update(dt)
    draw()
  }
  requestAnimationFrame(frame)
}
function shadow(x,y,w,h){
  // Soft cast/contact shadow and a narrow darker anchor. Feet and pots
  // meet the same floor coordinate used for depth sorting and collision.
  c.save();c.translate(x,y);c.scale(1,h/w)
  const g=c.createRadialGradient(0,0,w*.12,0,0,w*1.12)
  g.addColorStop(0,'rgba(19,8,18,.62)');g.addColorStop(.57,'rgba(21,9,20,.43)');g.addColorStop(1,'rgba(19,8,18,0)')
  c.fillStyle=g;c.fillRect(-w*1.15,-w*1.15,w*2.3,w*2.3);c.restore()
  c.fillStyle='#130a15a8';c.beginPath();c.ellipse(x,y,w*.55,h*.44,0,0,Math.PI*2);c.fill()
}
function glow(x, y, r, a = 0.25) {
  let g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, 'rgba(255,144,50,' + a + ')')
  g.addColorStop(1, '#ff762000')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function actor(o) {
  let hero = o === p,
    walk = hero && moving
  c.save()
  c.translate(o.x, o.y)
  c.scale(hero ? p.face : -1, 1)
  shadow(0, 0, 40, 11)
  let h = (o.h || 198)
  let img =
    art[hero ? (walk ? 'step' + (Math.floor(stride) % 4) : 'hero') : o.id]
  if (img) {
    let w = (h * img.width) / img.height
    c.drawImage(img, -w / 2, -h, w, h)
  } else c.drawImage(art.hud, 648, 280, 194, 502, -39, -h, 78, h)
  c.restore()
}
function draw() {
  c.save()
  c.translate(-cam.x, -cam.y)
  ground()
  for (let o of [...objects, p].sort((a, b) => a.y - b.y)) {
    if (o.y < cam.y - 80 || o.y > cam.y + H + 500) continue
    if (o === p || o.npc) actor(o)
    else prop(o)
  }
  foreground()
  c.restore()
  hud()
}
