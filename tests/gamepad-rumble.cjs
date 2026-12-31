const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
;(async()=>{
 let time=1000,focused=true,pulses=[],resets=0
 const flush=()=>new Promise(resolve=>setImmediate(resolve))
 const pending=[]
 const actuator={effects:['dual-rumble','trigger-rumble'],playEffect:(type,parameters)=>{pulses.push({type,parameters});return new Promise(resolve=>pending.push(resolve))},reset:()=>{resets++;return Promise.resolve('complete')}}
 const gamepad={index:0,id:'Microsoft Xbox Controller USB',connected:true,mapping:'standard',vibrationActuator:actuator}
 const duplicate={index:1,id:'Microsoft Virtual Xbox Controller',connected:true,mapping:'standard'}
 let pads=[gamepad,duplicate]
 const context=vm.createContext({document:{hidden:false,hasFocus:()=>focused},navigator:{getGamepads:()=>pads},performance:{now:()=>time},state:{},act:{active:true,mode:'play'},padUIActive:()=>false,padUIReset:()=>{},console,Promise})
 const run=s=>vm.runInContext(s,context)
 run(fs.readFileSync(path.join(__dirname,'../echo/gamepad.js'),'utf8'))
 run('padRefresh=()=>{};Object.assign(padState,{index:0,id:"Microsoft Xbox Controller USB",connected:true,active:true,armed:false,context:"action-intro",available:true})')
 // A committed strike can resolve before the input poller's context catches up.
 assert.equal(run('padImpactRumble()'),true);assert.equal(pulses.length,1)
 assert.deepEqual(JSON.parse(JSON.stringify(pulses[0])),{type:'dual-rumble',parameters:{startDelay:0,duration:125,weakMagnitude:.92,strongMagnitude:.85}})
 time+=30;assert.equal(run('padImpactRumble()'),false)
 pending.shift()('complete');await flush();assert.match(run('padRumble.result'),/complete/)
 // A prematurely completed promise must still be cancellable until time elapsed.
 run('padStopRumble()');assert.equal(resets,1);run('padStopRumble()');assert.equal(resets,1)
 run('state.padRumble=false');assert.equal(run('padImpactRumble()'),false)
 run('state.padRumble=true;act.mode="pause"');assert.equal(run('padImpactRumble()'),false)
 run('act.mode="play";padState.active=false');assert.equal(run('padImpactRumble()'),false)
 assert.equal(run('padTestRumble("trigger-rumble")'),true)
 assert.deepEqual(JSON.parse(JSON.stringify(pulses.at(-1))),{type:'trigger-rumble',parameters:{startDelay:0,duration:300,weakMagnitude:1,strongMagnitude:1,leftTrigger:1,rightTrigger:1}})
 run('padUseNative({isTrusted:true})');assert.equal(resets,2);pending.shift()('complete');await flush();assert.match(run('padRumble.result'),/прервана/)
 run('padState.active=true');assert.equal(run('padImpactRumble()'),true)
 context.document.hidden=true;run('padPoll(1000)');assert.equal(resets,3);assert.equal(run('padImpactRumble()'),false)
 context.document.hidden=false;assert.equal(run('padImpactRumble()'),true)
 focused=false;run('padPoll(1000)');assert.equal(resets,4);assert.equal(run('padImpactRumble()'),false)
 focused=true
 // Explicit second output is allowed; auto must never rumble it.
 gamepad.vibrationActuator=null;assert.equal(run('padImpactRumble()'),false)
 let legacy=[]
 duplicate.hapticActuators=[{pulse:(strength,duration)=>{legacy.push([strength,duration]);return true}}]
 assert.equal(run('padImpactRumble()'),false);assert.equal(legacy.length,0)
 run('state.padRumbleDevice={id:"Microsoft Virtual Xbox Controller",index:1}')
 assert.equal(run('padImpactRumble()'),true);assert.deepEqual(legacy[0],[.92,125]);await flush();assert.match(run('padRumble.result'),/true/)
 run('padStopRumble()');assert.deepEqual(legacy.at(-1),[0,0])
 // Removing explicit output does not silently select the other device.
 pads=[gamepad];assert.equal(run('padImpactRumble()'),false)
 run('delete state.padRumbleDevice')
 gamepad.vibrationActuator={effects:['dual-rumble','trigger-rumble'],playEffect:(type,parameters)=>{
   pulses.push({type,parameters});return type==='dual-rumble'?Promise.reject(new Error('unsupported')):Promise.resolve('complete')
 }}
 time+=200;assert.equal(run('padImpactRumble()'),true);await flush();assert.equal(pulses.at(-1).type,'trigger-rumble');assert.match(run('padRumble.result'),/trigger-rumble.*complete/)
 run('padStopRumble()');assert.equal(pulses.at(-1).type,'trigger-rumble');assert.equal(pulses.at(-1).parameters.duration,0)
 // A preempted result isn't retried through another API.
 gamepad.vibrationActuator={effects:['dual-rumble','trigger-rumble'],playEffect:(type,parameters)=>{pulses.push({type,parameters});return Promise.resolve('preempted')}}
 time+=200;assert.equal(run('padImpactRumble()'),true);await flush();assert.equal(pulses.at(-1).type,'dual-rumble');assert.match(run('padRumble.result'),/preempted/)
 time+=200;run('padRumbleExpire()');assert.equal(run('padRumble.actuator'),null)
 gamepad.vibrationActuator={playEffect(){throw Error('unsupported')}}
 assert.equal(run('padImpactRumble()'),true);assert.match(run('padRumble.result'),/Не удалось/)
 run('padStopRumble()')
 // Legacy-only pulse and rejected browser API are nonfatal; no pad is clear.
 pads=[];assert.equal(run('padTestRumble()'),false);assert.match(run('padRumble.result'),/не обнаружен/)
 console.log('PASS 125ms hit, 300ms test, stale poll context, coalescing, toggle, early-result cancellation, explicit output, legacy pulse, trigger fallback, unsupported and no pad')
})().catch(err=>{console.error(err);process.exit(1)})
