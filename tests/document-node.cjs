const fs=require('node:fs'), vm=require('node:vm'),assert=require('node:assert/strict')
const c=vm.createContext({Uint8Array,DataView,TextDecoder,Blob,DecompressionStream,console,window:{DecompressionStream}})
vm.runInContext(fs.readFileSync('echo/word.js','utf8'),c)
;(async()=>{
 c.doc=new Uint8Array(fs.readFileSync('tests/fixtures/terms.doc'))
 const d=vm.runInContext('extractDoc(doc)',c)
 assert.equal(d.pairs.length,2);assert.equal(d.pairs[0].title,'Тест DOC');assert.equal(d.pairs[1].content,'Ещё одно.')
 c.docx=new Uint8Array(fs.readFileSync('tests/fixtures/terms.docx'))
 const xml=await vm.runInContext('unzipWord(docx)',c);assert.match(xml,/Линейная независимость/);assert.match(xml,/порождающая система/)
 assert.throws(()=>vm.runInContext('extractDoc(new Uint8Array(12))',c));
 console.log('PASS: actual DOCX ZIP extraction; binary DOC Unicode piece table; corrupt file rejection')
})().catch(e=>{console.error(e);process.exit(1)})
