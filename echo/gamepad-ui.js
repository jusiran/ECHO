/* ECHO controller UI. Input polling and button mapping live in pad.js.
   All DOM actions are routed through the existing controls/events. */
const padUI={
 root:null, mode:null, selected:null, selectedKey:null, rect:null,
 keyboard:null, field:null, original:'', language:'ru', shift:false, symbols:false,
 keySelected:null, keyId:'', previewKey:null, toast:null, toastTimer:null, keyboardHandler:false
}
const padUISelector='button,input:not([type="hidden"]),textarea,select,summary,a[href],[tabindex]'
function padUIEligible(el,root=padUI.root){
 if(!el||!el.isConnected||!root?.contains(el)||el.closest('[hidden],[inert],[aria-hidden="true"]'))return false
 if(el.matches(':disabled,[aria-disabled="true"],[tabindex="-1"]'))return false
 if(el.tagName==='INPUT'&&el.type==='hidden')return false
 // Chromium can report client rectangles even for a closed details subtree.
 for(let details=el.closest('details:not([open])');details;details=details.parentElement?.closest('details:not([open])')){
  const summary=Array.from(details.children).find(e=>e.tagName==='SUMMARY')
  if(!summary?.contains(el))return false
 }
 const css=getComputedStyle(el)
 return css.visibility!=='hidden'&&css.visibility!=='collapse'&&css.display!=='none'&&el.getClientRects().length>0
}
function padUICandidates(root=padUI.root){
 if(!root?.isConnected)return []
 return Array.from(root.querySelectorAll(padUISelector)).filter(el=>padUIEligible(el,root))
}
function padUIKey(el){
 return el?.id?'id:'+el.id:el?.dataset.padKey?'pad:'+el.dataset.padKey:
  el?el.tagName+':'+(el.getAttribute('aria-label')||el.title||el.textContent||el.name||el.type||'').trim().replace(/\s+/gu,' ').slice(0,180):null
}
function padUIFocus(el,{scroll=true,native=true}={}){
 if(!el)return false
 if(padUI.selected!==el)padUI.selected?.classList.remove('pad-focus')
 padUI.selected=el;padUI.selectedKey=padUIKey(el);el.classList.add('pad-focus')
 if(native&&document.activeElement!==el){
  try{el.focus({preventScroll:true})}catch{el.focus()}
 }
 if(scroll)try{el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'auto'})}catch{}
 const r=el.getBoundingClientRect();padUI.rect={left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}
 return true
}
function padUIDefault(root,candidates){
 if(!candidates.length)return null
 const prefer=root.id==='menu'?['continue','new']:root.id==='actionOverlay'?['actionPrimary']:root.id==='end'?[]:[]
 for(const id of prefer){const e=candidates.find(x=>x.id===id);if(e)return e}
 return candidates.find(e=>e.id!=='close')||candidates[0]
}
function padUIUpdate(root,mode='ui'){
 if(typeof root==='string')root=document.querySelector(root)
 if(!root?.isConnected||root.closest('[hidden],[inert],[aria-hidden="true"]')){padUIReset();return false}
 const changed=root!==padUI.root||mode!==padUI.mode
 if(padUI.field&&(!padUIEligible(padUI.field,root)||root!==padUI.root))padUICloseKeyboard(false)
 if(changed){
  padUI.selected?.classList.remove('pad-focus');padUI.selected=null;padUI.selectedKey=null;padUI.rect=null
  padUI.root=root;padUI.mode=mode
 }
 if(padUI.keyboard){padUIKeyboardPreview();return true}
 const native=document.activeElement
 // Mouse and physical keyboard are still authoritative if they focused an actual
 // control after the gamepad. Do not steal focus on every polling tick.
 if(native!==padUI.selected&&padUIEligible(native,root)&&native.matches(padUISelector)){
  return padUIFocus(native,{scroll:false,native:false})
 }
 if(padUIEligible(padUI.selected,root))return true
 const list=padUICandidates(root),key=padUI.selectedKey,old=padUI.rect
 let next=key?list.find(el=>padUIKey(el)===key):null
 if(!next&&old&&!changed&&list.length){
  const cx=(old.left+old.right)/2,cy=(old.top+old.bottom)/2
  next=list.reduce((best,e)=>{let r=e.getBoundingClientRect(),D=Math.hypot((r.left+r.right)/2-cx,(r.top+r.bottom)/2-cy);return !best||D<best.D?{e,D}:best},null)?.e
 }
 return padUIFocus(next||padUIDefault(root,list))
}
function padUISpatial(current,list,dx,dy){
 if(!current)return list[0]||null
 const r=current.getBoundingClientRect(),cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2,horizontal=Math.abs(dx)>=Math.abs(dy),dir=(horizontal?dx:dy)>=0?1:-1
 let result=null,score=Infinity
 for(const el of list){
  if(el===current)continue
  const b=el.getBoundingClientRect(),x=(b.left+b.right)/2,y=(b.top+b.bottom)/2
  const along=(horizontal?x-cx:y-cy)*dir,side=Math.abs(horizontal?y-cy:x-cx)
  if(along<2)continue
  const overlap=horizontal?Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top):Math.min(r.right,b.right)-Math.max(r.left,b.left)
  // Favor the same row/column first; allow diagonal continuation if it is the
  // only natural direction (e.g. wrapped action buttons and keyboard rows).
  const distance=along+side*(overlap>0?.25:2.6)+(overlap>0?0:34)
  if(distance<score){score=distance;result=el}
 }
 return result
}
function padUIEmit(el,kind='change'){
 if(kind==='input'){
  try{el.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'}));return}catch{}
 }
 el.dispatchEvent(new Event(kind,{bubbles:true}))
}
function padUIAdjust(el,dir){
 if(el.tagName==='SELECT'){
  let i=el.selectedIndex,opts=Array.from(el.options),step=dir>0?1:-1
  if(i<0){i=step>0?-1:opts.length}
  for(let n=i+step;n>=0&&n<opts.length;n+=step){
   let o=opts[n];if(o.disabled||o.hidden||o.parentElement?.disabled)continue
   el.selectedIndex=n;padUIEmit(el,'input');padUIEmit(el,'change');return true
  }
  return true
 }
 if(el.tagName==='INPUT'&&el.type==='range'){
  let before=el.value
  try{dir>0?el.stepUp():el.stepDown()}catch{
   const min=Number(el.min)||0,max=el.max===''?100:Number(el.max),step=el.step==='any'?(max-min)/100:Number(el.step)||1
   el.value=String(Math.max(min,Math.min(max,Number(el.value)+dir*step)))
  }
  if(el.value!==before){padUIEmit(el,'input');padUIEmit(el,'change')}
  return true
 }
 return false
}
function padUIMove(dx,dy){
 if(!padUI.root||(!dx&&!dy))return false
 if(padUI.keyboard){
  const list=Array.from(padUI.keyboard.querySelectorAll('button[data-key]')).filter(e=>e.isConnected&&!e.disabled&&e.getClientRects().length)
  const next=padUISpatial(padUI.keySelected,list,dx,dy);if(next)padUISelectKey(next)
  return true
 }
 if(!padUIEligible(padUI.selected)){if(!padUIUpdate(padUI.root,padUI.mode))return false}
 const el=padUI.selected
 if(Math.abs(dx)>=Math.abs(dy)&&dx&&padUIAdjust(el,Math.sign(dx)))return true
 const next=padUISpatial(el,padUICandidates(),dx,dy)
 if(next)return padUIFocus(next)
 // If a long panel contains no other actionable item in this direction, let
 // the player read the surrounding text by continuing to scroll.
 if(dy){
  let node=el?.parentElement
  while(node&&padUI.root.contains(node)){
   if(node.scrollHeight>node.clientHeight+6&&['auto','scroll'].includes(getComputedStyle(node).overflowY)){node.scrollTop+=Math.sign(dy)*96;break}
   node=node.parentElement
  }
 }
 return !!el
}
function padUIStatus(message){
 if(typeof padNotice==='function'){padNotice(message);return}
 if(!padUI.toast){const el=document.createElement('div');el.id='padUIToast';el.setAttribute('role','status');el.setAttribute('aria-live','polite');el.hidden=true;document.body.appendChild(el);padUI.toast=el}
 padUI.toast.textContent=message;padUI.toast.hidden=false;clearTimeout(padUI.toastTimer);padUI.toastTimer=setTimeout(()=>{if(padUI.toast)padUI.toast.hidden=true},3800)
}
function padUITextField(el){
 return el?.tagName==='TEXTAREA'||(el?.tagName==='INPUT'&&['text','search','email','url','tel','password'].includes(el.type))
}
function padUIFileControl(el){
 return el?.matches('input[type="file"],[data-pad-file],#musicChoose')||/добавить из файла|выбрать аудиофайл|выбрать файл/i.test((el?.textContent||'').trim())
}
function padUIUserGesture(){return !!navigator.userActivation?.isActive}
function padUIConfirm(){
 if(padUI.keyboard){if(padUI.keySelected)padUIKeyPress(padUI.keySelected.dataset.key);return true}
 if(!padUI.root)return false
 if(!padUIEligible(padUI.selected)&&!padUIUpdate(padUI.root,padUI.mode))return false
 const el=padUI.selected;if(!el)return false
 if(padUITextField(el)){
  if(el.readOnly){padUIStatus('Поле только для чтения. Можно прокручивать текст.');return true}
  padUIOpenKeyboard(el);return true
 }
 if(el.tagName==='SELECT'){
  // A advances to the next enabled value (loops to the first at the end).
  const opts=Array.from(el.options),i=el.selectedIndex,n=opts.length
  for(let k=1;k<=n;k++){let j=(i+k+n)%n,o=opts[j];if(o.disabled||o.hidden||o.parentElement?.disabled)continue;if(j!==i){el.selectedIndex=j;padUIEmit(el,'input');padUIEmit(el,'change')}break}
  return true
 }
 if(el.tagName==='INPUT'&&el.type==='range'){padUIEmit(el,'change');return true}
 if(padUIFileControl(el)&&!padUIUserGesture()){
  padUIStatus('Браузер требует щелчок мышью, клавишу Enter или касание для выбора файла. Нажми выделенную кнопку.');return true
 }
 if(padUIFileControl(el))padUIStatus('Выбери файл в системном окне мышью или клавиатурой.')
 if(el.tagName==='A'&&el.target==='_blank'&&!padUIUserGesture()){
  padUIStatus('Для открытия внешней ссылки щёлкни мышью или коснись её.');return true
 }
 try{el.click()}catch{padUIStatus('Не удалось выполнить действие. Попробуй щелчок мышью.')}
 return true
}
function padUIBack(){
 if(padUI.keyboard){padUICloseKeyboard(true);return true}
 // ECHO's overlay buttons already implement the real close/return handlers.
 // The action game overlays are left to the parent mapping to distinguish
 // pause, failure, victory and introduction from a generic panel.
 if(!padUI.root)return false
 if(padUI.root.id==='padConsent'||padUI.root.closest('#padConsent'))return false
 if(padUI.root.id==='veil'||padUI.root.closest('#veil')){
  const close=document.querySelector('#veil #close');if(close&&!close.closest('[hidden]')){close.click();return true}
 }
 if(padUI.root.id==='end'||padUI.root.closest('#end')){
  const button=padUICandidates(padUI.root)[0];if(button){button.click();return true}
 }
 return false
}
function padUIReset(){
 if(padUI.keyboard)padUICloseKeyboard(false)
 padUI.selected?.classList.remove('pad-focus')
 padUI.selected=null;padUI.selectedKey=null;padUI.rect=null;padUI.root=null;padUI.mode=null
}
function padUIActive(){return !!padUI.keyboard}
function padUIOpenKeyboard(el){
 if(padUI.keyboard)padUICloseKeyboard(false)
 padUI.field=el;padUI.original=el.value;padUI.shift=false;padUI.symbols=false;padUI.keyId='';padUI.previewKey=null
 const layer=document.createElement('div');layer.id='padKeyboard';layer.setAttribute('role','dialog');layer.setAttribute('aria-label','Экранная клавиатура')
 layer.innerHTML='<div class="pad-kb-shell"><header><strong>Экранная клавиатура</strong><small>Крестовина · выбор　A / ✕ · ввод　B / ○ · назад</small></header><div class="pad-kb-preview" aria-hidden="true"></div><div class="pad-kb-rows"></div></div>'
 const labels=typeof padLabels==='function'?padLabels():null
 if(labels)layer.querySelector('header small').textContent='Крестовина · выбор　'+labels.a+' · ввод　'+labels.b+' · назад'
 document.body.appendChild(layer);padUI.keyboard=layer
 // Preserve native editing/caret and never focus virtual keys when navigating.
 layer.addEventListener('pointerdown',e=>{if(e.target.closest('button[data-key]'))e.preventDefault()})
 layer.addEventListener('click',e=>{const key=e.target.closest('button[data-key]');if(key){padUISelectKey(key);padUIKeyPress(key.dataset.key)}})
 try{el.focus({preventScroll:true})}catch{el.focus()}
 const start=el.selectionStart,end=el.selectionEnd
 if(start===null||end===null){try{el.setSelectionRange(el.value.length,el.value.length)}catch{}}
 el.addEventListener('input',padUIKeyboardPreview);document.addEventListener('selectionchange',padUIKeyboardPreview)
 document.addEventListener('keydown',padUIKeyboardNative,true);document.addEventListener('pointerdown',padUIKeyboardOutside,true)
 padUIKeyboardRender();padUIKeyboardPreview()
}
function padUIKeyboardNative(e){
 if(!padUI.keyboard)return
 if(e.key==='Escape'){
  e.preventDefault();e.stopImmediatePropagation();padUICloseKeyboard(true)
 }
 // Other physical keys retain their native behavior on the underlying field.
}
function padUIKeyboardOutside(e){
 if(!padUI.keyboard||padUI.keyboard.contains(e.target)||e.target===padUI.field)return
 padUICloseKeyboard(false)
}
function padUICloseKeyboard(focus=true,emit=true){
 const field=padUI.field,changed=field&&field.value!==padUI.original
 field?.removeEventListener('input',padUIKeyboardPreview)
 document.removeEventListener('selectionchange',padUIKeyboardPreview)
 document.removeEventListener('keydown',padUIKeyboardNative,true);document.removeEventListener('pointerdown',padUIKeyboardOutside,true)
 padUI.keyboard?.remove();padUI.keyboard=null;padUI.field=null;padUI.keySelected=null;padUI.keyId='';padUI.previewKey=null
 if(emit&&field?.isConnected&&changed)padUIEmit(field,'change')
 if(focus&&field?.isConnected&&padUIEligible(field))padUIFocus(field,{scroll:false})
}
function padUIKeyboardRender(){
 const layer=padUI.keyboard;if(!layer)return
 const rows=layer.querySelector('.pad-kb-rows'),old=padUI.keyId,upper=padUI.shift
 const key=(value,label=value,style='')=>({value,label,style})
 const chars=(s)=>Array.from(s,c=>key(c,upper&&!padUI.symbols?c.toUpperCase():c))
 const top=[key('lang',padUI.language==='ru'?'RU / EN':'EN / RU','wide'),key('symbols',padUI.symbols?'АБВ / ABC':'123 / #','wide'),key('shift',upper?'⇧ ВКЛ':'⇧ Shift','wide'+(upper?' on':'')),key('left','← Курсор','wide'),key('right','Курсор →','wide'),key('backspace','⌫','wide')]
 const letters=padUI.symbols?['1234567890','.,:;!?«»“”','+-=×÷*/\\|','()[]{}<>_%&@#']:padUI.language==='ru'?['йцукенгшщзхъ','фывапролджэ','ячсмитьбюё']:['qwertyuiop','asdfghjkl','zxcvbnm']
 const bottom=[key('space','Пробел','space'),key('newline','↵ Строка','wide'),key('done','Готово','wide prime'), ...(padUI.field?.id==='answer'?[key('submit','Проверить','wide')]:padUI.field?.id==='wordPairs'?[key('submit','Добавить в книгу','wide')]:[])]
 rows.replaceChildren()
 for(const row of [top,...letters.map(chars),bottom]){
  const line=document.createElement('div');line.className='pad-kb-row'
  for(const item of row){
   const b=document.createElement('button');b.type='button';b.tabIndex=-1;b.dataset.key=item.value;b.className=item.style;b.textContent=item.label;line.appendChild(b)
  }
  rows.appendChild(line)
 }
 const buttons=Array.from(rows.querySelectorAll('button[data-key]'))
 padUISelectKey(buttons.find(b=>b.dataset.key===old)||buttons.find(b=>b.dataset.key===(padUI.language==='ru'?'й':'q'))||buttons[0])
}
function padUISelectKey(el){
 if(!el)return
 padUI.keySelected?.classList.remove('pad-key-focus')
 padUI.keySelected=el;padUI.keyId=el.dataset.key;el.classList.add('pad-key-focus')
}
function padUIKeyboardPreview(){
 const el=padUI.field,layer=padUI.keyboard
 if(!el||!layer)return
 const start=el.selectionStart??el.value.length,end=el.selectionEnd??start
 const key=el.value+'\u0000'+start+'\u0000'+end
 if(padUI.previewKey===key)return
 padUI.previewKey=key
 const prev=layer.querySelector('.pad-kb-preview');prev.replaceChildren()
 // Do not mirror passwords into the overlay.
 const val=el.type==='password'?'•'.repeat(el.value.length):el.value
 const selected=document.createElement('mark');selected.textContent=val.slice(start,end)
 const caret=document.createElement('i');caret.className='pad-kb-caret'
 prev.append(document.createTextNode(val.slice(0,start)),selected,caret,document.createTextNode(val.slice(end)))
 try{caret.scrollIntoView({block:'nearest',inline:'nearest'})}catch{}
}
function padUIEditText(text,backspace=false){
 const el=padUI.field;if(!el||el.readOnly||!el.isConnected)return
 let a=el.selectionStart??el.value.length,b=el.selectionEnd??a
 if(backspace&&a===b&&a>0){const prev=Array.from(el.value.slice(0,a)).pop();a-=prev?.length||1}
 if(backspace)text=''
 if(el.maxLength>=0&&el.value.length-(b-a)+text.length>el.maxLength)return
 const next=el.value.slice(0,a)+text+el.value.slice(b)
 if(next===el.value){padUIKeyboardPreview();return}
 try{el.setRangeText(text,a,b,'end')}catch{el.value=next;try{el.setSelectionRange(a+text.length,a+text.length)}catch{}}
 try{el.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:backspace?'deleteContentBackward':'insertText',data:backspace?null:text}))}catch{padUIEmit(el,'input')}
 padUIKeyboardPreview()
}
function padUICaret(dir){
 const el=padUI.field;if(!el)return
 let a=el.selectionStart??el.value.length,b=el.selectionEnd??a,next=dir<0?a:b
 if(a===b){
  if(dir<0){let char=Array.from(el.value.slice(0,a)).pop();next=Math.max(0,a-(char?.length||0))}
  else{let char=Array.from(el.value.slice(b))[0];next=Math.min(el.value.length,b+(char?.length||0))}
 }
 try{el.setSelectionRange(next,next)}catch{};padUIKeyboardPreview()
}
function padUIKeyPress(key){
 if(!padUI.field)return
 const el=padUI.field
 if(key==='lang'){padUI.language=padUI.language==='ru'?'en':'ru';padUI.symbols=false;padUIKeyboardRender();return}
 if(key==='symbols'){padUI.symbols=!padUI.symbols;padUIKeyboardRender();return}
 if(key==='shift'){padUI.shift=!padUI.shift;padUIKeyboardRender();return}
 if(key==='left'||key==='right'){padUICaret(key==='left'?-1:1);return}
 if(key==='backspace'){padUIEditText('',true);return}
 if(key==='space'){padUIEditText(' ');return}
 if(key==='newline'){
  if(el.tagName==='TEXTAREA'){padUIEditText('\n');return}
  padUICloseKeyboard(true);return
 }
 if(key==='done'){padUICloseKeyboard(true);return}
 if(key==='submit'){
  const target=el.id==='answer'?document.querySelector('#controls button.prime'):el.id==='wordPairs'?document.querySelector('#wordBtns button.prime'):null
  padUICloseKeyboard(true)
  if(target&&!target.disabled&&!target.closest('[hidden]'))target.click()
  else if(el.id==='answer')padUIStatus('Проверка сейчас недоступна. Дождись завершения записи.')
  return
 }
 const value=padUI.shift&&!padUI.symbols?key.toUpperCase():key
 padUIEditText(value)
 if(padUI.shift&&!padUI.symbols){padUI.shift=false;padUIKeyboardRender()}
}
