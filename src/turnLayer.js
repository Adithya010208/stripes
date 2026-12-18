import {Quaternion,Vector3,MathUtils} from 'three'

// Apply small offsets over the current animation, never over last frame's offsets.
export function turnLayer(model){
 const chain=[]
 for(const [name,gain] of [['Spine1',.055],['Spine2',.06],['Neck',.16],['Head',.075],['Tail',-.28],['Tail1',-.14],['Tail2',-.08],['Tail3',-.045]]){
  const joint=model.getObjectByName('Bip01_'+name)
  if(joint)chain.push({joint,gain,base:joint.quaternion.clone()})
 }
 let bend=0,lag=0,active=false
 const up=new Vector3(0,1,0),axis=new Vector3(),q=new Quaternion()
 return {
  count:chain.length,
  reset(){if(active)for(const {joint,base} of chain)joint.quaternion.copy(base);active=false},
  apply(rate,dt){
   bend=MathUtils.damp(bend,MathUtils.clamp(rate/2.2,-1,1),10,dt)
   lag=MathUtils.damp(lag,bend,4,dt)
   for(const {joint,gain,base} of chain){
    base.copy(joint.quaternion)
    axis.copy(up).applyQuaternion(joint.parent.getWorldQuaternion(q).invert())
    joint.quaternion.premultiply(q.setFromAxisAngle(axis,gain*(gain<0?lag:bend)))
   }
   active=true
  }
 }
}
