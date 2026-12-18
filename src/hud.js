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
 const hint=bolting?'Release Walk and let him settle.'
  :station?'Release Walk · '+($('calm').hidden?'Map → ':'')+'Quiet '+station
  :stress>=50?'Stop and give him quiet until stress falls below 50.'
  :distance<3?'Back away with â†“ or turn and walk.'
  :distance>14?'Walk closer to T37.'
  :!active?'Click Guide to call T37 home.'
  :distance<6?'Release Walk and give him room.'
  :distance>=12&&!moving?'Hold Walk to stay in range.'
  :expedition&&!moving&&distance>=8.4?'Hold Walk to follow the bend.':first?(moving?'Stay 3–14 m behind him.':'Hold Walk to follow quietly.'):''
 hudText('tips',hint)
}
