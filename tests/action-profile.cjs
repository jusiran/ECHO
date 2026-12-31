const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url')
;(async()=>{const b=await chromium.launch({executablePath:process.env.ECHO_CHROMIUM||undefined,args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1280,height:800},deviceScaleFactor:2});p.on('pageerror',e=>{console.error(e);process.exitCode=1})
 await p.goto(process.env.ECHO_TEST_URL||pathToFileURL(process.cwd()+'/ECHO.html').href);await p.waitForFunction(()=>$('#new').onclick);await p.click('#new');await p.evaluate('p.x=875;p.y=2960;snap();draw()');await p.keyboard.press('e');await p.getByRole('button',{name:'Отправиться в архив'}).click();await p.click('#actionPrimary')
 await p.evaluate(()=>{actionRoom(1);actionHurt=()=>true;window.intervals=[];let last;const original=actionDraw;actionDraw=function(t){if(last!=null)intervals.push(t-last);last=t;original(t)}})
 for(let i=0;i<4;i++){await p.keyboard.down('d');await p.waitForTimeout(500);await p.keyboard.up('d');await p.keyboard.down('a');await p.waitForTimeout(500);await p.keyboard.up('a')}
 let times=await p.evaluate(()=>intervals.slice());times.sort((a,b)=>a-b);let avg=times.reduce((a,b)=>a+b,0)/times.length;console.log('Retina 2x level II movement FPS '+(1/avg).toFixed(1)+' P95 '+(times[Math.floor(times.length*.95)]*1000).toFixed(1)+'ms')
 await b.close()})().catch(e=>{console.error(e);process.exit(1)})
