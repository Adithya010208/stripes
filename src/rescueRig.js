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
 const wrists=['R','L'].map(side=>model.getObjectByName('ValveBipedBip01_'+side+'_Hand'))
 const a=new Vector3(),b=new Vector3()
 root.userData.animate=(phase,pace,run,time,ready=false)=>{
  const wave=Math.sin(phase)*pace
  model.position.y=-bounds.min.y*scale-.035*wave*wave+.003*Math.sin(time*3)
  for(const {sign:s,arm,hand,leg,shin} of sides){
   const swing=s*wave*(run?.67:.43),bend=Math.max(0,s*Math.cos(phase))*pace
   const upper=leg(.09*s,-1,.09+swing)
   shin(.05*s,-1,-.13+swing-bend*(run?1.15:.58),upper)
   if(ready){
    const shoulder=arm(.22*s,-1,s>0?.65:.06)
    hand(s>0?-.66:.36,s>0?.22:.48,1,shoulder)
    continue
   }
   const shoulder=arm(.33*s,-1,-.18-swing)
   hand(-.11*s,-1,.48-swing+(run?1.1*pace:0),shoulder)
  }
  if(ready){
   root.worldToLocal(wrists[0].getWorldPosition(a))
   root.worldToLocal(wrists[1].getWorldPosition(b))
   kit.userData.pose(0,a,b)
  }else kit.userData.pose(model.position.y+bounds.min.y*scale)
 }
 root.userData.animate(0,0,false,0)
 return root
}
