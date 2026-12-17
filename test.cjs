const {chromium}=require('playwright-core')
;(async()=>{const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{let p=await b.newPage({viewport:{width:1100,height:640}});p.on('pageerror',e=>{console.error(e);process.exitCode=1});p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
await p.addInitScript(()=>window.requestAnimationFrame=f=>window.next=f)
async function start(){
await p.goto(require('url').pathToFileURL(process.cwd()+'/Chase.html').href)
await p.waitForFunction(()=>!document.querySelector('#start').disabled,null,{polling:100,timeout:15000})
await p.evaluate(()=>{window.t=performance.now();window.step=(d=33)=>next(t+=d);document.querySelector('#start').click();step();step()})}
async function snap(n){await p.screenshot({path:'test-shot-'+n+'.jpg'})}
await start();await snap(1)
await p.keyboard.press('p');console.log('pause',await p.isVisible('#pause'));await p.keyboard.press('p')
await p.evaluate(()=>step());await p.keyboard.down('ArrowRight');await p.evaluate(()=>step(100));await p.keyboard.up('ArrowRight');await p.keyboard.press('u');await p.keyboard.press('o')
for(let i=0;i<3;i++){await p.mouse.click(825,320);await p.mouse.click(825,320);await p.evaluate(()=>step());console.log(await p.evaluate(()=>[vitals.textContent,hitmsg.textContent,outcome.textContent]));if(!i)await snap(2);await p.evaluate(()=>step(3100))}
await p.evaluate(()=>step(3000));await snap(3);await p.evaluate(()=>step(4000));require('node:assert').match(await p.innerText('#end'),/Commander wins/)
await start();await p.keyboard.down('w');await p.keyboard.down('ArrowLeft');await p.evaluate(()=>step(500));await p.mouse.click(850,300);await p.evaluate(()=>step());console.log(await p.innerText('#hitmsg'));await p.evaluate(()=>{step(180000);step(2100)});require('node:assert').match(await p.innerText('#end'),/Tiger wins/)
}finally{await b.close()}})()


