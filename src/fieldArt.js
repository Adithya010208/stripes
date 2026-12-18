import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Bake flat-colour accessories per joint. The animation hierarchy stays intact.
const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.76})
export function combineParts(group){
 const pieces=[]
 for(const child of group.children.slice()){
  if(child.isGroup){combineParts(child);continue}
  const m=child.material
  if(!child.isMesh||!m?.isMeshStandardMaterial||m.map||m.transparent||m.vertexColors||m.emissive.getHex())continue
  child.updateMatrix()
  const g=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone()
  g.applyMatrix4(child.matrix)
  const count=g.attributes.position.count
  const tint=new Float32Array(count*3)
  for(let i=0;i<count;i++)m.color.toArray(tint,i*3)
  g.setAttribute('color',new T.BufferAttribute(tint,3))
  g.deleteAttribute('uv')
  pieces.push(g)
  group.remove(child)
 }
 if(!pieces.length)return
 const mesh=new T.Mesh(mergeGeometries(pieces),fabric)
 mesh.castShadow=mesh.receiveShadow=true
 group.add(mesh)
}

const sphere=new T.SphereGeometry(1,12,8)
const cube=new T.BoxGeometry()
const mats=new Map()
function part(parent,geometry,color,x,y,z){
 if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color}))
 const body=new T.Mesh(geometry,mats.get(color))
 body.position.set(x,y,z);parent.add(body)
 return body
}
function box(p,color,x,y,z,w,h,d,r=0){
 const m=part(p,r?new RoundedBoxGeometry(w,h,d,1,r):cube,color,x,y,z)
 if(!r)m.scale.set(w,h,d)
 return m
}
function oval(p,c,x,y,z,w,h,d){
 const m=part(p,sphere,c,x,y,z)
 m.scale.set(w,h,d)
 return m
}

export function decorateOfficer(man,head,side){
 const trim=0x2c3931,olive=0x586144,webbing=0x847552,reflective=0xf4cc67
 // Canvas rucksack with a roll, compression straps, belt and bottle.
 box(man,olive,0,1.22,-.246,.307,.28,.102,.035)
 box(man,trim,0,1.25,-.304,.262,.013,.012)
 oval(man,webbing,0,1.43,-.214,.20,.061,.068)
 box(man,reflective,0,1.32,-.299,.225,.035,.012)
 box(man,trim,0,1.024,-.205,.234,.062,.061,.017)
 oval(man,0x4f635a,.185,1.11,-.187,.047,.114,.048)
 box(man,0x222720,.185,1.225,-.187,.049,.036,.05,.006)
 for(const k of [-1,1]){
  box(man,trim,k*.094,1.225,-.298,.025,.269,.015)
  box(man,0xaba47d,k*.094,1.178,-.308,.04,.035,.015,.004)
  box(man,trim,k*.094,1.43,-.22,.031,.131,.134,.014)
  box(man,webbing,k*.069,1.426,.112,.116,.075,.024,.008).rotation.z=k*.48
  box(man,0xb8b17f,k*.135,1.473,.011,.049,.008,.049)
  const sleeve=man.getObjectByName('sleeve'+k)
  box(sleeve,trim,k*.088,-.05,.009,.017,.086,.079,.006)
  box(sleeve,reflective,k*.098,-.036,.009,.005,.015,.058)
  for(let j=0;j<4;j++)oval(sleeve,side>0?0x925e41:0x75472c,-k*.069,-.203+j*.016,.245,.026,.012,.031)
  oval(head,0x181b16,k*.085,.056,.039,.017,.034,.045)
  oval(head,0x452e22,k*.031,-.034,.114,.034,.009,.006).rotation.z=k*-.21
 }
 box(head,0x2f392a,0,.068,.108,.169,.009,.02,.004)
 box(man,0xf7d67d,-.053,1.383,.144,.087,.022,.008)
}

export function installPosts(scene,stations,solid,blocked,shadow){
 const casing=0x3c5046,dark=0x182722,brass=0xc18d42
 return stations.map(({x,z},i)=>{
  const post=new T.Group()
  const side=i%2?-1:1,angle=i===0?.34:i===1?.94:0
  const offset=i===3?2.26:2.5
  let px=x+side*Math.cos(angle)*offset,pz=z-side*Math.sin(angle)*offset
  if(blocked(px,pz,.49)){
   px=x-side*Math.cos(angle)*offset;pz=z+side*Math.sin(angle)*offset
  }
  post.position.set(px,0,pz);post.rotation.y=angle+Math.PI
  scene.add(post);solid(px,pz,.39,.39,true);shadow(px,pz,1.32,1.04)
  box(post,dark,0,.094,0,.66,.12,.48,.035)
  box(post,casing,0,.38,0,.58,.49,.426,.048)
  box(post,brass,0,.604,0,.61,.06,.45,.02)
  box(post,dark,0,.445,.22,.49,.219,.035,.012)
  for(let j=-3;j<=3;j++)box(post,0x6d7a71,0,.445+j*.024,.24,.44,.008,.01)
  for(let k of [-1,1]){
   box(post,0x8a8c75,k*.24,.34,.221,.029,.44,.029)
   box(post,dark,k*.14,.24,.225,.12,.079,.039,.009)
   box(post,0xe7c683,k*.14,.24,.25,.076,.02,.006)
  }
  box(post,dark,0,1,0,.046,.87,.046)
  box(post,0xe8d5a3,0,1.18,0,.052,.1,.052)
  box(post,dark,0,1.427,0,.153,.046,.15,.015)
  box(post,dark,0,1.637,0,.152,.027,.15,.012)
  combineParts(post)
  const lamp=new T.MeshBasicMaterial()
  const lens=new T.Mesh(new T.CylinderGeometry(.063,.068,.177,12),lamp)
  lens.position.y=1.54;post.add(lens)
  return lamp
 })
}
