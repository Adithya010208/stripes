const $=id=>document.getElementById(id)
export function hudText(id,s){let e=$(id);if(e.textContent!==s)e.textContent=s}
export function showCoach(distance,{expedition,station,bolting,followGuide,keys,time,humanTiger,stress,walkHeld,scope}){
 const active=followGuide||!!keys.KeyG
 const first=time<20&&!humanTiger
 const guideHint=!station&&!bolting&&first&&!active&&stress<50&&distance>=3&&distance<=14
 const walkHint=!station&&!bolting&&first&&active&&!walkHeld&&!keys.ArrowUp&&distance>=9&&stress<50
 $('guideBtn').classList.toggle('pulse',guideHint)
 $('walk').classList.toggle('pulse',walkHint)
 for(const [id,on] of [['walk',walkHeld],['guideBtn',active],['mapBtn',!$('calm').hidden],['lookBtn',scope]]){
  if($(id).getAttribute('aria-pressed')!==String(on))$(id).setAttribute('aria-pressed',on)
 }
 // The 0–20 m rail marks the same 3–14 m band used by the AI.
 const rail=$('spacing')
 if(rail.hidden!==humanTiger)rail.hidden=humanTiger
 if(humanTiger){hudText('tips','');return}
 const blocked=!!station||bolting||stress>=50
 const outside=distance<3||distance>14
 const warn=String(blocked||outside)
 if(rail.dataset.warn!==warn)rail.dataset.warn=warn
 const pin=Math.min(100,Math.round(distance*5))+'%'
 if($('spacingPin').style.left!==pin)$('spacingPin').style.left=pin
 const status=bolting?'Bolting':station?'Noise ahead':stress>=50?'Needs quiet':distance<3?'Too close':distance>14?'Too far':active?'Following':'In range'
 hudText('spacingLabel',status+' · '+distance.toFixed(1)+' m · '+(expedition?'Quiet at 6–11 m':'Aim for 3–14 m'))
 const moving=walkHeld||keys.ArrowUp
 const hint=bolting?'Release Walk and let her settle.'
  :station?'Release Walk · '+($('calm').hidden?'Send crew to ':'Quiet ')+station
  :stress>=50?'Stop and give her quiet until stress falls below 50.'
  :distance<3?'Hold ↓ to back away.'
  :distance>14?'Walk closer to the tiger.'
  :!active?'Click Guide to call the tiger home.'
  :distance<6?'Release Walk and give her room.'
  :distance>=12&&!moving?'Hold Walk to stay in range.'
  :expedition&&!moving&&distance>=8.4?'Hold Walk to follow the bend.'
  :moving&&keys.ArrowUp&&!keys.KeyB?'Hold B to walk quietly.'
  :first?(moving?'Release Walk at 6 m.':distance<9?'Wait until 9 m, then hold Walk.':'Hold Walk to follow quietly.'):''
 hudText('tips',hint)
}
