/* Conservative, voice-only transcript review. It does NOT infer the utterance
 * from the expected definition. Suggestions are never a score by themselves.
 * Only visible practice may propose individual substitutions and the player
 * must explicitly confirm that those are the words they actually said. */
const voiceReviewWords=s=>norm(String(s)).normalize('NFC').split(' ').filter(Boolean)
function voiceWordDistance(a,b){
  let row=Array.from({length:b.length+1},(_,i)=>i)
  for(let i=1;i<=a.length;i++){
    const next=[i]
    for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1))
    row=next
  }
  return row[b.length]
}
function voiceConsonants(s){
  const devoiced={б:'п',в:'ф',г:'к',д:'т',з:'с',ж:'ш'}
  return s.replace(/[аеёиоуыэюяьъй]/gu,'').replace(/[бвгдзж]/gu,c=>devoiced[c])
}
function voicePrefixLength(a,b){let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;return i}
// Never suggest changing logical/quantitative language, mathematical comparison
// words, numeric expressions, negation prefixes or named structural contrasts.
const voiceProtectedWord=/^(?:не(?:$|т$)|ни$|никто|ничто|никог|нельзя|без$|бесконеч|отсутств|все$|всяк|кажд|любо|некотор|существ|единств|только|лишь|ровно|хотя|всегда|никогда|больш|меньш|равен|равн|равно|нерав|максим|миним|полож|отриц|возраст|убыва|прав|лев|внутр|внеш|истин|лож|инъек|сюръек|биек|симметр|асимметр|рефлекс|транзитив|коммут|ассоциат|дистриб|ориентир|ортогон|параллел|перпендикуляр|нол|нул|один|одн|одного|два$|двух|двое|двум|две$|три$|трех|трем|трое|четыр|пят|шест|сем[ьи]|восем|девят|десят|двадц|тридц|сорок|девяност|сот|тысяч|миллион|перв|втор|трет|четвер|седьм|восьм)/u
const voiceMeaningPrefixes=['не','анти','без','бес','под','над','макро','микро','псевдо','квази','суб','супер','контр','гипер','гипо','ультра']
function voiceMathSignature(s){
  const text=String(s).normalize('NFC').toLocaleLowerCase('ru')
  const numbers=text.match(/\d+(?:[.,]\d+)?/gu)||[]
  const math=text.match(/[\p{Script=Latin}\p{Script=Greek}\d+−×÷=≠≤≥<>±∈∉⊂⊆∪∩∧∨¬∀∃√∑∫^%/\\*]/gu)||[]
  const signs=text.match(/(?:^|[\s(=])[−-]\s*\d|[\p{Script=Latin}\p{Script=Greek}\d]\s*[−-]\s*[\p{Script=Latin}\p{Script=Greek}\d]/gu)||[]
  const delims=math.length?(text.match(/[()\[\]{}|]/gu)||[]):[]
  const formulaPunctuation=math.length?(text.match(/[\p{Script=Latin}\p{Script=Greek}\d]\s*[,.:;]\s*[\p{Script=Latin}\p{Script=Greek}\d]/gu)||[]).map(x=>x.replace(/\s/gu,'')):[]
  return JSON.stringify([numbers.map(x=>x.replace(',','.')),math,signs.map(x=>x.replace(/\s/gu,'').replace(/−/gu,'-')),delims,formulaPunctuation])
}
function voiceExact(expected,heard){
  return norm(expected)===norm(heard)&&voiceMathSignature(expected)===voiceMathSignature(heard)
}
function voiceWordMatch(expected,heard){
  if(expected===heard)return 'exact'
  if(!/^[а-я]+$/u.test(expected)||!/^[а-я]+$/u.test(heard)||Math.min(expected.length,heard.length)<5)return 'unsafe'
  if(voiceProtectedWord.test(expected)||voiceProtectedWord.test(heard))return 'unsafe'
  if(voiceMeaningPrefixes.some(p=>expected.startsWith(p)!==heard.startsWith(p)))return 'unsafe'
  const len=Math.max(expected.length,heard.length),distance=voiceWordDistance(expected,heard),prefix=voicePrefixLength(expected,heard)
  const a=voiceConsonants(expected),b=voiceConsonants(heard),cd=voiceWordDistance(a,b),cl=Math.max(a.length,b.length,1)
  if(Math.abs(expected.length-heard.length)<=2&&(prefix>=2||a===b)&&distance<=Math.max(1,Math.floor(len*.30))&&cd<=Math.max(1,Math.floor(cl*.24)))return 'near'
  // Limited low-confidence phonetic match, only with a shared long prefix and
  // a corroborating sentence alignment. The UI explicitly asks the player to
  // verify it; the rule cannot independently establish correct speech.
  if(Math.min(expected.length,heard.length)>=7&&prefix>=3&&Math.min(expected.length,heard.length)/len>=.7&&cl>=5&&cd/cl<=.43&&distance/len<=.60)return 'weak'
  return 'unsafe'
}
function voiceReview(expected,heard){
  if(!String(heard).trim())return {kind:'empty',changes:[]}
  if(voiceExact(expected,heard))return {kind:'exact',changes:[]}
  if(voiceMathSignature(expected)!==voiceMathSignature(heard)||voiceMathSignature(expected)!=='[[],[],[],[],[]]')return {kind:'ambiguous',changes:[]}
  const targets=voiceReviewWords(expected),actual=voiceReviewWords(heard)
  if(targets.length!==actual.length||targets.length<3||targets.length>300)return {kind:'ambiguous',changes:[]}
  const changes=[];let exact=0,weak=0
  for(let i=0;i<targets.length;i++){
    if(actual[i]===targets[i]){exact++;continue}
    // Avoid swapped/reordered words and matching the wrong repeated occurrence.
    if(targets.includes(actual[i])||actual.includes(targets[i]))return {kind:'ambiguous',changes:[]}
    const match=voiceWordMatch(targets[i],actual[i])
    if(match==='unsafe')return {kind:'ambiguous',changes:[]}
    if(match==='weak')weak++
    changes.push({index:i,heard:actual[i],expected:targets[i],confidence:match})
  }
  if(!changes.length||exact<Math.ceil(targets.length*.5)||weak>1||changes.length>4)return {kind:'ambiguous',changes:[]}
  if(weak&&(targets.length<6||!changes.some(x=>x.confidence==='near')||changes.some(x=>x.confidence==='weak'&&![-2,-1,1,2].some(d=>targets[x.index+d]!==undefined&&targets[x.index+d]===actual[x.index+d]))))return {kind:'ambiguous',changes:[]}
  return {kind:'review',changes,actual,targets}
}
