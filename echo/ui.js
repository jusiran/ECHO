const menu = $('#menu'),
  veil = $('#veil'),
  main = $('main'),
  quick = $('#quick')
let storage = 'echo.hub.v1',
  state = {
    position: null,
    terms: [],
    learned: [],
    xp: 0,
    counts: {},
    rate: 1,
    voice: true,
    voiceURI: '',
    speechMode: 'browser',
    browserMicConsent: false,
    localMicConsent: false,
    webMicConsent: false,
    webWhisperModel: 'base',
    webWhisperDevice: 'wasm',
    webVoiceSpeedVersion: 0,
    musicVolume: .18,
    musicMuted: false,
    effectsVolume: .32,
    effectsMuted: false,
  },
  timer,
  panelKey = null
function notice(msg) {
  let b = $('#toast')
  b.textContent = msg
  b.hidden = false
  clearTimeout(timer)
  timer = setTimeout(() => (b.hidden = true), 3200)
}
function save() {
  if (menu.hidden) state.position = { ...p }
  try {
    localStorage.setItem(storage, JSON.stringify(state))
  } catch {
    notice('Сохранение недоступно. Проверь место и разрешения браузера.')
  }
}
function boot() {
  try {
    Object.assign(state, JSON.parse(localStorage.getItem(storage)))
  } catch {}
  if (!state.terms.length) state.terms = examples
  if (!['browser','web','local'].includes(state.speechMode)||(state.speechMode === 'local' && !localServing())||(state.speechMode === 'web' && !voiceWebAvailable())) state.speechMode = 'browser'
  if(!state.webVoiceSpeedVersion){state.webWhisperModel='base';state.webWhisperDevice='wasm';state.webVoiceSpeedVersion=1}
  if(!['tiny','base','small'].includes(state.webWhisperModel))state.webWhisperModel='base'
  if(!['wasm','webgpu'].includes(state.webWhisperDevice))state.webWhisperDevice='wasm'
  paused = true
  musicBoot()
  effectsBoot()
  actionBoot()
  fpsBoot()
  padBoot()
  $('#board').style.backgroundImage = 'url(' + sources.menu + ')'
  $('#board').style.setProperty('--menu-image', 'url(' + sources.menu + ')')
  $('#continue').disabled = !state.position
  $('#continue').onclick = () => play(state.position)
  $('#new').onclick = () => {
    if (!state.position) return play(spawn())
    panel(
      'Новая игра',
      '<p>Опыт и изученные определения будут сброшены. Загруженные материалы останутся.</p>',
    )
    btn('Начать заново', () => {
      Object.assign(state, { xp: 0, learned: [], counts: {} })
      play(spawn())
    })
  }
  $('#exit').onclick = () => ($('#end').hidden = false)
  $('#settings').onclick = settings
  $('#close').onclick = closePanel
  $('#load').onclick = () => library(false)
  ;[learned, guide, settings].forEach((fn, i) => {
    let b = btn(['Изученное', 'Путеводитель', 'Пауза'][i], fn, quick)
    b.title = b.textContent
    b.setAttribute('aria-label', b.title)
    b.textContent = ''
    let tile = document.createElement('canvas')
    tile.width = 110
    tile.height = 137
    tile
      .getContext('2d')
      .drawImage(art.hud, 1179 + i * 111, 862, 110, 137, 0, 0, 110, 137)
    b.style.backgroundImage = 'url(' + tile.toDataURL() + ')'
  })
  addEventListener('pagehide', save)
  setInterval(() => {
    if (!paused && moving) save()
  }, 1100)
  addEventListener('keyup', () => {
    if (!paused) save()
  })
}
function play(pos) {
  p = { ...pos }
  menu.hidden = true
  snap()
  closePanel()
  musicSync(true)
  effectsUnlock();effectsSync()
  save()
  if (p.y > 2800)
    notice('Библиотека · идите вправо к лестнице, затем вверх на III этаж')
}
function panel(title, html = '', toggleKey, isLesson=false) {
  dialogueReset()
  if (toggleKey !== undefined) panelKey = toggleKey
  else if (veil.hidden) panelKey = null
  musicSetLesson(isLesson)
  stopVoice()
  $('#toast').hidden = true
  paused = true
  moving = false
  stride = 0
  keys.clear()
  save()
  veil.hidden = false
  quick.hidden = true
  main.innerHTML = '<h1></h1>' + html
  main.querySelector('h1').textContent = title
  main.parentElement.scrollTop = 0
  effectsSync();sfx.distance=0;sfx.walking=false
  if(!isLesson)effectsCue(title==='Книга определений'?'page-turn':'menu-open')
}
function closePanel() {
  dialogueReset()
  const wasOpen=!veil.hidden
  panelKey = null
  musicSetLesson(false)
  stopVoice()
  veil.hidden = true
  paused = !menu.hidden
  quick.hidden = paused
  keys.clear()
  musicSync()
  effectsSync();if(wasOpen)effectsCue('menu-close')
}
function btn(title, fn, parent = main) {
  let b = document.createElement('button')
  b.textContent = title
  b.onclick = fn
  parent.append(b)
  return b
}
function settings() {
  panel(
    menu.hidden ? 'Пауза' : 'Настройки',
    '<label><input id="sound" type="checkbox"> Озвучивать определения</label><p>Темп речи　<input id="speed" type="range" min=".6" max="1.5" step=".1"></p><p>WASD — движение · E — действие<br>I — изученное · B — путеводитель · Esc — пауза<br>Повторное нажатие E / I / B закрывает открытое окно.</p><div id="musicSettings"></div><div id="effectsSettings"></div><div id="voiceSettings"></div><fieldset class="music-settings"><legend>Геймпад</legend><p class="sub">Подключи Xbox / PlayStation / Switch Pro с раскладкой Standard, нажми кнопку на активной странице. Левый стик или крестовина — движение/выбор, A / × — подтвердить/действие, B / ○ — назад, X / □ — изученное, Y / △ — карта, Menu / Options — пауза. В бою правый стик — прицел, X / □ или RT / R2 — катана, B / ○ или LT / L2 — рывок, Y / △ — повтор этажа. В 3D Соборе правый стик — обзор, RT/RB — атака, A — прыжок, B/LT — рывок, X/LB — скольжение, Y — смена орудия. В меню выбери поле для экранной клавиатуры. Системный выбор файла, разрешение микрофона и первое включение звука могут потребовать мышь/клавиатуру.</p></fieldset><div class="row" id="settingsActions"></div>',
    'Escape',
  )
  renderMusicSettings($('#musicSettings'))
  renderEffectsSettings($('#effectsSettings'))
  renderVoiceSettings($('#voiceSettings'))
  padRenderRumbleSettings()
  $('#sound').checked = state.voice
  $('#speed').value = state.rate
  $('#sound').onchange = (e) => {
    state.voice = e.target.checked
    save()
  }
  $('#speed').oninput = (e) => {
    state.rate = +e.target.value
    save()
  }
  btn('Вернуться', closePanel, $('#settingsActions'))
  if (menu.hidden)
    btn(
      'В главное меню',
      () => {
        save()
        menu.hidden = false
        $('#continue').disabled = false
        closePanel()
      },
      $('#settingsActions'),
    )
}
function guide(toggleKey = 'KeyB') {
  panel(
    'Карта хаба',
    '<p>III　Библиотека · Книга у Архивариуса</p><p>II　Залы развития · Мастерская и класс</p><p>I　Центральный зал · Карта, бар и диван</p><p class="sub">Сейчас здесь · ' +
      names[floor()] +
      '</p><p>Подойди к золотым ступеням в правой части зала. Иди вверх по W, вниз по S (на геймпаде — вверх/вниз). В библиотеке подойди к книге слева от лестницы и нажми E или A / ×.</p>',
    toggleKey,
  )
  btn('Учебные материалы', () => library(false))
}
function action(e) {
  if (e.code === 'Escape') {
    if (!$('#end').hidden) $('#end').hidden = true
    else if (!veil.hidden) closePanel()
    else settings()
    return
  }
  if (!veil.hidden && e.code === panelKey) {
    e.preventDefault()
    closePanel()
    return
  }
  if (paused) return
  if (e.code === 'KeyI') learned()
  if (e.code === 'KeyB') guide()
  if (e.code === 'KeyE') {
    let o = near()
    if (!o) return
    if (o.id === 'navigator' || o.id === 'archivist') return dialogueStart(o.id)
    if (o.id === 'map') return actionMap()
    if (o.id === 'book') return library(true, 'KeyE')
    let info = {
      bar: 'У стойки пахнет корицей и печёными яблоками. На доске мелом выведено «Сегодня до последнего гостя».',
      sofa: 'Сквозь музыку дождя слышно, как наверху перелистывают страницы.',
      globe:
        'Медные кольца отмечают путь к библиотеке. До неё ещё один пролёт.',
      bench: 'На верстаке остались чертежи нового компаса.',
      board:
        'На доске оставили подсказку. Сначала повтори пять раз, потом закрой книгу.',
      shelf: 'Собрание старых карт. Для занятий открой книгу на столе.',
    }
    panel(labels[o.id], '<p>' + (info[o.id] || story[o.id] || 'Здесь тихо и уютно.') + '</p>', 'KeyE')
    btn('Вернуться', closePanel)
  }
}
let hudTextCache=new Map(),hudTextScale=0,hudMeasure=null,hudPortrait=null
function textSurface(s,size){
  if(Math.abs(hudTextScale-renderScale)>.02){hudTextCache.clear();hudPortrait=null;hudTextScale=renderScale}
  const key=size+'|'+s;if(hudTextCache.has(key))return hudTextCache.get(key)
  if(!hudMeasure)hudMeasure=document.createElement('canvas').getContext('2d')
  hudMeasure.font=size+'px Georgia';const width=hudMeasure.measureText(s).width,pad=10,w=Math.ceil(width)+pad*2,h=size*2+pad*2,base=size+pad
  const surf=newSurface(w,h,Math.min(2.4,renderScale));onSurface(surf,()=>{c.font=size+'px Georgia';c.textAlign='center';c.fillStyle='#ffdda9';c.shadowColor='#08030a';c.shadowBlur=5;c.fillText(s,w/2,base)})
  const result={surf,width,base};if(hudTextCache.size>100)hudTextCache.clear();hudTextCache.set(key,result);return result
}
function textAt(s,x,y,size=19){const v=textSurface(s,size);c.drawImage(v.surf.canvas,x-v.surf.w/2,y-v.base,v.surf.w,v.surf.h)}
function plaque(s,x,y){
  const w=textSurface(s,18).width+44;c.fillStyle='#200e1cef';c.strokeStyle='#bd8560';c.fillRect(x-w/2,y-22,w,36);c.strokeRect(x-w/2,y-22,w,36);textAt(s,x,y+2,18)
}
function portraitSurface(){
  if(!hudPortrait||Math.abs(hudPortrait.scale-renderScale)>.02){hudPortrait=newSurface(126,126,Math.min(2.4,renderScale));onSurface(hudPortrait,()=>{c.beginPath();c.arc(63,63,61,0,7);c.clip();c.drawImage(art.hud,18,16,169,169,0,0,126,126)})}return hudPortrait
}
function hud() {
  const portrait=portraitSurface();c.drawImage(portrait.canvas,13,12,126,126)
  textAt('♥ ♥ ♥', 194, 55, 30)
  c.fillStyle = '#351425'
  c.fillRect(141, 67, 113, 10)
  c.strokeStyle = '#d1996d'
  c.strokeRect(141, 67, 113, 10)
  c.fillStyle = '#e6ac66'
  c.fillRect(142, 68, (111 * (state.xp % 100)) / 100, 8)
  textAt(state.xp + ' XP', 196, 99, 16)
  let f = floor(),
    local = p.y - 1100 * f
  plaque(['III', 'II', 'I'][f] + '   ✦   ' + names[f], W / 2, 50)
  c.save()
  c.translate(W - 95, 92)
  c.fillStyle = '#26121fea'
  c.strokeStyle = '#b98160'
  c.lineWidth = 4
  c.beginPath()
  c.arc(0, 0, 71, 0, 7)
  c.fill()
  c.stroke()
  c.lineWidth = 1
  c.strokeRect(-56, -22, 112, 44)
  for (let o of objects)
    if (Math.floor(o.y / 1100) === f && labels[o.id]) {
      c.fillStyle = ['book', 'map'].includes(o.id) ? '#ffe58f' : '#a16459'
      c.fillRect((o.x - 900) / 16 - 4, ((o.y % 1100) - 720) / 13 - 4, 9, 7)
    }
  if (f > 0) textAt('↑', 18, -33)
  if (f < 2) textAt('↓', 18, 43)
  c.fillStyle = '#78ecd4'
  c.beginPath()
  c.arc((p.x - 900) / 16, (local - 720) / 13, 4, 0, 7)
  c.fill()
  c.restore()
  for (let j = 1; j <= 2; j++) {
    let y = j * 1100 + 455 - cam.y,
      x = stairs - cam.x
    if (x < 110 || x > W - 110) continue
    if (y > 80 && y < H - 35)
      plaque((padState.active?'↑  ':'W  ↑  ') + names[j - 1], x, x > W - 255 ? Math.max(y, 206) : y)
    if (y - 540 > 170 && (x < W - 255 || y - 540 > 200) && y - 540 < H - 32)
      plaque((padState.active?'↓  ':'S  ↓  ') + names[j], x, y - 540)
  }
  let o = near()
  if (o) plaque((padState.active?padLabels().a:'E')+'   ·   ' + labels[o.id], W / 2, H - 65)
  else if (local < 455 || local > 1015)
    plaque(padState.active?'↑     Лестница     ↓':'W  ↑     Лестница     ↓  S', W / 2, H - 65)
  textAt(padState.active?'Стик / крестовина   ·   '+padLabels().a+'   Действие':'WASD   Ходьба     ·     E   Действие', 166, H - 32, 17)
}
