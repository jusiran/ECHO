/* Dependency-free DOCX / Word 97–2003 import. All document bytes stay local. */
const wordError = msg => new Error(msg)
const docLimit = 12 * 1024 * 1024
function validRange(bytes, p, n) {
  if (!Number.isSafeInteger(p) || !Number.isSafeInteger(n) || p<0 || n<0 || p+n>bytes.byteLength) throw wordError('Повреждённый или неподдерживаемый документ.')
}
function wordView(bytes) { return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength) }
function cleanWordText(s) { return s.replace(/[\u0000-\u0006\u0008\u000b\u000c\u000e-\u001f]/g,' ').replace(/\r\n?/g,'\n').trim() }
async function unzipWord(bytes) {
  const v=wordView(bytes), sig=0x06054b50
  let end=-1
  for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--) if(v.getUint32(i,true)===sig && i+22+v.getUint16(i+20,true)===bytes.length){end=i;break}
  if(end<0) throw wordError('DOCX не является корректным ZIP-документом.')
  if(v.getUint16(end+4,true)!==0 || v.getUint16(end+6,true)!==0) throw wordError('Многотомный DOCX не поддерживается.')
  let p=v.getUint32(end+16,true), count=v.getUint16(end+10,true)
  for(let i=0;i<count;i++){
    validRange(bytes,p,46)
    if(v.getUint32(p,true)!==0x02014b50) throw wordError('Повреждённый каталог DOCX.')
    const flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),cmp=v.getUint32(p+20,true),size=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),extra=v.getUint16(p+30,true),comment=v.getUint16(p+32,true),off=v.getUint32(p+42,true)
    validRange(bytes,p+46,nl+extra+comment)
    const name=new TextDecoder().decode(bytes.subarray(p+46,p+46+nl));p+=46+nl+extra+comment
    if(name!=='word/document.xml') continue
    if(flags&1) throw wordError('DOCX защищён паролем. Сними защиту и попробуй снова.')
    if(size>docLimit) throw wordError('Текст документа слишком большой.')
    validRange(bytes,off,30)
    if(v.getUint32(off,true)!==0x04034b50) throw wordError('Повреждённый DOCX.')
    const from=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true);validRange(bytes,from,cmp)
    let contents=bytes.subarray(from,from+cmp)
    if(method===8){
      if(!window.DecompressionStream) throw wordError('Для DOCX нужен современный Chrome или Edge.')
      const reader=new Blob([contents]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts=[]; let total=0
      try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>docLimit || total>size)throw wordError('DOCX слишком большой или повреждён.');parts.push(value)}}finally{await reader.cancel();reader.releaseLock()}
      if(total!==size)throw wordError('DOCX повреждён.')
      contents=new Uint8Array(total);let at=0;for(const part of parts){contents.set(part,at);at+=part.length}
    }else if(method!==0 || cmp!==size)throw wordError('Неподдерживаемое сжатие DOCX.')
    return new TextDecoder().decode(contents)
  }
  throw wordError('В DOCX не найден текст документа.')
}
function extractDocx(xml) {
  if(/<!DOCTYPE|<!ENTITY/i.test(xml)) throw wordError('Документ содержит неподдерживаемую разметку.')
  const doc=new DOMParser().parseFromString(xml,'application/xml')
  if(doc.querySelector('parsererror')) throw wordError('Повреждённый текст DOCX.')
  const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main', strict='http://purl.oclc.org/ooxml/wordprocessingml/main'
  const isW=(n,k)=>n.localName===k && [ns,strict].includes(n.namespaceURI)
  const children=(n,k)=>Array.from(n.children).filter(x=>isW(x,k))
  function readP(n){
    let r=''
    const iter=doc.createTreeWalker(n,NodeFilter.SHOW_ELEMENT)
    while(iter.nextNode()){const x=iter.currentNode;if(isW(x,'t'))r+=x.textContent;else if(isW(x,'tab'))r+='\t';else if(isW(x,'br')||isW(x,'cr'))r+='\n'}
    return r.trim()
  }
  const body=doc.getElementsByTagNameNS('*','body')[0];if(!body)throw wordError('В документе нет основного текста.')
  const raw=[], rows=[], paras=[]
  for(const n of body.children){
    if(isW(n,'p')){
      const t=readP(n);if(!t)continue
      const style=n.getElementsByTagNameNS('*','pStyle')[0];const val=style&&(style.getAttributeNS(style.namespaceURI,'val')||style.getAttribute('w:val')||'')
      paras.push({t,heading:!!val&&/^(heading|заголовок|title)/i.test(val)});raw.push(t)
    }else if(isW(n,'tbl')){
      for(const row of children(n,'tr')){
        const cols=children(row,'tc').map(tc=>children(tc,'p').map(readP).filter(Boolean).join(' '))
        if(cols.some(Boolean)){raw.push(cols.join(' | '));if(cols.length===2 && cols.every(Boolean) && !isWordHeader(cols[0],cols[1]))rows.push({title:cols[0],content:cols[1]})}
      }
    }
  }
  const pairs=[...rows,...pairsFromParagraphs(paras)]
  return {raw:raw.join('\n'),pairs}
}
function isWordHeader(a,b){return /^(термин|название|понятие|вопрос|term|title)$/i.test(a.trim()) && /^(определение|ответ|definition|content)$/i.test(b.trim())}
function pairsFromParagraphs(paras){
  let rows=[], title=null, definition=[]
  function flush(){if(title&&definition.length)rows.push({title,content:definition.join(' ')});title=null;definition=[]}
  for(const {t,heading} of paras){
    if(heading){flush();title=t;continue}
    if(title){definition.push(t);continue}
    for(const line of t.split('\n')){
      const m=line.match(/^(.{1,200}?)\s*(?:\||\t|\s+[—–]\s+|:\s+)(.+)$/)
      if(m&&!isWordHeader(m[1],m[2]))rows.push({title:m[1].trim(),content:m[2].trim()})
    }
  }
  flush();return rows
}
/* Microsoft's Compound File Binary Format and Word binary piece table. Only
   Word97–2003 non-encrypted main-body text; no OLE execution or macros. */
