const assert=require('node:assert/strict')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const es=require('esbuild')
const url=pathToFileURL(process.cwd()+'/Chase.html').href
// Test-only probes stay out of the shipping bundle.
const source=fs.readFileSync('src/Chase.js','utf8').replace('init().catch','R.render=()=>{};init().catch')+`
window.testRescue={
 bond:()=>({trust,calls,active:time<callUntil}),
 practice:()=>{guiding=true;disturbance=0;for(let n=0;n<50;n++)keeperCall(.1,0);guiding=false},
 state:()=>({clue,pingZ:ping.z,tagUntil,scannerAt,pan,tilt,aimTarget,scope,signal,rx:ranger.x,rz:ranger.z,found,patrolIndex,returnIndex,lift,turnBones:turns.count,kick:recoil(),kit:!!officer?.getObjectByName("Veterinary dart rifle"),leadLoaded:!!leadRig&&officer===leadRig,time,transfer,act,pace:tigerPace(),threshold:boltLimit(),road:trafficAt(-31),fog:S.fog.density,dusk:heavens.uniforms.dusk.value,stress,hearts,still,boltUntil,interventionUsed,guiding,dist:pos.distanceTo(ranger),x:pos.x,z:pos.z,speed,resolved,humanTiger,done,reason:eligibility()}),
 setup:(s)=>{if(s.x!=null)pos.x=s.x;if(s.z!=null)pos.z=s.z;if(s.rx!=null)ranger.x=s.rx;if(s.rz!=null)ranger.z=s.rz;if(s.stress!=null)stress=s.stress;if(s.still!=null)still=s.still},
 adaptive,routeNoise,crew:()=>crew,rating,skills,skillTick,pressure,welfare,noiseAt,barrierNear,observing:()=>observing,turn:a=>pan=a
}`
const code=es.buildSync({stdin:{contents:source,resolveDir:process.cwd()+'/src'},bundle:true,minify:true,write:false}).outputFiles[0].text
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const unsupported=await b.newPage()
 await unsupported.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   return type==='webgl2'?null:original.call(this,type,...args)
  }
 })
 await unsupported.goto(url)
 assert.match(await unsupported.innerText('[role=alert]'),/WebGL2 not available/)
 await unsupported.close()
 console.log('PASS WebGL2 fallback')
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await p.addInitScript(()=>{window.requestAnimationFrame=fn=>window.advance=fn})
 async function start(mode='team'){
  await p.goto(url)
  await p.waitForFunction(()=>!document.getElementById('start').disabled,null,{polling:80,timeout:30000})
  await p.evaluate(mode=>{
   window.now=performance.now()
   window.tick=(count=1,ms=100)=>{for(let i=0;i<count;i++)advance(now+=ms)}
   window.key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
   document.querySelector('#role').value=mode
   document.querySelector('#start').click()
   if(!document.querySelector('#intro').open||document.querySelectorAll('#cards section').length!==3)throw Error('Missing briefing')
   if(graphicsCheck.textContent!=='Graphics ready'||!audioCheck.textContent||!inputCheck.textContent)throw Error('Missing preflight')
   const headings=[...document.querySelectorAll('#cards b')].map(el=>el.textContent.slice(2).trim())
   {
    if(headings.join('|')!=='Find her|Don’t scare her|Guide her home')throw Error('Unexpected onboarding order')
    const plan=document.querySelector('#plan').textContent
    if(!plan.includes(mode==='versus'?'evade for 3 minutes':'Click Guide'))throw Error('Incorrect role instructions')
   }
   if(!document.querySelector('#briefLoss').textContent.includes('third bolt')||!document.querySelector('#briefWin').textContent.includes('enclosure'))throw Error('Missing pre-game outcomes')
   tick(1,12000)
   if(!document.querySelector('#versus').hidden)throw Error('Timer started during briefing')
   document.querySelector('#begin').click();tick()
   if(document.querySelector('#intro').open)throw Error('Briefing did not close')
  },mode)
 }
 // Exercise the real offline file, including graphics, without the probes.
 await start()
 await p.evaluate(()=>{key('KeyG');tick(2)})
 assert.equal(await p.isVisible('#versus'),true)
 assert.match(await p.innerText('#vitals'),/Stress/)
 if(process.env.MAP_CHECK){await p.evaluate(()=>{key('KeyT');key('KeyU');tick(2)});await p.screenshot({path:'../../work/calm.jpg'})}
 if(process.env.PREVIEW)await p.screenshot({path:'preview.jpg',quality:92})
 await p.evaluate(()=>tick(1,180000))
 const result=async expected=>{
  assert.equal(await p.isVisible('#end'),true)
  assert.equal(await p.innerText('#end h1'),expected)
  assert.deepEqual(errors,[])
  const rules=fs.readFileSync('DESIGN.md','utf8').split('## Match rules')[1].split('## Skilled play')[0].split(/\r?\n/).filter(l=>l.startsWith('- ')).map(l=>l.slice(2))
  assert.deepEqual(await p.locator('#exact li').allTextContents(),rules)
  assert.equal(await p.locator('#stars .earned').count(),['Guided home','Sedated safely'].includes(expected)?3:0)
  console.log('PASS',expected)
 }
 await result('Timeout')
 if(process.env.REPORT)await p.screenshot({path:'../Report.jpg'})
 // Substitute a diagnostic script for further deterministic simulation.
 const html=fs.readFileSync('Chase.html','utf8')
 const delimiter='</script><script>'
 const split=html.lastIndexOf(delimiter)
 assert.ok(split>0)
 const fixture=html.slice(0,split+delimiter.length)+code.replaceAll('</script','<\\/script')+'</script>'
 await p.route('**/Chase.html',route=>route.fulfill({contentType:'text/html',body:fixture}))
 const state=()=>p.evaluate(()=>testRescue.state())
 await start('search')
 assert.equal(await p.getAttribute('#versus','data-camera'),'lead')
 await p.evaluate(()=>{key('KeyE');key('KeyE',false)})
 const nearPrint=await state()
 assert.ok(nearPrint.clue.at<0&&nearPrint.pingZ>=-25)
 await p.evaluate(()=>{key('KeyY');key('KeyY',false)})
 const scanned=await state()
 assert.ok(scanned.clue.at>nearPrint.clue.at&&scanned.pingZ<nearPrint.pingZ)
 assert.notEqual(scanned.pingZ,scanned.z)
 assert.ok(scanned.scannerAt>scanned.time)
 console.log('PASS local inspection and historical track scan')
 await p.evaluate(()=>{key('KeyM');tick();key('KeyM',false)})
 assert.ok(await p.isVisible('#calm'))
 assert.match(await p.innerText('#trend'),/Running N .*ago/)
 await p.evaluate(()=>{
  const heat=document.querySelector('#heat'),r=heat.getBoundingClientRect()
  // (0,-32) is 10 m due north of the initial ranger position.
  heat.dispatchEvent(new MouseEvent('click',{clientX:r.left+.44*r.width,clientY:r.top+.29*r.height}))
  tick()
 })
 assert.match(await p.innerText('#pinHint'),/Ahead · 1[01] m/)
 await p.click('#clearPin')
 assert.equal(await p.isVisible('#clearPin'),false)
 console.log('PASS field map waypoint bearing and clear')
 await p.evaluate(()=>{key('KeyM');key('KeyM',false);key('KeyW');tick(6);key('KeyW',false)})
 assert.ok((await state()).rz< -23)
 const searchRun=await p.evaluate(()=>{
  const g=testRescue
  let walking=false
  for(let i=0;i<1770&&!g.state().resolved;i++){
   const s=g.state()
   if(s.found){
    key('KeyG')
    if(g.routeNoise()>=0)document.querySelector('#quietNow').click()
    if(s.dist<6||s.stress>=50)walking=false
    else if(s.dist>9)walking=true
    key('KeyB');key('ArrowUp',walking)
   }
   tick()
  }
  return g.state()
 })
 console.log('Forest Search finish',searchRun.time)
 assert.equal(searchRun.resolved,'Guided home')
 await start('versus')
 const before=await state()
 await p.evaluate(()=>{key('KeyW');key('ArrowUp');tick(6);key('KeyW',false);key('ArrowUp',false)})
 const after=await state()
 assert.ok(after.rz>before.rz&&after.z<before.z)
 console.log('PASS independent local controls')
 const look=await p.evaluate(()=>{
  const view=document.querySelector('#view')
  const start=testRescue.state()
  key('KeyF')
  view.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,movementX:100,movementY:50}))
  const moved=testRescue.state()
  key('KeyM')
  view.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,movementX:50,movementY:50}))
  const map=testRescue.state()
  return moved.pan<start.pan&&moved.tilt<start.tilt&&map.pan===moved.pan&&map.tilt===moved.tilt
 })
 assert.ok(look,'Mouse turns on both axes and stops while the map is open')
 console.log('PASS ranger mouse look')
 await start('versus')
 await p.evaluate(()=>{
  const g=testRescue
  g.setup({rx:6,rz:16,still:2,stress:25})
  g.turn(-Math.PI/2)
  key('KeyO');tick(3)
 })
 await p.locator('#view').dispatchEvent('pointerdown',{button:0,clientX:960})
 const clickState=await state()
 assert.equal(clickState.resolved,'Sedated safely',JSON.stringify(clickState))
 console.log('PASS scoped veterinary click')
 await start('team')
 await p.evaluate(()=>{testRescue.setup({rz:13});tick(12)})
 assert.equal(await p.isVisible('#biteWarning'),false)
 await p.evaluate(()=>{testRescue.setup({rz:13.5});tick(5)})
 assert.equal(await p.isVisible('#biteWarning'),true)
 await p.evaluate(()=>{key('KeyS');tick(5);key('KeyS',false)})
 assert.equal(await p.isVisible('#biteWarning'),false)
 assert.equal((await state()).resolved,'')
 await p.evaluate(()=>{testRescue.setup({rz:13.5});tick(10)})
 assert.ok((await state()).dist<2.5)
 await p.evaluate(()=>tick(3))
 await result('Ranger bitten')
 console.log('PASS safe boundary, retreat and bite lunge')
 await start()
 assert.equal(await p.evaluate(()=>{
  for(let i=0;i<60;i++)testRescue.adaptive(.06)
  return document.querySelector('#quality').value
 }),'.7')
 console.log('PASS preflight and sustained FPS fallback')
 assert.equal(await p.isVisible('#guideBtn.pulse'),true)
 assert.match(await p.innerText('#spacingLabel'),/In range/)
 await p.click('#guideBtn')
 await p.evaluate(()=>tick())
 assert.match(await p.innerText('#spacingLabel'),/Following/)
 const walk=await p.locator('#walk').boundingBox()
 await p.mouse.move(walk.x+10,walk.y+10)
 // Guide and Walk alone cannot bypass the two noise sources.
 for(const [zone,id] of [[0,'trailCrew'],[1,'gateCrew']]){
  await p.mouse.down()
  await p.evaluate(()=>{for(let i=0;i<160&&testRescue.routeNoise()<0;i++)tick();tick(3)})
  await p.mouse.up()
  assert.equal(await p.evaluate(()=>testRescue.routeNoise()),zone)
  assert.equal((await state()).resolved,'')
  assert.equal(await p.isVisible('#quietNow'),true)
  if(zone===0){
   assert.match(await p.innerText('#quietNow'),/Trail/)
   await p.click('#quietNow')
  }else{
   await p.click('#mapBtn')
   await p.evaluate(()=>tick(2))
   assert.equal(await p.isVisible('#'+id+'.pulse'),true)
   await p.click('#'+id)
  }
  assert.equal(await p.evaluate(()=>testRescue.crew()),zone)
  await p.evaluate(()=>tick())
  assert.equal(await p.evaluate(()=>testRescue.noiseAt(0,testRescue.crew()?26.8:20)),0)
  await p.mouse.move(walk.x+10,walk.y+10)
 }
 await p.mouse.down()
 await p.evaluate(()=>tick(90))
 await p.mouse.up()
 await result('Guided home')
 await p.evaluate(()=>tick(45))
 assert.equal((await state()).done,true)
 assert.equal(await p.getAttribute('#end','data-home'),'true')
 assert.match(await p.innerText('#skills'),/Saved/)
 assert.ok(await p.evaluate(()=>testRescue.skills.quiet>0))
 await start()
 await p.evaluate(()=>{key('ArrowUp');tick(9);key('ArrowUp',false);tick(5);key('KeyK')})
 assert.equal((await state()).interventionUsed,false)
 assert.equal((await state()).resolved,'')
 // Advance to the natural bamboo rest, then place the lead on the approach.
 await p.evaluate(()=>tick(1410))
 const restingTiger=await state()
 assert.ok(restingTiger.still>=1,JSON.stringify(restingTiger))
 await p.evaluate(({x,z})=>testRescue.setup({rx:x,rz:z+3}),restingTiger)
 assert.equal((await state()).reason,'')
 await p.evaluate(()=>key('KeyK'))
 await result('Sedated safely')
 assert.match(await p.innerText('#skills'),/Used safely/)
 await p.evaluate(()=>tick(2))
 await p.locator('#skipSleep').click()
 assert.equal((await state()).done,true)
 await start()
 await p.evaluate(()=>{testRescue.setup({x:-32});tick()})
 await result('Town breach')
 await start('versus')
 assert.equal((await state()).humanTiger,true)
 assert.equal(await p.isVisible('#spacing'),false)
 const eligibility=await p.evaluate(()=>{
  const g=testRescue, checks=[]
  for(const [stress,still,rz] of [[50,1,8],[49,.99,8],[49,1,7.99],[49,1,8]]){
   g.setup({stress,still,rz});checks.push(g.state().reason)
  }
  g.setup({stress:25,still:0,rz:5})
  return checks
 })
 assert.deepEqual(eligibility,['Wait for stress below 50','Wait for 1s stillness','Outside 8 m',''])
 await p.evaluate(()=>{key('KeyK');key('KeyK')})
 assert.equal((await state()).stress,60)
 await p.evaluate(()=>{testRescue.setup({rz:10,still:1,stress:49});key('KeyK')})
 assert.equal((await state()).resolved,'')
 await p.evaluate(()=>{testRescue.setup({stress:99,rz:23});testRescue.turn(Math.PI);key('KeyU');tick()})
 let s=await state()
 assert.ok(s.kick>.6)
 assert.equal(s.hearts,2);assert.equal(s.stress,60);assert.equal(s.boltUntil-s.time,2)
 await p.evaluate(()=>tick(10))
 assert.equal((await state()).kick,0)
 assert.ok((await state()).z<16)
 assert.equal((await state()).hearts,2)
 await p.evaluate(()=>{tick(12);testRescue.pressure(100);tick(21);testRescue.pressure(100)})
 await result('Welfare failure')
 await start('versus')
 await p.evaluate(()=>{testRescue.setup({stress:25,rz:11});key('KeyS');tick(2)})
 assert.ok((await state()).stress>25)
 await p.evaluate(()=>{key('KeyS',false);tick(5)})
 assert.ok((await state()).stress<25)
 await p.evaluate(()=>tick(1,179999-testRescue.state().time*1000))
 assert.equal((await state()).resolved,'')
 await p.evaluate(()=>tick(1,1.01))
 await result('Timeout')
 assert.match(await p.innerText('#end'),/EVADED/)
 // No movement or tools. Advance the animation clock without touching game state.
 await start('versus')
 assert.equal((await state()).time,0)
 await p.evaluate(()=>tick(179,1000))
 assert.equal((await state()).resolved,'')
 await p.evaluate(()=>tick(1,1000))
 assert.equal((await state()).time,180)
 await result('Timeout')
 await p.evaluate(()=>tick(5))
 assert.equal((await state()).resolved,'Timeout')
 console.log('PASS idle automatic finish at exactly 180 seconds and role-specific onboarding')
 await start('versus')
 const field=await p.evaluate(()=>{
  const g=testRescue
  g.setup({rz:0});key('KeyT');key('KeyU');tick()
  const quiet=g.observing()&&g.state().stress<25&&g.noiseAt(0,16)===0&&!document.querySelector('#calm').hidden
  g.setup({z:26});tick()
  const lost=!g.observing()
  key('Digit1');key('Digit2');tick()
  const combined=g.noiseAt(0,3)>75&&g.barrierNear(0,3,.1)
  tick(22)
  const expired=g.noiseAt(0,0)<6
  tick(100);key('KeyT')
  return [quiet,lost,combined,expired,!g.barrierNear(0,3,.1),document.querySelector('#calm').hidden]
 })
 assert.deepEqual(field,[true,true,true,true,true,true])
 console.log('PASS Calm Map and equipment')
 const marks=await p.evaluate(()=>{
  const g=testRescue
  const edge=g.skills.edge
  g.setup({x:-25,stress:51});g.skillTick(0,0);g.setup({stress:39});g.skillTick(0,0);g.skillTick(0,0)
  tick(10)
  return [edge>0,g.skills.releases,Math.round(g.skills.road*100),g.rating(true,0,5),g.rating(true,1,5),g.rating(true,0,5.001),g.rating(false,0,0)]
 })
 assert.deepEqual(marks,[true,1,100,[true,true,true],[true,false,true],[true,true,false],[false,false,false]])
 console.log('PASS skill measurements, scoring boundaries and shared rules')
 await start()
 const stages=await p.evaluate(()=>{
  const go=t=>{tick(1,t*1000-testRescue.state().time*1000);return testRescue.state()}
  const samples=[0,29.999,30,119.999,120,149.999,150,175].map(go)
  testRescue.setup({stress:84});testRescue.pressure(1)
  return [...samples,testRescue.state()]
 })
 assert.deepEqual(stages.map(s=>s.act),[1,1,2,2,3,3,4,4,4])
 assert.ok(stages[0].fog>stages[3].fog)
 assert.ok(stages[0].pace<stages[2].pace&&stages[4].pace>stages[2].pace)
 assert.equal(stages[5].road,0)
 assert.ok(stages[6].road>7&&stages[7].dusk<stages[6].dusk)
 assert.equal(stages[5].threshold,100)
 assert.equal(stages[6].threshold,85)
 assert.equal(stages[8].hearts,2)
 await start()
 const approach=await p.evaluate(()=>{
  tick(1200);const a=testRescue.state()
  tick(301);const b=testRescue.state()
  tick(299);return [a.x,b.x,b.act,b.resolved,testRescue.state().resolved]
 })
 assert.ok(approach[1]<approach[0]&&approach[1]<-20)
 assert.deepEqual(approach.slice(2),[4,'','Town breach'])
 await start()
 await p.evaluate(()=>{testRescue.setup({rz:15});tick()})
 assert.match(await p.innerText('#spacingLabel'),/Too close/)
 await p.evaluate(()=>{testRescue.setup({rz:0});tick()})
 assert.match(await p.innerText('#spacingLabel'),/Too far/)
 await p.evaluate(()=>{testRescue.setup({stress:65});tick()})
 assert.match(await p.innerText('#spacingLabel'),/Needs quiet/)
 await p.evaluate(()=>{testRescue.pressure(100);tick()})
 assert.match(await p.innerText('#spacingLabel'),/Bolting/)
 console.log('PASS rescue spacing and welfare prompts')
 await start()
 await p.evaluate(()=>{
  const g=testRescue
  g.setup({x:0,z:15,rx:0,rz:7,stress:25})
  g.practice()
  g.setup({stress:60})
 })
 assert.equal((await p.evaluate(()=>testRescue.bond())).trust,100)
 await p.evaluate(()=>testRescue.welfare(.1,0,false))
 assert.deepEqual(await p.evaluate(()=>testRescue.bond()),{trust:0,calls:1,active:true})
 assert.ok((await state()).stress<59)
 await p.evaluate(()=>testRescue.welfare(.1,1,false))
 assert.equal((await p.evaluate(()=>testRescue.bond())).active,false)
 console.log('PASS quiet guiding, calming call and movement interruption')
 await start('versus')
 await p.click('#advanced')
 await p.evaluate(()=>tick(1,150000))
 assert.equal((await state()).act,4)
 assert.equal(await p.innerText('#panelClock'),'LIVE · 0:30 remaining')
 await p.evaluate(()=>tick(1,30000))
 await result('Timeout')
 assert.equal(await p.isVisible('#pause'),false)
 console.log('PASS live competition deadline inside Advanced')
 console.log('PASS four acts, traffic, lighting and final bolt threshold')
 await start('field')
 assert.ok((await state()).kit)
 assert.equal((await state()).turnBones,8)
 await p.evaluate(()=>{key('KeyO');tick(3)})
 assert.ok((await state()).lift>.9)
 await p.evaluate(()=>{key('KeyO',false);key('KeyO');tick(3)})
 assert.ok((await state()).lift<.1)
 if(fs.existsSync("docs/assets/rescueLead.glb"))assert.ok((await state()).leadLoaded,'Expected rigged commander')
 for(const camera of ['tiger','lead','split','tiger']){
  assert.equal(await p.getAttribute('#versus','data-camera'),camera)
  await p.evaluate(()=>document.querySelector('#switchCamera').click())
 }
 const run=await p.evaluate(()=>{
  const g=testRescue,stops=[]
  let walking=false
  key('KeyG');key('KeyB')
  for(let i=0;i<1750&&!g.state().resolved;i++){
   const s=g.state(),zone=g.routeNoise()
   if(zone>=0&&s.transfer===-1){
    key('KeyT');key('KeyT',false)
    const post=document.querySelector('#dispatch .pulse')
    if(!post||post.disabled)throw Error('Missing dispatch prompt at '+zone)
    stops.push(post.id)
    post.click()
    if(g.crew()!==-1||g.state().transfer!==zone)throw Error('Incorrect crew transfer')
   }
   if(zone>=0||s.transfer>=0||s.dist<6.3||s.stress>=50)walking=false
   else if(s.dist>=8.6)walking=true
   key('ArrowUp',walking);tick()
  }
  return {stops,s:g.state()}
 })
 assert.deepEqual(run.stops,['groveCrew','bendCrew','trailCrew','gateCrew'])
 assert.ok(run.s.time>30&&run.s.time<180&&run.s.resolved,JSON.stringify(run.s))
 await result('Guided home')
 console.log('PASS Expedition cameras, keyboard steering and four crew transfers')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
