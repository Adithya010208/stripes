import {Group,Mesh,MeshStandardMaterial,BoxGeometry,CylinderGeometry,Matrix4,Vector3} from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// Local +Z follows the barrel. Batch rigid details into one mesh per finish.
export function veterinaryKit(){
 const kit=new Group(),parts=new Map()
 kit.name='Veterinary dart rifle'
 const carbon=0x252929,alloy=0x697478,orange=0xff7620,rubber=0x111417,glass=0x126478
 function add(g,c,x,y,z,a=0){
  g.rotateX(a).translate(x,y,z)
  if(!parts.has(c))parts.set(c,[])
  parts.get(c).push(g.index?g.toNonIndexed():g)
 }
 const block=(c,x,y,z,w,h,d,a=0)=>add(new RoundedBoxGeometry(w,h,d,1,.008),c,x,y,z,a)
 const tube=(c,y,z,r,d,r2=r)=>add(new CylinderGeometry(r2,r,d,16),c,0,y,z,Math.PI/2)
 block(carbon,0,-.024,-.194,.049,.063,.239)
 block(orange,0,-.047,-.26,.05,.10,.12,-.12)
 block(rubber,0,-.047,-.327,.057,.129,.023,-.12)
 block(rubber,0,-.093,-.028,.045,.126,.052,.34)
 block(alloy,0,-.078,.038,.014,.012,.073)
 block(alloy,0,-.055,.071,.014,.058,.012)
 block(carbon,0,0,.045,.062,.074,.25)
 block(orange,0,-.026,.224,.064,.068,.219)
 for(let i=0;i<8;i++)block(rubber,0,-.038,.16+i*.019,.066,.041,.007)
 tube(alloy,.01,.417,.017,.53)
 tube(carbon,-.033,.394,.023,.16)
 tube(orange,.01,.653,.022,.068)
 tube(rubber,.01,.688,.023,.012)
 tube(carbon,.01,.695,.016,.003)
 for(const z of [-.049,.069]){
  block(rubber,0,.058,z,.035,.055,.028)
  tube(alloy,.09,z,.024,.024)
 }
 tube(carbon,.09,.01,.017,.24)
 tube(carbon,.09,-.13,.029,.065)
 tube(alloy,.09,.125,.018,.05,.035)
 tube(rubber,.09,.175,.035,.055)
 tube(glass,.09,.204,.03,.003)
 tube(glass,.09,-.164,.024,.003)
 add(new CylinderGeometry(.016,.016,.03,12),rubber,0,.114,0)
 for(const s of [-1,1]){
  add(new BoxGeometry(.002,.041,.014),0xffffff,s*.032,0,.01)
  add(new BoxGeometry(.002,.014,.041),0xffffff,s*.032,0,.01)
 }
 for(const [color,geos] of parts){
  const metal=color===alloy
  const m=new Mesh(mergeGeometries(geos),new MeshStandardMaterial({color,metalness:metal?.58:.12,roughness:metal?.32:.64}))
  kit.add(m)
  geos.forEach(g=>g.dispose())
 }
 const axis=new Vector3(),right=new Vector3(),up=new Vector3(),basis=new Matrix4()
 kit.userData.pose=(lift,a,b)=>{
  if(!a){
   kit.position.set(-.071,1.26,-.36)
   kit.rotation.set(-.91,Math.PI/2,0,'YXZ')
   kit.position.y+=lift
   return
  }
  axis.subVectors(b,a).normalize()
  right.set(axis.z,0,-axis.x).normalize()
  up.crossVectors(axis,right)
  kit.quaternion.setFromRotationMatrix(basis.makeBasis(right,up,axis))
  kit.position.copy(a).addScaledVector(up,.064).addScaledVector(axis,.025)
 }
 return kit
}