function extractDoc(bytes){
  const v=wordView(bytes), free=0xffffffff,end=0xfffffffe
  const magic=[0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1]
  if(bytes.length<512||!magic.every((x,i)=>bytes[i]===x))throw wordError('Это не двоичный DOC Word 97–2003. Сохрани файл как DOCX и повтори импорт.')
  const major=v.getUint16(26,true), shift=v.getUint16(30,true), miniShift=v.getUint16(32,true)
  if(v.getUint16(28,true)!==0xfffe||!((major===3&&shift===9)||(major===4&&shift===12))||miniShift!==6)throw wordError('Неподдерживаемый формат DOC.')
  const ss=1<<shift, ms=1<<miniShift, sectors=Math.floor(bytes.length/ss)-1, FAT=[],fatCount=v.getUint32(44,true)
  if(fatCount>sectors||fatCount===0)throw wordError('Повреждённый DOC.')
  function sector(id){if(id>=sectors)throw wordError('Повреждённый сектор DOC.');return bytes.subarray((id+1)*ss,(id+2)*ss)}
  let fatIds=[];for(let i=0;i<109;i++){let x=v.getUint32(76+i*4,true);if(x!==free)fatIds.push(x)}
  let next=v.getUint32(68,true),remaining=v.getUint32(72,true);if(remaining>sectors)throw wordError('Повреждённый DOC.')
  let seen=new Set();while(remaining--){if(seen.has(next))throw wordError('Повреждённый DOC.');seen.add(next);const dv=wordView(sector(next));for(let i=0;i<ss/4-1;i++){let x=dv.getUint32(i*4,true);if(x!==free)fatIds.push(x)}next=dv.getUint32(ss-4,true)}
  if(fatIds.length<fatCount)throw wordError('Повреждённая таблица DOC.')
  for(const id of fatIds.slice(0,fatCount)){const dv=wordView(sector(id));for(let i=0;i<ss;i+=4)FAT.push(dv.getUint32(i,true))}
  function chain(first, table, provider, unit, expected=null){
    if(expected===0)return new Uint8Array()
    let id=first, parts=[],seen=new Set(),len=0
    const bound=expected===null?docLimit:Math.ceil(expected/unit)*unit
    while(id!==end){if(id>=table.length||seen.has(id)||len+unit>bound||id===free)throw wordError('Повреждённая цепочка DOC.');seen.add(id);const chunk=provider(id);parts.push(chunk);len+=unit;id=table[id]}
    if(expected!==null&&len<expected)throw wordError('Неполный поток DOC.')
    const out=new Uint8Array(expected===null?len:expected);let at=0;for(const p of parts){const count=Math.min(p.length,out.length-at);if(count<=0)break;out.set(p.subarray(0,count),at);at+=count}return out
  }
  const dir=chain(v.getUint32(48,true),FAT,sector,ss),dv=wordView(dir),entries=new Map()
  for(let p=0;p+128<=dir.length;p+=128){const n=dv.getUint16(p+64,true),type=dv.getUint8(p+66);if(n<2||n>64||n%2||!type)continue;const name=new TextDecoder('utf-16le').decode(dir.subarray(p,p+n-2));const size=dv.getUint32(p+120,true);if(major===4&&dv.getUint32(p+124,true)!==0)throw wordError('DOC слишком большой.');entries.set(name,{first:dv.getUint32(p+116,true),size})}
  const root=entries.get('Root Entry'),miniCount=v.getUint32(64,true),miniCut=v.getUint32(56,true)
  let miniFAT=[],miniStream=null
  function stream(name){const e=entries.get(name);if(!e||e.size>docLimit)throw wordError('Не найден текст DOC или документ слишком большой.');if(e.size>=miniCut)return chain(e.first,FAT,sector,ss,e.size)
    if(!root||miniCount>sectors)throw wordError('Повреждённый DOC.');if(!miniStream){miniStream=chain(root.first,FAT,sector,ss,root.size);const mf=wordView(chain(v.getUint32(60,true),FAT,sector,ss,miniCount*ss));for(let p=0;p<mf.byteLength;p+=4)miniFAT.push(mf.getUint32(p,true))}
    return chain(e.first,miniFAT,id=>{validRange(miniStream,id*ms,ms);return miniStream.subarray(id*ms,(id+1)*ms)},ms,e.size)}
  const word=stream('WordDocument'), w=wordView(word);validRange(word,0,34)
  if(w.getUint16(0,true)!==0xa5ec||w.getUint16(2,true)<0x00c1)throw wordError('Поддерживается DOC Word 97–2003; более старый формат сохрани как DOCX.')
  const flags=w.getUint16(10,true);if(flags&0x8100)throw wordError('DOC защищён паролем. Сними защиту или сохрани DOCX.')
  const table=stream(flags&0x0200?'1Table':'0Table')
  let p=32;const csw=w.getUint16(p,true);p+=2+csw*2;validRange(word,p,2);const cslw=w.getUint16(p,true);p+=2;validRange(word,p,cslw*4);if(cslw<4)throw wordError('Повреждённый DOC.')
  const textChars=w.getUint32(p+12,true);p+=cslw*4;validRange(word,p,2);const fcCount=w.getUint16(p,true);p+=2;if(fcCount<=33)throw wordError('Нет таблицы текста DOC.');validRange(word,p,fcCount*8)
  let clxStart=w.getUint32(p+33*8,true),clxLen=w.getUint32(p+33*8+4,true);validRange(table,clxStart,clxLen);let clx=table.subarray(clxStart,clxStart+clxLen),cv=wordView(clx),q=0
  while(q<clx.length&&clx[q]===1){validRange(clx,q,3);q+=3+cv.getUint16(q+1,true)}
  validRange(clx,q,5);if(clx[q]!==2)throw wordError('Неподдерживаемая таблица текста DOC.');const plcSize=cv.getUint32(q+1,true);q+=5;validRange(clx,q,plcSize);if(plcSize<4||(plcSize-4)%12)throw wordError('Повреждённая таблица текста DOC.')
  const n=(plcSize-4)/12;let output='';const lid=w.getUint16(6,true), cp1251=(lid&0x3ff)===0x19||(lid&0x3ff)===0x22||(lid&0x3ff)===0x23
  for(let i=0;i<n;i++){
    const start=cv.getUint32(q+4*i,true),endCp=cv.getUint32(q+4*(i+1),true);if(endCp<start)throw wordError('Повреждённый DOC.');if(start>=textChars)break
    const chars=Math.min(textChars,endCp)-start,fc=cv.getUint32(q+4*(n+1)+i*8+2,true),compressed=!!(fc&0x40000000),offset=(fc&0x3fffffff)/(compressed?2:1),size=chars*(compressed?1:2)
    validRange(word,offset,size);output+=new TextDecoder(compressed?(cp1251?'windows-1251':'windows-1252'):'utf-16le').decode(word.subarray(offset,offset+size));if(output.length>docLimit)throw wordError('DOC слишком большой.')
  }
  const raw=cleanWordText(output.replace(/\u0007/g,' | '))
  return {raw,pairs:pairsFromParagraphs(raw.split('\n').map(t=>({t,heading:false})))}
}
async function importWord(file,ext){const bytes=new Uint8Array(await file.arrayBuffer());return ext==='docx'?extractDocx(await unzipWord(bytes)):extractDoc(bytes)}
function parseTermLines(raw){return raw.split(/\r?\n/).filter(s=>s.trim()).map(line=>{const [title,...parts]=line.split('|');return {title,content:parts.join('|')}})}
function addTerms(list,study){
  if(!Array.isArray(list)||!list.length)throw Error('Не найдены определения. Добавь хотя бы одну пару «термин | определение».')
  const unique=new Map(state.terms.map(o=>[idOf(o),o]));for(const item of list){
    if(!item||typeof item.title!=='string'||typeof(item.content??item.definition)!=='string')throw Error('В каждой записи нужны текстовые поля title и content.')
    const o={title:item.title.trim(),content:(item.content??item.definition).trim()}
    if(!o.title||!norm(o.content)||o.title.length>200||o.content.length>4000)throw Error('Проверь строки: название до 200 символов, определение до 4000, оба непустые.')
    unique.set(idOf(o),o)
  }
  const added=unique.size-state.terms.length;if(JSON.stringify([...unique.values()]).length>900000)throw Error('Недостаточно места в книге')
  state.terms=[...unique.values()];save();library(study);notice('Добавлено определений · '+added)
}
function previewWord(source,study){
  panel('Импорт Word','<p>Проверь извлечённые пары: одна строка — «Термин | Определение». Можно редактировать. Ничего не сохранено до подтверждения.</p><p id="wordStatus" class="sub"></p><textarea id="wordPairs" rows="9" spellcheck="false"></textarea><details><summary>Посмотреть полный извлечённый текст</summary><textarea id="wordRaw" rows="8" readonly></textarea></details><div class="row" id="wordBtns"></div>')
  const box=$('#wordPairs');box.value=source.pairs.map(o=>o.title.replace(/\s+/g,' ')+' | '+o.content.replace(/\s+/g,' ')).join('\n')
  $('#wordRaw').value=source.raw;$('#wordStatus').textContent=source.pairs.length?'Найдено пар: '+source.pairs.length+'. Остальные строки можно перенести из полного текста.':'Пары автоматически не найдены. Возьми фрагменты из полного текста и составь пары.'
  btn('Добавить в книгу',()=>{try{addTerms(parseTermLines(box.value),study)}catch(e){notice(e.message)}},$('#wordBtns')).className='prime'
  btn('Назад',()=>library(study),$('#wordBtns'))
}
