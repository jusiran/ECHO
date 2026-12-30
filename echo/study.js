const examples = [
  {
    title: 'Бинарное отношение',
    content:
      'Бинарное отношение — это подмножество декартова произведения двух множеств.',
  },
  {
    title: 'Ранг матрицы',
    content:
      'Ранг матрицы равен максимальному числу её линейно независимых строк.',
  },
  { title: 'Лист дерева', content: 'Лист — это вершина без потомков.' },
]
const norm = (s) =>
  s
    .toLocaleLowerCase('ru')
    .replace(/ё/g, 'е')
    .replace(/[.,!?;:«»„“”"()…—–]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
const idOf = (o) => JSON.stringify([o.title, o.content])
let session = 0,
  recognizer = null
function stopVoice() {
  session++
  if (recognizer) {
    let r = recognizer
    recognizer = null
    try {
      r.abort()
    } catch {}
  }
  window.speechSynthesis?.cancel()
}
function entry(o, fn, tag = '') {
  let el = document.createElement(fn ? 'button' : 'div')
  el.className = 'entry'
  el.textContent = o.title + tag
  let detail = document.createElement('span')
  detail.textContent = o.content
  el.append(detail)
  main.append(el)
  if (fn) el.onclick = fn
}
function learned() {
  panel(
    'Изучено · ' + state.learned.length,
    '<p>' +
      state.xp +
      ' XP　 /　 ' +
      state.terms.length +
      ' определений в книге</p>',
  )
  if (!state.learned.length)
    main.append('На третьем этаже открой книгу и пройди проверку памяти.')
  state.terms
    .filter((o) => state.learned.includes(idOf(o)))
    .forEach((o) => entry(o))
}
function library(study) {
  panel(
    study ? 'Книга определений' : 'Учебные материалы',
    '<p>' +
      (study
        ? 'Выбери определение для занятия.'
        : 'Для занятий открой книгу в библиотеке на III этаже.') +
      '</p><div class="row"><input hidden type="file" id="file" accept=".json,.txt"></div><small>JSON · массив объектов с полями title и content<br>TXT · одна строка на термин, название | определение</small>',
  )
  let input = $('#file')
  btn('Добавить из файла', () => input.click(), $('.row'))
  btn(
    'Скачать пример',
    () => {
      let a = document.createElement('a')
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(examples, null, 2)], {
          type: 'application/json',
        }),
      )
      a.download = 'terms.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    },
    $('.row'),
  )
  input.onchange = async () => {
    let file = input.files[0]
    if (!file) return
    try {
      if (file.size > 500000) throw Error('Размер файла должен быть до 500 КБ')
      let raw = (await file.text()).trim()
      let list = /\.json$/i.test(file.name)
        ? JSON.parse(raw)
        : raw
            .split(/\r?\n/)
            .filter((s) => s.trim())
            .map((line) => {
              let [title, ...parts] = line.split('|')
              return { title, content: parts.join('|') }
            })
      if (!Array.isArray(list) || !list.length) throw Error()
      let unique = new Map(state.terms.map((o) => [idOf(o), o]))
      for (let item of list) {
        let o = {
          title: item.title.trim(),
          content: (item.content ?? item.definition).trim(),
        }
        if (
          !o.title ||
          !norm(o.content) ||
          o.title.length > 200 ||
          o.content.length > 4000
        )
          throw Error()
        unique.set(idOf(o), o)
      }
      let added = unique.size - state.terms.length
      if (JSON.stringify([...unique.values()]).length > 900000)
        throw Error('Недостаточно места в книге')
      state.terms = [...unique.values()]
      save()
      library(study)
      notice('Добавлено определений · ' + added)
    } catch (e) {
      input.value = ''
      notice(
        e.message.startsWith('Размер') || e.message.startsWith('Недостаточно')
          ? e.message
          : 'Проверь формат файла и непустые поля title и content.',
      )
    }
  }
  for (let o of state.terms) {
    let id = idOf(o)
    entry(
      o,
      study ? () => lesson(o) : null,
      state.learned.includes(id)
        ? '  ✓'
        : state.counts[id]
          ? '  ·  ' + state.counts[id] + '/5'
          : '',
    )
  }
}
function lesson(o, auto = true) {
  let id = idOf(o),
    n = state.counts[id] || 0,
    recall = n === 5
  panel(
    o.title,
    '<div class="sub">' +
      (recall
        ? 'ПРОВЕРКА ПАМЯТИ　 ·　 5 / 5'
        : 'ПОВТОРЕНИЕ　 ·　 ' +
          n +
          ' / 5　 ' +
          '◆ '.repeat(n) +
          '◇ '.repeat(5 - n)) +
      '</div>' +
      (recall
        ? '<p>Воспроизведи определение по памяти.</p>'
        : '<p id="quote"></p>') +
      '<p id="status" role="status"></p><textarea id="answer" rows="3" placeholder="Ответ голосом или с клавиатуры" spellcheck="false"></textarea><div class="row" id="controls"></div><div class="row" id="bottom"></div>',
  )
  if (!recall) $('#quote').textContent = o.content
  let status = $('#status'),
    answer = $('#answer'),
    row = $('#controls'),
    R = window.SpeechRecognition || window.webkitSpeechRecognition
  let active = false
  let mic = btn('Микрофон', () => (active ? finish() : listen()), row)
  mic.disabled = !R
  let check = btn('Проверить', submit, row)
  check.className = 'prime'
  if (!recall) btn('Прослушать', speak, row)
  btn('К списку', () => library(true), $('#bottom'))
  if (n)
    btn(
      'Повторить с начала',
      () => {
        state.counts[id] = 0
        lesson(o)
      },
      $('#bottom'),
    )
  function submit() {
    let val = norm(answer.value)
    if (active) {
      finish()
      return notice('Дождись завершения записи и проверь текст')
    }
    if (!val) return notice('Сначала дай ответ')
    stopVoice()
    if (val !== norm(o.content)) {
      if (!recall) state.counts[id] = Math.max(0, n - 1)
      lesson(o, false)
      let st = $('#status')
      st.textContent =
        (recall
          ? 'Не совпало. Попробуй ещё раз по памяти.'
          : 'Ошибка. Успешных повторений · ' +
            state.counts[id] +
            ' из 5. Повтори ещё раз.') +
        ' Твой ответ — ' +
        answer.value
      return
    }
    if (!recall) {
      state.counts[id] = n + 1
      return lesson(o)
    }
    let reward = !state.learned.includes(id)
    if (reward) {
      state.learned.push(id)
      state.xp += 25
    }
    panel(
      'Выучено',
      '<p>' +
        (reward ? '✦　+25 XP' : 'Повторение пройдено') +
        '　·　Всего ' +
        state.xp +
        ' XP</p>',
    )
    entry(o)
    btn('Вернуться к книге', () => library(true))
    if (reward) notice('Выучено　✦　+25 XP')
  }
  answer.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }
  answer.oninput = () => {
    if (
      recognizer ||
      window.speechSynthesis?.speaking ||
      window.speechSynthesis?.pending
    ) {
      stopVoice()
      reset()
      status.textContent = 'Ввод с клавиатуры'
    }
  }
  function reset() {
    active = false
    mic.textContent = 'Микрофон'
    check.disabled = false
  }
  function finish() {
    if (recognizer) {
      status.textContent = 'Распознаю…'
      recognizer.stop()
    }
  }
  function listen() {
    if (!R) {
      status.textContent = 'Распознавание недоступно. Введи ответ с клавиатуры.'
      return
    }
    stopVoice()
    let token = session
    try {
      let r = (recognizer = new R())
      r.lang = 'ru-RU'
      r.continuous = true
      r.interimResults = true
      active = true
      mic.textContent = 'Завершить запись'
      status.textContent = 'Слушаю… Закончи запись и проверь текст.'
      answer.value = ''
      r.onresult = (e) => {
        if (token !== session) return
        answer.value = Array.from(e.results, (v) => v[0].transcript)
          .join(' ')
          .trim()
      }
      r.onerror = (e) => {
        if (token !== session) return
        reset()
        recognizer = null
        status.textContent =
          ({
            'not-allowed': 'Нет разрешения на микрофон.',
            'audio-capture': 'Микрофон недоступен.',
            network: 'Сервис речи недоступен.',
            'no-speech': 'Речь не обнаружена.',
          }[e.error] || 'Не удалось распознать речь.') +
          ' Повтори запись или напечатай ответ.'
      }
      r.onend = () => {
        if (token === session && recognizer === r) {
          recognizer = null
          reset()
          status.textContent = answer.value
            ? 'Проверь распознанный текст и нажми «Проверить».'
            : 'Ответ не записан. Повтори или введи текст.'
        }
      }
      r.start()
    } catch {
      recognizer = null
      reset()
      status.textContent = 'Не удалось включить микрофон. Введи текст.'
    }
  }
  function speak() {
    stopVoice()
    reset()
    let token = session
    if (!window.speechSynthesis) {
      status.textContent = 'Синтез речи недоступен. Прочитай текст вслух.'
      return
    }
    let u = new SpeechSynthesisUtterance(o.content)
    u.lang = 'ru-RU'
    u.rate = state.rate
    status.textContent = 'Озвучиваю…'
    u.onend = () => {
      if (token === session) listen()
    }
    u.onerror = () => {
      if (token === session)
        status.textContent =
          'Озвучка недоступна. Прочитай текст и включи микрофон.'
    }
    speechSynthesis.speak(u)
  }
  status.textContent = R
    ? 'Включи микрофон или напечатай ответ.'
    : 'Распознавание недоступно. Введи ответ с клавиатуры.'
  if (auto && state.voice) {
    if (recall) listen()
    else speak()
  }
}
