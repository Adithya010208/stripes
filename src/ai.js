import * as T from 'three'
export function steer(d,wet,now,{boltUntil,pos,ranger,guiding,act,time,followGuide,keys,points,noiseAt,wrap,heading,tigerPace}){
 const bolt=now<boltUntil
 let dx=pos.x-ranger.x,dz=pos.z-ranger.z
 if(!bolt){
  if(guiding){
   // Approach the narrow gate along the centre of the existing open trail.
   const waypoint=pos.x< -23?[-22,-15]:pos.x< -12&&pos.z<4?[-15,5]:Math.abs(pos.x)>1.35&&pos.z<20?[0,16]:[0,30]
   dx=waypoint[0]-pos.x;dz=waypoint[1]-pos.z
   }else if(act>=3){
   // Follow the existing forest trail west before approaching the road.
   const west=pos.x> -14?[-15,5]:act===3||pos.z> -13&&pos.x> -22?[-22,-15]:[-34,-15]
   if(act===3&&Math.hypot(pos.x+22,pos.z+15)<1){return [heading,0]}
   dx=west[0]-pos.x;dz=west[1]-pos.z
  }else if(time<4||followGuide||keys.KeyG){return [heading,0]}
  else if(pos.z>17){dx=-pos.x;dz=16-pos.z}
  else {
   const stop=Math.floor((time-4)/10)%2?points[0]:points[1]
   dx=stop[0]-pos.x;dz=stop[1]-pos.z
   if(Math.hypot(dx,dz)<.8){return [heading,0]}
  }
 }
 // A bolt runs down the local pressure gradient when there is a clear bias.
 if(bolt){
  const ax=noiseAt(pos.x-1,pos.z)-noiseAt(pos.x+1,pos.z)
  const az=noiseAt(pos.x,pos.z-1)-noiseAt(pos.x,pos.z+1)
  if(Math.hypot(ax,az)>.1){dx=ax;dz=az}
 }
 const desired=Math.atan2(dx,dz)
 const turn=wrap(desired-heading),rate=bolt?7:2.6
 heading+=T.MathUtils.clamp(turn,-rate*d,rate*d)
 const speed=(wet?1.2:bolt?6:tigerPace()*(guiding?(act===1?1.12:1.85):1.38))*Math.max(0,Math.cos(turn))
 return [heading,speed]
}
