import {veterinaryKit} from './veterinaryKit.js'
import {Box3,Quaternion,Vector3,Group,Mesh,MeshStandardMaterial,CylinderGeometry} from 'three'

// Retarget the survival character from its bind pose, preserving joint roll.
export function rescueRig(model){
 const root=new Group()
 root.add(model)
 model.updateMatrixWorld(true)
 const bounds=new Box3().setFromObject(model,true)
 const scale=1.91/(bounds.max.y-bounds.min.y)
 model.scale.multiplyScalar(scale)
 model.position.y=-bounds.min.y*scale
 const colors={Jacket:0x586837,Gloves:0x312c22,Jeans:0x675c3c,Backpack:0x384127,Shoes:0x37271b,Eye:0x22150e,Eyebrows:0x301f14,Body3:0xa36242}
 model.traverse(o=>{
  if(o.isMesh){
   o.castShadow=true
   o.material.color.setHex(colors[o.material.name.replace('Ranger_','')]??0x526243)
   o.material.roughness=.85
   o.material.emissive.copy(o.material.color).multiplyScalar(.16)
  }
 })
 root.updateMatrixWorld(true)
 const head=model.getObjectByName('head')
 const hat=new Group()
 hat.name='Ranger hat'
 // Fit the oval crown over the scalp, which is forward of the neck pivot.
 for(const [radius,height,y,color,depth] of [[.196,.012,0,0x354026,1.13],[.117,.126,.062,0x59683e,1.22],[.12,.031,.023,0x32291e,1.22],[.12,.005,.041,0xba9453,1.22]]){
  const part=new Mesh(new CylinderGeometry(radius*.94,radius,height,48),new MeshStandardMaterial({color}))
  part.scale.z=depth
  part.position.y=y;part.castShadow=true;hat.add(part)
 }
 root.add(hat)
 head.getWorldPosition(hat.position)
 hat.position.y=1.805
 hat.position.z=.04
 head.attach(hat)
 const v=new Vector3(),q=new Quaternion()
 const point=b=>b.getWorldPosition(new Vector3())
 function limb(side,a,b){
  const bone=n=>model.getObjectByName((n==='Forearm'?'lowerarm':n.toLowerCase())+'_'+side.toLowerCase())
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
 const grip=model.getObjectByName('hand_r')
 const a=new Vector3(),b=new Vector3(),start=new Vector3(),rotation=new Quaternion()
 root.userData.animate=(phase,pace,run,time,raise=0,strafe=0,kick=0,pitch=0)=>{
  const wave=Math.sin(phase)*pace
  model.position.y=-bounds.min.y*scale+(run?.055:.024)*wave*wave+.003*Math.sin(time*3)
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
