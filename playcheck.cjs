const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')

;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(process.cwd()+'/Chase.html').href)
  await page.waitForFunction(()=>!document.querySelector('#start').disabled,null,{polling:60})
  console.log(await page.evaluate(()=>{
   const gl=document.querySelector('#view').getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   return {menuMs:Math.round(performance.now()),renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)}
  }))
  const field=!process.env.QUICK
  await page.selectOption('#role',field?'field':'team')
  if(process.env.ECO)await page.selectOption('#quality','.7')
  if(process.env.RAIN)await page.selectOption('#climate','2')
  await page.click('#start')
  assert.equal(await page.innerText('#inputCheck'),'Input ready')
  await page.waitForTimeout(300)
  console.log(await page.innerText('#audioCheck'))
  if(process.env.CAPTURE)await page.screenshot({path:'../../work/brief-final.jpg'})
  await page.click('#begin')
  await page.waitForFunction(()=>document.querySelector('#vitals').innerText.includes('Stress'))
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  console.log('Offline park running')
  if(process.env.CAPTURE)await page.screenshot({path:'../../work/competition.jpg'})
  await page.click('#guideBtn')
  let walking=false,previous='',seen=[]
  const endTime=Date.now()+179000
  while(Date.now()<endTime){
   const [done,attention,tip,spacing,fps,clock]=await page.evaluate(()=>[
    !document.querySelector('#end').hidden,document.querySelector('#mapBtn').classList.contains('pulse'),
    document.querySelector('#tips').innerText,document.querySelector('#spacingLabel').innerText,
    document.querySelector('#fps').innerText,document.querySelector('#remain').innerText])
   if(done)break
   const distance=Number(spacing.match(/([0-9.]+) m/)?.[1])
   const stop=attention||/Hold position|needs quiet|bolting/i.test(tip+' '+spacing)||distance<6.1
   if(walking&&stop){await page.mouse.up();walking=false}
   if(attention){
    await page.click('#mapBtn')
    const post=page.locator('#dispatch .pulse')
    await post.waitFor({timeout:5000})
    const name=await post.innerText()
    console.log(name,fps,clock,spacing)
    if(process.env.CAPTURE&&!seen.length)await page.screenshot({path:'../../work/crew-final.jpg'})
    seen.push(name)
    await post.click()
    await page.waitForTimeout(350)
   }else if(!walking&&!stop&&distance>=8.4){
    await page.hover('#walk')
    await page.mouse.down()
    walking=true
   }
   if(previous!==tip&&/quiet|closer|back away/i.test(tip))console.log(clock,tip)
   previous=tip
   await page.waitForTimeout(180)
  }
  if(walking)await page.mouse.up()
  assert.equal(new Set(seen).size,field?4:2)
  console.log(await page.textContent('#remain'),await page.innerText('#end h1'),await page.innerText('#result'))
  assert.equal(await page.innerText('#end h1'),'Guided home')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
