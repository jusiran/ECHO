const names = ['Библиотека', 'Залы развития', 'Центральный зал'],
  stairs = 1190
const floor = () => clamp(Math.floor((p.y - 195) / 1100), 0, 2)
const labels = {
  map: 'Карта хаба',
  bar: 'Последний привал',
  sofa: 'Отдохнуть',
  book: 'Книга определений',
  board: 'Учебный зал',
  bench: 'Мастерская',
  globe: 'Зал развития',
  shelf: 'Книжный шкаф',
}
function init() {
  function place(level, id, x, y, w, d, h = 0) {
    objects.push({ id, x, y: y + level * 1100, w, d, h, npc: !!h })
  }
  place(2, 'map', 875, 690, 316, 82)
  place(2, 'navigator', 702, 603, 54, 23, 214)
  place(2, 'bar', 315, 559, 400, 80)
  place(2, 'sofa', 1510, 623, 348, 63)
  place(1, 'board', 360, 518, 370, 44)
  place(1, 'globe', 854, 666, 179, 50)
  place(1, 'bench', 1500, 575, 375, 70)
  place(0, 'book', 878, 686, 331, 75)
  place(0, 'archivist', 635, 593, 52, 22, 242)
  for (let x of [260, 620, 985, 1360, 1660]) place(0, 'shelf', x, 431, 343, 39)
  for (let j = 0; j < 3; j++) {
    for (let x of [87, 1715]) place(j, 'plant', x, 714, 190, 43)
    for (let x of [325, 1550]) place(j, 'plant', x, 1040, 218, 49)
  }
  snap()
}
function snap() {
  cam.x = clamp(p.x - W / 2, 0, 1800 - W)
  cam.y = clamp(p.y - H * 0.7, 0, 3300 - H)
}
function valid(x, y) {
  if (x < 85 || x > 1715 || y < 455 || y > 3215) return false
  let v = y % 1100
  if (v < 455 || v > 1015) return Math.abs(x - stairs) < 96
  return !objects.some(
    (o) =>
      ((x - o.x) / (o.w * 0.46 + 18)) ** 2 +
        ((y - o.y + o.d * 0.62) / o.d) ** 2 <
      1,
  )
}
function near() {
  return objects
    .filter(
      (o) =>
        labels[o.id] &&
        Math.hypot(
          (p.x - o.x) / (o.w * 0.5 + 80),
          (p.y - o.y + 20) / (o.d + 100),
        ) < 1,
    )
    .sort(
      (a, b) =>
        Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y),
    )[0]
}
function prop(o) {
  let img = art[o.id],
    h = (o.w * img.height) / img.width
  shadow(o.x, o.y - 14, o.w * 0.53, o.d * 0.65)
  if (o.id === 'map' || o.id === 'book')
    glow(o.x, o.y - h * 0.7, 255, 0.34 + 0.04 * Math.sin(t * 4))
  c.drawImage(img, o.x - o.w / 2, o.y - h, o.w, h)
  if (o.id === 'map' || o.id === 'book')
    glow(o.x, o.y - h * 0.8, 70, 0.34 + 0.09 * Math.sin(t * 5))
}
function ladder(y) {
  c.save()
  c.translate(stairs, y)
  c.fillStyle = '#160b15'
  c.fillRect(-142, 0, 284, 540)
  for (let i = 0; i < 27; i++) {
    let g = c.createLinearGradient(-116, 0, 116, 0)
    ;['#37202b', '#98605a', '#b37b64', '#77434a', '#39212e'].forEach((v, j) =>
      g.addColorStop(j / 4, v),
    )
    c.fillStyle = g
    c.fillRect(-116, i * 20, 232, 12)
    c.fillStyle = '#432432'
    c.fillRect(-116, i * 20 + 12, 232, 6)
    c.fillStyle = '#df9d7477'
    c.fillRect(-116, i * 20, 232, 2)
  }
  for (let x of [-129, 129]) {
    c.fillStyle = '#653337'
    c.fillRect(x - 9, 0, 18, 540)
    c.fillStyle = '#bf8055'
    c.fillRect(x - 6, 0, 3, 540)
    for (let j = 0; j <= 540; j += 135) {
      c.fillStyle = '#24111c'
      c.fillRect(x - 16, j - 22, 32, 31)
      c.fillStyle = '#9e5842'
      c.fillRect(x - 12, j - 18, 24, 16)
      glow(x, j - 20, 78, 0.55)
      c.fillStyle = '#ffdc90'
      c.beginPath()
      c.ellipse(x, j - 24, 5, 10, 0, 0, 7)
      c.fill()
    }
  }
  c.restore()
}
function ground() {
  c.fillStyle = '#130b14'
  c.fillRect(0, 0, 1800, 3300)
  for (let j = 0; j < 3; j++) {
    let y = j * 1100
    if (y > cam.y + H || y + 1100 < cam.y) continue
    let shift = (cam.x + W / 2 - 900) * 0.05
    c.drawImage(art.hall, 0, 395, 1536, 629, 0, y + 422, 1800, 678)
    c.drawImage(art.hall, 0, 0, 1536, 396, -45 + shift, y, 1890, 425)
    for (let x of [125, 490, 700, 1100, 1320, 1680])
      glow(x + shift, y + 289, 125, 0.22 + 0.04 * Math.sin(t * 5 + x))
    c.fillStyle = ['#33174733', '#61201a17', '#0000'][j]
    c.fillRect(0, y, 1800, 1100)
    if (j !== 1) {
      c.save()
      c.translate(875, y + 632)
      c.scale(1, 0.52)
      c.fillStyle = '#501529cd'
      c.strokeStyle = '#27111b'
      c.lineWidth = 7
      c.beginPath()
      c.ellipse(0, 0, 278, 241, 0, 0, 7)
      c.fill()
      c.stroke()
      c.strokeStyle = '#be7452'
      c.lineWidth = 3
      for (let r of [268, 256, 216]) {
        c.beginPath()
        c.ellipse(0, 0, r, r * 0.86, 0, 0, 7)
        c.stroke()
      }
      for (let i = 0; i < 32; i++) {
        c.rotate(Math.PI / 16)
        c.fillStyle = '#c08762'
        c.fillRect(230, 0, 12, 4)
      }
      c.restore()
    }
  }
  for (let y of [1015, 2115]) if (cam.y + H > y && cam.y < y + 540) ladder(y)
}
function foreground() {
  for (let j = 0; j < 3; j++) {
    let y = j * 1100 + 1080
    if (y < cam.y || y > cam.y + H + 200) continue
    for (let x of [60, 610, 1690]) {
      c.drawImage(
        art.plant,
        x - 132 - (cam.x + W / 2 - 900) * 0.09,
        y - 129,
        260,
        280,
      )
    }
  }
  c.save()
  c.translate(cam.x, cam.y)
  let g = c.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, W * 0.65)
  g.addColorStop(0, '#10051800')
  g.addColorStop(1, '#0e0613ca')
  c.fillStyle = g
  c.fillRect(0, 0, W, H)
  for (let i = 0; i < 52; i++) {
    c.fillStyle = 'rgba(255,215,136,' + (0.34 + 0.3 * Math.sin(i + t)) + ')'
    c.beginPath()
    c.arc(
      (((i * 197 + Math.sin(t * 0.6 + i) * 22 - cam.x * 0.4) % W) + W) % W,
      (((i * 53 - t * 10 - cam.y * 0.45) % H) + H) % H,
      1.3,
      0,
      7,
    )
    c.fill()
  }
  c.restore()
}
