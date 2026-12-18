import * as T from 'three'
export function aim(e,{aimScale,scope,scopeGain,fineAim,rangerCam,pan,tilt,pi}){
 const sensitivity=.00215*aimScale*(scope?scopeGain:1)*(fineAim?.38:1)*Math.tan(rangerCam.fov*pi/360)/Math.tan(65*pi/360)
 pan-=e.movementX*sensitivity
 tilt=T.MathUtils.clamp(tilt-e.movementY*sensitivity,-1.1,1.1)
 return [pan,tilt]
}
