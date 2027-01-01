/* Conversations in the House of Wanderers. The map and book remain direct
   interactions; dialogue is a separate, optional path through each NPC. */
const npcDialogues={
 navigator:{
  name:'Навигатор',mark:'✧',role:'Картограф Дома странников',
  nodes:{
   start:{text:'Не наступай на карту. Да, я вижу, куда ты смотришь. Если собираешься в путь, лучше сначала обсудим, куда именно.',choices:[
    ['Куда можно отправиться?','route'],['Что это за мир?','world'],['Ты всегда так серьёзна?','personal'],['Не буду мешать.','bye']]},
   again:{text:'Вернулась. Хорошо. Я уже начала подозревать, что у моей карты есть неприятная особенность: она показывает дорогу только в одну сторону.',choices:[
    ['Покажи маршруты.','route'],['Расскажи о Доме.','world'],['Как поживает твой компас?','personal'],['Пока, Навигатор.','bye']]},
   route:{text:'Пепельный архив и Собор резонанса. Два маршрута, два очень разных способа испортить себе день. В архиве пригодится реакция, в соборе — ещё и память.',choices:[
    ['Разверни карту, я готова.','@map'],['А какой маршрут безопаснее?','danger'],['Поговорим о другом.','start']]},
   danger:{text:'Если бы один из них был безопасным, я бы назвала его прогулкой, а не экспедицией. Но ты всегда можешь вернуться. Не путай храбрость с отсутствием плана.',choices:[
    ['Поняла. Показывай карту.','@map'],['Я предпочитаю импровизировать.','improvise'],['Сменим тему.','start']]},
   improvise:{text:'Прекрасно. Тогда хотя бы запоминай, где выход. На случай, если импровизация не оценит твоего энтузиазма.',choices:[['Обещаю.','start'],['Ладно, пора в путь.','@map']]},
   world:{text:'Дом стоит между маршрутами. Здесь сходятся пути, которые не должны пересекаться. Я отмечаю то, что могу измерить. Остальное пока оставляю карандашом.',choices:[
    ['А разве нельзя просто уйти отсюда?','leave'],['Что там наверху?','library'],['У тебя ещё есть время?','start']]},
   leave:{text:'Можно. Вопрос, куда ты попадёшь и сумеешь ли вернуться. Мне не нравится ставить на карту чужую жизнь. Особенно когда эта жизнь забывает, в какую сторону шла.',choices:[['Спасибо, что предупредила.','start'],['Я всё равно попробую.','reckless']]},
   reckless:{text:'Не сомневалась. Я приготовлю чистый лист для отметки о возвращении. Постарайся дать мне повод его использовать.',choices:[['До встречи.','bye'],['Сначала взгляну на карту.','@map']]},
   library:{text:'Архивариус. Если услышишь сверху тяжёлый вздох, не волнуйся: это не новая аномалия. Скорее всего, кто-то поставил книгу не на ту полку.',choices:[['Он всегда такой?','archivist'],['Зайду к нему.','bye'],['Другая тема.','start']]},
   archivist:{text:'Он знает больше, чем готов признать. И признаёт ошибки реже, чем компас указывает на юг. Не рассказывай ему, что я это сказала.',choices:[['Твой секрет в безопасности.','start'],['Это звучит как вызов.','start']]},
   personal:{text:'Я серьёзна ровно настолько, насколько приходится человеку, чьи ошибки превращаются в чужие пропажи. Впрочем, чай и хороший компас иногда помогают.',choices:[
    ['Ты сама чертишь все карты?','maps'],['Могу принести чай.','tea'],['Не буду отвлекать.','start']]},
   maps:{text:'Да. Каждый маршрут проверяю сама, а потом ещё раз. Красивые линии на бумаге ничего не стоят, если за ними обрыв. В этом смысле я немного занудна.',choices:[['Зато тебе можно доверять.','trust'],['Немного?','tease']]},
   trust:{text:'Хм. Довольно смелое заявление. Но спасибо. Я постараюсь, чтобы ты не пожалела о нём.',choices:[['Вернёмся к делу.','start'],['До встречи.','bye']]},
   tease:{text:'Очень смешно. Запишу тебя в легенду карты как крайне самоуверенный ориентир.',choices:[['Ладно, ладно.','start'],['До встречи.','bye']]},
   tea:{text:'Без сахара, если не сложно. И не рядом с чернилами. Последний человек, перепутавший кружку с чернильницей, больше не допускается к картам.',choices:[['Договорились.','start'],['Я лучше пойду.','bye']]},
   bye:{text:'Счастливого пути, Странница. И возвращайся. У меня ещё слишком много незаконченных карт.',choices:[['Увидимся.','@close']]}
  }
 },
 archivist:{
  name:'Архивариус',mark:'✦',role:'Хранитель библиотеки',
  nodes:{
   start:{text:'Если пришла за знаниями, ты нашла правильную дверь. Если за развлечением — нижний этаж. И, будь любезна, не опирайся на книги.',choices:[
    ['Как пользоваться книгой?','study'],['Зачем здесь столько книг?','books'],['Вы всегда так встречаете гостей?','personal'],['Не буду отвлекать.','bye']]},
   again:{text:'Ах, Странница. Вижу, ты снова здесь. Будем считать это признаком тяги к знаниям, а не отсутствия более интересных занятий.',choices:[
    ['Поговорим об учёбе.','study'],['Расскажите о библиотеке.','books'],['Как ваше настроение?','personal'],['До свидания.','bye']]},
   study:{text:'Сначала выбираешь определение. Повторяешь его пять раз, затем воспроизводишь без подсказки. И нет, прочитать глазами — не то же самое, что запомнить.',choices:[
    ['Откройте книгу, я готова.','@book'],['А если я ошибусь?','mistakes'],['Пять раз? Это жестоко.','discipline'],['Спрошу о другом.','start']]},
   mistakes:{text:'Ошибка — не преступление. Нежелание её разобрать — вот что меня раздражает. Если же тебя подвело распознавание речи, отметь это. Я предпочитаю проверять знания, а не терпение.',choices:[['Начнём занятие.','@book'],['Спасибо за совет.','start']]},
   discipline:{text:'Жестоко — это с уверенностью произнести чепуху перед человеком, который знает предмет. Пять повторений кажутся мне весьма милосердным предложением.',choices:[['Убедили. Давайте книгу.','@book'],['Вы невыносимы.','witty']]},
   witty:{text:'Зато точен. Ты ещё поблагодаришь меня за это. Не сегодня, разумеется, я не настолько оптимистичен.',choices:[['Ладно, начнём.','@book'],['Поговорим о другом.','start']]},
   books:{text:'Потому что память, в отличие от бумаги, ненадёжна. Каждая запись здесь — попытка не потерять то, что уже однажды было понято. Иногда попытка удачная.',choices:[
    ['А что вы собираете?','collection'],['У вас есть любимая книга?','favorite'],['Понятно. Другая тема.','start']]},
   collection:{text:'Определения, теории, заметки тех, кто возвращался из экспедиций. Избавляюсь от повторов и откровенной бессмыслицы. Последней, как выяснилось, всегда больше.',choices:[['Наверное, это непростая работа.','respect'],['Я могу добавить свои материалы?','import']]},
   import:{text:'Разумное предложение. В книге есть импорт документов. Только проверь, что у термина есть определение, а не два абзаца рассуждений ни о чём.',choices:[['Откройте книгу.','@book'],['Попозже.','start']]},
   favorite:{text:'Та, которую возвращают вовремя, в том же состоянии и на правильную полку. К сожалению, экземпляров такого издания крайне мало.',choices:[['Кажется, вы шутите.','humor'],['Я постараюсь.','start']]},
   humor:{text:'Шутка предполагает, что сказанное не вполне серьёзно. В данном случае я был абсолютно серьёзен. Хотя твоя реакция меня позабавила.',choices:[['Буду осторожнее с книгами.','start'],['До встречи.','bye']]},
   personal:{text:'Моё настроение вполне удовлетворительно, пока никто не лезет в систематику каталога. А твоё любопытство, кажется, не знает границ.',choices:[
    ['Вы могли бы быть чуточку добрее.','kindness'],['Ваша работа вам нравится?','respect'],['Навигатор о вас рассказывала.','navigator'],['Сменим тему.','start']]},
   kindness:{text:'Мог бы. Но тогда тебе пришлось бы самостоятельно отличать вежливость от одобрения. Не вижу смысла усложнять обучение.',choices:[['По крайней мере, честно.','start'],['Оставлю вас в покое.','bye']]},
   respect:{text:'Порядок в этом месте дорого стоит. Когда человек возвращается и помнит то, что ещё вчера не мог объяснить, работа, пожалуй, не лишена смысла.',choices:[['Я постараюсь не разочаровать вас.','promise'],['Тогда мне пора учиться.','@book']]},
   promise:{text:'Не меня, Странница. Себя. Остальное — мелочи. А теперь возьми книгу, если действительно намерена трудиться.',choices:[['Давайте.','@book'],['Чуть позже.','start']]},
   navigator:{text:'У неё удивительный талант рисовать границы там, где их не существует. И, признаю, ещё более удивительный талант находить обратную дорогу. Передай ей, что я жду карту западного крыла.',choices:[['Обязательно передам.','start'],['Скажу, что вы соскучились.','sassy']]},
   sassy:{text:'Даже не вздумай. Я сказал «карту». Это существительное с вполне конкретным значением. Уверен, ты способна его запомнить.',choices:[['Как скажете.','start'],['Ха, до встречи.','bye']]},
   bye:{text:'Дверь там же, где была при входе. И всё же возвращайся. Книги не любят, когда их забывают.',choices:[['До свидания.','@close']]}
  }
 }
}
const dialogueVisits={navigator:0,archivist:0}
let dialogue=null,dialogueTimer=null
function dialogueReset(){
 clearTimeout(dialogueTimer);dialogueTimer=null;effectsSpeechStop();dialogue=null
 veil.classList.remove('dialogue-mode')
 veil.removeAttribute('role');veil.removeAttribute('aria-modal');veil.removeAttribute('aria-label')
}
function dialogueStart(id){
 if(!npcDialogues[id])return
 panel(npcDialogues[id].name,'','KeyE')
 veil.classList.add('dialogue-mode')
 veil.setAttribute('role','dialog');veil.setAttribute('aria-modal','true');veil.setAttribute('aria-label','Разговор: '+npcDialogues[id].name)
 dialogue={id,node:null,typing:false,finish:null,mouthUntil:0,mouthFrom:0,mouthShape:'open',nextVoice:0,syllables:0}
 const npc=objects.find(o=>o.id===id)
 if(npc&&Math.abs(npc.x-p.x)>12)p.face=npc.x>p.x?1:-1
 moving=false;stride=0;effectsUnlock();effectsSync()
 dialogueShow(dialogueVisits[id]++?'again':'start')
}
function dialogueGo(target){
 if(!dialogue)return
 if(target==='@close')return closePanel()
 if(target==='@map')return actionMap()
 if(target==='@book')return library(true,'KeyE')
 dialogueShow(target)
}
function dialogueShow(nodeId){
 clearTimeout(dialogueTimer);dialogueTimer=null;effectsSpeechStop()
 const ctx=dialogue, npc=npcDialogues[ctx.id], node=npc.nodes[nodeId]
 if(!node)return closePanel()
 ctx.node=nodeId;ctx.mouthUntil=0;ctx.nextVoice=0;ctx.syllables=0
 const line=document.createElement('section')
 line.className='dialogue-line'
 line.dataset.npc=ctx.id
 line.dataset.node=nodeId
 line.innerHTML='<header class="dialogue-name"><span class="dialogue-marker" aria-hidden="true"></span><h2></h2></header><div class="dialogue-paper"><div class="dialogue-text"><p class="dialogue-measure" aria-hidden="true"></p><p class="dialogue-visible" aria-hidden="true"></p><p class="dialogue-accessible" role="status" aria-live="polite"></p></div><div class="dialogue-footer"><span class="dialogue-role"></span><button type="button" class="dialogue-skip" aria-label="Показать реплику целиком">показать целиком　▾</button></div></div><div class="dialogue-answers" aria-label="Варианты ответа"></div><div class="dialogue-hint">1–4 · выбор ответа　/　Пробел · показать текст　/　E или Esc · выйти</div>'
 line.querySelector('h2').textContent=npc.name
 line.querySelector('.dialogue-marker').textContent=npc.mark
 line.querySelector('.dialogue-role').textContent=npc.role
 const measure=line.querySelector('.dialogue-measure'), visible=line.querySelector('.dialogue-visible'), accessible=line.querySelector('.dialogue-accessible'), answers=line.querySelector('.dialogue-answers'),skip=line.querySelector('.dialogue-skip')
 measure.textContent=node.text
 main.replaceChildren(line)
 ctx.typing=true
 const letters=Array.from(node.text)
 let i=0
 // Same-sized invisible text reserves each line so the paper never jumps.
 // Screen readers receive the complete sentence once, not every character.
 const finish=()=>{
  if(dialogue!==ctx||ctx.node!==nodeId||!line.isConnected||!ctx.typing)return
  clearTimeout(dialogueTimer);dialogueTimer=null;ctx.typing=false;ctx.mouthUntil=0;effectsSpeechStop()
  visible.textContent=node.text;accessible.textContent=node.text
  skip.hidden=true
  answers.classList.add('revealed')
  for(const button of answers.children)button.disabled=false
  // Restore focus after the reveal, including when a controller skipped text.
  if(padState.active)padUIFocus(answers.firstElementChild,{scroll:false})
  else if(document.activeElement===skip)answers.firstElementChild?.focus({preventScroll:true})
 }
  node.choices.forEach(([label,target],index)=>{
   const b=document.createElement('button');b.type='button';b.className='dialogue-choice';b.dataset.choice=String(index+1);b.style.setProperty('--order',index)
   const number=document.createElement('span');number.className='dialogue-number';number.textContent=String(index+1).padStart(2,'0');number.setAttribute('aria-hidden','true')
   const text=document.createElement('span');text.textContent=label;b.append(number,text)
   b.disabled=true;b.onclick=()=>dialogueGo(target);answers.append(b)
  })
 ctx.finish=finish;skip.onclick=finish
 line.querySelector('.dialogue-text').onclick=finish
 const tick=()=>{
  if(dialogue!==ctx||ctx.node!==nodeId||!line.isConnected||!ctx.typing)return
  visible.textContent=letters.slice(0,++i).join('')
  if(i>=letters.length)return finish()
  const char=letters[i-1]
  dialogueTalk(ctx,char,letters[i]||'')
  dialogueTimer=setTimeout(tick,/[,;:!?…\.]/.test(char)?95:21)
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish()
 else tick()
 if(!padState.active) (ctx.typing?skip:answers.firstElementChild)?.focus({preventScroll:true})
}
function dialogueKey(e){
 if(!dialogue||veil.hidden)return false
 if(e.code==='Space'&&dialogue.typing){e.preventDefault();dialogue.finish();return true}
 const n=/^(?:Digit|Numpad)([1-4])$/.exec(e.code)
 if(n){
  e.preventDefault()
  if(dialogue.typing)dialogue.finish()
  else main.querySelector('[data-choice="'+n[1]+'"]')?.click()
  return true
 }
 return false
}

// The fictional voices are short, vowel-like murmurs, not spoken words.
// One syllable drives both its mouth shape and its little vocal sound.
function dialogueTalk(ctx,char,next){
 if(!ctx.typing||document.hidden)return
 const now=performance.now()
 if(/[.,;:!?…]/.test(char)){ctx.mouthUntil=0;ctx.nextVoice=now+95;return}
 if(!/[а-яёa-z]/i.test(char)||now<ctx.nextVoice)return
 const vowel=(/[аоуыеэюяёиёaeiou]/i.test(char)?char:next).toLowerCase()
 const shape=/[оуёюou]/.test(vowel)?'round':/[иеыэиei]/.test(vowel)?'wide':'open'
 const index=ctx.syllables++,length=ctx.id==='navigator'?91+(index%3)*7:108+(index%3)*9
 ctx.mouthShape=shape;ctx.mouthFrom=now;ctx.mouthUntil=now+length
 ctx.nextVoice=now+length+22+(index%3)*8
 effectsSpeech(ctx.id,shape,index,length/1000)
}
