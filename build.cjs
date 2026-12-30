const fs=require('fs'),read=p=>fs.readFileSync('echo/'+p,'utf8')
let data={}
for(let file of fs.readdirSync('echo/art'))data[file.split('.')[0]]='data:image/'+file.split('.')[1]+';base64,'+fs.readFileSync('echo/art/'+file).toString('base64')
fs.writeFileSync('ECHO.html',read('index.html').replace('/*ASSETS*/',JSON.stringify(data)).replace('/*GAME*/',['world','hub','render','ui','word','voice','study'].map(x=>fs.existsSync('echo/'+x+'.js')?read(x+'.js'):'').join('\n')))
