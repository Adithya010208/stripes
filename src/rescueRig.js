import {veterinaryKit} from './veterinaryKit.js'
import {Box3,Quaternion,Vector3,Group} from 'three'

// Aim in model space, preserving each ValveBiped joint's original roll.
export function rescueRig(model){
 const root=new Group()
 root.add(model)
 model.updateMatrixWorld(true)
 const bounds=new Box3().setFromObject(model,true)
 const scale=1.91/(bounds.max.y-bounds.min.y)
 model.scale.multiplyScalar(scale)
 model.position.y=-bounds.min.y*scale
 model.traverse(o=>{
  if(o.isMesh){
   o.castShadow=true
   o.material.color.setScalar(1.35)
   o.material.emissiveMap=o.material.map
   o.material.emissive.setScalar(.22)
  }
 })
 const v=new Vector3(),q=new Quaternion()
 const point=b=>b.getWorldPosition(new Vector3())
 function limb(side,a,b){
  const bone=n=>model.getObjectByName('ValveBipedBip01_'+side+'_'+n)
  const joint=bone(a),dir=point(bone(b)).sub(point(joint)).normalize()
  const parent=joint.parent.getWorldQuaternion(new Quaternion())
  const rest=joint.quaternion.clone(),inv=parent.clone().invert()
  const delta=new Quaternion()
  return (x,y,z,above)=>{
   delta.setFromUnitVectors(dir,v.set(x,y,z).normalize())
   if(above)delta.premultiply(q.copy(above).invert())
   joint.quaternion.copy(inv).multiply(delta).multiply(parent).multiply(rest)
   return delta
  }
 }
 const sides=['L','R'].map((side,i)=>({
  sign:i?-1:1,arm:limb(side,'UpperArm','Forearm'),hand:limb(side,'Forearm','Hand'),
  leg:limb(side,'Thigh','Calf'),shin:limb(side,'Calf','Foot')
 }))
 const kit=veterinaryKit()
 root.add(kit)
 const grip=model.getObjectByName('ValveBipedBip01_R_Hand')
 const a=new Vector3(),b=new Vector3(),start=new Vector3(),rotation=new Quaternion()
 root.userData.animate=(phase,pace,run,time,raise=0,strafe=0,kick=0,pitch=0)=>{
  const wave=Math.sin(phase)*pace
  model.position.y=-bounds.min.y*scale-.035*wave*wave+.003*Math.sin(time*3)
  for(const {sign:s,arm,hand,leg,shin} of sides){
   const swing=s*wave*(run?.67:.43),bend=Math.max(0,s*Math.cos(phase))*pace
   const lateral=strafe*swing,step=swing*(1-Math.abs(strafe))
   const upper=leg(.09*s+lateral,-1,.09+step)
   shin(.05*s+lateral,-1,-.13+step-bend*(run?1.15:.58),upper)
   const rest=1-raise
   const shoulder=arm(s*(.33-(s>0?.56:.12)*raise),-1,rest*(-.18-step)+raise*((s>0?1.85:.43)-kick*.21))
   hand(-s*(.11+raise*(s>0?.99:.15)),rest*(-1)+raise*((s>0?.48:1.17)+pitch+kick*.15),
    rest*(.48-step+(run?1.1*pace:0))+raise,shoulder)
  }
  kit.userData.pose(model.position.y+bounds.min.y*scale)
  if(raise>0){
   start.copy(kit.position);rotation.copy(kit.quaternion)
   root.worldToLocal(grip.getWorldPosition(a))
   b.set(.035,Math.sin(pitch),Math.cos(pitch)).add(a)
   kit.userData.pose(0,a,b)
   kit.rotateX(-kick*.09)
   kit.translateZ(-kick*.042)
   kit.position.lerp(start,1-raise)
   kit.quaternion.slerp(rotation,1-raise)
  }
 }
 root.userData.animate(0,0,false,0)
 return root
}
