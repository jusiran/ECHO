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
    .replace(/\s+-\s+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
const idOf = (o) => JSON.stringify([o.title, o.content])
let session = 0,
  recognizer = null
function stopVoice() {
  session++
  musicSetVoicePreview(false)
  cancelExtraVoice()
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
    'KeyI',
  )
  if (!state.learned.length)
    main.append('На третьем этаже открой книгу и пройди проверку памяти.')
  state.terms
    .filter((o) => state.learned.includes(idOf(o)))
    .forEach((o) => entry(o))
}
function library(study, toggleKey) {
  panel(
    study ? 'Книга определений' : 'Учебные материалы',
    '<p>' +
      (study
        ? 'Выбери определение для занятия.'
        : 'Для занятий открой книгу в библиотеке на III этаже.') +
      '</p><div class="row"><input hidden type="file" id="file" accept=".json,.txt,.docx,.doc"></div><small>JSON · массив объектов с полями title и content<br>TXT · одна строка на термин, название | определение<br>Word (DOCX, DOC) · таблицы «термин / определение» или текст; перед импортом можно проверить и исправить пары.</small>',
    toggleKey,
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
      const ext = file.name.split('.').pop().toLowerCase()
      const limit = ['docx','doc'].includes(ext) ? 20000000 : 500000
      if (file.size > limit) throw Error('Размер файла должен быть до ' + (limit > 500000 ? '20 МБ' : '500 КБ'))
      if (['docx','doc'].includes(ext)) {
        notice('Читаю документ…')
        const source = await importWord(file, ext)
        if (!input.isConnected) return
        return previewWord(source, study)
      }
      if (!['json','txt'].includes(ext)) throw Error('Неподдерживаемый тип файла.')
      const raw = (await file.text()).trim()
      if (!input.isConnected) return
      const list = ext === 'json' ? JSON.parse(raw) : parseTermLines(raw)
      addTerms(list, study)
    } catch (e) {
      input.value = ''
      if (input.isConnected) notice(e.message || 'Проверь формат файла и непустые поля title и content.')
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
      '<p id="status" role="status"></p><textarea id="answer" rows="3" placeholder="Ответ голосом или с клавиатуры" spellcheck="false"></textarea><div class="row" id="controls"></div><div id="voiceReview" aria-live="polite" hidden></div><div class="row" id="bottom"></div>',    undefined,
    true,
  )
  if (!recall) $('#quote').textContent = o.content
  let status = $('#status'),
    answer = $('#answer'),
    row = $('#controls'),
    R = window.SpeechRecognition || window.webkitSpeechRecognition
  let active = false, finishLocal = null, voiceAttempt=null, recordedBlob=null, settled=false
  const reviewBox=$('#voiceReview')
  function clearReview(){reviewBox.hidden=true;reviewBox.replaceChildren()}
  function receivedVoice(text,complete=true){
    clearReview()
    voiceAttempt={raw:String(text||''),edited:false,complete,failed:false}
    answer.value=voiceAttempt.raw
    status.textContent=voiceAttempt.raw?'Проверь распознанный текст и нажми «Проверить». Ошибка распознавания не уменьшит прогресс.':'Ответ не записан. Повтори или введи текст.'
  }
  function forgetVoice(){voiceAttempt=null;recordedBlob=null;clearReview()}
  function invalidateVoice(){if(voiceAttempt){voiceAttempt.complete=false;voiceAttempt.failed=true}clearReview()}
  function validFinishedSpeech(){
    if(!voiceAttempt?.complete||voiceAttempt.failed||!voiceAttempt.raw.trim())return false
    const raw=voiceAttempt.raw.trim()
    // Do not allow noise markers, punctuation-only, failed or corrupted output.
    if (/^(?:\[[^\]]*\]|\([^)]*\)|\{[^}]*\}|\*[^*]*\*)\s*$/u.test(raw))return false
    if (/^(?:речь не обнаружена|неразборчиво|не слышно|без речи|шум|тишина|пауза|inaudible|unintelligible|no speech)$/iu.test(raw))return false
    if(/^[-+−]?\d+(?:[.,]\d+)?$/u.test(raw))return true
    try{return !!validateWebTranscript(raw)}catch{return false}
  }
  function canSelfConfirm(){return !settled&&!active&&!!norm(answer.value)&&validFinishedSpeech()}
  function replayRecording(){
    if(!recordedBlob)return
    stopVoice();let url=null,audio=null
    const cleanup=()=>{if(audio){audio.onended=audio.onerror=null;audio.pause();audio.removeAttribute('src')}if(url){URL.revokeObjectURL(url);url=null}}
    try{url=URL.createObjectURL(recordedBlob);audio=new Audio(url);voiceCleanup=cleanup
      audio.onended=()=>cancelExtraVoice();audio.onerror=()=>{cancelExtraVoice();notice('Не удалось воспроизвести запись.')}
      Promise.resolve(audio.play()).catch(()=>{cancelExtraVoice();notice('Не удалось воспроизвести запись.')})
    }catch{cleanup()}
  }
  function showVoiceReview(){
    clearReview();reviewBox.hidden=false
    const original=voiceAttempt.raw
    const heading=document.createElement('p');heading.className='sub';heading.textContent='Распознанная речь (исходный текст):';reviewBox.append(heading)
    const raw=document.createElement('p');raw.className='voice-raw';raw.textContent=original||'Запись пуста.';reviewBox.append(raw)
    const proposal=validFinishedSpeech()&&!recall&&!voiceAttempt.edited&&voiceExact(original,answer.value)?voiceReview(o.content,original):{kind:'ambiguous'}
    if(proposal.kind==='review'){
      const explanation=document.createElement('p');explanation.textContent='Возможно, распознавание исказило отдельные слова. Проверь каждую замену по своей записи.';reviewBox.append(explanation)
      const list=document.createElement('ul');list.className='voice-corrections'
      for(const change of proposal.changes){
        const li=document.createElement('li'),heard=document.createElement('mark'),wanted=document.createElement('strong')
        heard.textContent=change.heard;wanted.textContent=change.expected
        li.append(heard,document.createTextNode(' → '),wanted);list.append(li)
      }
      reviewBox.append(list)
      status.textContent='Похоже на ошибку распознавания. Прогресс не уменьшен.'
    }else{
      status.textContent=recall?'Распознанный ответ не подтверждён. Проверь запись по памяти; можно повторить без штрафа.':'Распознанный ответ не подтверждён. Возможно, ошибка распознавания или пропуск; прогресс не уменьшен.'
    }
    const actions=document.createElement('div');actions.className='row';reviewBox.append(actions)
    if(recordedBlob)btn('Прослушать мою запись',replayRecording,actions)
    if(canSelfConfirm()){
      const confirm=btn('Ошибка распознавания · мой ответ верный',()=>{
        // Explicit player attestation; do not fabricate/replace a transcript.
        if(voiceAttempt?.raw===original&&canSelfConfirm())completeCorrect('self')
      },actions)
      confirm.className='prime'
    }else{
      const noSpeech=document.createElement('p');noSpeech.className='sub';noSpeech.textContent='Нужна завершённая непустая запись речи, чтобы подтвердить ответ.';reviewBox.append(noSpeech)
    }
    btn('Ошибка распознавания · повторить без штрафа',()=>{if(settled)return;settled=true;stopVoice();lesson(o,false)},actions)
    if(!recall)btn('Это моя ошибка',()=>{stopVoice();completeWrong()},actions)
  }
  let mic = btn('Микрофон', () => (active ? finish() : listen()), row)
  mic.disabled = !R && !voiceIsNeural()
  let cancelWeb = btn('Отменить', () => {stopVoice();invalidateVoice();reset();status.textContent='Отменено. Можно начать снова.'}, row)
  cancelWeb.hidden=true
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
  function completeWrong(){
    if(settled)return;settled=true
    const text=answer.value
    if(!recall)state.counts[id]=Math.max(0,n-1)
    lesson(o,false)
    $('#status').textContent=(recall?'Не совпало. Попробуй ещё раз по памяти.':'Ошибка. Успешных повторений · '+state.counts[id]+' из 5. Повтори ещё раз.')+' Твой ответ — '+text
  }
  function submit() {
    if(settled)return
    let val=norm(answer.value)
    if(active){finish();return notice('Дождись завершения записи и проверь текст')}
    if(!val){if(voiceAttempt){showVoiceReview();return}return notice('Сначала дай ответ')}
    stopVoice()
    const matches=voiceAttempt?voiceExact(o.content,answer.value):val===norm(o.content)
    if(!matches||(voiceAttempt&&!voiceAttempt.edited&&!validFinishedSpeech())){
      if(voiceAttempt){showVoiceReview();return}
      return completeWrong()
    }
    completeCorrect(voiceAttempt&&!voiceAttempt.edited?'voice':'text')
  }
  function completeCorrect(source='text'){
    if(settled)return
    settled=true;stopVoice()
    const self=source==='self'
    if(!recall){
      state.counts[id]=n+1;lesson(o)
      notice(self?'Повторение засчитано по твоему подтверждению.':'Повторение засчитано: текст совпал.')
      return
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
        ' XP</p><p class="sub">'+(self?'Ответ засчитан по твоему подтверждению, не по распознанному тексту.':'Текст ответа совпал.')+'</p>',
    )
    if(!self)entry(o)
    btn('Вернуться к книге', () => library(true))
    if (reward) notice(self?'Засчитано по твоему подтверждению　✦　+25 XP':'Выучено　✦　+25 XP')
  }
  answer.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }
  answer.oninput = () => {
    clearReview()
    if(voiceAttempt&&!voiceAttempt.raw.trim())voiceAttempt=null
    if(voiceAttempt){voiceAttempt.edited=true;status.textContent='Правка распознанного текста; проверка слов остаётся точной.'}
    if (
      active || voiceCleanup || recognizer ||
      window.speechSynthesis?.speaking ||
      window.speechSynthesis?.pending
    ) {
      if(active)invalidateVoice()
      stopVoice()
      reset()
      status.textContent = voiceAttempt?'Правка распознанного текста':'Ввод с клавиатуры'
    }
  }
  function reset() {
    active = false
    finishLocal = null
    mic.disabled = !R && !voiceIsNeural()
    mic.textContent = 'Микрофон'
    check.disabled = false
    cancelWeb.hidden = true
  }
  function finish() {
    if (finishLocal) {
      finishLocal()
      return
    }
    if (recognizer) {
      status.textContent = 'Распознаю…'
      recognizer.stop()
    }
  }
  function listen() {
    if(settled)return
    if (!ensureMicConsent(()=>{if(answer.isConnected)listen()})) {
      status.textContent = 'Микрофон не включён. Можно напечатать ответ.'
      return
    }
    if (voiceIsNeural()) {
      stopVoice();invalidateVoice();reset();
      if(voiceIsWeb()){mic.disabled=true;check.disabled=true;cancelWeb.hidden=false;active=true;status.textContent='Проверяю готовность Whisper…'}
      const listenNetwork=voiceIsWeb()?webVoiceListen:neuralListen
      listenNetwork({
        onactive: f => {forgetVoice();mic.disabled=false;active=true;finishLocal=f;mic.textContent='Завершить запись';status.textContent='Слушаю… Закончи запись (не более двух минут) и проверь текст.';answer.value=''},
        onprocessing: () => {mic.disabled=true;check.disabled=true;cancelWeb.hidden=!voiceIsWeb();status.textContent='Whisper распознаёт запись…'},
        onready: msg=>{reset();status.textContent=msg},
        onprogress: msg=>{status.textContent=msg},
        onrecorded: blob=>{recordedBlob=blob},
        onresult: text => {reset();receivedVoice(text)},
        onerror: msg => {invalidateVoice();reset();status.textContent=msg+' Повтори или введи текст.'},
      }); return
    }
    if (!R) {
      status.textContent = 'Распознавание недоступно. Введи ответ с клавиатуры.'
      return
    }
    stopVoice()
    let token = session
    try {
      let r = (recognizer = new R()),finalSpeech=''
      r.lang = 'ru-RU'
      r.continuous = true
      r.interimResults = true
      r.maxAlternatives = 1
      active = true
      mic.textContent = 'Завершить запись'
      status.textContent = 'Слушаю… Закончи запись и проверь текст.'
      forgetVoice();answer.value = ''
      r.onresult = (e) => {
        if (token !== session) return
        const parts=Array.from(e.results)
        finalSpeech=parts.filter(v=>v.isFinal!==false).map(v=>v[0].transcript).join(' ').trim()
        receivedVoice(parts.map(v=>v[0].transcript).join(' ').trim(),false);status.textContent='Слушаю… Закончи запись и проверь текст.'
      }
      r.onerror = (e) => {
        if (token !== session) return
        invalidateVoice();reset()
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
          if(finalSpeech)receivedVoice(finalSpeech);else{receivedVoice(answer.value,false);invalidateVoice();status.textContent='Запись не завершена. Повтори или введи текст.'}
        }
      }
      r.start()
    } catch {
      recognizer = null
      invalidateVoice();reset()
      status.textContent = 'Не удалось включить микрофон. Введи текст.'
    }
  }
  function speak() {
    stopVoice()
    reset()
    let token = session
    if (voiceIsWeb()) {
      status.textContent='Piper готовит озвучку…';cancelWeb.hidden=false
      webVoiceSpeak(o.content,()=>{reset();status.textContent='Теперь нажми «Микрофон», произнеси определение и заверши запись.'},msg=>{reset();status.textContent=msg+' Прочитай текст и включи микрофон.'},msg=>{status.textContent=msg})
      return
    }
    if (voiceIsLocal()) {
      status.textContent='Piper озвучивает определение…'
      neuralSpeak(o.content,listen,msg=>{status.textContent=msg+' Прочитай текст и включи микрофон.'})
      return
    }
    if (!window.speechSynthesis) {
      status.textContent = 'Синтез речи недоступен. Прочитай текст вслух.'
      return
    }
    let u = new SpeechSynthesisUtterance(o.content)
    u.lang = 'ru-RU'
    const voice = selectBrowserVoice()
    if (voice) u.voice = voice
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
  status.textContent = (R || voiceIsNeural())
    ? 'Включи микрофон или напечатай ответ.'
    : 'Распознавание недоступно. Введи ответ с клавиатуры.'
  if (auto && state.voice) {
    if (voiceIsWeb()){
      if(!recall&&webVoiceTTSActivated)speak();else status.textContent=recall?'Нажми «Микрофон» и произнеси определение.':'«Прослушать» запустит Piper; «Микрофон» — Whisper. При первом запуске модели скачаются.'
      // No automatic microphone or first model download. A prepared voice may auto-read.
    }else if (recall) listen()
    else speak()
  }
}
