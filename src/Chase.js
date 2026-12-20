import {terrainMap} from './terrainMap.js'
import {clone as cloneRig} from 'three/examples/jsm/utils/SkeletonUtils.js'
import {turnLayer} from './turnLayer.js'
import {veterinaryKit} from './veterinaryKit.js'
import {rescueRig} from './rescueRig.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {roadbook,routePoint,fieldStations,trailProgress} from './expedition.js'
import {combineParts,decorateOfficer,installPosts} from './fieldArt.js'
import {gradeFrame} from './lighting.js'
import {createRenderer} from './rendering.js'
import {createNoiseField} from './noise.js'
import {hudText} from './hud.js'
import {steer} from './ai.js'
import {aim} from './input.js'
import {showCoach} from './hud.js'
import {drawFrame} from './rendering.js'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
const $=id=>document.getElementById(id),S=new T.Scene(),C=new T.PerspectiveCamera(58,1,.045,240),R=createRenderer(T,$('view')),V=T.Vector3,pi=Math.PI
let motions={},body,solo=false,jump=-10,voice=-10,snarl=false,resting=false,ac,drone=new T.Group(),rotors=[],lastAct='',extra=0,completed=false
S.add(drone)
function sound(low){if(!ac)return;let n=ac.sampleRate*(low?1:2),b=ac.createBuffer(1,n,ac.sampleRate),v=b.getChannelData(0)
for(let i=0;i<n;i++)v[i]=(Math.random()*2-1)*Math.sin(pi*i/n)*(.7+.3*Math.cos(i*.0018))
let o=ac.createBufferSource(),f=ac.createBiquadFilter();o.buffer=b;f.frequency.value=low?185:530;f.frequency.exponentialRampToValueAtTime(120,ac.currentTime+n/ac.sampleRate);f.Q.value=6;o.connect(f);f.connect(ac.destination);o.start()}
let naturalSeed=17317
const wild=()=> (naturalSeed=naturalSeed*48271%2147483647)/2147483647
let seed=882,rand=()=> (seed=seed*16807%2147483647)/2147483647
S.background=new T.Color(0xffe5ba);S.fog=new T.FogExp2(0xffe5ba,.022)
const heavens=new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{dusk:{value:0},horizon:{value:S.background}},
 vertexShader:`varying vec3 rd;void main(){rd=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 rd;uniform float dusk;uniform vec3 horizon;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.72,19.13)))*13773.37);}
 float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
 void main(){
 vec3 d=normalize(rd);float h=max(0.,d.y);vec3 c=mix(horizon,mix(vec3(.128,.376,.616),vec3(.004,.013,.045),dusk),smoothstep(.025,.7,h));
 vec2 p=d.xz/(.16+h)*3.5;float clouds=noise(p)*.6+.27*noise(p*2.4)+.13*noise(p*6.);
 c=mix(c,mix(vec3(1.,.91,.8),vec3(.064,.081,.129),dusk),smoothstep(.48,.81,clouds)*smoothstep(.02,.22,h)*.8);
 float horizonGlow=(1.-smoothstep(.025,.34,h))*4.*dusk*(1.-dusk);
 c+=vec3(.14,.053,.012)*horizonGlow;
 float sun=max(0.,dot(d,normalize(vec3(-.78,1.,.49))));
 c+=vec3(1.,.72,.38)*(pow(sun,52.)*.5+pow(sun,1900.)*2.)*(1.-dusk);
 c+=smoothstep(.998,1.,hash(floor(d.xz/(h+.22)*210.)))*smoothstep(.62,.95,dusk)*smoothstep(.25,.55,h);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})
const dome=mesh(new T.SphereGeometry(147,44,28),heavens);dome.renderOrder=-10
let sun=new T.DirectionalLight(0xffe0b0,2.7),sky=new T.HemisphereLight(0xeef6ff,0x9e8458,1.28)
sun.position.set(-25,32,15);S.add(sun,sky)
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;S.add(sun.target)
Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,far:96});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.045;sun.shadow.bias=-.0002;sun.shadow.radius=2.2

let leaves=new T.PlaneGeometry(),grass=new T.BufferGeometry()
{
 let verts=[],colors=[]
 for(let i=0;i<14;i++){
 let a=i*2.4,x=Math.sin(a),z=Math.cos(a),r=.06+.28*((i*17)%13)/13,h=.57+.46*Math.abs(Math.cos(a)),w=.018+.009*(i%3)
 let pt=(f,k)=>[x*(r+f*f*.26)+k*w*z,h*f-.5,z*(r+f*f*.26)-k*w*x]
 for(let [t,k] of [[0,-1],[0,1],[.55,1],[0,-1],[.55,1],[.55,-1],[.55,-1],[.55,1],[1,0]]){
 verts.push(...pt(t,k));let b=.27+.88*t;colors.push(b,b,.85*b)
 }}
 grass.setAttribute('position',new T.Float32BufferAttribute(verts,3));grass.setAttribute('color',new T.Float32BufferAttribute(colors,3));grass.computeVertexNormals()
}
let box=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,0),twig=new T.CylinderGeometry(.65,1,1,11,7),batches=new Map(),dummy=new T.Object3D(),trees=[]
const trunk=twig.attributes.position
for(let i=0;i<trunk.count;i++){
 let x=trunk.getX(i),y=trunk.getY(i),z=trunk.getZ(i),a=Math.atan2(z,x)
 let q=1+.074*Math.sin(5*a+2.4*y)+.065*Math.cos(3*a-3*y)+Math.pow(Math.max(0,-y*2),6)*(.25+.19*Math.sin(4*a))
 trunk.setXYZ(i,x*q+Math.sin(7*y)*.115,y,z*q+Math.cos(5*y)*.096)
}
twig.computeVertexNormals()
function put(g,c,x,y,z,w,h,d,rot=0,tilt=0){
 dummy.position.set(x,y,z);dummy.rotation.set(tilt,rot,0,"YXZ");dummy.scale.set(w,h,d);dummy.updateMatrix()
 if(!batches.has(g))batches.set(g,[])
 batches.get(g).push([dummy.matrix.clone(),new T.Color(c)])
}
function mesh(g,m,x=0,y=0,z=0,parent=S){let o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
function canvas(n){let a=document.createElement('canvas');a.width=a.height=n;return a.getContext('2d')}

let matLoader=new T.TextureLoader()
function texture(n,normal,x,y=x){
 let tex=matLoader.load((webBuild?'':'data:image/jpeg;base64,')+models[n+(normal?'nor_gl':'Diffuse')])
 if(!normal)tex.colorSpace=T.SRGBColorSpace
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(x,y);tex.anisotropy=8;return tex
}
function surface(n,x=1,y=1,options={}){return new T.MeshStandardMaterial({map:texture(n,0,x,y),normalMap:models[n+'nor_gl']?texture(n,1,x,y):null,roughness:.83,...options})}
let stone=surface('rock_boulder_dry',2,1),cast=surface('concrete_wall_004',1,2),paint=surface('rusty_metal_02',1,1,{metalness:.28,roughness:.58})
let rock=new T.IcosahedronGeometry(1,2),block=new T.BoxGeometry(),metal=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,10)
let rp=rock.attributes.position
for(let i=0;i<rp.count;i++){
 let x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),size=.93+.067*Math.sin(x*8+z)*Math.cos(6*y)+.046*Math.sin(z*13+3*y)
 rp.setXYZ(i,x*size,y*size,z*size)}
rock.computeVertexNormals()
let concrete=surface('concrete_floor_02',3,8,{color:0xb1a895})
let lane=mesh(new T.PlaneGeometry(5.96,15),concrete,0,.012,29.85);lane.rotation.x=-pi/2;lane.receiveShadow=true
let pathD=texture('gravelly_sand',0,1),pathN=texture('gravelly_sand',1,1)
let floorD=texture('forest_ground_04',0,1),floorN=texture('forest_ground_04',1,1)
let bark=new T.MeshStandardMaterial({map:texture('bark_brown_02',0,1,4),normalMap:texture('bark_brown_02',1,1,4),roughness:.94})
let earthMat=new T.MeshStandardMaterial({map:texture('brown_mud_leaves_01',0,62),normalMap:texture('brown_mud_leaves_01',1,62),roughness:.88})
// Stable penumbra on the trail even on integrated GPUs without shadow maps.
const dapples=canvas(512)
{
 let seed=798
 const sample=()=> (seed=seed*16807%2147483647)/2147483647
 dapples.fillStyle='#858585';dapples.fillRect(0,0,512,512)
 for(let k=0;k<52;k++){
  const x=sample()*512,y=sample()*512
  for(let i=0;i<32;i++){
   const px=x+sample()*85-42,py=y+sample()*72-36,r=2+sample()*12
   for(const dx of [-512,0,512])for(const dy of [-512,0,512]){
    const u=px+dx,v=py+dy
    if(u< -r||u>512+r||v< -r||v>512+r)continue
    const g=dapples.createRadialGradient(u,v,0,u,v,r)
    g.addColorStop(0,'#ffffffb5');g.addColorStop(1,'#ffffff00')
    dapples.fillStyle=g;dapples.fillRect(u-r,v-r,r*2,r*2)
   }
  }
 }
}
const sunlight=new T.CanvasTexture(dapples.canvas)
sunlight.wrapS=sunlight.wrapT=T.RepeatWrapping
let alt=texture('aerial_grass_rock',0,1)
earthMat.onBeforeCompile=q=>{
 q.uniforms.sunlight={value:sunlight};q.uniforms.grassland={value:alt};q.uniforms.raining=wetness
 Object.assign(q.uniforms,{pathD:{value:pathD},pathN:{value:pathN},floorD:{value:floorD},floorN:{value:floorN}})
 q.fragmentShader='uniform float raining;uniform sampler2D pathD,pathN,floorD,floorN;varying float canopy;varying vec3 worldGround;\n'+q.fragmentShader
 q.vertexShader='attribute float ambientCover;attribute float footpath;varying float trailMix;varying float canopy;varying vec3 worldGround;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrailMix=footpath;canopy=ambientCover;worldGround=(modelMatrix*vec4(position,1.)).xyz;')
 q.fragmentShader='varying float trailMix;\n'+q.fragmentShader
 q.fragmentShader='uniform sampler2D sunlight,grassland;\n'+q.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec2 p=vMapUv;
 float blend=smoothstep(-.9,1.7,sin(p.x*1.77+cos(p.y*2.))+cos(p.y*2.33)+.45*sin(p.x*6.+p.y*3.));
 diffuseColor.rgb=mix(diffuseColor.rgb*1.24,texture2D(grassland,p*.54).rgb*.87,blend*.84);
 float tracks=smoothstep(.08,.92,trailMix+.17*sin(58.*p.y+13.*p.x)*sin(p.x*44.));
 vec2 detailUV=p*1.35+vec2(.019*sin(p.y*3.4),.019*cos(p.x*2.48));
 vec3 loam=texture2D(floorD,detailUV).rgb;
 float variation=smoothstep(-.6,.8,sin(p.x*1.06+.55*cos(p.y))+sin(p.y*1.72));
 vec3 dirt=texture2D(pathD,detailUV*1.22).rgb*vec3(.92,.72,.5);
 // Rotated close-up gravel breaks repetition without more image files.
 vec2 gritUV=mat2(.8,.6,-.6,.8)*detailUV*5.3;
 float nearby=1.-smoothstep(3.,13.,distance(worldGround,cameraPosition));
 vec3 grit=texture2D(pathD,gritUV).rgb;
 float grain=clamp(dot(grit,vec3(.26,.64,.10))*3.6,.55,1.6);
 dirt*=mix(1.,grain,nearby*.53);
 float wet=1.-smoothstep(4.7,6.4,length((worldGround.xz+vec2(14.,10.))*vec2(1.,1.04))+.22*loam.g);
 diffuseColor.rgb=mix(diffuseColor.rgb,loam*1.25,.45+.36*variation);
 diffuseColor.rgb=mix(diffuseColor.rgb,dirt,tracks*.93);
 wet=max(wet,raining*smoothstep(.08,.8,.49+.26*sin(p.x*4.3)*cos(p.y*3.7)+.19*cos(p.x*9.4+p.y*11.)-.34*loam.r));float fleck=texture2D(sunlight,worldGround.xz*.071+p.yx*.012).r;
 diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.86,.93,.99),vec3(1.48,1.33,1.11),smoothstep(.52,.98,fleck)),(1.-wet)*nearby);
 diffuseColor.rgb*=canopy*(1.-.52*wet)*(.82+.36*variation);
 `).replace('#include <normal_fragment_maps>',`
 #include <normal_fragment_maps>
 vec3 soilNormal=mix(texture2D(floorN,detailUV).xyz,texture2D(pathN,detailUV*1.22).xyz,tracks)*2.-1.;
 vec2 chips=texture2D(pathN,gritUV).xy*2.-1.;
 soilNormal.xy=soilNormal.xy*1.27+mat2(.8,-.6,.6,.8)*chips*tracks*nearby*.48;
 normal=normalize(mix(normal,normalize(tbn*soilNormal),.82));
 `).replace('#include <roughnessmap_fragment>',`
 #include <roughnessmap_fragment>
 // Broaden wet highlights at grazing angles to limit sparkle in motion.
 float grazing=1.-abs(dot(normalize(vViewPosition),normalize(vNormal)));
 roughnessFactor=mix(roughnessFactor,.34+.14*grazing*grazing,wet);
 `)
}
let groundGeo=new T.PlaneGeometry(160,160,420,420),gp=groundGeo.attributes.position
for(let i=0;i<gp.count;i++){
 let x=gp.getX(i),z=-gp.getY(i),d=Math.hypot(x+14,(z+10)*1.04)
 gp.setZ(i,-.95*T.MathUtils.smoothstep(5.2-d,0,1.9))
}
groundGeo.computeVertexNormals()
earthMat.map.repeat.set(38,38);earthMat.normalMap.repeat.set(38,38)
let earth=mesh(groundGeo,earthMat);earth.rotation.x=-pi/2;earth.receiveShadow=true
let shade=canvas(128),grad=shade.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'#151f0fbb');grad.addColorStop(1,'#19220d00');shade.fillStyle=grad;shade.fillRect(0,0,128,128)
let shadowMat=new T.MeshBasicMaterial({color:0x000000,fog:false,opacity:.70,map:new T.CanvasTexture(shade.canvas),transparent:true,depthWrite:false})
function shadow(x,z,w,d,parent=S){let o=mesh(new T.PlaneGeometry(w,d),shadowMat,x,.026,z,parent);o.rotation.x=-pi/2;return o}
let shadeGeo=new T.PlaneGeometry()
const points=[[0,16,'Forest threshold','The tiger leaves the wildlife rescue centre.'],[-15,5,'Dry forest','The search expands into dense scrub.'],[-22,-15,'Bamboo grove','Teams comb the forest with elephants.'],[0,-22,'Rocky ridge','The forest offers cover near the city.'],[18,-14,'Eastern trail','Search teams follow signs in the undergrowth.'],[22,6,'Camera clearing','Camera images confirm the tiger is still in the forest.'],[6,2,'Deep cover','An attempted recovery leaves the tiger still at large.'],[-8.52,-9,'Water hole','Rescuers close in near a new water source.']]
const patrol=[[0,-45],[-22,-45],[-22,-31],[0,-31]]
function northTrail(x,z){
 return z< -14&&((Math.abs(x)<3.6||Math.abs(x+22)<3.6)&&z> -49||x> -25&&x<3&&(Math.abs(z+45)<3.6||Math.abs(z+31)<3.6))
}
let route=[[0,30],...points]
function trail(x,z){return points.some(([a,b],i)=>{let [u,v]=route[i],dx=a-u,dz=b-v,t=T.MathUtils.clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-u-dx*t,z-v-dz*t)<3.3})}
let trailValues=new Float32Array(gp.count)
for(let j=0;j<gp.count;j++){
 let x=gp.getX(j),z=-gp.getY(j)
 if(northTrail(x,z)){trailValues[j]=1;continue}
 if(Math.abs(x)>34||Math.abs(z)>34)continue
 for(let i=0;i<points.length;i++){
 let [ax,az]=route[i],[bx,bz]=route[i+1],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz)
 let u=T.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(l*l),0,1)
 let sin=Math.sin(pi*u),offset=sin*(.74*Math.sin(7*u+i*3)+.27)
 let d=Math.hypot(x-ax-dx*u+offset*dz/l,z-az-dz*u-offset*dx/l)
 let width=1.24+.24*Math.sin(3.3*x+1.85*z)+.23*Math.cos(2.1*z)
 trailValues[j]=Math.max(trailValues[j],1-T.MathUtils.smoothstep(d,.45,width+.65))
 }}
groundGeo.setAttribute('footpath',new T.BufferAttribute(trailValues,1))
for(let i=0;i<790;i++){
 let x=rand()*116-58,z=rand()*105-60
 if(northTrail(x,z)||trail(x,z)||Math.abs(x)<6&&z>13||z>22&&Math.abs(x)<22||Math.hypot(x+13,z+10)<6)continue
 let h=5.1+rand()*6,w=1.3+rand()*2
 if(Math.hypot(x-26.7,z-4)<5.1||Math.abs(x)<24&&z>33&&z<42)continue
 trees.push([x,z,w,h]);let rad=.13+wild()*.17
 put(twig,[0xe0cfbc,0xb1a992,0xf8f4ec,0xada99e][i%4],x,h*.42,z,rad,h*.86,rad)
 if(Math.abs(x)<28&&Math.abs(z)<29){
 for(let k=0;k<4;k++){
  const angle=k*1.57+x*.71+z, reach=rad*(1.6+.32*Math.sin(x+k))
  put(twig,0xb8a18c,x+Math.sin(angle)*reach*.5,.11,z+Math.cos(angle)*reach*.5,rad*.46,Math.hypot(reach,.4),rad*.44,angle,Math.PI-Math.atan2(reach,.4))
 }
}
 if(Math.abs(x)<39&&Math.abs(z)<40){
 for(let j=0;j<4;j++){
 let a=wild()*6.28,angle=.54+wild()*.64,len=h*(.14+wild()*.21),y0=h*(.32+wild()*.3)
 let ex=Math.sin(a)*Math.sin(angle)*len,ez=Math.cos(a)*Math.sin(angle)*len,ey=len*Math.cos(angle)
 put(twig,0xbab3a4,x+ex/2,y0+ey/2,z+ez/2,rad*.43,len,rad*.43,a,angle)
 for(let side of [-1,1]){
 let b=a+side*.72,tilt=.54+wild()*.65,dx=.54*Math.sin(b)*Math.sin(tilt),dz=.54*Math.cos(b)*Math.sin(tilt),dy=.54*Math.cos(tilt)
 put(twig,0xbeb2a1,x+ex+dx,y0+ey+dy,z+ez+dz,.043,1.09,.043,b,tilt)
 put(leaves,[0x7b9134,0x597637,0x919b48,0x416734][(i+j)%4],x+ex+dx*2,y0+ey+dy*2,z+ez+dz*2,w*.95,w*.67,1,b,tilt*.46)
 }
 }}

 for(let j=0;j<4;j++){let a=j*2.39;put(leaves,[0x506429,0x65792e,0x375831,0x899439][i%4],x+Math.sin(a)*w*.58,h-j*.53,z+Math.cos(a)*w*.58,w*3.2,w*2.4,1,a,.18)}
 put(shadeGeo,0xffffff,x+1,.018,z-1,w*3,w*2.6,1,0,-pi/2)
}
for(let i=0;i<11000;i++){
 let x=rand()*84-42,z=rand()*80-42
 if(Math.hypot(x+14,z+10)<5||trail(x,z)||z>24&&Math.abs(x)<21)continue
 let h=rand()**4*.6+.12
 put(grass,[0x799038,0x7d8233,0x9a9b45,0x4d6e34][i%4],x,h*.42,z,h*1.14,h*1.12,h*1.14,x,.05)
}
for(let j=0;j<20;j++)put(rock,0x708061,Math.sin(j)*85,-4,Math.cos(j)*85,28,8+rand()*10,24)
// Small shoreline gravel follows the existing pond depression.
for(let j=0;j<170;j++){
 const a=j*2.39996,r=5.01+.18*Math.sin(7*a)+.17*Math.cos(53*a)
 if(Math.cos(11*a)<-.3)continue
 const size=.048+.061*(1+Math.sin(j*13.4))
 put(rock,[0x99826c,0x877866,0x665d4b,0xb39d76][j%4],-14+r*Math.sin(a),-.022,-10+r*Math.cos(a)/1.04,size,size*.62,size*.83,a)
}
// Broad contact shade and irregular shadow pools remain visible beyond the sun shadow frustum.
const ao=new Float32Array(gp.count).fill(1)
function darken(cx,cz,rx,rz,power){
 let unit=420/160
 for(let j=Math.max(0,Math.floor((cz-rz+80)*unit));j<=Math.min(420,(cz+rz+80)*unit);j++)
 for(let i=Math.max(0,Math.floor((cx-rx+80)*unit));i<=Math.min(420,(cx+rx+80)*unit);i++){
 let k=j*421+i,v=1-((gp.getX(k)-cx)/rx)**2-((-gp.getY(k)-cz)/rz)**2
 if(v>0)ao[k]=Math.max(.24,ao[k]*(1-power*v*v))
 }}
for(let [x,z,w,h] of trees){darken(x,z,1.13,1.18,.81);darken(x+.24*h,z-.16*h,1.46*w,1.12*w,.39)}
for(let a of [-1,1])darken(a*3,23,1.36,1.29,.81)
darken(26.7,4,3,3,.65);darken(10,-27,8,4,.61)
groundGeo.setAttribute('ambientCover',new T.BufferAttribute(ao,1))
// Retain the original samples inside the park and coarsen the flat outer apron.
{
 let axis=[],ix=[]
 for(let i=0;i<=420;i++)if(i%10===0||Math.abs(i-210)<=98&&(i%2===0||i>=152&&i<=199))axis.push(i)
 for(let j=1;j<axis.length;j++)for(let i=1;i<axis.length;i++){
 let a=axis[j-1]*421+axis[i-1],b=axis[j]*421+axis[i-1],d=axis[i]-axis[i-1]
 ix.push(a,b,a+d,b,b+d,a+d)
 }
 groundGeo.setIndex(ix)
}
const env=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
let probeCam=new T.CubeCamera(.2,110,env);probeCam.position.set(-14,.54,-10)
const pondShader={
 uniforms:{tDiffuse:{value:null},textureMatrix:{value:new T.Matrix4()},color:{value:new T.Color()},forest:{value:null},lightTint:{value:null},clock:{value:0},real:{value:0},tigerPos:{value:new T.Vector3()}},
 vertexShader:`uniform mat4 textureMatrix;varying vec4 proj;varying vec3 world;
 void main(){proj=textureMatrix*vec4(position,1.);world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
 fragmentShader:`varying vec4 proj;varying vec3 world;
 uniform sampler2D tDiffuse;uniform samplerCube forest;uniform float rainLevel;uniform float real,clock;uniform vec3 lightTint,tigerPos;
 void main(){
 vec2 p=world.xz,offset=p-tigerPos.xz;
 float t=clock;float r=length(offset);
 float swimmer=(1.-smoothstep(4.5,5.4,distance(tigerPos.xz,vec2(-14.,-10.))));
 vec2 waves=vec2(sin(p.x*6.5+p.y*2.6+t*1.27)+.45*cos(13.3*p.y+t*2.5+sin(p.x*5.3)),cos(9.3*p.y-.88*t+sin(2.2*p.x))+.46*sin(p.x*19.+p.y*3.-t*2.7))*.010;
 waves+=.0028*vec2(sin(27.*p.y+9.*p.x+t*2.),cos(22.*p.x-13.*p.y-t*1.7));
 waves+=offset/max(.01,r)*sin(18.*r-6.*t)*.083*exp(-.95*r)*swimmer;
 vec2 ringCoord=fract(p*2.9)-.5;
 float dropAge=fract(t*1.58+fract(sin(dot(floor(p*2.9),vec2(141.,58.)))*677.));
 float ring=sin(54.*(length(ringCoord)-dropAge*.4))*exp(-18.*abs(length(ringCoord)-dropAge*.4));
 waves+=rainLevel*ringCoord*ring*.34;
 vec3 n=normalize(vec3(waves.x,1.,waves.y)),v=normalize(cameraPosition-world);
 float fresnel=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec2 uv=proj.xy/proj.w;
 vec3 ray=reflect(-v,n);
 // Correct the parallax of the cached reflection around the pool edge.
 vec3 reflected=textureCube(forest,ray+vec3(p.x+14.,0.,p.y+10.)*.07).rgb*lightTint;
 reflected*=vec3(.62,.85,.8);
 if(real>.5){
 vec2 distorted=clamp(uv+waves*vec2(.21,.48),.004,.996);
 reflected=texture2D(tDiffuse,distorted).rgb;
 }
 float contour=length((p+vec2(14.,10.))*vec2(1.,1.04))+.1*sin(7.*p.x)*cos(5.*p.y);
 float shore=smoothstep(3.65,5.,contour);
 vec3 tint=mix(vec3(.012,.083,.078),vec3(.178,.129,.055),shore)*(.23+.78*lightTint);
 float glint=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.72,.34,.59)))),360.);
 gl_FragColor=vec4(mix(tint,reflected,mix(.34,.17,shore)+.57*fresnel)+glint*.66,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}
let water=new Reflector(new T.CircleGeometry(5.08,96),{shader:pondShader,textureWidth:640,textureHeight:448,multisample:0,clipBias:.002})
S.add(water);water.position.set(-14,-.04,-10);water.rotation.x=-pi/2;water.scale.y=.96
let pondU=water.material.uniforms;pondU.rainLevel={value:0};pondU.forest.value=env.texture;pondU.lightTint.value=S.background
const reflectNow=water.onBeforeRender
water.onBeforeRender=function(renderer,scene,camera,...rest){
 let active=!duel&&camera===C&&camera.position.distanceTo(water.position)<19&&+$('quality').value>.7
 pondU.rainLevel.value=wetness.value;pondU.real.value=+active;pondU.tigerPos.value.copy(tiger.position)
 if(active)reflectNow.call(this,renderer,scene,camera,...rest)
}
for(let j=0;j<64;j++){
 let a=j*2.394,r=5.2+rand()*.44,l=.08+rand()*.32
 put(rock,0xd4c7ac,-14+Math.sin(a)*r,.02,-10+Math.cos(a)*r*.96,l,l*.56,l*.79,a)}
put(box,0x484648,-36,.01,0,5,.02,92)
for(let i=-42;i<43;i+=5)put(box,0xf7dea1,-36,.03,i,.12,.01,2)
for(let x of [-3,3])for(let i=0;i<42;i++)put(metal,0x9daad5,x,1.65,23+i*.28,.07,3.3,.07)
for(let z of [25,29,33])for(let side of [-1,1])put(box,0x475552,side*2.86,3.24,z,.85,.13,.15)
let rail=new T.Group();S.add(rail);rail.position.set(0,0,26)
let steel=paint
for(let i=-12;i<=12;i++)mesh(new T.BoxGeometry(.056,2.87,.08),steel,i*.23,1.45,0,rail).castShadow=true
for(let y of [.1,1.3,2.85])mesh(new T.BoxGeometry(5.86,.13,.12),steel,0,y,0,rail).castShadow=true
rail.position.y=3.15
let materials=new Map(),sphere=new T.SphereGeometry(1,16,12),cylinder=new T.CylinderGeometry(1,1,1,16)
function finish(col){
 if(col.isMaterial)return col
 if(!materials.has(col))materials.set(col,new T.MeshStandardMaterial({color:col,roughness:.7}))
 return materials.get(col)}
function shape(parent,geo,col,x,y,z,w,h,d){
 let o=mesh(geo,finish(col),x,y,z,parent);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;return o}
function rounded(parent,col,x,y,z,w,h,d,r=.035){return shape(parent,new RoundedBoxGeometry(w,h,d,2,r),col,x,y,z,1,1,1)}
function beam(parent,col,a,b,r,r2=r){
 let u=new V(...a),v=new V(...b),m=u.clone().lerp(v,.5),o=shape(parent,new T.CylinderGeometry(r2,r,u.distanceTo(v),12),col,m.x,m.y,m.z,1,1,1)
 o.quaternion.setFromUnitVectors(new V(0,1,0),v.sub(u).normalize());return o}
function placard(parent,msg,x,y,z,w,h,bg,ink,rot=0){
 let c=canvas(1024);c.canvas.height=180;c.fillStyle=bg;c.fillRect(0,0,1024,180);c.strokeStyle=ink;c.lineWidth=5;c.strokeRect(9,9,1006,162)
 c.textAlign='center';c.fillStyle=ink;c.font='bold 106px Arial';c.fillText(msg,512,126,962)
 let t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 let o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}),x,y,z,parent);o.rotation.y=rot;return o}
const black=0x202523,alloy=new T.MeshStandardMaterial({color:0x999b95,metalness:.38,roughness:.42})
for(let i=0;i<4;i++){
 let a=i*pi/2+.7854,x=Math.sin(a)*.54,z=Math.cos(a)*.54
 beam(drone,black,[0,0,0],[x,.04,z],.052,.032)
 shape(drone,cylinder,alloy,x,.06,z,.072,.105,.072)
 let p=rounded(drone,black,x,.138,z,.61,.014,.055,.006);rotors.push(p)
 shape(drone,sphere,new T.MeshBasicMaterial({color:z<0?0xef4430:0x82ffbb}),x,.01,z,.034,.027,.034)
}
rounded(drone,0xbfc4bf,0,0,0,.36,.18,.53,.08)
rounded(drone,black,0,-.13,.14,.17,.13,.16)
beam(drone,0x223543,[0,-.13,.2],[0,-.13,.28],.058)
for(let k of [-1,1]){
 beam(drone,black,[k*.1,0,0],[k*.2,-.24,0],.019)
 beam(drone,black,[k*.2,-.24,-.23],[k*.2,-.24,.23],.014)}
drone.visible=false
let ripples=Array.from({length:5},()=>{let o=mesh(new T.RingGeometry(.96,1,64),new T.MeshBasicMaterial({color:0xc0efed,transparent:true,side:T.DoubleSide}));o.rotation.x=-pi/2;return o})
for(let j=0;j<18;j++)put(rock,0xd0c5b5,10+Math.sin(j)*4,j%3*.25,-27+Math.cos(j)*1.6,1.6,1.4,1.6,j)
for(let s of [-1,1]){
 for(let j=0;j<92;j++)put(metal,0x94a5aa,s*(3+j*.33),1.4,23,.07,2.8,.07)
 for(let y of [.3,1.7,2.7])put(metal,0x93a5a2,18*s,y,23,30,.11,.12)
 put(block,0xc1ab92,3*s,2,23,.68,4,.68)
 put(block,0xe9dfc8,3*s,4,23,.95,.22,.95)
}
put(box,0x214638,0,3.68,23,6,1,.35)
let sign=canvas(1024);sign.canvas.height=144;sign.fillStyle='#244634';sign.fillRect(0,0,1024,144);sign.fillStyle='#fff2c8';sign.font='bold 63px Arial';sign.textAlign='center';sign.fillText('VANDALUR   •   RESCUE CENTRE',512,94,690)
let st=new T.CanvasTexture(sign.canvas);st.colorSpace=T.SRGBColorSpace
mesh(new T.PlaneGeometry(5.85,.9),new T.MeshBasicMaterial({map:st}),0,3.68,23.19)
for(let i=0;i<13000;i++){
 let x=rand()*70-35,z=rand()*70-35,h=rand()*.42+.1
 if(!trail(x,z)&&Math.hypot(x+14,z+10)>5.4&&!(z>22&&Math.abs(x)<3.6))put(grass,0x959749,x,h/2,z,h*1.22,h,h*1.22,x*z)}

// Secondary limbs and exposed roots follow the trunk and crown.
for(let [x,z,w,h] of trees){
 for(let k=0;k<5;k++){
 let a=k*2.4+x,b=h*.148
 put(twig,0xdbccb4,x+Math.sin(a)*b*.69,h*.67,z+Math.cos(a)*b*.69,.075,h*.47,.089,a,.45)
 put(twig,0xdccba8,x+Math.sin(a)*.38,.065,z+Math.cos(a)*.38,.104,.89,.13,a,1.77)
 }}
let fern=new T.BufferGeometry(),vert=[],colors=[]
function tri(a,b,c,v){vert.push(...a,...b,...c);for(let f of [v,v*.81,v*.91])colors.push(.23*f,.39*f,.088*f)}
for(let j=0;j<15;j++){
 let a=j*2.4,l=.54+rand()*.68,h=.52+rand()*.72
 function leaf(t,w=0,y=0){return [Math.sin(a)*l*t+Math.cos(a)*w,h*Math.sin(t*2.35)+y,Math.cos(a)*l*t-Math.sin(a)*w]}
 for(let i=0;i<10;i++){
 let t=i/10,u=t+.1
 for(let side of [-1,1]){
 let w=side*.13*Math.sin(t*3.14),v=side*.13*Math.sin(u*3.14),c=.24+t*.8
 tri(leaf(t),leaf(u),leaf(t,w,-Math.abs(w)*.5),c)
 tri(leaf(u),leaf(u,v,-Math.abs(v)*.5),leaf(t,w,-Math.abs(w)*.5),c)
 }}}
fern.setAttribute('position',new T.Float32BufferAttribute(vert,3));fern.setAttribute('color',new T.Float32BufferAttribute(colors,3));fern.computeVertexNormals()
for(let j=0;j<670;j++){
 let x=rand()*74-37,z=rand()*74-37,h=.22+rand()*.84
 if(trail(x,z)||Math.hypot(x+14,z+10)<5||Math.abs(x)<5&&z>16)continue
 put(fern,0xfff4df,x,0,z,h,h,h,j)}
function foliage(tree){
 let a=canvas(512)
 for(let i=0;i<(tree?1650:110);i++){
 let x=rand()*512,y=rand()*512
 if(tree&&Math.hypot((x-256)/245,(y-256)/225)>rand()*.3+.76)continue
 a.fillStyle='hsl(65,12%,'+(40+rand()*50)+'%)'
 a.beginPath()
 if(tree){
 let length=5+rand()*10,width=2+rand()*4,angle=rand()*pi
 a.save();a.translate(x,y);a.rotate(angle)
 a.moveTo(-length,0);a.quadraticCurveTo(0,-width*1.8,length,0);a.quadraticCurveTo(0,width*1.5,-length,0);a.restore()
 }
 else {a.moveTo(x,512);let tip=x+rand()*220-110;a.quadraticCurveTo(x,320,tip,y*.83);a.quadraticCurveTo(x+11,320,x+6,512)}
 a.fill()}
 if(tree){
 a.globalCompositeOperation='destination-over';a.strokeStyle='#574538'
 for(let i=0;i<22;i++){a.lineWidth=2+rand()*4;a.beginPath();a.moveTo(256,420);a.quadraticCurveTo(256,260,70+rand()*372,80+rand()*280);a.stroke()}}
 let m=new T.CanvasTexture(a.canvas);m.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map:m,alphaTest:.33,side:T.DoubleSide,roughness:1})}
// Forest margins. Small foliage stays walkable, larger stems share existing tree footprints.
let wind={value:0}
let palm=new T.BufferGeometry(),palmPos=[],palmColors=[]
function fanTri(a,b,c,v){palmPos.push(...a,...b,...c);for(let q of [v,v*.83,v*.55])palmColors.push(.25*q,.42*q,.093*q)}
for(let leafId=0;leafId<17;leafId++){
 let a=leafId*2.4,h=wild()*1.8+.26,l=1.55+wild()*1.6
 function pt(u,w=0,y=0){return [Math.sin(a)*l*u+Math.cos(a)*w,h*u*2.1-2.1*u*u+y,Math.cos(a)*l*u-Math.sin(a)*w]}
 for(let k=0;k<22;k++){
 let u=k/22,t=u+.046,shade=.54+wild()*.62
 fanTri(pt(u,-.026),pt(t),pt(u,.026),.9)
 if(k<3)continue
 for(let side of [-1,1]){
 let w=side*(.32+wild()*.29)*Math.sin(pi*u)**.6
 let end=pt(u+.12+wild()*.07,w,-Math.abs(w)*(.57+wild()*.43))
 fanTri(pt(u),pt(t),end,shade)
 fanTri(pt(t),pt(u+.154,w*.78,-Math.abs(w)*.54),end,shade)
 }}}
palm.setAttribute('position',new T.Float32BufferAttribute(palmPos,3));palm.setAttribute('color',new T.Float32BufferAttribute(palmColors,3));palm.computeVertexNormals()
let palms=[[5,24],[-5,24],[10,25],[-10,25],[19,29],[-19,29],[-6,43],[6,43],[12,43],[-12,43]]
for(let [x,z,w,h] of trees)if(Math.abs(x)<34&&Math.abs(z)<31&&wild()<.094)palms.push([x,z])
for(let [x,z] of palms){
 let h=6.7+wild()*5.6
 put(twig,0xf3dfbe,x,h/2,z,.212,h,.21)
 for(let j=0;j<9;j++)put(pole,0x725533,x,h-.22*j,z,.179,.043,.179)
 put(palm,0xf6ffde,x,h,z,1.12,1.13,1.12,x*.94)
}
// One folded, tapered leaf mesh shared by all the forest-floor clusters.
const litter=new T.BufferGeometry()
{
 const v=[],uv=[],indices=[]
 for(let i=0;i<=5;i++){
  const u=i/5,x=2*u-1,breadth=Math.sin(pi*u)**.8
  for(const side of [-1,0,1]){
   v.push(x,.13*x*x+.13*Math.abs(side)*breadth+.05*side*breadth,side*breadth*.4+.09*x*x)
   uv.push(.5+side*.5,u)
  }
  if(i<5)for(let k=0;k<2;k++){
   const a=i*3+k
   indices.push(a,a+1,a+3,a+3,a+1,a+4)
  }
 }
 litter.setAttribute('position',new T.Float32BufferAttribute(v,3))
 litter.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 litter.setIndex(indices);litter.computeVertexNormals()
}
for(let i=0;i<3400;i++){
 let x=wild()*66-33,z=wild()*55-33
 if(Math.hypot(x+14,z+10)<5.15||trail(x,z)&&wild()<.58)continue
 let w=.026+.062*wild()
 put(litter,[0x93612f,0x9f763f,0x705436,0x876640,0xc19143][i%5],x,.004+wild()*.006,z,w,w,w,wild()*6.28)
}

// Keep the central walking line clear. Independent seed preserves tree positions.
{
 let state=395
 const scatter=()=> (state=state*48271%2147483647)/2147483647
 for(let i=0;i<135;i++){
  const x=(i%2?1:-1)*(.72+scatter()*3.9),z=scatter()*22-1
  for(let k=0;k<9;k++){
   const angle=scatter()*2*pi,r=.6*scatter()**2,w=.045+.085*scatter()
   put(litter,[0xc79244,0x9d5430,0x694229,0x977e38,0xd2a766][k%5],
    x+r*Math.cos(angle),.004+scatter()*.008,z+r*Math.sin(angle),w,w,w,scatter()*pi*2)
  }
 }
}
function sway(m,amount){
 m.onBeforeCompile=shader=>{
 shader.uniforms.airTime=wind
 shader.vertexShader='uniform float airTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 vec3 base=instanceMatrix[3].xyz;
 float oscillation=sin(airTime*1.37+base.x*.89+base.z*.32)+.36*sin(airTime*2.35+base.z*.54);
 transformed.x+=${amount}*oscillation*max(0.,position.y+.45);
 `)}
 m.customProgramCacheKey=()=>'breeze'+amount;return m
}
// Canopy and understory have separate leaf silhouettes.
const shrub=new T.BufferGeometry(),sv=[],sc=[]
function leaflet(a,b,c,f){
 sv.push(...a,...b,...c)
 for(let g of [f,.81*f,1.12*f])sc.push(.19*g,.34*g,.058*g)
}
for(let j=0;j<48;j++){
 let a=j*2.399,h=.32+.57*wild(),len=.18+.5*wild(),w=.045+.084*wild()
 let base=.19*wild()
 let leaf=(t,s)=>[Math.sin(a)*(base+t*len)+s*w*Math.cos(a),t*h+.27*Math.sin(3.8*t)-Math.abs(s)*.035,Math.cos(a)*(base+t*len)-s*w*Math.sin(a)]
 for(let k=0;k<5;k++)for(let side of [-1,1]){
 let u=k/5,v=(k+1)/5,m=side*Math.sin(pi*u),n=side*Math.sin(pi*v)
 let f=.29+.71*u
 leaflet(leaf(u,0),leaf(v,0),leaf(v,n),f)
 leaflet(leaf(u,0),leaf(v,n),leaf(u,m),f*.84)
 }}
shrub.setAttribute('position',new T.Float32BufferAttribute(sv,3));shrub.setAttribute('color',new T.Float32BufferAttribute(sc,3));shrub.computeVertexNormals()
for(let i=0;i<620;i++){
 let x=wild()*72-36,z=wild()*54-33
 if(trail(x,z)||Math.hypot(x+14,z+10)<5.2||Math.abs(x)<4&&z>14)continue
 let h=.32+wild()**2*1.48
 put(shrub,[0xf5ffc7,0xffd683,0xaec5b0,0x92d2aa][i%4],x,0,z,h,h,h,i)
 put(shadeGeo,0xffffff,x,.028,z,h*1.9,h*1.6,1,0,-pi/2)
}
for(let i=0;i<530;i++){
 let a=wild()*6.28,d=4.66+wild()*.8
 if(a<1.2||a>5.6||Math.sin(7*a)<-.3)continue
 let h=.13+wild()*.52
 put(grass,0x839443,-14+Math.cos(a)*d,h*.41-.08,-10+Math.sin(a)*d*.96,h*.7,h,h*.7,a)
}
// Curved rush blades in tight fans. One shared, vertex-shaded geometry.
const rushFan=new T.BufferGeometry()
{
 const coords=[],shade=[],indices=[]
 for(let i=0;i<9;i++){
  const a=2.4*i,h=.26+.51*(.5+.5*Math.cos(i*7)),spread=.06+.15*Math.sin(i*4)
  for(let j=0;j<=4;j++){
   const f=j*.25,d=f*f*spread+.07*f,w=.014*(1-f*f)
   const first=coords.length/3
   for(const side of [-1,1]){
    coords.push(Math.cos(a)*d+side*w*Math.sin(a),f*h,Math.sin(a)*d-side*w*Math.cos(a))
    shade.push(.09+.23*f,.15+.35*f,.035+.052*f)
   }
   if(j<4)indices.push(first,first+2,first+1,first+1,first+2,first+3)
  }
 }
 rushFan.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 rushFan.setAttribute('color',new T.Float32BufferAttribute(shade,3))
 rushFan.setIndex(indices);rushFan.computeVertexNormals()
}
let reed=new T.CylinderGeometry(.27,1,1,5),pad=new T.CircleGeometry(1,22,.15,6.01)
for(let j=0;j<500;j++){
 let a=rand()*pi*2,d=4.65+rand()*.76
 if(Math.cos(a)>.51||Math.sin(a*6)<-.36)continue
 let x=-14+Math.cos(a)*d,z=-10+Math.sin(a)*d*.96,h=.24+rand()*.91
 if(j%2===0)put(rushFan,0xddebaf,x,-.045,z,1,h+.25,1,a)
 put(reed,0x78843b,x,h*.46-.1,z,.013,h+.25,.013,a,.1)
 if(j%5===0)put(pole,0x70401d,x+.05*Math.sin(a),h-.05,z+.05*Math.cos(a),.028,.18,.028,a,.1)
}
for(let j=0;j<60;j++){
 let a=1.6+rand()*3,d=2.85+rand()*1.58,w=.06+rand()*.11
 put(pad,[0x627f36,0x546d37,0x839341][j%3],-14+d*Math.cos(a),-.031+rand()*.008,-10+d*Math.sin(a),w,w*.88,1,a,-pi/2)
}
const petal=new T.SphereGeometry(1,7,4)
for(let i=0;i<24;i++){
 const a=i*2.4,d=3.2+.76*Math.cos(4*i),x=-14+Math.cos(a)*d,z=-10+Math.sin(a)*d
 const size=.6+.36*Math.cos(i*7)**2
 put(pad,0x719745,x,-.025,z,.22*size,.2*size,1,a,-pi/2)
 if(i%3===1)continue
 put(petal,0xffc349,x,.028,z,.047*size,.034,.047*size)
 for(let j=0;j<13;j++){
  const t=j*2.4,r=(j<7?.067:.041)*size
  put(petal,j<7?0xd88891:0xffe1ca,x+Math.sin(t)*r,j<7?.026:.047,z+Math.cos(t)*r,.028*size,.012,.073*size,t,j<7?-.38:-.92)
 }
}
for(let i=0;i<1900;i++){
 let x=rand()*70-35,z=rand()*70-35,w=.016+rand()**3*.09
 if(Math.hypot(x+14,z+10)<5||z>22&&Math.abs(x)<4)continue
 put(rock,[0xaba490,0x92866e,0xc8bca9][i%3],x,.008,z,w,.47*w,.82*w,x)}
for(let [x,z,w,h] of trees){
 if(x<-13&&z<-7&&z>-22&&x>-31){
 for(let k=0;k<6;k++){
 let a=k*2.4,L=3+rand()*3.4
 put(pole,0x81874e,x+.22*Math.sin(a),L/2,z+.22*Math.cos(a),.059,L,.059,a,.065)
 for(let v=.44;v<L;v+=.51)put(pole,0xb4ab79,x+(.22+(v-L/2)*.065)*Math.sin(a),v,z+(.22+(v-L/2)*.065)*Math.cos(a),.067,.027,.067,a,.065)
 put(leaves,0x889946,x+Math.sin(a)*.75,L-.46,z+Math.cos(a)*.75,1.8,1.7,1,a,.36)
 }}}
for(let side of [-1,1]){
 for(let j=0;j<11;j++){
 let x=side*(3+j*3)
 put(block,0xc5b9a6,x+side*1.5,.21,23,2.98,.42,.34)
 put(metal,0x779a82,x,1.45,23,.15,2.95,.17)}
 for(let j=0;j<4;j++){
 let z=24.6+j*3
 put(block,0xcebfab,side*3,.18,z,.36,.36,3)
 put(metal,0x8da6a1,side*3,1.7,z,.16,3.4,.16)
 for(let y of [.48,1.51,2.97])put(metal,0x94aaaf,side*3,y,z,.11,.09,3)}
 for(let j=0;j<13;j++)put(box,0xf0d387,side*2.46,.016,23.5+j*.96,.088,.004,.58)
 for(let y of [.4,2.9,3.35])put(metal,0x98a198,side*3,y,23,.76,.09,.75)
 for(let y of [.58,1.07,2.77,3.37])for(let x of [-.24,.24])put(pole,0x575b55,side*3+x,y,23.35,.043,.06,.043,0,1.57)
 for(let i=0;i<4;i++)put(metal,0xaebcb0,side*2.82,3.37,24+i*3,.8,.048,.045)
}
// Service courtyard, paths and shaded veterinary buildings.
let courtyard=mesh(new T.PlaneGeometry(46,20),surface('concrete_floor_02',11,5,{color:0xcfc6b1}),0,.007,33.3)
courtyard.rotation.x=-pi/2;courtyard.receiveShadow=true
let panes=new T.BoxGeometry(),windowGlass=new T.MeshStandardMaterial({color:0x6d847f,metalness:.49,roughness:.24,envMap:env.texture,envMapIntensity:.76})
let tile=new T.BoxGeometry(),iron=new T.BoxGeometry(),foundation=new T.BoxGeometry()
let planks=new T.BoxGeometry(),timber=surface('weathered_planks',1,1,{color:0xe4c397})
let terracotta=surface('clay_roof_tiles_02',4,1,{color:0xfff4e5}),limeWash=surface('concrete_wall_004',3,1)
const fenceCtx=canvas(256)
fenceCtx.strokeStyle='#655f50';fenceCtx.lineWidth=2.4
for(let i=-16;i<=16;i++){fenceCtx.beginPath();fenceCtx.moveTo(i*32,0);fenceCtx.lineTo(i*32+256,256);fenceCtx.moveTo(i*32,0);fenceCtx.lineTo(i*32-256,256);fenceCtx.stroke()}
let wire=new T.CanvasTexture(fenceCtx.canvas);wire.colorSpace=T.SRGBColorSpace;wire.wrapS=wire.wrapT=T.RepeatWrapping;wire.repeat.set(4,1.2)
let screen=new T.MeshStandardMaterial({map:wire,side:T.DoubleSide,alphaTest:.28,roughness:.66})
function fence(x,z,len,angle=0){
 let o=mesh(new T.PlaneGeometry(len,2.25),screen,x,1.38,z);o.rotation.y=angle
 for(let h of [.22,2.52])put(metal,0xa6a294,x,h,z,len,.064,.074,angle)
 for(let j=0;j<=4;j++){let a=len*(j/4-.5);put(pole,0x505448,x+a*Math.cos(angle),1.29,z-a*Math.sin(angle),.055,2.58,.055)}}
for(let side of [-1,1]){
 let x=side*10.2
 put(foundation,0xffe4b0,x,2.08,39,17.3,4.16,5.4)
 put(block,0x8b9471,x,.53,39,17.46,1.04,5.53)
 put(block,0xd1ba91,x,.22,35.4,17.42,.42,2.19)
 put(tile,0xffede1,x,4.45,36.8,18.5,.24,5.8,0,-.246)
 put(tile,0xffede1,x,4.55,40.86,18.5,.21,3.64,0,.33)
 
 for(let i=-3;i<=3;i++){
 let a=x+i*2.42
 put(foundation,0xffefd3,a,2.04,34.56,.205,3.78,.205)
 put(block,0xe4c896,a,3.27,34.56,.34,.19,.34)
 put(iron,0x3c5448,a,3.12,34.56,.27,.064,.27)
 put(block,0xb2a482,a,.56,34.56,.35,.42,.35)
 if(i===0){
 put(box,0x25473f,a,1.64,36.13,1.8,2.47,.17)
 for(let d of [-1,1]){
 put(box,0x54716e,a+d*.416,2.05,36.032,.72,1.07,.032)
 put(pole,0xb9b195,a+d*.08,1.51,35.97,.026,.46,.026)}
 }else{
 put(box,0x38453f,a,2.11,36.19,1.81,1.72,.18)
 put(iron,0x344c44,a,3.04,35.91,2.05,.068,.57,0,-.12)
 put(planks,0x785338,a,1.157,36.09,1.85,.06,.25)
 put(panes,0xe6e7dd,a,2.11,36.087,1.62,1.5,.05)
 for(let k=-3;k<=3;k++)put(iron,0x394238,a+.22*k,2.11,36.036,.027,1.52,.045)
 for(let h of [1.76,2.38])put(iron,0x41483a,a,h,36,1.65,.03,.04)
 put(block,0xf3e4b9,a,1.218,36.04,1.98,.09,.39)}
 }
 put(iron,0x183c34,x,3.58,34.49,18,.33,.26)
 placard(S,side>0?'VETERINARY UNIT':'WILDLIFE RESCUE',x,3.41,34.29,5,.66,'#193e33','#f6edc9',pi)
 for(let i=0;i<4;i++){
 let ax=side*(4.8+i*4.06)
 put(pole,0x3a4940,ax,.56,33,.055,1.1,.055)
 put(pole,0xf0d5a2,ax,.9,33,.059,.105,.059)}
 fence(side*11.65,32.15,16.9);fence(side*19.97,27.6,9.15,pi*.5)
 fence(side*8,27.56,9.02,pi*.5)
 let sx=side*13.75
 put(tile,0xffede1,sx,2.65,26.8,6.55,.19,3.34,0,.09)
 for(let x0 of [-2.82,2.82])for(let z0 of [25.5,28.12])put(pole,0x655442,sx+x0,1.32,z0,.094,2.64,.094)
 put(block,0x8e8777,sx,.26,27,3.2,.52,1.12)
 put(iron,0x365044,sx,.526,27,2.99,.02,.89)
 placard(S,side>0?'BEAR   /   02':'DEER   /   01',side*8,1.65,32.25,1.94,.47,'#26463a','#f4e3bb')
}
put(foundation,0xe6dec7,0,2.22,39.1,4.24,4.42,5.52)
put(iron,0x2b463d,0,1.72,36.26,3.75,3.42,.19)
for(let i=-15;i<=15;i++)put(metal,0xbfb9a7,0,1.76+i*.1,36.14,3.6,.027,.084)
put(block,0xefd9b4,0,4.42,35.17,5,.28,3.15);put(iron,0x244638,0,3.68,33.97,4.47,.84,.23)
placard(S,'வண்டலூர்  •  VANDALUR',0,3.68,33.83,4.27,.72,'#214638','#f9edc4',pi)
for(const side of [-1,1]){
 put(planks,0x936445,side*3,3.99,23,.21,.16,1.93)
 put(planks,0xb68c5e,side*3,3.72,22.4,.13,.14,.69,0,.78)
}
put(planks,0xb0835c,0,4.135,22.04,8.19,.16,.105)
put(iron,0x496257,0,4.22,22.005,8.27,.047,.085)
put(tile,0xeeb98c,0,5.15,39.53,39.05,.23,.43)
put(tile,0xe5b595,0,4.45,36.8,2.03,.24,5.8,0,-.246)
put(tile,0xe5b595,0,4.55,40.86,2.03,.21,3.64,0,.33)
// Shaded service gate with an elevated sign, stonework, side rails and lamp housings.
put(tile,0xffede1,0,4.26,23,8.18,.19,1.96,0,-.08)

for(let side of [-1,1]){
 put(foundation,0xdcc494,side*3,1.88,23,.82,3.76,.82)
 put(block,0x887d68,side*3,.41,23,1.02,.82,1.03)
 put(iron,0x24392d,side*3,3.61,23,.95,.19,.96)
 for(let k=0;k<5;k++)put(block,0xf1d7ae,side*3,.97+k*.47,23,.87,.05,.866)
 let z=22.47
 for(const y of [2.41,2.77])put(iron,0x97683a,side*3,y,z-.14,.36,.047,.19)
 for(const dx of [-.09,.09])put(iron,0x684725,side*3+dx,2.59,z-.18,.014,.32,.015)
 rounded(S,black,side*3,2.57,z,.32,.43,.22)
 rounded(S,new T.MeshBasicMaterial({color:0xffdf99}),side*3,2.59,z-.13,.23,.27,.072)
}
let lamps=[-3,3].map(x=>{let a=new T.PointLight(0xffae55,1.5,6,1.8);a.position.set(x,2.52,22.08);S.add(a);return a})
// Monitoring platform in the eastern clearing.
let tx=26.7,tz=4
for(let side of [-1,1]){
 for(let q of [-1,1])put(twig,0xc0ab92,tx+side*1.39,2.8,tz+q*1.39,.139,5.6,.139)
 for(let d of [-1,1]){
 put(planks,0xffeee1,tx+side*1.38,1.92,tz,.125,4.28,.11,0,d*.67)
 put(planks,0xffeee1,tx,1.92,tz+side*1.38,.12,4.28,.115,pi/2,d*.67)}
 put(tile,0xffede1,tx,5.94,tz+side*.94,4.1,.16,2.18,0,side*.37)
 for(let y of [4.17,4.51,4.85]){
 put(planks,0xffeee1,tx+side*1.55,y,tz,.09,.13,3.19)
 put(planks,0xffeee1,tx,y,tz+side*1.55,3.19,.13,.09)}
 put(metal,0x71756a,tx+side*.41,2,tz+1.84,.063,4.1,.061,0,-.14)}
for(let j=0;j<13;j++)put(metal,0x969887,tx,.21+j*.29,tz+2.1-j*.041,.9,.062,.081)
put(planks,0xffeee1,tx,3.83,tz,3.51,.24,3.51)
placard(S,'FOREST WATCH',tx-1.65,4.49,tz,2.43,.54,'#17372b','#efebd6',-pi/2)
// Roof ridge tiles and handrails
for(let side of [-1,1]){
 put(box,0x753e27,side*10.2,5.19,39.14,18.76,.21,.24)
 for(let i=0;i<3;i++){
 put(block,0xd7c7b4,side*10.2,.078+i*.081,33.82+i*.15,2.8,.16+i*.16,.3)
 }
 for(let j of [-1,1]){
 let x=side*10.2+j*1.51
 put(pole,0x2a483f,x,.57,33.73,.04,1.14,.04)
 put(pole,0x2a483f,x,.67,34.38,.04,1.34,.04)
 put(box,0x254d3a,x,1.22,34.06,.078,.078,.77,0,-.31)
 }
}
// Concrete damp lines, paint streaks and patches of moss.
for(let mat of [limeWash,cast,concrete,terracotta,paint,timber]){
 mat.onBeforeCompile=q=>{
 q.vertexShader='varying vec3 wp;\n'+q.vertexShader.replace('#include <project_vertex>',`
 vec4 loc=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 loc=instanceMatrix*loc;
 #endif
 wp=(modelMatrix*loc).xyz;
 #include <project_vertex>`)
 q.fragmentShader='varying vec3 wp;\n'+q.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 float stain=texture2D(map,wp.xz*.13+vec2(0.,.13*wp.y)).r;
 float streak=texture2D(map,vec2((wp.x+wp.z)*.44,wp.y*.08)).r;
 float wet=(1.-smoothstep(.04,.65+stain,wp.y));
 diffuseColor.rgb*=.84+.31*stain+.14*streak;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.47,.56,.36),wet*.84);
 `)
 }}
for(let side of [-1,1]){
 let x=side*10.2
 put(pole,0x394944,x+side*5.4,5.6,39.2,1.14,2.16,1.14)
 for(let i=0;i<7;i++)put(pole,0x1b2421,x+side*5.4,4.87+i*.294,39.2,1.178,.074,1.178)
 put(pole,0x29342f,x+side*5.4,6.74,39.2,.66,.16,.66)
 put(pole,0x676e68,x+side*6.64,4.03,38.7,.064,5.44,.064)
 put(metal,0x9da38f,x,3.72,33.98,18.4,.113,.128)
 for(let end of [-1,1]){
 let down=x+end*7.26
 put(pole,0x616c5f,down,1.98,34.34,.067,3.48,.067)
 for(let y of [.68,1.69,2.86,3.51])put(pole,0x333c38,down,y,34.34,.087,.038,.087)
 put(metal,0xa6a299,down,3.69,34.18,.137,.13,.45)}
 for(let i=0;i<8;i++){
 let z=24+i*1.46
 put(iron,0x32342d,2.76*side,.019,z,.2,.009,1.41)
 for(let k=0;k<11;k++)put(iron,0x84877a,2.76*side,.026,z-.63+k*.125,.225,.017,.049)
 }
 for(let i=0;i<4;i++){
 let z=24.85+i*2.89
 put(metal,0x91a494,side*2.87,1.67,z,.04,3.32,.06)
 put(iron,0x454d46,side*2.81,.27,z,.22,.54,.23)
 for(let j of [.18,.47,2.45])put(pole,0x373f3a,side*2.8,j,z,.044,.09,.044,pi/2,pi/2)
 }
 for(let x0 of [side*4.2,side*16]){
 let wallZ=35.94
 put(iron,0x768078,x0,2.03,wallZ,.42,.7,.21)
 put(iron,0x323b35,x0,1.42,wallZ,.042,1.35,.055)
 for(let q=0;q<6;q++)put(box,0x202921,x0,1.79+q*.046,wallZ-.112,.32,.013,.013)
 }
 for(let j=0;j<7;j++){
 let x0=side*(3.8+j*2.38)
 put(shadeGeo,0xffffff,x0,.031,34.8,3.25,2.8,1,0,-pi/2)
 }}
// Recessed camera boxes mounted behind the gate.
for(let s of [-1,1]){
 let x=s*3
 rounded(S,black,x,3.02,22.43,.12,.13,.58)
 rounded(S,0xcccebe,x,3.12,22.12,.24,.23,.49).rotation.x=-.26
 beam(S,black,[x,3.09,21.92],[x,3.06,21.81],.074)
}

// Separate seed so the trail, collision grid and existing landmarks stay unchanged.
let groveSeed=17319
function groveRand(){groveSeed=(Math.imul(groveSeed,1664525)+1013904223)>>>0;return groveSeed/4294967296}
const rootGeo=new T.CylinderGeometry(.14,1,1,6,1,true),caneGeo=new T.CylinderGeometry(.85,1,1,7,1,true)
function stem(g,c,x,y,z,dx,dy,dz,r){
 const len=Math.hypot(dx,dy,dz)
 put(g,c,x+dx*.5,y+dy*.5,z+dz*.5,r,len,r,Math.atan2(dx,dz),Math.acos(dy/len))
}
function spray(count,narrow){
 let g=new T.BufferGeometry(),v=[],col=[]
 for(let k=0;k<count;k++){
 let a=k*2.4,h=groveRand()*.62,l=.22+groveRand()*.32,w=narrow?.033:.086
 const at=(u,f,b)=>[Math.sin(a)*l*u+Math.cos(a)*f,h+b,Math.cos(a)*l*u-Math.sin(a)*f]
 let start=at(0,0,0),tip=at(1,0,-.11),mid=at(.45,0,.064)
 for(let side of [-1,1]){
 let edge=at(.45,side*w,.028)
 v.push(...start,...edge,...mid,...mid,...edge,...tip)
 for(let j of [.35,.71,.86,.86,.71,1])col.push(j*.37,j*.54,j*.112)
 }}
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g
}
const vineLeaf=spray(8,false),bambooLeaf=spray(18,true)
for(let [x,z,w,h] of trees){
 if(Math.abs(x)>36||z>21||z< -36)continue
 for(let j=0;j<5;j++){
 let a=j*1.257+groveRand()*.56,l=.44+groveRand()*.68
 stem(rootGeo,0xb5aa89,x,.21,z,l*Math.sin(a),-.235,l*Math.cos(a),.115+groveRand()*.081)
 }
 put(shadeGeo,0xffffff,x,.022,z,2.1,1.85,1,0,-pi/2)
 if(x< -11&&z< -10&&x> -31&&z> -29){
 for(let j=0;j<6;j++){
 let a=j*2.4,l=4+groveRand()*3.6,b=.24+groveRand()*.92,dx=Math.sin(a),dz=Math.cos(a)
 let cx=x+dx*.27,cz=z+dz*.27
 stem(caneGeo,[0x819443,0x97a451,0x637a35][j%3],cx,0,cz,dx*b,l,dz*b,.056)
 for(let k=1;k<12;k++){
 let t=k/12
 put(caneGeo,0x52612f,cx+dx*b*t,l*t-.026,cz+dz*b*t,.061,.022,.061,a,Math.atan(b/l))
 put(caneGeo,0xc5ba72,cx+dx*b*t,l*t,cz+dz*b*t,.064,.035,.064,a,Math.atan(b/l))
 if(k>5&&k%2)put(bambooLeaf,0xeaffb6,cx+dx*b*t,l*t,cz+dz*b*t,1.6,.91,1.6,k)
 }}}
 else if(groveRand()<.42){
 let a=groveRand()*6.28,px=x+.22*Math.sin(a),pz=z+.22*Math.cos(a)
 for(let j=1;j<=12;j++){
 a+=.47;let nx=x+.22*Math.sin(a),nz=z+.22*Math.cos(a)
 stem(caneGeo,0x47582b,px,(j-1)*.29,pz,nx-px,.29,nz-pz,.016)
 put(vineLeaf,j%3?0x99c47a:0xc3d887,nx,j*.29-.18,nz,.58,.49,.58,a)
 px=nx;pz=nz
 }}
}
for(let i=0;i<150;i++){
 let x=groveRand()*62-31,z=groveRand()*49-30
 if(trail(x,z)||Math.hypot(x+14,z+10)<5.25||Math.abs(x)<5&&z>13)continue
 for(let j=0;j<7;j++){
 let a=j*2.4,r=groveRand()*.87,cx=x+r*Math.sin(a),cz=z+r*Math.cos(a),h=.22+groveRand()*.48
 put(caneGeo,0x607c31,cx,h/2,cz,.009,h,.009)
 put(vineLeaf,0xb8d68c,cx,h*.28,cz,.39,.38,.39,a)
 for(let k=0;k<4;k++)put(ball,[0xf7bc39,0xffeda3,0xe68136][i%3],cx+.032*Math.sin(k*1.57),h,cz+.032*Math.cos(k*1.57),.034,.023,.035,k)
 put(ball,0xaf5423,cx,h+.019,cz,.024,.023,.024)
 }}
// Irregular seed heads and grass at the margins of the guide trail.
// The separate seed keeps every gameplay landmark in the same place.
{
 let state=45191
 const sample=()=> (state=state*16807%2147483647)/2147483647
 for(let patch=0;patch<118;patch++){
  const sign=patch%2?1:-1,z=sample()*20+.5
  const x=sign*(1.66+.43*Math.sin(z*1.18)+1.16*sample())
  for(let k=0;k<8;k++){
   const px=x+(sample()-.5)*.66,pz=z+(sample()-.5)*.95
   const h=.07+.26*sample()**2
   put(grass,[0x967533,0xb5a958,0x779349,0x868437][patch%4],px,h*.46,pz,h*1.52,h,h*1.48,k)
   if(k===0&&patch%3===0){
    const a=.18+sample()*.34,l=.31+sample()*.26
    stem(caneGeo,0x9a873b,px,0,pz,sign*l*a,l,.08,.005)
    put(ball,0xe1bb66,px+sign*l*a,l,pz+.08,.012,.064,.014,sign*pi/2,a)
   }
  }
 }
}
const localTrees=trees.filter(([x,z])=>Math.abs(x)<33&&z<21&&z>-33)
const drift=new T.InstancedMesh(new T.CircleGeometry(1,5),new T.MeshLambertMaterial({side:T.DoubleSide}),96)
const falling=Array.from({length:96},(_,i)=>{
 drift.setColorAt(i,new T.Color([0xad803d,0xd9ae58,0x8b983b][i%3]))
 return localTrees[Math.floor(groveRand()*localTrees.length)]
})
drift.frustumCulled=false;S.add(drift)
function leafFall(t){
 drift.count=+$("quality").value<1?32:96;drift.visible=!inspecting
 falling.forEach(([x,z,w,h],i)=>{if(i>=drift.count)return
 let phase=(i*.618+t*(.073+i%5*.005))%1,a=i+t*1.8
 dummy.position.set(x+Math.sin(a)*.54+phase*1.8,h*.73*(1-phase),z+Math.cos(a*.71)*.79)
 dummy.rotation.set(a,a*.73,i+t*.44);dummy.position.x+=wetness.value*phase*1.5
 let size=.62+(i%9)*.075;dummy.scale.set(.046*size,.091*size,1);dummy.updateMatrix();drift.setMatrixAt(i,dummy.matrix)
 })
 drift.instanceMatrix.needsUpdate=true
}
// Partition dense scenery so each camera can skip off-screen trees and ground cover.
function sectors(arr){
 if(arr.length<280)return [arr]
 let groups=new Map()
 for(let item of arr){let e=item[0].elements,k=Math.floor(e[12]/18)*1024+Math.floor(e[14]/18)
 if(!groups.has(k))groups.set(k,[])
 groups.get(k).push(item)}
 return groups.values()
}
const branch=new T.CylinderGeometry(.65,1,1,6,1,true),pebble=new T.IcosahedronGeometry(1,1)
for(let [g,lod,size] of [[twig,branch,.16],[rock,pebble,.48]]){
 let full=[],light=[]
 for(let item of batches.get(g)){
 let e=item[0].elements
 ;(Math.hypot(e[0],e[1],e[2])<size?light:full).push(item)
 }
 batches.set(g,full);batches.set(lod,light)
}
// One shared leaf atlas. The centre rib runs along U=.5, base to tip.
function makeLeafSurface(){
 const c=document.createElement('canvas')
 c.width=128;c.height=256
 const ctx=c.getContext('2d'),pixels=ctx.createImageData(128,256)
 for(let y=0;y<256;y++)for(let x=0;x<128;x++){
  const t=1-y/255,u=Math.abs(x-63.5)/64
  const rib=Math.exp(-u*35)
  const vein=Math.pow(.5+.5*Math.cos(2*pi*(t*17-u*1.4-u*u*.64)),12)
  const grain=Math.sin(x*35.73+y*71.21)*4+Math.sin(x*.19+y*.07)*4
  const f=184+grain+vein*36+rib*72+u**7*30+15*Math.sin(t*9+u*3)
  pixels.data.set([f+rib*28,f+8,f-12,255],4*(128*y+x))
 }
 ctx.putImageData(pixels,0,0)
 const tex=new T.CanvasTexture(c)
 tex.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy())
 return tex
}
const leafSurface=makeLeafSurface()
function detailLeaves(geo,segments){
 const {position,color}=geo.attributes,uv=[]
 // Two triangles per half-blade. Keep shared vertices the same shade.
 for(let i=0;i<position.count;i+=6){
  const half=i/6,k=Math.floor(half/2)%segments,side=half%2
  const t=k/segments,v=(k+1)/segments
  const layout=geo===fern?[[.5,t],[.5,v],[side,t],[.5,v],[side,v],[side,t]]:
   [[.5,t],[.5,v],[side,v],[.5,t],[side,v],[side,t]]
  const index=Math.floor(half/(segments*2)),phase=index*2.4
  for(const [u,h] of layout){
   const n=uv.length/2
   uv.push(u,h)
   const light=(.22+.99*Math.sqrt(h))*(1+.17*Math.sin(phase))
   const edge=Math.abs(u-.5)*2
   color.setXYZ(n,(.16+.1*h)*light,.39*light,(.077+.03*Math.cos(phase))*light)
   position.setY(n,position.getY(n)+edge*Math.sin(pi*h)*(.019*Math.sin(phase+h*11)-.012))
  }
 }
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.computeVertexNormals()
}
detailLeaves(fern,10)
detailLeaves(shrub,5)
const fallenMaterial=new T.MeshStandardMaterial({map:leafSurface,roughness:.91,side:T.DoubleSide})
// Share vertex buffers and vary the number of complete blades/fronds.
function blades(geo,count){
 const reduced=new T.BufferGeometry()
 reduced.attributes={...geo.attributes}
 reduced.setDrawRange(0,count)
 return reduced
}
const foliagePatches=[]
const levels=new Map([
 [shrub,[blades(shrub,60*21),blades(shrub,60*9)]],
 [grass,[blades(grass,72),blades(grass,27)]],
 [fern,[blades(fern,120*8),blades(fern,120*4)]]
])
const crownMaps=Array.from({length:4},()=>foliage(true));let crownId=0;
for(let [g,all] of batches)for(let arr of sectors(all)){let o=new T.InstancedMesh(g,g===litter?fallenMaterial:g===panes?windowGlass:g===planks?timber:g===tile?terracotta:g===foundation?limeWash:g===iron?new T.MeshStandardMaterial({roughness:.46,metalness:.24}):g===rock||g===pebble?stone:g===block?cast:g===metal?paint:g===rushFan||g===vineLeaf||g===bambooLeaf||g===shrub||g===palm||g===fern?new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}):g===rootGeo||g===twig||g===branch?bark:g===grass?new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}):g===leaves?crownMaps[crownId++%4]:g===shadeGeo?shadowMat:new T.MeshStandardMaterial({flatShading:true}),arr.length);arr.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)});if(g===rushFan||g===vineLeaf||g===bambooLeaf||g===leaves||g===grass||g===fern||g===palm||g===shrub)sway(o.material,g===leaves?.021:g===fern?.044:.079)
if(g===fern||g===shrub){
 o.material.map=leafSurface
 o.material.roughness=.69
 // Keep groundcover below the camera sightline at close range.
 const compile=o.material.onBeforeCompile
 o.material.onBeforeCompile=shader=>{
  compile(shader)
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
   transformed.y*=mix(.46,1.,smoothstep(.8,4.8,distance(base.xz,cameraPosition.xz)));
   #include <project_vertex>
  `)
 }
 o.material.customProgramCacheKey=()=>'understory-'+g.id
}
if(levels.has(g)){
 o.computeBoundingSphere()
 foliagePatches.push({mesh:o,full:g,levels:levels.get(g)})
}
o.castShadow=g!==litter&&g!==caneGeo&&g!==vineLeaf&&g!==shadeGeo&&g!==grass;o.receiveShadow=g!==shadeGeo;S.add(o)}
let tiger=new T.Group(),mix,walk,run,eleMix,truck=new T.Group()
S.add(tiger,truck);shadow(0,0,2.25,4.35,tiger);shadow(0,0,1.42,3.35,tiger)
let loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function load(n){if(webBuild)return loader.loadAsync(models[n]);return loader.parseAsync(Uint8Array.fromBase64?Uint8Array.fromBase64(models[n]).buffer:Uint8Array.from(atob(models[n]),c=>c.charCodeAt(0)).buffer,'')}
function fit(o,x,z,height){
 S.add(o);o.updateMatrixWorld(true);let b=new T.Box3().setFromObject(o),k=height/(b.max.y-b.min.y)
 o.scale.multiplyScalar(k);o.position.multiplyScalar(k).add(new V(x-k*(b.max.x+b.min.x)/2,-b.min.y*k,z-k*(b.max.z+b.min.z)/2))
}
const fillLight=new T.DirectionalLight(0xffeed9,.8)
S.add(fillLight,fillLight.target)
const hiddenPlants=[]
function studioSpace(on){
 if(!on){
 for(let [o,idx,m] of hiddenPlants){o.setMatrixAt(idx,m);o.instanceMatrix.needsUpdate=true}
 hiddenPlants.length=0;return}
 for(let o of S.children){
 if(!o.isInstancedMesh)continue
 let m=new T.Matrix4()
 for(let i=0;i<o.count;i++){
 o.getMatrixAt(i,m)
 if(Math.hypot(m.elements[12],m.elements[14]-12)>8.1)continue
 hiddenPlants.push([o,i,m.clone()]);m.elements[13]-=70;o.setMatrixAt(i,m)
 }o.instanceMatrix.needsUpdate=true}
}
let touring=false,sceneIndex=0,tourStart=0
const stops=[
 ['Veterinary courtyard',[.1,8.8,17.95],[0,2.35,31.4],.9,.06],
 ['Forest gate',[-1.8,1.32,15.1],[0,2.31,23],1.22,.34],
 ['Dry forest',[1.6,1.23,19.4],[-3.2,1.3,11.9],.4,.12],
 ['Water hole',[-7.35,1.47,-5.07],[-13.87,.89,-10.08],.33,.07],
 ['Bamboo grove',[-11.9,1.58,-12.12],[-18.1,1.65,-17.1],.26,.17],
 ['Eastern watch',[17.15,1.65,6.5],[26.7,3.05,4],.46,.14]
]
function visit(i){
 sceneIndex=(i+stops.length)%stops.length;tourStart=performance.now()
 $('landTitle').textContent=stops[sceneIndex][0]
 $('stopNo').textContent='0'+(sceneIndex+1)+'   /   06'
}
function closeTour(){
 touring=false;$('tour').hidden=true;$('cover').hidden=false
 tiger.visible=true;rail.position.y=3.15;C.fov=58;C.updateProjectionMatrix()
 S.background.set(0xffe5ba);S.fog.color.copy(S.background);heavens.uniforms.dusk.value=0
 sun.position.set(-25,32,15);sun.target.position.set(0,0,0);sun.intensity=2.4;sky.intensity=1.7
 sky.color.set(0xfffaff);sun.color.set(0xffdfae)
 for(let a of lamps)a.intensity=1.5
}
$('tourBtn').onclick=()=>{loadResidents();touring=true;$('tour').hidden=false;$('cover').hidden=true;visit(0)}
$('prevStop').onclick=()=>visit(sceneIndex-1)
$('nextStop').onclick=()=>visit(sceneIndex+1)
$('exitTour').onclick=closeTour
function landscape(now,dt){
 let [title,from,to,drift,dusk]=stops[sceneIndex],f=Math.sin((now-tourStart)*.00021)
 let targetPoint=new V(...to)
 C.position.set(...from);C.position.x+=drift*f;C.position.y+=.13*f;C.lookAt(targetPoint);C.fov=sceneIndex===0?65:53;C.updateProjectionMatrix()
 sun.target.position.copy(targetPoint);sun.position.copy(targetPoint).add(new V(-25,31,17))
 rail.position.y=sceneIndex===0?0:3.15
 sun.intensity=3.2-dusk*2.5;sky.intensity=1.8-dusk*.9;sky.color.set(0xe2f0ff);sun.color.set(0xffdfa9)
 S.background.set(0xffe5ba).lerp(new T.Color(0x455779),dusk);S.fog.color.copy(S.background);heavens.uniforms.dusk.value=dusk
 for(let a of lamps)a.intensity=1.5+12*dusk
 tiger.visible=sceneIndex===2||sceneIndex===3
 if(tiger.visible){
 pos.set(...(sceneIndex===2?[0,0,15]:[-10.6,0,-5.69]));tiger.rotation.y=sceneIndex===2?2.26:3.91
 motions.Stand.time=motions.Stand.getClip().duration*(.061+.026*Math.sin(now*.001));mix.update(dt);ground()
 }
 fillLight.position.copy(C.position);fillLight.target.position.copy(targetPoint)
 water.material.uniforms.clock.value=now*.001;eleMix?.update(dt);drawWorld()
}
let inspecting=false,az=.48,el=.085,range=1.26,portrait=true,showPause=false,coat=[]
// One tile shared by the skin and all six guard-hair layers. Its mipmaps
// average away subpixel strands instead of flashing between light and dark.
function makeFurTile(){
 const size=256,data=new Uint8Array(size*size)
 let seed=773
 for(let i=0;i<data.length;i++){
  seed=seed*48271%2147483647
  data[i]=seed&255
 }
 const tex=new T.DataTexture(data,size,size,T.RedFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}
const furTile=makeFurTile()
function coatShader(shader){
 shader.uniforms.fibers={value:furTile}
 shader.fragmentShader='uniform sampler2D fibers;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec2 flow=vMapUv*vec2(10.,2.4);
 flow.x+=.045*sin(flow.y*17.+flow.x*3.)+.012*sin(flow.y*43.);
 float hair=texture2D(fibers,flow).r;
 diffuseColor.rgb*=.76+.48*hair;
 `)
}
function groom(m){
 for(let k=1;k<=5;k++){
 let f=k/5,mat=m.material.clone()
 mat.side=T.FrontSide;mat.alphaTest=.32;mat.transparent=true;mat.opacity=.40*(1-f*.5);mat.depthWrite=false;mat.roughness=.88
 if(mat.emissive)mat.emissive.setScalar(.07)
 mat.customProgramCacheKey=()=>'guardhair_v2_'+k
 mat.onBeforeCompile=q=>{
 let depth=f.toFixed(4)
 q.vertexShader=q.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 float reach=mix(.0065,.0012,smoothstep(1.16,1.45,position.z))*smoothstep(.05,.32,position.y);
 transformed+=reach*${depth}*(normal+vec3(.0,-.52,-.64)*${depth});
 `)
 coatShader(q)
 q.fragmentShader=q.fragmentShader.replace('#include <opaque_fragment>',`
 float coverage=smoothstep(.42+.34*${depth},.72+.24*${depth},hair);
 if(coverage<.04)discard;
 diffuseColor.a*=coverage;
 outgoingLight*=.88+.16*hair;
 float back=pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),3.2);
 outgoingLight+=vec3(.19,.10,.038)*back;
 #include <opaque_fragment>
 `)}
 let layer=new T.SkinnedMesh(m.geometry,mat);layer.bind(m.skeleton,m.bindMatrix);layer.frustumCulled=false;layer.renderOrder=k;layer.receiveShadow=true;layer.name='Guard hair '+k
 m.add(layer);coat.push(layer)
 }}
function layers(){
 let q=+$('quality').value
 coat.forEach((o,i)=>o.visible=q>.7&&(inspecting||!live||q>1||i===0||i===2||i===4))
}
function back(){
 studioSpace(false);inspecting=false;$('studio').hidden=true;$('cover').hidden=false;drag=false
 for(let [key,a] of Object.entries(motions)){a.weight=+(key==='Stand');a.timeScale=key==='Stand'?0:1;a.time=0}
 C.fov=58;C.updateProjectionMatrix();sun.position.set(-25,32,15);sun.target.position.set(0,0,0);layers()
}
$('inspect').onclick=()=>{studioSpace(true);inspecting=true;showPause=false;$('freeze').textContent='Freeze';$('studio').hidden=false;$('cover').hidden=true;layers()}
$('return').onclick=back
$('focus').onclick=()=>{portrait=!portrait;range=portrait?1.26:4.85;az=portrait?.48:1.2;el=.085;$('focus').textContent=portrait?'Full body':'Face'}
$('freeze').onclick=()=>{showPause=!showPause;$('freeze').textContent=showPause?'Play':'Freeze'}
$('pose').onchange=()=>{let a=motions[$('pose').value];a.time=0;showPause=false;$('freeze').textContent='Freeze'}
let focusPoint=new V()
function studio(dt,now){
 pos.set(0,0,12);tiger.rotation.y=0
 if(!showPause){
 for(let [key,a] of Object.entries(motions)){
 a.weight=T.MathUtils.damp(a.weight,+(key===$('pose').value),8,dt)
 a.timeScale=key==='Stand'?0:1}
 motions.Stand.time=motions.Stand.getClip().duration*(.061+.023*Math.sin(now*.0015))
 body.scale.y=1+.007*Math.sin(now*.002);mix.update(dt);ground()
 }
 let focus=portrait?body.getObjectByName('Bip01_Head').localToWorld(new V(11,2,0)):new V(0,.64,12.2)
 if(focusPoint.distanceTo(focus)>2)focusPoint.copy(focus);else focusPoint.lerp(focus,1-Math.exp(-dt*13))
 let distance=range*Math.max(1,1.45/C.aspect)
 C.fov=36;C.updateProjectionMatrix()
 C.position.copy(focusPoint).add(new V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(distance));C.position.y=Math.max(.13,C.position.y);C.lookAt(focusPoint)
 fillLight.position.copy(C.position).add(new V(2,2,1));fillLight.target.position.copy(pos);fillLight.intensity=.87;sun.position.set(-13,10,21);sun.target.position.copy(pos)
 drawWorld()
}
// Width and depth per unit of fitted height keep collisions independent of loading.
const residents=[['elephant',-16,-17,3,1.77085442,.88374105],['gazelle',-6,27,1.3,.88976561,.23038038],['bear',11,30,1.5,.52524094,1.42513704],['elk',-11,30,2.2,.55912141,.94178178],['coyote',6,26,.85,2.01267276,.36699081]]
let loadingResidents=false
async function loadResidents(){
 if(loadingResidents)return
 loadingResidents=true
 for(const [n,x,z,h] of residents){
  await new Promise(resolve=>setTimeout(resolve,60))
  try{
   const a=await load(n)
   fit(a.scene,x,z,h);shadow(x,z,h*2,h)
   a.scene.traverse(o=>{if(o.isSkinnedMesh)o.castShadow=o.receiveShadow=true})
   if(n==='elephant'&&a.animations.length){eleMix=new T.AnimationMixer(a.scene);eleMix.clipAction(a.animations[0]).play()}
  }catch(e){console.warn(n,e)}
 }
}
async function init(){
 const gl=R.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 if(debug&&/swiftshader|llvmpipe|basic render/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))){
  $('quality').value='.7';sun.castShadow=false;R.setPixelRatio(.7)
 }
 const [g,lead]=await Promise.all([load('felis'),models.rescueLead&&load('rescueLead').then(g=>rescueRig(g.scene)).catch(e=>{console.warn('Using backup ranger',e)})]);leadRig=lead;turns=turnLayer(g.scene);tiger.add(g.scene);g.scene.traverse(o=>{if(o.isSkinnedMesh){o.material.emissiveMap=o.material.map;o.material.emissive.setScalar(.12);o.material.color.setScalar(1.26);o.material.map.anisotropy=12;o.material.roughness=.86
 o.material.onBeforeCompile=q=>{
 coatShader(q)
 q.fragmentShader=q.fragmentShader.replace('#include <opaque_fragment>',`
 float edge=pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);
 float skyFacing=clamp(inverseTransformDirection(normal,viewMatrix).y*.5+.5,0.,1.);
 outgoingLight*=mix(vec3(.84,.83,.81),vec3(1.10,1.06,1.025),skyFacing);
 outgoingLight+=diffuseColor.rgb*vec3(.31,.24,.15)*skyFacing*sqrt(edge);
 outgoingLight+=vec3(.34,.185,.073)*edge*(.45+hair)*(.64+.36*normal.y);
 #include <opaque_fragment>
 `)}
 }});mix=new T.AnimationMixer(g.scene)
 ;[run,walk]=['Run','Walk'].map(n=>mix.clipAction(g.animations.find(a=>a.name.includes(n))).play());run.weight=0;mix.update(.1);body=g.scene
for(let a of g.animations){let clip=mix.clipAction(a);motions[a.name.split('|')[1]]=clip;clip.play();clip.weight=0}
walk.weight=1;body.traverse(o=>{if(o.isSkinnedMesh)feet.push(o)
if(o.isBone&&/(Toe0|Finger0)$/.test(o.name)){let pad=shadow(0,0,.53,.62,tiger);pad.material=shadowMat.clone();pad.material.color.set(0x050504);paws.push([o,pad])}})
 // The supplied howl starts with all four paws planted. Sample its quiet lead-in independently.
 let neutral=motions.Howl.getClip().clone();neutral.name='Stand'
 motions.Stand=mix.clipAction(neutral).play()
 motions.Stand.time=neutral.duration/16;motions.Stand.timeScale=0
 motions.Stand.weight=1;walk.weight=0;mix.update(0)
 for(const [,x,z,h,w,d] of residents)solid(x,z,h*w/2+.1,h*d/2+.1)

 S.traverse(o=>{if(o.isSkinnedMesh){o.castShadow=true;o.receiveShadow=true}})
water.visible=false;tiger.visible=false
 await Promise.all([bark,stone,cast,concrete,paint,earthMat].map(m=>m.map.image?.decode?.().catch(()=>{})))
 // Keep the full park out of the reflection bake.
 const hidden=S.children.filter(o=>o.visible&&o!==dome&&!o.isLight)
 // A lightweight copy of the actual forest canopy, baked once into the
 // water and glass probe. No second scene render during matches.
 const stand=new T.Group(),trunks=new T.CylinderGeometry(.65,1,1,5)
 const crown=new T.IcosahedronGeometry(1,0)
 const nearTrees=trees.filter(([x,z])=>Math.hypot(x+14,z+10)<35)
 const stem=new T.InstancedMesh(trunks,new T.MeshBasicMaterial({color:0x493e2c}),nearTrees.length)
 const leaves=new T.InstancedMesh(crown,new T.MeshBasicMaterial({color:0x476037}),nearTrees.length*3)
 const mat=new T.Matrix4()
 nearTrees.forEach(([x,z,w,h],i)=>{
  stem.setMatrixAt(i,mat.makeScale(.24,h,.24).setPosition(x,h*.5,z))
  for(let k=0;k<3;k++)leaves.setMatrixAt(i*3+k,mat.makeScale(w,w*.8,w).setPosition(x+Math.sin(i+k*2)*w*.7,h*.76+k*.5,z+Math.cos(i+k*2)*w*.72))
 })
 stand.add(stem,leaves);S.add(stand)
 hidden.forEach(o=>o.visible=false)
 const shadows=R.shadowMap.enabled
 R.shadowMap.enabled=false
 try{probeCam.update(R,S);let pmrem=new T.PMREMGenerator(R);pmrem.compileCubemapShader();S.environment=pmrem.fromCubemap(env.texture).texture;S.environmentIntensity=.48;pmrem.dispose()}finally{
  R.shadowMap.enabled=shadows
  S.remove(stand)
  for(const o of [stem,leaves]){o.dispose();o.geometry.dispose();o.material.dispose()}
  hidden.forEach(o=>o.visible=true)
  water.visible=true;tiger.visible=true
 }
 groom(feet[0])
 // Portrait layer avoids drawing the entire park behind the menu.
 tiger.traverse(o=>o.layers.enable(2))
 S.traverse(o=>{if(o.isLight)o.layers.enable(2)})
 layers();$('roam').disabled=false;$('tourBtn').disabled=false;$('inspect').disabled=false;$('solo').disabled=false;resize();frame(performance.now());$('start').disabled=$('film').disabled=false;$('start').textContent='Start rescue  →'
}
let wheels=[]
function part(x,y,z,w,h,d,color){return rounded(truck,color,x,y,z,w,h,d,Math.min(.065,w*.19,h*.19,d*.19))}
let glass=new T.MeshStandardMaterial({color:0x335557,roughness:.18,metalness:.5,envMap:env.texture,envMapIntensity:1.2})

part(0,.75,0,2,.45,4.9,0x274438);part(0,1.35,1.65,2,1.5,1.55,0xc2b885);part(0,1.64,1.68,2.03,.68,1.58,glass);part(0,1.74,-.8,1.94,1.6,3.1,0x657556)
for(let s of [-1,1]){for(let i=0;i<10;i++)part(s*.98,2,-2+i*.27,.04,.54,.13,0x1d2f29)
 for(let z of [-1.6,1.6])mesh(new T.CylinderGeometry(.47,.47,.32,16),new T.MeshStandardMaterial({color:0x25292a}),s,.47,z,truck).rotation.z=pi/2}
for(let i=-3;i<=3;i++)part(i*.104,1.015,2.46,.065,.29,.08,0x232b27)
part(0,.71,2.49,2.12,.18,.21,0x252b2d)
part(0,1.64,2.49,.047,.72,.05,0x9d936c)
part(0,2.15,1.66,2.08,.11,1.73,0xbdb18a)
part(0,.76,2.61,.55,.15,.04,0xffdb76)
for(let side of [-1,1]){
 part(side*1.15,1.63,2.15,.16,.29,.11,0x28352d)
 part(side*1.05,1.54,2.15,.21,.05,.05,0x252b2d)
 part(side*.73,1.02,2.46,.44,.24,.08,0x29312d)
 mesh(new T.CircleGeometry(.095,18),new T.MeshBasicMaterial({color:0xffedbb}),side*.73,1.02,2.51,truck)
 part(side*.9,1.21,2.45,.15,.06,.05,0xff8b26)
 part(side*.71,1.95,2.51,.49,.036,.02,0x232b26)
}
for(let side of [-1,1]){
 for(let z of [-1.6,1.6]){
 let w=new T.Group();truck.add(w);w.position.set(side*1.17,.47,z);wheels.push(w)
 beam(w,alloy,[0,0,0],[side*.025,0,0],.285)
 beam(w,black,[side*.028,0,0],[side*.044,0,0],.177)
 for(let i=0;i<6;i++){let a=i*pi/3;beam(w,alloy,[side*.04,.116*Math.cos(a),.116*Math.sin(a)],[side*.066,.116*Math.cos(a),.116*Math.sin(a)],.024)}
 part(side*1.03,.99,z,.36,.10,1.13,black)
 }
 for(let j=0;j<3;j++)part(side*.988,1.39+j*.12,-.81,.02,.024,2.91,0x87926d)
 for(let z of [-2.27,.59])part(side*.985,1.75,z,.065,1.6,.076,0x394733)
 part(side*1.021,1.35,1.49,.034,.048,.23,black)
 part(side*1.028,1.67,1.23,.024,.69,.045,black)
 part(side*1.035,.61,1.01,.32,.09,.58,black)
 part(side*.97,1.66,2.46,.075,.72,.065,0xbab496)
 part(side*.45,1.43,2.496,.69,.024,.024,black).rotation.z=side*.19
 part(side*.43,2.22,1.89,.46,.112,.24,0xd28a26)
 placard(truck,'WILDLIFE RESCUE',side*1.012,1.25,-.86,1.96,.31,'#e8e2c7','#1c3927',side*pi/2)
}
placard(truck,'FOREST DEPT',0,1.242,2.478,1.14,.15,'#244832','#f9eecb')
placard(truck,'RESCUE  07',0,.76,2.637,.53,.14,'#f7c853','#191d17')
part(0,2.19,1.9,1.38,.044,.32,black)
for(let j=0;j<6;j++)part(0,1.025+j*.027,2.505,.78,.012,.014,alloy)
truck.traverse(o=>{if(o.isMesh)o.castShadow=true})
shadow(0,0,4,7,truck);truck.visible=false

function ring(color,size){let o=mesh(new T.RingGeometry(size-.13,size,64),new T.MeshBasicMaterial({color,side:T.DoubleSide}));o.rotation.x=-pi/2;o.visible=false;return o}
const gateZone=ring(0x70ffb0,2.15)
gateZone.position.set(0,.06,30);gateZone.visible=false
const townLine=mesh(new T.PlaneGeometry(.35,68),new T.MeshBasicMaterial({color:0xff9944}),-32,.045,0)
townLine.rotation.x=-pi/2;townLine.visible=false
let target=ring(0xffbd4a,3),guide=ring(0x81ffe1,1.9)
// Spatial buckets hold conservative obstacle footprints in world metres.
const grid=new Map(),bucket=(x,z)=>Math.floor(x/4)*1024+Math.floor(z/4)
function solid(x,z,w,d,round=false){
 let o={x,z,w,d,round}
 for(let i=Math.floor((x-w-3)/4);i<=Math.floor((x+w+3)/4);i++)
 for(let j=Math.floor((z-d-3)/4);j<=Math.floor((z+d+3)/4);j++){
 let k=i*1024+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(o)}
}
function solidModel(o){o.updateMatrixWorld(true);let b=new T.Box3().setFromObject(o),v=b.getCenter(new V()),size=b.getSize(new V());solid(v.x,v.z,size.x/2+.1,size.z/2+.1)}
solid(26.7,4.2,1.78,2.04)
for(let side of [-1,1]){
 solid(side*11.65,32.15,8.5,.1);solid(side*19.97,27.6,.1,4.6);solid(side*8,27.56,.11,4.56)
 solid(side*10.2,35,8.79,.73);solid(side*13.75,26.8,3.04,1.64)
 for(let i=0;i<4;i++)solid(side*(4.8+i*4.06),33,.09,.09,true)
 solid(side*3,23,.55,.58)}
for(let [x,z] of palms)solid(x,z,.29,.29,true)
for(let [x,z] of trees)solid(x,z,.42,.42,true)
for(let i=0;i<18;i++)solid(10+Math.sin(i)*4,-27+Math.cos(i)*1.6,1.68,1.68,true)
for(let side of [-1,1]){
 solid(side*18,23,15.4,.36);solid(side*3,28.8,.21,5.8);solid(side*4,21,.55,.55,true)}
const empty=[]
function blocked(x,z,r){
 if(duel&&barrierNear(x,z,r))return true
 for(let o of grid.get(bucket(x,z))||empty){
 let dx=Math.abs(x-o.x),dz=Math.abs(z-o.z)
 if(dx>=o.w+r||dz>=o.d+r)continue
 if(o.round){if(dx*dx+dz*dz<(o.w+r)**2)return true}
 else if(Math.max(0,dx-o.w)**2+Math.max(0,dz-o.d)**2<r*r)return true
 }
 return false
}
function fits(x,z,a){
 let sx=Math.sin(a),sz=Math.cos(a)
 for(let k=-.85;k<1.6;k+=.48)if(blocked(x+k*sx,z+k*sz,.49)||(duel&&Math.hypot(x+k*sx-ranger.x,z+k*sz-ranger.z)<.85))return false
 return true
}
let jam=false,energy=100,winded=false,waterTime=0,waterDone=false,paws=[],feet=[],probe=new V()
const contactSamples=new WeakMap()
function ground(lift=0){
 body.position.y=0;tiger.updateMatrixWorld(true)
 let min=Infinity
 for(let o of feet){
 let count=o.geometry.attributes.position.count
 let sample=contactSamples.get(o)
 if(!sample){
 sample=[]
 for(let i=0;i<count;i++){
 o.getVertexPosition(i,probe);probe.applyMatrix4(o.matrixWorld)
 if(probe.y<.24||i%32===0)sample.push(i)
 }
 contactSamples.set(o,sample)
 }
 if(duel&&!resting&&!resolved){
 for(let i of sample){o.getVertexPosition(i,probe);probe.applyMatrix4(o.matrixWorld);min=Math.min(min,probe.y)}
 }else for(let i=0;i<count;i++){o.getVertexPosition(i,probe);probe.applyMatrix4(o.matrixWorld);min=Math.min(min,probe.y)}
 }
 body.position.y=lift-(Number.isFinite(min)?min:0)+.002
 tiger.updateMatrixWorld(true)
 for(let [bone,pad] of paws){
 tiger.worldToLocal(bone.getWorldPosition(probe));pad.position.set(probe.x,.031,probe.z)
 const height=Math.max(0,probe.y)
 pad.scale.setScalar(.77+Math.min(height, .4)*1.8)
 pad.material.opacity=1-T.MathUtils.smoothstep(height,.06,.40)
 pad.visible=lift>-.06
 }
}
function clipCamera(){
 let dx=C.position.x-pos.x,dz=C.position.z-pos.z,len=Math.hypot(dx,dz)
 if(len<.01)return
 for(let d=.05;d<len+.08;d+=.075){
 if(!blocked(pos.x+dx*d/len,pos.z+dz*d/len,.21))continue
 let ratio=Math.max(0,d-.12)/len
 C.position.x=pos.x+dx*ratio;C.position.z=pos.z+dz*ratio
 if(d<1.65&&!eye){C.position.y+=1.65-d;C.lookAt(pos.x,.64,pos.z)}
 break}
}
let explore=false,selected=0,lightIndex=0,photograph=false,pitch=0,lastStep=0
const seasons=['Morning','Golden hour','Moonlight','Day cycle']
const destinations=[[0,16,'Forest gate'],[-15,5,'Dry forest'],[-22,-15,'Bamboo grove'],[0,-22,'Rocky ridge'],[18,-14,'Eastern trail'],[22,6,'Watchtower'],[6,2,'Deep cover'],[-8.52,-9,'Water hole'],[0,31,'Veterinary yard']]
const visited=new Set()
function selectLocation(k){
 selected=(k+destinations.length)%destinations.length
 $('destination').value=String(selected)
}
destinations.forEach((p,i)=>$('destination').add(new Option((i+1)+'  '+p[2],String(i))))
$('destination').onchange=()=>{selectLocation(+$('destination').value);$('destination').blur()}
let weather=0,wetness={value:0},rainGain
const weatherName=['Clear','Mist','Rain']
function changeWeather(){
 weather=(weather+1)%3;$('forecast').textContent=weatherName[weather]+' · T'
 if(!ac)return
 if(!rainGain){
 let buf=ac.createBuffer(2,ac.sampleRate*5,ac.sampleRate),stream=ac.createBufferSource()
 for(let channel=0;channel<2;channel++){
 let v=buf.getChannelData(channel),low=0
 for(let i=0;i<v.length;i++){let r=Math.random()-.5;low=.94*low+.06*r;v[i]=.25*r+low+(Math.random()<.002?.64:0)}
 }
 rainGain=ac.createGain();rainGain.gain.value=0;stream.buffer=buf;stream.loop=true;stream.connect(rainGain);rainGain.connect(ac.destination);stream.start()
 }
 rainGain.gain.setTargetAtTime(weather===2?.26:0,ac.currentTime,.36)
}
$('forecast').onclick=changeWeather
const rainGeometry=new T.BufferGeometry(),rainSeeds=[]
for(let i=0;i<3000;i++){
 let x=wild()*32,y=wild()*15,z=wild()*32
 rainSeeds.push(x,y,z,x,y,z)
}
rainGeometry.setAttribute('position',new T.Float32BufferAttribute(rainSeeds,3))
let downpour=new T.LineSegments(rainGeometry,new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{tick:{value:0},dim:{value:1}},
 vertexShader:`
 uniform float tick;varying float brightness;
 void main(){
 float age=mod(position.y-tick*15.,15.);
 float top=float(gl_VertexID%2);
 vec2 flatPos=mod(position.xz-cameraPosition.xz+vec2(16.)+tick*vec2(1.2,.2),32.)-16.;
 vec2 xz=cameraPosition.xz+flatPos;
 float drop=.55+.74*fract(position.x*13.23+position.z*7.75);
 vec3 p=vec3(xz.x-.028*top*drop,age+.31*top*drop,xz.y-.004*top*drop);
 float mist=1.-smoothstep(8.,16.,length(flatPos));
 float roof=float((abs(xz.x)<19.6&&xz.y>34.&&xz.y<42.5&&age<4.8)||(abs(xz.x)<4.2&&abs(xz.y-23.)<1.&&age<4.4)||(abs(abs(xz.x)-13.75)<3.3&&abs(xz.y-26.8)<1.7&&age<2.8));
 brightness=(1.-roof)*mist*drop*(.04+.21*top)*smoothstep(.6,2.,length(flatPos));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`
 varying float brightness;uniform float dim;
 void main(){gl_FragColor=vec4(.7,.81,.9,brightness*dim);}
 `
}))
downpour.visible=false;downpour.frustumCulled=false;S.add(downpour)
function conditions(night,dt){
 downpour.visible=weather===2
 downpour.material.uniforms.tick.value=time
 downpour.material.uniforms.dim.value=1.-.52*night
 wetness.value=T.MathUtils.damp(wetness.value,weather===2?1:0,2.4,dt)
 concrete.roughness=.88-.64*wetness.value
 if(!weather){if(duel&&night>.6)sky.intensity+=.53*(night-.6);return}
 let strength=duel?(weather===2?.026:.034):weather===2?.033:.045
 S.fog.density=strength;S.fog.color.set(weather===2?0x9daeb7:0xd2d9ce).lerp(new T.Color(0x24394a),night)
 S.background.copy(S.fog.color)
 sun.intensity*=weather===2?.28:.54
 sky.color.set(0xe2f5ff).lerp(new T.Color(0x8099c6),night)
 sky.intensity*=weather===2?.83:1.16
 for(let insect of insects)insect.group.visible=false
 sparks.visible=false
}
function lightMode(){lightIndex=(lightIndex+1)%4;$('lighting').textContent=seasons[lightIndex]+' · L'}
$('lighting').onclick=lightMode
function savePhoto(){
 if(!explore||paused)return
 drawWorld()
 $('view').toBlob(file=>{
 if(!file)return
 let a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='Tiger-'+seasons[lightIndex].replace(' ','-')+'-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 },'image/png')
}
$('savePhoto').onclick=savePhoto
function photo(){
 if(!explore||paused)return
 photograph=!photograph;document.body.classList.toggle('clean',photograph)
 if(!photograph){pitch=0;orbit=0}
}
$('cleanView').onclick=photo
$('roam').onclick=()=>{loadResidents();
 explore=true;solo=true;document.body.classList.add('roam');start(false);time=0
 $('pause').querySelector('h2').textContent='Explore Vandalur'
 let info=$('pause').querySelectorAll('p')
 info[0].textContent='Visit nine landmarks in any order. Click a numbered marker to set a destination. The arrow shows its bearing. Find a clear route around trees and fences.'
 info[1].textContent='L changes the light. T cycles clear weather, mist and rain. B hides or restores the interface. J saves a PNG without menus. Drag to orbit, scroll to zoom and press V for eye level. There is no time limit.'
}
function roamHud(action){
 let [x,z,name]=destinations[selected],distance=Math.hypot(x-pos.x,z-pos.z)
 for(let i=0;i<destinations.length;i++){
 let [a,b,title]=destinations[i]
 if(Math.hypot(a-pos.x,b-pos.z)<3.2&&!visited.has(i)){
 visited.add(i);cue(530);cue(790,.14);notice('Discovered • '+title)
 }}
 $('chapter').textContent=name;$('day').textContent='FREE ROAM   /   '+seasons[lightIndex].toUpperCase()+'   /   DESTINATION'
 $('story').textContent='Choose a destination on the map. Explore at your own pace.'
 $('goal').textContent=jam?'Path blocked • turn or reverse':distance<3.2?'Arrived • choose another landmark':name+'   /   '+Math.round(distance)+' m'
 $('arrow').style.transform='rotate('+(-wrap(Math.atan2(x-pos.x,z-pos.z)-heading))+'rad)'
 $('order').textContent=action;$('score').textContent=visited.size===9?'All nine landmarks discovered':visited.size+' / 9 visited'
 $('power').textContent=winded?'Recovering':Math.round(energy)+'%';$('energy').style.width=energy+'%'
 $('energy').style.background=winded?'#ffa462':'#89e8b8'
 map(x,z)
}
let live=false,auto=false,paused=false,eye=false,time=0,last=0,idx=-1,heading=pi,speed=0,keys={},mark=null,hit=false,linked=false,visits=0,links=0,done=false
let pos=tiger.position,ctx=$('map').getContext('2d'),mapBase=canvas(600)
mapBase.fillStyle='#213d32';mapBase.fillRect(0,0,600,600)
function dot(c,x,z,r,col){c.fillStyle=col;c.beginPath();c.arc(300+x*8,300+z*8,r,0,7);c.fill()}
for(let [x,z,w] of trees)dot(mapBase,x,z,w*6,'#34543f')
mapBase.strokeStyle='#b7c8a122'
for(let i=0;i<601;i+=60){mapBase.beginPath();mapBase.moveTo(i,0);mapBase.lineTo(i,600);mapBase.moveTo(0,i);mapBase.lineTo(600,i);mapBase.stroke()}
dot(mapBase,-14,-10,30,'#467880');mapBase.fillStyle='#c0ceaf';mapBase.font='bold 19px monospace';mapBase.fillText('RESCUE CENTRE',235,580);mapBase.fillText('N ↑',540,40);mapBase.fillText('RIDGE',265,66)
mapBase.fillRect(40,484,236,3);mapBase.fillRect(324,484,236,3)
function map(x,z){
 ctx.drawImage(mapBase.canvas,0,0)
 if(idx>=0&&(!lastTrack||pos.distanceTo(lastTrack)>.7)){lastTrack=pos.clone();trailLog.push(lastTrack);if(trailLog.length>250)trailLog.shift()}
 ctx.lineWidth=3;ctx.strokeStyle='#e6d19485';ctx.beginPath();for(let a of trailLog)ctx.lineTo(300+a.x*8,300+a.z*8);ctx.stroke()
 if(linked&&idx>=0&&idx<7){
 let [ax,az]=points[idx+1];ctx.save();ctx.strokeStyle='#edffd4';ctx.setLineDash([7,6]);ctx.lineWidth=4;ctx.beginPath();ctx.arc(300+ax*8,300+az*8,26,0,7);ctx.stroke();ctx.restore()}
 if(explore){
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 26px system-ui'
 destinations.forEach(([a,b],i)=>{
 dot(ctx,a,b,i===selected?26:20,i===selected?'#ffc26a':visited.has(i)?'#8bdec9':'#f4f0da')
 ctx.fillStyle='#102e27';ctx.fillText(i+1,300+a*8,300+b*8)})
 }
 ctx.strokeStyle=linked?'#8de9d1':'#ffc16a';ctx.lineWidth=4;ctx.beginPath();ctx.arc(300+x*8,300+z*8,26,0,7);ctx.stroke()
 if(mark&&!linked){ctx.strokeStyle='#88ffdf';ctx.beginPath();ctx.moveTo(300+pos.x*8,300+pos.z*8);ctx.lineTo(300+mark.x*8,300+mark.z*8);ctx.stroke();dot(ctx,mark.x,mark.z,10,'#88ffdf')}
 ctx.save();ctx.translate(300+pos.x*8,300+pos.z*8);ctx.rotate(-heading);ctx.fillStyle='#ffae47';ctx.beginPath();ctx.moveTo(0,21);ctx.lineTo(-13,-14);ctx.lineTo(0,-9);ctx.lineTo(13,-14);ctx.fill();ctx.restore()
}
function pin(x,z){mark={x,z};guide.position.set(x,.14,z);guide.visible=!auto&&!solo}
$('map').onclick=e=>{
 if(explore&&!paused){
 let b=e.target.getBoundingClientRect(),x=((e.clientX-b.left)/b.width-.5)*75,z=((e.clientY-b.top)/b.height-.5)*75
 let d=Infinity,k=0;destinations.forEach(([a,b],i)=>{let l=Math.hypot(a-x,b-z);if(l<d){d=l;k=i}})
 selectLocation(k);return}
 if(auto||solo||paused||done||time<0||idx>=8||linked)return;let b=e.target.getBoundingClientRect();let x=((e.clientX-b.left)/b.width-.5)*75,z=((e.clientY-b.top)/b.height-.5)*75
 if(Math.hypot(x-points[idx][0],z-points[idx][1])<=3.3){pin(...points[idx].slice(0,2));return}
 if(blocked(x,z,.45)||Math.abs(x)>33||Math.abs(z)>33){notice('Choose open ground');return}
 pin(x,z)}
function resize(){let w=innerWidth;R.setSize(w,innerHeight);C.aspect=w/innerHeight;C.updateProjectionMatrix()}
onresize=resize
let muted=false,toastUntil=-1,hold=0,bonusHold=0,earned=Array(8).fill(false),checked=Array(8).fill(false),trailLog=[],lastTrack=null
function notice(msg){$('toast').textContent=msg;toastUntil=time+2.2}
function cue(f,delay=0){
 if(!ac||muted||paused)return
 let osc=ac.createOscillator(),gain=ac.createGain(),at=ac.currentTime+delay
 osc.frequency.value=f;gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.034,at+.025);gain.gain.exponentialRampToValueAtTime(.0001,at+.48);osc.connect(gain);gain.connect(ac.destination);osc.start(at);osc.stop(at+.5)
}
function syncAudio(){if(ac){if(muted||paused)ac.suspend();else ac.resume()}}
function updateToolInfo(){
 hudText('toolInfo','Drone '+(time<flightAt?Math.ceil(flightAt-time)+'s':'ready')+' · Tracker '+(time<scannerAt?Math.ceil(scannerAt-time)+'s':'ready')+' · '+(eligibility()||'Safe to sedate'))
}
function pauseGame(p){
 if(!live||done||resolved)return
 if(duel&&p){
 walkHeld=false
 updateToolInfo()
 release();precision(false)}dragLook=false;paused=p;if(duel&&!p&&!unlockWanted)capture();keys={};drag=false;if(!duel)last=0;$('pause').hidden=!paused;syncAudio()
}
$('resume').onclick=()=>pauseGame(false)
$('leave').onclick=()=>location.reload()
$('skip').onclick=()=>{if(!paused&&time<0){time=0;last=0}}
$('pauseBtn').onclick=()=>pauseGame(true)
$('soundBtn').onclick=()=>{muted=!muted;syncAudio();$('soundBtn').textContent=muted?'Muted':'Sound on'}
// Resolve the two player control layouts before updating held actions.
const rangerKeys={KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'KeyJ',KeyD:'KeyL',ShiftLeft:'KeyN',ControlLeft:'KeyB',KeyM:'KeyT'}
const tigerKeys={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'}
function actionKey(code){
 if(!duel)return code
 if(humanTiger&&tigerKeys[code])return tigerKeys[code]
 if(!humanTiger&&code==='Space')return 'Period'
 return rangerKeys[code]||code
}
onkeydown=event=>{
 if(duel&&event.code.startsWith('Arrow'))event.preventDefault()
 const e={code:actionKey(event.code),repeat:event.repeat,preventDefault:()=>event.preventDefault()}
 if(touring){if(e.code==='Escape')closeTour();if(e.code==='ArrowRight')visit(sceneIndex+1);if(e.code==='ArrowLeft')visit(sceneIndex-1);return}if(inspecting){if(e.code==='Escape')back();return}
 if(!live||done||resolved)return
 if(['Space','KeyP','Escape','Enter'].includes(e.code))e.preventDefault()
 if(duel&&e.code==='Tab')e.preventDefault()
 if(e.repeat)return
 if(e.code==='Escape'&&photograph){photo();return}
 if(e.code==='KeyP'||e.code==='Escape'){pauseGame(!paused);return}
 if(duel&&!paused&&e.code==='KeyF'){
  if(!$('calm').hidden)return
  if(perspective==='tiger')selectCamera('lead')
  unlockWanted=!unlockWanted
  if(unlockWanted)release();else capture()
  return
 }
 if(duel&&['Equal','Minus'].includes(e.code)){tuneAim(aimScale+(e.code==='Equal'?.1:-.1));say('Sensitivity '+aimScale.toFixed(1)+'×');return}
 if(e.code==='KeyM'){$('soundBtn').click();return}
 if(paused)return
 if(time<0&&e.code==='Enter'){$('skip').click();return}
 if(time<0||(!explore&&time>=180)||auto)return
 if(duel&&humanTiger&&time>=boltUntil&&e.code==='KeyQ'&&time>dashEnd+3&&energy>=24&&!winded&&time-jump>.85&&Math.hypot(pos.x+14,pos.z+10)>5&&!keys.KeyS&&!keys.KeyC){dashEnd=time+.64;energy-=24;resting=false;voice=-10}
 if(duel&&e.code==='KeyZ'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});return}
 if(duel&&!humanTiger&&e.code==='KeyV'){cycleCamera();return}
 if(duel){tool(e.code);if(e.code.startsWith('Arrow'))e.preventDefault()}
 if(!duel&&explore&&e.code==='KeyL')lightMode();if(!duel&&explore&&e.code==='KeyT')changeWeather()
 if(!duel&&explore&&e.code==='KeyB')photo();if(!duel&&explore&&e.code==='KeyJ')savePhoto()
 if(!duel&&explore&&e.code==='KeyN')selectLocation(selected+1)
 keys[e.code]=1
 if(duel&&(!humanTiger||time<boltUntil))return
 let pond=Math.hypot(pos.x+14,(pos.z+10)*1.04)
 if(duel&&e.code==='Space'&&time<dashEnd)return
 if(e.code==='Space'&&time-jump>1.05&&time-voice>2&&pond>5){
 if(energy>=15&&!winded){jump=time;resting=false;energy-=15}else notice('Rest to recover stamina')}
 if(['KeyR','KeyG'].includes(e.code)&&time-voice>2&&time-jump>.85&&pond>4.9&&Math.abs(speed)<.35){
 resting=false;snarl=e.code==='KeyG';voice=time;motions.Howl.reset().play();if(!muted)sound(snarl)}
 if(e.code==='KeyX'&&time-jump>.85&&pond>4.9&&Math.abs(speed)<.35){resting=!resting;voice=-10}
 if(e.code==='KeyV'){eye=!eye;angle=heading;orbit=0}
 if(!duel&&e.code==='KeyH'){$('keys').hidden=!$('keys').hidden}
}
onkeyup=e=>keys[actionKey(e.code)]=0
onblur=()=>{keys={};drag=false;if(live&&!done)pauseGame(true)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame(true)})
$('solo').onclick=()=>{solo=true;start(false)}
$('quality').onchange=()=>{let q=+$('quality').value;R.setPixelRatio(q);sun.castShadow=q>.7;layers();resize()}
function start(a){if(live)return;loadResidents();keys={};time=-11;last=0;walk.reset().play();walk.weight=0;motions.Stand.weight=1;try{ac??=new AudioContext();forestAudio()}catch{};auto=a;live=true;layers();document.body.classList.add(auto?'film':solo?'solo':'team');$('cover').hidden=true;$('hud').hidden=false;pos.set(0,0,30);resize();$('order').textContent=a?'Story mode · Automatic guidance':solo?'Solo • Follow the arrow to six stops and drink on day eight.':'Click inside the gold circle. Keep your guide there until the tiger arrives.'}
$('start').onclick=()=>start(false);$('film').onclick=()=>start(true);$('home').onclick=()=>location.reload()
let wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
let ambience,stepSample
const prints=[],lastPrint=new V(0,0,16)
let pawIndex=0
const ink=canvas(128)
ink.fillStyle='#271905'
ink.shadowColor='#e2ac68aa';ink.shadowOffsetY=3;ink.shadowBlur=2
for(let [x,y,w,h] of [[64,86,33,26],[23,52,12,16],[49,34,12,17],[79,34,12,17],[105,52,12,16]]){
 ink.beginPath()
 if(y===86){
  ink.moveTo(28,99)
  ink.bezierCurveTo(26,83,49,54,64,65)
  ink.bezierCurveTo(82,54,104,87,100,99)
  ink.bezierCurveTo(94,115,81,102,76,108)
  ink.quadraticCurveTo(64,118,52,108)
  ink.bezierCurveTo(46,102,33,115,28,99)
 }else ink.ellipse(x,y,w,h,(x-64)*.009,0,pi*2)
 ink.fill()
}
const pawStamp=new T.CanvasTexture(ink.canvas),stampPlane=new T.PlaneGeometry(.245,.26)
function printLife(){
 return search?(weather===2?14:28):(weather===2?4:9)
}
function stamp(x,z,yaw,at,pace){
 const i=pawIndex++%(search?128:16)
 const m=prints[i]??=mesh(stampPlane,new T.MeshBasicMaterial({map:pawStamp,transparent:true,depthWrite:false}),0,0,0)
 m.visible=true;m.material.opacity=.62
 Object.assign(m.userData,{at,yaw,pace})
 const lateral=i%2?.17:-.17
 m.position.set(x+Math.cos(yaw)*lateral,.019,z-Math.sin(yaw)*lateral)
 m.rotation.set(-pi/2,yaw+pi,0,'YXZ')
}
function seedTrail(){
 // Her approach to the patrol circuit happened before the keeper arrived.
 const west=-pos.x
 for(let z=-24;z> -45;z--)stamp(0,z,pi,-(45+z+west)/4,4)
 for(let x=0;x>pos.x;x--)stamp(x,-45,-pi/2,-(west+x)/4,4)
 lastPrint.copy(pos)
}
function tracks(wet,air,quiet){
 const ttl=printLife()
 for(const m of prints){
  const age=time-m.userData.at
  m.visible=age<ttl
  if(!m.visible)continue
  const lit=search&&time<highlightUntil&&m.userData.at<=scanTime&&m.position.distanceToSquared(scanOrigin)<361
  m.material.opacity=lit?.98:.72*(1-T.MathUtils.smoothstep(age,ttl*.55,ttl))
  if(search){
   m.material.color.setHex(lit?0xffd070:0xffffff)
   m.material.map=lit?goldPrint:pawStamp
   m.scale.setScalar(lit?2.1:1.25)
  }
 }
 if(pos.distanceTo(lastPrint)<.84)return
 lastPrint.copy(pos)
 if(wet||air||quiet||pos.z>22||Math.hypot(pos.x+14,pos.z+10)<5.3)return
 stamp(pos.x,pos.z,heading,time,Math.abs(speed))
}
function footstep(gait,wet,air,quiet){
 if(duel)tracks(wet,air,quiet)
 if(!ac||paused||muted||air||gait<.22||time<lastStep)return
 lastStep=time+Math.max(.17,.61/Math.pow(gait,.63))
 if(!stepSample){
 stepSample=ac.createBuffer(1,Math.ceil(ac.sampleRate*.21),ac.sampleRate)
 let buffer=stepSample.getChannelData(0)
 for(let i=0;i<buffer.length;i++){let t=i/ac.sampleRate;buffer[i]=(Math.random()*2-1)*Math.exp(-t*28)*(1-Math.exp(-t*600))}
 }
 let src=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain()
 src.buffer=stepSample;src.playbackRate.value=(wet?.57:1)*(.86+Math.random()*.27)
 filter.type='lowpass';filter.frequency.value=wet?1650:pos.z>23?480:940
 gain.gain.value=(quiet?.07:.17)+gait*.013
 src.connect(filter);filter.connect(gain);gain.connect(ac.destination);src.start()
}
const sparkGeo=new T.BufferGeometry(),firePos=[],sparkSeeds=[]
for(let i=0;i<360;i++){
 let a=wild()*pi*2,d=i<150?4+wild()*5:6+wild()*24
 firePos.push((i<150?-14:0)+Math.sin(a)*d,.2+wild()*1.95,(i<150?-10:0)+Math.cos(a)*d);sparkSeeds.push(wild()*27)
}
sparkGeo.setAttribute('position',new T.Float32BufferAttribute(firePos,3));sparkGeo.setAttribute('seed',new T.Float32BufferAttribute(sparkSeeds,1))
const sparks=new T.Points(sparkGeo,new T.ShaderMaterial({
 uniforms:{sec:{value:0},intensity:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute float seed;uniform float sec;varying float pulse;
 void main(){vec3 p=position+vec3(sin(sec*.59+seed),.3*sin(sec*.9+seed*4.),cos(sec*.35+seed))*.66;
 vec4 mv=modelViewMatrix*vec4(p,1.);pulse=pow(max(0.,sin(seed*7.2+sec*(1.3+.4*sin(seed)))),3.)*(1.-smoothstep(.5,23.,-mv.z));
 gl_Position=projectionMatrix*mv;gl_PointSize=clamp(98./max(1.,-mv.z),2.,20.);}`,
 fragmentShader:`varying float pulse;uniform float intensity;void main(){float d=length(gl_PointCoord-.5);float glow=exp(-d*10.)+.62*exp(-d*d*180.);gl_FragColor=vec4(1.,.93,.36,pulse*glow*intensity);}`
}))
sparks.visible=false;S.add(sparks)
let insects=[]
for(let i=0;i<12;i++){
 let group=new T.Group();group.visible=false;S.add(group)
 let mat=new T.MeshStandardMaterial({color:i%3===0?0x8ccfdd:0xe9aa48,side:T.DoubleSide,roughness:.78})
 let wings=[]
 for(let side of [-1,1]){
 let wing=new T.Group();group.add(wing)
 for(let k=0;k<2;k++){let piece=mesh(new T.CircleGeometry(1,10),mat,side*.029,0,k*.033,wing);piece.scale.set(.037,.022,1);piece.rotation.x=pi/2;piece.rotation.y=side*.44}
 wings.push(wing)}
 shape(group,sphere,0x261f15,0,0,.014,.006,.006,.044)
 insects.push({group,wings})
}
// Pond birds follow a curved climb to the canopy when the tiger comes close.
const flock=[]
for(let k=0;k<4;k++){
 let bird=new T.Group(),wings=[],legs=new T.Group();bird.add(legs);legs.position.y=.24;bird.visible=false;S.add(bird)
 shape(bird,sphere,0xe9e6d8,0,.27,0,.085,.085,.175)
 beam(bird,0xe8e7d9,[0,.29,.09],[0,.52,.14],.039,.028)
 shape(bird,sphere,0xf9f6e8,0,.525,.165,.043,.045,.063)
 beam(bird,0xc78427,[0,.52,.21],[0,.51,.336],.017,.001)
 for(let side of [-1,1]){
 shape(bird,sphere,0x171715,side*.038,.535,.185,.008,.008,.008)
 beam(legs,0x383025,[side*.036,0,0],[side*.036,-.39,.02],.008)
 let joint=new T.Group();bird.add(joint);joint.position.y=.29;wings.push(joint)
 shape(joint,sphere,0xf6f0db,.179*side,0,0,.211,.024,.126)
 shape(joint,sphere,0xefeadd,.41*side,0,-.048,.162,.017,.085)
 }
 flock.push({bird,wings,legs,x:-11.3-k*.83,z:-13.46-.22*k,away:-90,k})
}
function atmosphere(night,dt){
 for(let f of flock){
 let {x,z,bird,wings,k}=f,dist=Math.hypot(x-pos.x,z-pos.z),t=time-f.away
 if(t>27&&dist>10)f.away=-90
 if(f.away<0&&dist<6.8&&night<.7){f.away=time+.13*k;t=0}
 let flying=f.away>0&&t>0,elapsed=flying?t:0
 bird.visible=(!flying||elapsed<5.3)&&night<.74
 if(!bird.visible)continue
 bird.position.set(x-.6*elapsed-.22*elapsed**2,-.02+elapsed*1.55+.13*elapsed**2,z+2.2*elapsed)
 bird.rotation.y=flying?-.26-.1*elapsed:Math.sin(time*.38+k*2.2)
 f.legs.rotation.x=1.75*T.MathUtils.smoothstep(elapsed,0,.45);bird.rotation.x=flying?-.43:.04*Math.sin(time*2+k)
 let phase=flying?Math.sin(time*12+k)*.95:1.32
 wings[0].rotation.z=phase;wings[1].rotation.z=-phase
 }

 let evening=explore&&lightIndex===1
 sparks.visible=night>.32||evening;sparks.material.uniforms.sec.value=time;sparks.material.uniforms.intensity.value=evening?.76:night**2
 let warm=evening?1:Math.sin(night*pi)*.78
 sun.color.set(0xffecd1).lerp(new T.Color(0xffa14e),warm).lerp(new T.Color(0x97b7ff),night**3)
 if(evening){
 sun.position.copy(pos).add(new V(-34,13,18));sun.intensity=3.85
 S.background.set(0xffcf96);S.fog.color.copy(S.background);sky.color.set(0xffedd0);sky.intensity=1.25
 }
 if(night>.65){sky.color.set(0x9dc1ff);S.fog.color.set(0x344f70);sun.intensity=.77}
 S.fog.density=.019+night*.007
 insects.forEach(({group,wings},i)=>{
 let a=i*2.4+time*.25
 group.visible=night<.68
 group.position.set((i<7?-14:0)+Math.cos(a)*(i<7?4.3:2),.65+.25*Math.sin(a*4)+.11*Math.sin(time*3+i),(i<7?-10:14)+Math.sin(a)*(i<7?4:3))
 group.rotation.y=-a
 wings[0].rotation.z=Math.sin(time*21+i)*.86;wings[1].rotation.z=-wings[0].rotation.z
 })
}
function forestAudio(){
 if(!ac)return
 let count=ac.sampleRate*9,buf=ac.createBuffer(1,count,ac.sampleRate),out=buf.getChannelData(0),wind=0
 for(let i=0;i<count;i++){
 let t=i/ac.sampleRate,q=t%2.25,chirp=Math.sin(6.283*(2100*q+670*q*q+6*Math.sin(24*q)))
 wind=wind*.992+(Math.random()-.5)*.006
 out[i]=wind*(.4+.26*Math.sin(t*1.4))+(q<.38?.009*chirp*Math.sin(q/.38*pi)**2:0)+.002*Math.sin(31100*t)*Math.sin(41*t)**8
 }
 ambience=ac.createBufferSource();ambience.buffer=buf;ambience.loop=true;ambience.connect(ac.destination);ambience.start()
}
let orbit=0,zoom=3.65,drag=false,angle=pi
$('view').onpointerdown=e=>{if(!inspecting&&(paused||auto||!live))return;drag=true;$('view').setPointerCapture(e.pointerId)}
$('view').onpointermove=e=>{if(drag&&inspecting){az-=e.movementX*.008;el=T.MathUtils.clamp(el+e.movementY*.006,-.48,1.4)}else if(drag&&!paused&&!auto){orbit-=e.movementX*.008;if(explore)pitch=T.MathUtils.clamp(pitch+e.movementY*.006,-.28,.98)}}
$('view').onpointerup=$('view').onpointercancel=$('view').onlostpointercapture=()=>drag=false
$('view').onwheel=e=>{if(duel){e.preventDefault();if(!paused&&!resolved)scope=e.deltaY<0;return}if(inspecting)range=T.MathUtils.clamp(range*Math.exp(e.deltaY*.001),portrait?.66:2,6.5);else zoom=T.MathUtils.clamp(zoom+e.deltaY*.002,2.25,7)}
function report(){
 let stars=1+Number(links===8)+Number(extra>=5)
 return (links>=6&&checked[7]&&waterDone?'★'.repeat(stars)+'☆'.repeat(3-stars)+'   ·   ':'')+links+' / 8 confirmed   ·   '+extra+' / 8 bonus actions   ·   '+(waterDone?'Drank at pond':'Water missed')
}
const morningSky=new T.Color(0xc2e4ff)
// Bake defocused forest light once without rendering the whole park.
function forestPortrait(){
 const c=document.createElement('canvas')
 c.width=960;c.height=540
 const ctx=c.getContext('2d')
 let state=137
 const sample=()=> (state=state*48271%2147483647)/2147483647
 const glow=ctx.createRadialGradient(710,165,14,710,165,470)
 glow.addColorStop(0,'#eac68a');glow.addColorStop(.52,'#50654f')
 glow.addColorStop(1,'#082022')
 ctx.fillStyle=glow;ctx.fillRect(0,0,960,540)
 ctx.filter='blur(10px)'
 ctx.strokeStyle='rgba(9,34,29,.32)'
 ctx.beginPath()
 for(let i=0;i<18;i++){
  const x=sample()*1024
  ctx.moveTo(x,560);ctx.lineTo(x+sample()*170-85,-20)
 }
 ctx.lineWidth=29;ctx.stroke()
 ctx.filter='none'
 for(let i=0;i<310;i++){
  const x=sample()*960,y=sample()**2*370,r=5+sample()*42
  const spot=ctx.createRadialGradient(x,y,r*.49,x,y,r)
  const color=i%4?'19,46,32':'255,234,159'
  spot.addColorStop(0,'rgba('+color+',.16)');spot.addColorStop(1,'rgba('+color+',0)')
  ctx.fillStyle=spot;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 const ground=ctx.createLinearGradient(0,220,0,540)
 ground.addColorStop(0,'#0b232200');ground.addColorStop(1,'#081c1d')
 ctx.fillStyle=ground;ctx.fillRect(0,220,960,320)
 const texture=new T.CanvasTexture(c)
 texture.colorSpace=T.SRGBColorSpace
 return texture
}
const portraitBackdrop=forestPortrait()
function frame(now){
 if(!live&&!inspecting&&!touring&&last&&now-last<32){requestAnimationFrame(frame);return}
 let dt=last?Math.max(0,(now-last)/1000):0;last=now
 if(done)return;requestAnimationFrame(frame);if(paused&&!duel)return
 wind.value=now*.001+wetness.value*.31*Math.sin(now*.0017);leafFall(now*.001);if(touring){landscape(now,dt);return}if(inspecting){studio(dt,now);return}
 fillLight.intensity=live?.31:.78;fillLight.position.copy(C.position).add(new V(2,3,1));fillLight.target.position.copy(pos);if(!live){
 pos.set(0,0,19);tiger.rotation.y=-.16;C.position.set(1.83+.065*Math.sin(now*.0004),.92,22.15);C.lookAt(-1.07,.8,20.45);motions.Stand.time=motions.Stand.getClip().duration*(.066+.027*Math.sin(now*.0014));body.scale.y=1+.007*Math.sin(now*.0026);mix.update(dt);ground()
 }else{
 if(duel&&!resolved&&pos.x<=-25)skills.road+=Math.min(dt,180-time)
 time+=dt;
 if(duel&&!resolved&&time>=180){time=180;finishMatch('Timeout');return}
 dt=Math.min(dt,duel?.12:20);if(duel&&resolved){finale(dt);return}
 $('skip').hidden=time>=0;$('toast').hidden=time>=toastUntil||time<0
 document.body.classList.toggle('cinema',time<0||(!explore&&time>=180))
 if(duel)paceMatch()
 if(time<0){
let f=(time+11)/11
 rail.position.y=3.15*T.MathUtils.smoothstep(f,.045,.31)
 let travel=Math.max(0,(f-.18)/.82)
 pos.set(0,0,32-12*travel);tiger.rotation.y=pi
 walk.weight=T.MathUtils.smoothstep(travel,0,.052);motions.Stand.weight=1-walk.weight
 if(travel>0)mix.update(Math.min(dt,travel*9.02)*.805)
 ground()
 sun.target.position.copy(pos);sun.position.copy(pos).add(new V(-20,30,14))
C.position.set(f<.39?1.78:1.36,f<.39?1.02:1.54,f<.39?26.65:pos.z+3.46);C.lookAt(0,.85,pos.z)
if(f<.195){
 C.position.set(-1.2+f*5,9.3-13*f,19.7+f*20)
 C.lookAt(0,1.42,32.3)
}
$('day').textContent='05 DECEMBER   /   DRAMATIZED ESCAPE';$('chapter').textContent=f<.45?'Inside the rescue yard':'Into the forest';$('story').textContent='The exact way the tiger got out remains unconfirmed.';$('clock').textContent='03:00';map(0,16);drawWorld();return}
if(idx===-1){rail.position.y=3.15;if(time<.1&&dt===0){motions.Stand.weight=1;walk.weight=0;mix.update(0);ground()}if(search){pos.set(-9-Math.random()*10,0,-45);seedTrail()}else if(expedition)pos.set(-18.65,0,-5.43);else pos.set(0,0,duel?16:explore?30:20);dt=Math.min(dt,time)};let i=explore?0:Math.floor(time/22.5),u=time%22.5/22.5
 if(!explore&&!auto&&time<180&&links>=6&&checked[7]&&waterDone)time=180,i=8
 if(!explore&&time>=180&&!auto&&(links<6||!checked[7]||!waterDone)){
 done=true;ambience?.stop();$('hud').hidden=true;$('end').hidden=false
 $('end').querySelector('small').textContent='FIELD REPORT   /   TIME UP'
 $('end').querySelector('h1').textContent='Search incomplete'
 $('end').querySelector('p').textContent=links<6?'Confirm at least six locations. Follow the arrow and steer around the trees.':!checked[7]?'The pond was never confirmed. Mark the final circle and walk into it.':'On day eight, stop at the pond edge and hold F for two seconds.'
 $('result').textContent=report()
 return}
 if(!explore&&time>=192){done=true;ambience?.stop();$('hud').hidden=true;$('end').hidden=false;$('result').textContent=auto?'Story complete':report();return}
 $('clock').textContent=Math.floor(Math.ceil(Math.max(0,180-time))/60)+':'+String(Math.ceil(Math.max(0,180-time))%60).padStart(2,'0')
 $('line').style.width=(100-time/1.8)+'%'
 if(i<8){
 let [x,z,title,story]=points[i]
 if(i!==idx){
 if(idx>=0&&!linked&&!auto)notice('Previous stop missed · follow the new arrow')
 hold=0;bonusHold=0;idx=i;hit=linked=false;mark=null;guide.visible=false;target.visible=!auto&&!explore;target.position.set(x,.055,z);target.material.transparent=true;target.material.opacity=.46
 $('chapter').textContent=title;$('story').textContent=story;$('day').textContent='DAY 0'+(i+1)+'   /   08     •     '+(5+i)+' DEC'
 if(!explore&&(auto||solo))pin(x,z);completed=false
 }
 let aim=Math.atan2(x-pos.x,z-pos.z),dist=Math.hypot(x-pos.x,z-pos.z)
 jam=false
 
 const separation=pos.distanceTo(ranger)
 if(duel)updateBite(dt,separation)
 guiding=duel&&!humanTiger&&(!search||found)&&routeNoise()<0&&time>=boltUntil&&(followGuide||!!keys.KeyG)&&stress<50&&separation>=3&&separation<=14
 let travelled=0,initialFacing=heading
 const ticks=duel&&biteTime>0?0:Math.ceil(dt*90)
 for(let j=0;j<ticks;j++){
 let prev=heading,ox=pos.x,oz=pos.z,d=dt/ticks
 let age=time-dt+j*d-jump,aloft=age>=0&&age<.85
 let wet=Math.hypot(ox+14,(oz+10)*1.04)<4.4
 let burst=duel&&time-dt+j*d<dashEnd&&!aloft&&!wet&&!keys.KeyC&&!keys.KeyS
 let sprint=!auto&&!aloft&&!wet&&!keys.KeyS&&keys.KeyW&&(keys.ShiftLeft||keys.ShiftRight)&&!keys.KeyC&&!winded
 if(duel&&(!humanTiger||time-dt+j*d<boltUntil))steerTiger(d,wet,time-dt+j*d)
 else if(auto){
 dist=Math.hypot(x-ox,z-oz);aim=Math.atan2(x-ox,z-oz)
 heading+=T.MathUtils.clamp(wrap(aim-heading),-d*2,d*2)
 speed=Math.min(1.75,Math.max(0,dist-.4))*Math.max(0,Math.cos(heading-aim))
 }else if(!aloft){
 const grip=wet?.62:(trail(ox,oz)?1:.87)*(1-.24*wetness.value)
 const turn=(keys.KeyA||0)-(keys.KeyD||0)
 heading+=turn*d*Math.min(2.35,10.5/Math.max(1,Math.abs(speed)))*Math.sqrt(grip)
 const dir=(burst||keys.KeyW?1:0)-(keys.KeyS||0)
 const targetSpeed=(duel?tigerPace():1)*dir*(dir<0?(wet?1:1.6):wet?1.35:keys.KeyC?1:burst?9.3:sprint?(turn?5.8:8):winded?2.1:keys.KeyE?4.6:2.4)
 const braking=speed*targetSpeed<0||Math.abs(targetSpeed)<Math.abs(speed)
 const impulse=d*(wet&&Math.abs(speed)>1.4?18:grip*(braking?16:burst?29:11))
 speed+=T.MathUtils.clamp(targetSpeed-speed,-impulse,impulse)
 }
 if(!fits(ox,oz,heading)){
 let changed=false
 for(let side of [1,-1]){
 let x=ox+side*Math.cos(heading)*d*1.85,z=oz-side*Math.sin(heading)*d*1.85
 if(x>=-33&&x<=45&&z>=-55&&z<=33&&fits(x,z,heading)){pos.set(x,0,z);changed=true;break}}
 if(!changed)heading=prev}
 let nx=T.MathUtils.clamp(pos.x+Math.sin(heading)*speed*d,-33,45),nz=T.MathUtils.clamp(pos.z+Math.cos(heading)*speed*d,-55,33)
 if(fits(nx,nz,heading))pos.set(nx,0,nz)
 else{
 jam=true
 if(fits(nx,pos.z,heading))pos.x=nx
 else if(fits(pos.x,nz,heading))pos.z=nz
 }
 let moved=Math.hypot(pos.x-ox,pos.z-oz);travelled+=moved
 if(!auto&&moved<Math.abs(speed)*d*.99)speed=Math.sign(speed)*moved/d
 if(moved<.0001&&Math.abs(speed)>.08){jam=true;speed=0}
 let draining=!burst&&sprint&&moved>d*2.55
 energy=T.MathUtils.clamp(energy+d*(draining?-17:aloft||Math.abs(speed)>2.55?0:resting&&moved<.0001?22:9),0,100)
 if(energy<=0)winded=true;if(energy>=25)winded=false
 }
 if(Math.abs(speed)<.04)speed=0
 if(Math.abs(speed)>.35){resting=false;voice=-10}
 aim=Math.atan2(x-pos.x,z-pos.z)
 dist=Math.hypot(x-pos.x,z-pos.z)
 tiger.rotation.y=heading

 let pond=Math.hypot(pos.x+14,(pos.z+10)*1.04),swim=pond<3.6,leap=time-jump,air=leap>=0&&leap<.85,roar=time-voice<(snarl?1:2)
 if(duel){
  still=travelled<.00001&&Math.abs(heading-initialFacing)<.00001&&!air&&!swim&&time>=boltUntil&&Math.abs(speed)<.04?still+dt:0
  boundary();if(resolved)return
 }
 let drink=pond<6&&!swim&&!air&&!roar&&Math.abs(speed)<.15&&(keys.KeyF||auto&&i===7&&dist<1)
 let crouch=(!duel||time>=boltUntil)&&!air&&!swim&&!drink&&!roar&&(keys.KeyC||auto&&i===2)
 if(drink||swim||crouch||Math.abs(speed)>.2)resting=false
 if(drink&&i===7&&dist<3.3){let turn=wrap(Math.atan2(-14-pos.x,-10-pos.z)-heading);let h=heading+T.MathUtils.clamp(turn,-dt*3,dt*3);if(fits(pos.x,pos.z,h))heading=tiger.rotation.y=h}
  drone.visible=i>=2&&i<7;drone.rotation.y=time*.34;drone.rotation.z=.08*Math.sin(time*1.3);drone.position.set((mark?.x??x)+4*Math.sin(time),3.7,(mark?.z??z)+4*Math.cos(time));rotors.forEach(o=>o.rotation.y=time*50)
 let alert=drone.visible&&Math.hypot(pos.x-drone.position.x,pos.z-drone.position.z)<5||Math.hypot(pos.x+16,pos.z+17)<5||Math.hypot(pos.x-3,pos.z-21)<4
 let hidden=crouch&&!trail(pos.x,pos.z)&&trees.some(([x,z])=>Math.hypot(x-pos.x,z-pos.z)<3);drone.visible=drone.visible&&!hidden;let action=swim?'Swimming':air?'Jump':drink?'Drinking':roar?snarl?'Growl':'Roar':resting?'Resting':crouch?'Crouch':Math.abs(speed)>6?'Sprint':Math.abs(speed)>3?'Run':Math.abs(speed)>.1?'Walk':alert?'Alert':'Breathing'
 const yawRate=duel&&dt>0?wrap(heading-initialFacing)/dt:0
 const pivot=Math.min(1.45,Math.abs(yawRate)*.55)
 let gait=Math.max(Math.abs(speed),pivot),mode=swim?'Walk Fast':air?'Run':drink?'Eat':roar?'Howl':resting?'Idle_Lie Prone':gait<.12?'Stand':gait>=4.1?'Run':gait>2.6?'Walk Fast':'Walk'
 if(duel&&biteTime>0)mode=biteTime<.9?'Howl':'Run'
 if(mode!==lastAct){
 let a=motions[mode],old=motions[lastAct]
 if(['Eat','Idle_Lie Prone'].includes(mode))a.time=0
 else if(old&&['Walk','Run','Walk Fast'].includes(lastAct)&&['Walk','Run','Walk Fast'].includes(mode))a.time=old.time/old.getClip().duration*a.getClip().duration
 lastAct=mode}
 for(let [name,a] of Object.entries(motions)){
 a.weight=T.MathUtils.damp(a.weight,+(name===mode),resting?5:air?16:9,dt)
 a.timeScale=name==='Eat'||name==='Idle_Lie Prone'||name==='Howl'?1:air?.52:swim?.7:(speed<0?-gait:gait)/(name==='Run'?6:name==='Walk Fast'?3:1.65)
 if(duel&&biteTime>=.9&&name==='Run')a.timeScale=1.45
 if(name==='Stand'){a.timeScale=0;a.time=a.getClip().duration*(.065+.026*Math.sin(time*1.5))}
 }
 if(duel)turns.reset()
 mix.update(dt)
 if(duel)turns.apply(air||swim?0:yawRate,dt)
 let elevation=(air?4.905*leap*(.85-leap):0)-.7*T.MathUtils.smoothstep(5-pond,0,1.4)+(swim?.024*Math.sin(time*5):0)
 let bodyPitch=air?-.22*Math.sin(leap/.85*2*pi):swim?-.14:0
 tigerTurnLean=T.MathUtils.damp(tigerTurnLean,T.MathUtils.clamp(-yawRate*Math.min(1,Math.abs(speed)/5)*.1,-.2,.2),10,dt)
 if(duel&&biteTime>0){
  const p=T.MathUtils.clamp((biteTime-.9)/.24,0,1)
  bodyPitch=.13-.29*Math.sin(pi*p)
  elevation+=.22*Math.sin(pi*p)
  crouch=p===0
 }
 body.rotation.x=T.MathUtils.damp(body.rotation.x,bodyPitch,14,dt)
 body.rotation.z=tigerTurnLean
 body.scale.y=T.MathUtils.damp(body.scale.y,(crouch?.77:alert?.96:1)+.009*Math.sin(time*(alert?6:3)),10,dt)
 if(wasTigerAir&&!air){tigerLandDip=.15;spawnBurst(new V(pos.x,.08,pos.z),pond<4.6?'water':'dirt')}
 wasTigerAir=air;tigerLandDip*=Math.exp(-11*dt)
 puffClock+=dt
 if(!air&&Math.abs(speed)>3.4&&puffClock>.11){
  puffClock=0
  spawnPuff(pos.x-Math.sin(heading)*.5+(Math.random()-.5)*.35,.07,pos.z-Math.cos(heading)*.5+(Math.random()-.5)*.35,(Math.random()-.5)*.6,.55+Math.random()*.45,(Math.random()-.5)*.6,pond<4.6?0xcaf5ff:0xbca47d,.44,.38,2.2,pond<4.6?5:0,2.5)
 }
  ground(elevation)
 if(i===7&&!waterDone){
 waterTime=drink&&dist<3.3&&(auto||linked)?waterTime+Math.min(dt,.25):0
 if(waterTime>=1.9999){waterDone=true;notice('Water objective complete');cue(660);cue(880,.16)}
 }
 ripples.forEach((o,j)=>{let a=(time*.4+j/5)%1;o.position.set(swim?pos.x:-14,-.025,swim?pos.z:-10);o.scale.setScalar(.1+a*(swim?1.35:3.5));o.material.opacity=(swim?.26:.065)*(1-a)})
 footstep(gait,swim,air,crouch)
 if(explore){
 sun.target.position.copy(pos);sun.position.copy(pos).add(new V(-25,32,15))
 if(duel){coverTick(hidden&&Math.abs(speed)<1.3,dt);adaptive(dt);updateRanger(dt);}else roamHud(action)
 }else{
 let task=['Sprint','Jump','Crouch','Roar','Resting','Growl','Run','Drinking'][i]
 let needed=[1,.01,1.5,.1,2,.1,1,2][i]
 let doing=action===task&&(i!==7||dist<3.3)
 if(!completed){
 bonusHold=doing?bonusHold+Math.min(dt,.25):0
 if((i===7&&waterDone)||(i!==7&&bonusHold>=needed-.0001)){
 extra++;completed=earned[i]=true;energy=Math.min(100,energy+20);cue(740);if(i!==7)notice(task+' complete • stamina restored')
 }}
 $('order').textContent=(hidden?'Hidden':action)+'  ·  '+(completed?'✓ '+task:['Sprint 1s · Shift + W','Jump · Space','Crouch 1.5s · C','Stop and roar · R','Rest 2s · X','Stop and growl · G','Run 1s · E + W','Drink 2s · F'][i])
  sun.target.position.copy(pos);sun.position.copy(pos).add(new V(-25,32,15))
 let valid=mark&&Math.hypot(x-mark.x,z-mark.z)<3.3
 if(dist<=3.3&&!hit){visits++;hit=true}
 if(!linked){
 hold=dist<=3.3&&valid&&!air&&!swim&&Math.abs(speed)<=2.5?hold+(auto?dt:Math.min(dt,.25)):0
 if(hold>=.59999){
 links++;linked=checked[i]=true;target.visible=guide.visible=false
 if(!auto){cue(440);cue(660,.13);notice('Stop confirmed • '+title)}
 }}
 $('targetInfo').textContent=linked?'✓ Confirmed':dist<=3.3?(valid?(Math.abs(speed)>2.5?'Slow to a walk':swim?'Return to shore':air?'Land in the circle':'Confirming · '+Math.floor(hold/.6*100)+'%'):'Commander • mark the circle'):solo?'Follow the arrow':valid?'Guide placed':'Commander • click the gold circle'
 $('stage').textContent=Math.ceil(22.5-u*22.5)+'s'
 $('energy').style.width=energy+'%'
 $('energy').style.background=winded?'#ff935f':'#88e3bc'
 $('power').textContent=winded?'Recovering':Math.round(energy)+'%'
 for(let k=0;k<8;k++)$('steps').children[k].className=checked[k]?'confirmed':k===i?'current':k<i?'missed':''
  $('status').textContent=linked?'Contact confirmed.':valid?'Guide placed. Bring the tiger into the circle.':mark?'Guide outside target. Click closer.':'Waiting for a guide.'
 $('score').textContent='Tiger  '+visits+'/8     •     Team  '+links+'/8     •     '+Math.ceil(22.5-u*22.5)+'s left today'
 $('goal').textContent=hit?'Reached · '+title:title+'  /  '+Math.round(dist)+' m'
 $('arrow').style.transform='rotate('+(-wrap(aim-heading))+'rad)'
 if(mark&&!auto&&!solo&&!linked){
 let bearing=Math.atan2(mark.x-pos.x,mark.z-pos.z)
 $('arrow').style.transform='rotate('+(-wrap(bearing-heading))+'rad)'
 $('arrow').style.color='#88ffdf'
 $('goal').textContent='Commander guide / '+Math.round(Math.hypot(mark.x-pos.x,mark.z-pos.z))+' m'
 }else $('arrow').style.color='#ffb75f'
 if(!auto){
 $('score').textContent=links+'/8 · Need 6 · Stamina '+Math.floor(energy)+'% · '+Math.ceil(22.5-u*22.5)+'s'
 if(!linked&&dist<=3.3)$('goal').textContent=valid?$('targetInfo').textContent:'Waiting for the commander'
 if(linked&&i<7){
 let [tx,tz]=points[i+1]
 $('goal').textContent='Next • '+points[i+1][2]+'  /  '+Math.round(Math.hypot(tx-pos.x,tz-pos.z))+' m'
 $('arrow').style.transform='rotate('+(-wrap(Math.atan2(tx-pos.x,tz-pos.z)-heading))+'rad)'
 }
 if(i===7&&linked&&dist<3.3)$('goal').textContent=waterDone?'Water objective complete':swim?'Move back to shore':pond>=6?'Move nearer the pond':'Stop and hold F • '+Math.min(2,waterTime).toFixed(1)+' / 2s'
 else if(jam)$('goal').textContent='Path blocked · reverse and turn'
 }
 $('score').textContent=auto?links+'/8 stops':links+'/8 · '+(links<6?'Need '+(6-links):'Quota met')+' · '+(checked[7]?(waterDone?'Rescue ready':'Drink at pond'):'Pond required')
 $('waterBar').hidden=i!==7;$('fill').style.width=(waterDone?100:Math.min(100,waterTime*50))+'%'
 map(x,z)
 }
 let night=explore?[.025,.39,.97,.5-.5*Math.cos(time*pi/60)][lightIndex]:.5-.5*Math.cos(u*2*pi);if(duel)night=matchLight(night);for(let l of lamps)l.intensity=1.5+night*10
 heavens.uniforms.dusk.value=night;S.background.set(0xffe5ba).lerp(new T.Color(0x465979),night);S.fog.color.copy(S.background);sun.intensity=3.15-2.8*night;sky.intensity=1.58-.78*night;sky.color.set(0xfffaff).lerp(new T.Color(0x8fb5ff),night)
 atmosphere(night,dt)
 if(explore)conditions(night,dt)
 if(duel){
  const mist=1-T.MathUtils.smoothstep(time,22,32)
  S.fog.density=T.MathUtils.lerp(S.fog.density,.034,mist)
  S.fog.color.lerp(new T.Color(0xb4cdcc),mist*.79)
  sky.color.lerp(morningSky,mist*.42)
  sun.intensity+=mist*.56
  S.background.copy(S.fog.color)
 }
 let f=new V(Math.sin(heading),0,Math.cos(heading))
 let rear=duel&&keys.Tab;tiger.visible=!eye||!!rear
 tigerShake*=Math.exp(-11*dt)
 const shakeX=tigerShake>.01?(Math.random()-.5)*tigerShake*.14:0
 const shakeY=tigerShake>.01?(Math.random()-.5)*tigerShake*.11:0
 if(eye&&!rear){C.position.copy(pos).addScaledVector(f,1.25);C.position.y=(resting?.53:drink?.64:1.09*body.scale.y)+body.position.y+.035*Math.sin(time*9)*Math.min(1,Math.abs(speed))-tigerLandDip*.5+shakeY;C.lookAt(pos.clone().addScaledVector(f,10).add(new V(shakeX,.74+shakeY,0)))}
 else{if(!drag&&!photograph)orbit*=Math.exp(-dt*1.8)
 angle+=wrap(heading-angle)*(1-Math.exp(-dt*15))
 const wide=duel&&perspective==='tiger'&&!rear
 let a=angle+(rear?pi:auto?1.12*Math.sin(time*.33):orbit+(wide?.32:.15)),radius=wide?4.8:auto?3.85:zoom
 for(let [x,z] of trees){let dx=pos.x-x,dz=pos.z-z,k=dx*Math.sin(a)+dz*Math.cos(a);if(k>1&&k<radius+.4&&Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<.47)radius=Math.min(radius,Math.max(1.55,k-.48))}
 if(!photograph&&!drag)pitch*=Math.exp(-dt*2)
 C.position.set(pos.x-radius*Math.cos(pitch)*Math.sin(a)+shakeX,auto?1.1+1.05*u:Math.max(.24,1.23+radius*.116+body.position.y*.47+Math.sin(pitch)*radius-tigerLandDip+shakeY),pos.z-radius*Math.cos(pitch)*Math.cos(a));C.lookAt(pos.clone().addScaledVector(f,photograph?0:auto?.23:.52).add(new V(0,.81+body.position.y*.46,0)))}
 clipCamera()
 }else{
 if(idx!==8){for(let f of flock)f.bird.visible=false;sparks.visible=false;sun.color.set(0xffdfae);S.fog.density=.022;for(let a of lamps)a.intensity=3;$('toast').hidden=true;rail.visible=false;drone.visible=false;body.position.y=body.rotation.x=0;body.scale.y=1;idx=8;target.visible=guide.visible=false;tiger.visible=true;heading=pi;pos.set(-8.52,0,-9);ground();$('chapter').textContent='Back into care';$('day').textContent='13 DEC   /   EARLY MORNING';$('story').textContent='Teams secure the tiger near water and return her to the rescue centre.';$('foot').hidden=true;$('status').textContent='Recovery complete';$('order').textContent='Transport to veterinary care';$('score').textContent=links+' / 8 coordinated arrivals';mark=null}
 let t=time-180
 heavens.uniforms.dusk.value=0;S.background.set(0xfad8ae);S.fog.color.copy(S.background);sun.intensity=2.1;sky.intensity=1.74
 sun.target.position.set(0,0,23);sun.position.set(-19,23,36)
 
 tiger.visible=t<2;truck.visible=t>=2;truck.position.set(0,.008*Math.sin(t*8),13+(t-2)*1.31);for(let w of wheels)w.rotation.x=t*2.79
 if(t<2){tiger.rotation.y=-1.85;for(let [name,a] of Object.entries(motions)){a.weight=T.MathUtils.damp(a.weight,+(name==='Idle_Lie Prone'),4,dt);a.timeScale=1}mix.update(dt);ground();C.position.set(-7,1.2,-6);C.lookAt(-10,.8,-9);map(-8.52,-9)}
 else{C.position.set(1.85,1.26,29.9+t*.086);C.lookAt(0,1.45,truck.position.z);ctx.drawImage(mapBase.canvas,0,0);dot(ctx,0,truck.position.z,11,'#8de9d1')}
 }
 }
 tickVfx(dt)
 eleMix?.update(dt);fieldActivity(now*.001)
 water.material.uniforms.clock.value=live?time:now*.001;let t0=(live?time*.2:now*.0002)
 dust.rotation.y=t0*.07;dust.position.y=Math.sin(t0)*.35
 if(duel){
  split()
  // Shader compilation on the first park frame is outside the match clock.
  if(!clockArmed){
   clockArmed=true
   last=Math.max(now,performance.now())
   // Also expire when the browser suspends animation frames in the background.
   deadlineHandle=setTimeout(expireMatch,180000)
  }
 }
 else if(!live){
  const background=S.background,mask=C.layers.mask,shadows=R.shadowMap.enabled
  C.layers.set(2);S.background=portraitBackdrop;R.shadowMap.enabled=false
  R.render(S,C)
  C.layers.mask=mask;S.background=background;R.shadowMap.enabled=shadows
 }else drawWorld()
}
let staff=[],crewArms=[],stridePhase=0,pace=0,dashEnd=-10
function joint(root,name,x,y,z,items){
 const j=new T.Group();j.name=name;j.position.set(x,y,z);root.add(j)
 for(const obj of items){j.add(obj);obj.position.sub(j.position)}
 return j
}
function fieldActivity(t){
 for(const head of staff)head.parent.visible=!duel||pos.z>-14
 for(let [arm,side] of crewArms){
 const near=Math.hypot(pos.x-side*4,pos.z-21)<9
 const lift=near?.87:.48+.46*Math.sin(t*.94+side)
 arm.rotation.x=-.92*lift
 arm.rotation.z=.22*side*lift
 }
 for(let [i,h] of staff.entries()){
 let m=h.parent,dx=pos.x-m.position.x,dz=pos.z-m.position.z
 h.rotation.y=Math.hypot(dx,dz)<10?T.MathUtils.clamp(wrap(Math.atan2(dx,dz)-m.rotation.y),-.92,.92):.42*Math.sin(t*.7+i)
 h.rotation.x=.05*Math.sin(t*1.9+i)
 }
}

for(let side of [-1,1]){
 let man=new T.Group(),head=new T.Group();staff.push(head);S.add(man);man.add(head);man.position.set(side*4,0,21);man.rotation.y=side>0?-1.32:1.16
 head.position.y=1.605
 let khaki=side===1?0x938661:0x797c53,pants=0x465043,skin=side===1?0x89583c:0x75472c
 shadow(side*4,21,1.24,1.32)
 beam(man,khaki,[0,.93,0],[0,1.41,0],.165,.199).scale.z=.71
 shape(man,sphere,khaki,0,1.393,0,.235,.105,.137)
 beam(man,skin,[0,1.41,0],[0,1.58,0],.067)
 shape(head,sphere,skin,0,0,.01,.098,.128,.109)
 shape(head,sphere,0x231c19,0,.031,-.026,.106,.113,.096)
 shape(head,sphere,skin,0,-.014,.115,.016,.028,.019)
 shape(head,sphere,0x39241b,0,-.05,.109,.038,.006,.006)
 shape(head,cylinder,pants,0,.103,0,.12,.079,.129)
 shape(head,sphere,pants,0,.073,.077,.136,.016,.126)
 shape(head,sphere,0xcaa653,0,.105,.13,.019,.021,.005)
 shape(man,cylinder,black,0,.987,0,.189,.071,.142)
 rounded(man,alloy,0,.989,.146,.083,.052,.018)
 for(let k of [-1,1]){
 let z=k*.092
 shape(head,sphere,skin,k*.098,0,-.003,.018,.032,.018)
 shape(head,sphere,black,k*.043,.008,.109,.017,.007,.007)
 shape(head,sphere,0x31251c,k*.041,.029,.104,.028,.007,.006)
 let legStart=man.children.length
 beam(man,pants,[k*.09,.96,0],[k*.112,.53,z*.48],.105,.087)
 beam(man,pants,[k*.112,.55,z*.48],[k*.14,.157,z],.091,.069)
 rounded(man,black,k*.14,.089,z+.044,.15,.17,.275,.048)
 rounded(man,black,k*.14,.029,z+.044,.16,.052,.28,.019)
 rounded(man,pants,k*.19,.765,z*.17,.056,.158,.126,.015)
 let parts=man.children.slice(legStart)
 let shin=joint(man,'shin'+k,k*.112,.53,z*.48,parts.slice(1,4))
 joint(man,'hip'+k,k*.09,.96,0,[parts[0],parts[4],shin])
 let armStart=man.children.length
 let a=[k*.205,1.391,0],b=[k*.273,1.119,.052],c=[k*.144,1.211,.215]
 shape(man,sphere,khaki,...a,.086,.084,.085);beam(man,khaki,a,b,.088,.067)
 beam(man,skin,b,c,.064,.043);shape(man,sphere,skin,...c,.052,.048,.066)
 let arm=joint(man,'sleeve'+k,...a,man.children.slice(armStart))
 if(k===side){
 crewArms.push([arm,side])
 rounded(arm,black,c[0]-a[0],c[1]-a[1]+.046,c[2],.063,.132,.045,.009)
 beam(arm,black,[c[0]-a[0],c[1]-a[1]+.1,c[2]],[c[0]-a[0],c[1]-a[1]+.2,c[2]],.006)
 }
 rounded(man,0x807858,k*.098,1.289,.124,.126,.126,.026,.01)
 rounded(man,pants,k*.098,1.342,.141,.129,.034,.009)
 rounded(man,0xc3a96a,k*.098,1.332,.149,.012,.012,.007)
 rounded(man,pants,k*.139,1.46,.01,.149,.022,.069)
 }
 rounded(man,0x384637,0,1.23,-.157,.32,.42,.17,.044)
 for(let k of [-1,1]){
 rounded(man,0x344032,k*.126,1.28,.123,.039,.356,.029,.009)
 rounded(man,0xe4c67c,k*.126,1.374,.143,.041,.052,.009,.004)
 }
 rounded(man,black,0,1.22,.235,.255,.158,.022).rotation.x=-.55
 rounded(man,0x31372b,-.181,.988,0,.095,.14,.122)
 decorateOfficer(man,head,side)
 combineParts(man)
}
placard(S,'VANDALUR   •   RESCUE CENTRE',0,3.68,22.812,4.52,.8,'#234330','#f0e1bb',pi)
for(let side of [-1,1]){
 let x=side*5.66
 placard(S,'WILDLIFE   /   STAFF ONLY',x,1.65,22.902,2.2,.43,'#d7ba78','#241f19',pi)
 for(let z of [24.6,30.6]){
 rounded(S,black,side*2.87,2.96,z,.25,.3,.43)
 rounded(S,new T.MeshBasicMaterial({color:0xffeba8}),side*2.73,2.96,z,.07,.17,.29)
 }
}
let dustGeo=new T.BufferGeometry(),points3=[]
for(let j=0;j<4800;j++)points3.push(rand()*78-39,rand()*6,rand()*78-39)
dustGeo.setAttribute('position',new T.Float32BufferAttribute(points3,3))
let dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xffdf9a,size:.018,transparent:true,opacity:.55,depthWrite:false}));S.add(dust)
// One depth-aware finishing pass (supports both single and split-screen cleanly).
const postScene=new T.Scene(),postCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
let targetFrame=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:2,type:T.HalfFloatType})
let splitTarget=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:0,type:T.HalfFloatType})
let fx=new T.ShaderMaterial({depthTest:false,depthWrite:false,
 uniforms:{source:{value:targetFrame.texture},depthMap:{value:targetFrame.depthTexture},pixel:{value:new T.Vector2()},limits:{value:new T.Vector2()},radius:{value:0},splitMode:{value:0}},
 vertexShader:`varying vec2 uvp;void main(){uvp=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 uniform sampler2D source,depthMap;uniform vec2 pixel,limits;uniform float radius,splitMode;varying vec2 uvp;
 float depthAt(vec2 uv){
  if(splitMode>.5){float halfEdge=step(.5,uvp.x);uv.x=clamp(uv.x,halfEdge*.5+.002,halfEdge*.5+.498);}
  float d=texture2D(depthMap,uv).x;return limits.x*limits.y/(limits.y-d*(limits.y-limits.x));
 }
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){
 vec3 color=texture2D(source,uvp).rgb;
 float depth=depthAt(uvp);
 float occ=0.;
 if(depth<34.){
 vec2 rot=vec2(.83,.5578);
 float stepSize=clamp(radius/depth,2.,26.);
 for(int j=0;j<8;j++){
 vec2 shift=rot*pixel*(stepSize*(.24+.092*float(j)));
 float a=depth-depthAt(uvp+shift),b=depth-depthAt(uvp-shift);
 vec2 w=vec2(a,b);
 vec2 margin=vec2(.006+.003*depth);
 vec2 shade=smoothstep(margin,margin+.07,w)*(1.-smoothstep(vec2(.14),vec2(.48),w));
 occ+=max(0.,shade.x+shade.y-.42);
 rot=mat2(-.7374,.6755,-.6755,-.7374)*rot;
 }
 color*=1.-.06*occ*(1.-smoothstep(14.,34.,depth));
 }
 vec3 hi=max(vec3(0.),color-vec3(.92));
 vec3 blur=(max(vec3(0.),texture2D(source,uvp+pixel*vec2(3.,0.)).rgb-vec3(.92))+max(vec3(0.),texture2D(source,uvp-pixel*vec2(3.,0.)).rgb-vec3(.92))+max(vec3(0.),texture2D(source,uvp+pixel*vec2(0.,3.)).rgb-vec3(.92))+max(vec3(0.),texture2D(source,uvp-pixel*vec2(0.,3.)).rgb-vec3(.92)))*.25;
 color+=(hi*.16+blur*.2);
 float lum=dot(color,vec3(.2126,.7152,.0722));
 color=mix(vec3(lum),color,1.11);
 color*=mix(vec3(.93,.988,1.035),vec3(1.06,1.015,.965),smoothstep(.05,.55,lum));
 color=aces(max(color,vec3(0.))*1.04);
 vec2 vuv=splitMode>.5?vec2(fract(uvp.x*2.),uvp.y):uvp;
 float vig=smoothstep(.94,.36,length((vuv-.5)*vec2(1.04,1.14)));
 color*=mix(.85,1.,vig);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`})
mesh(new T.PlaneGeometry(2,2),fx,0,0,0,postScene)
let viewportSize=new T.Vector2()
// VFX pools + Free Fire movement/aim state
let tigerShake=0,tigerTurnLean=0,tigerLandDip=0,wasTigerAir=false,puffClock=0,bobPhase=0,bloom=0,aimTarget='none'
let rangerVel=new V(),rangerVy=0,rangerAir=false,landDip=0,rangerCrouch=0
const headProbe=new V(),bodyProbe=new V(),camDir=new V(),toTarget=new V()
const vfxPuffs=[],vfxTracers=[],puffGeo=new T.IcosahedronGeometry(.09,1),dartGeo=new T.CylinderGeometry(.012,.012,1,6)
dartGeo.rotateX(pi/2)
for(let i=0;i<56;i++){
 let m=mesh(puffGeo,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}))
 m.visible=false;vfxPuffs.push({m,vel:new V(),life:0,max:1,grow:1,grav:0,drag:0})
}
let puffCursor=0
function spawnPuff(x,y,z,vx,vy,vz,col,scale=.5,max=.42,grow=2.2,grav=0,drag=2.5){
 let p=vfxPuffs[puffCursor++%vfxPuffs.length]
 p.m.visible=true;p.m.position.set(x,y,z);p.m.scale.setScalar(scale)
 p.m.material.color.setHex(col);p.m.material.opacity=.9
 p.vel.set(vx,vy,vz);p.life=max;p.max=max;p.grow=grow;p.grav=grav;p.drag=drag
}
function spawnBurst(pt,kind){
 const n=kind==='head'?15:kind==='body'?10:kind==='water'?10:6
 for(let i=0;i<n;i++){
  let a=Math.random()*pi*2,spd=(kind==='head'?2.5:1.6)+Math.random()*2.3
  let vy=(kind==='water'?2.6:1)+Math.random()*2
  let col=kind==='head'?(i%2?0xffd54a:0xff3b28):kind==='body'?(i%2?0xffa43b:0x66ffe0):kind==='water'?0xcff8ff:0xc9b48a
  spawnPuff(pt.x,pt.y,pt.z,Math.cos(a)*spd,vy,Math.sin(a)*spd,col,kind==='head'?.6:.44,.42,2.4,kind==='water'?8:3.5,3)
 }
}
function spawnTracer(from,to,col=0x78ffe0){
 let m=mesh(dartGeo,new T.MeshBasicMaterial({color:col,transparent:true,opacity:.95,depthWrite:false}))
 let len=Math.max(.05,from.distanceTo(to))
 m.position.copy(from).lerp(to,.5);m.lookAt(to);m.scale.set(1.2,1.2,Math.min(len,4))
 vfxTracers.push({m,from:from.clone(),to:to.clone(),t:0,dur:Math.max(.09,Math.min(.22,len/110))})
}
function tickVfx(dt){
 for(let i=vfxTracers.length-1;i>=0;i--){
  let tr=vfxTracers[i];tr.t+=dt;let f=tr.t/tr.dur
  if(f>=1){S.remove(tr.m);tr.m.material.dispose();vfxTracers.splice(i,1);continue}
  let hd=Math.min(1,f*1.35),tl=Math.max(0,hd-.38)
  let p0=tr.from.clone().lerp(tr.to,tl),p1=tr.from.clone().lerp(tr.to,hd)
  tr.m.position.copy(p0).lerp(p1,.5);tr.m.lookAt(p1)
  tr.m.scale.set(1-f*.5,1-f*.5,Math.max(.25,p0.distanceTo(p1)))
  tr.m.material.opacity=(1-f)*1.05
 }
 for(let p of vfxPuffs){
  if(p.life<=0)continue;p.life-=dt
  if(p.life<=0){p.m.visible=false;continue}
  p.vel.y-=p.grav*dt;p.vel.multiplyScalar(Math.exp(-p.drag*dt))
  p.m.position.addScaledVector(p.vel,dt);p.m.scale.multiplyScalar(1+p.grow*dt)
  p.m.material.opacity=(p.life/p.max)*.85
 }
}
function sfxShot(){
 if(!ac||muted||paused)return
 const t=ac.currentTime,n=Math.ceil(ac.sampleRate*.2),b=ac.createBuffer(1,n,ac.sampleRate),v=b.getChannelData(0)
 for(let i=0;i<n;i++){let u=i/ac.sampleRate;v[i]=(Math.random()*2-1)*Math.exp(-u*26)*(1-Math.exp(-u*900))}
 let s=ac.createBufferSource(),bp=ac.createBiquadFilter(),g=ac.createGain()
 s.buffer=b;bp.type='bandpass';bp.frequency.setValueAtTime(1800,t);bp.frequency.exponentialRampToValueAtTime(420,t+.16);bp.Q.value=1.2
 g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.19)
 s.connect(bp);bp.connect(g);g.connect(ac.destination);s.start(t)
 let o=ac.createOscillator(),og=ac.createGain()
 o.type='triangle';o.frequency.setValueAtTime(175,t);o.frequency.exponentialRampToValueAtTime(48,t+.12)
 og.gain.setValueAtTime(.24,t);og.gain.exponentialRampToValueAtTime(.001,t+.14)
 o.connect(og);og.connect(ac.destination);o.start(t);o.stop(t+.15)
}
function checkAimLock(){
 const el=$('aim');if(!el||!duel||!body||resolved||paused){aimTarget='none';return}
 const hb=body.getObjectByName('Bip01_Head')
 if(hb)hb.getWorldPosition(headProbe)
 bodyProbe.set(pos.x,.72,pos.z)
 rangerCam.getWorldDirection(camDir)
 const hitSphere=(c,r)=>{toTarget.copy(c).sub(rangerCam.position);const d=toTarget.length();if(d>34||d<.5)return false;const pr=toTarget.dot(camDir);return pr>0&&toTarget.lengthSq()-pr*pr<=r*r}
 aimTarget=(hb&&hitSphere(headProbe,.36))?'head':hitSphere(bodyProbe,.68)?'body':'none'
 el.classList.toggle('on-head',aimTarget==='head')
 el.classList.toggle('on-target',aimTarget==='body')
 el.classList.toggle('precise',fineAim)
}
function drawWorld(){
 if(touring||inspecting)return gradeFrame(inspecting?'portrait':'park',sun,sky,fillLight,drawSingle)
 drawSingle()
}
function drawSingle(){
 drawFrame({R,S,C,viewportSize,targetFrame,fx,postScene,postCam},+$('quality').value)
}

let concealed=false,coverTime=0,locksBroken=0,runPower=100,charging=false,exhausted=false,readyAt=0
function coverTick(under,dt){
 const before=concealed
 coverTime=under?Math.min(.6,coverTime+dt):0
 concealed=coverTime>=.59999
 if(concealed&&!before&&observing){
 locksBroken++;say('Signal lost · search for tracks');signalEnd=time+1.2
 }
}
const goldInk=canvas(128)
goldInk.drawImage(ink.canvas,0,0)
goldInk.globalCompositeOperation='source-in'
goldInk.fillStyle='white';goldInk.fillRect(0,0,128,128)
const goldPrint=new T.CanvasTexture(goldInk.canvas)
const scanOrigin=new V()
let highlightUntil=-1,scanTime=-1,clue=null
function newestPrint(range){
 let best=null
 for(const m of prints){
  if(time-m.userData.at>=printLife()||m.position.distanceToSquared(ranger)>range*range)continue
  if(!best||best.userData.at<m.userData.at)best=m
 }
 return best
}
function readTrail(scan){
 if(observing||found&&pos.distanceTo(ranger)<=15){say('Tiger in range · follow quietly');return}
 if(scan&&time<scannerAt){say('Scan ready in '+Math.ceil(scannerAt-time)+' s · E to inspect');return}
 const m=newestPrint(scan?19:3)
 if(!m){say(scan?'No tracks within 19 m · try the next bend':'Move within 3 m of a print');return}
 if(scan)scannerAt=time+10
 scanTime=time;scanOrigin.copy(ranger);highlightUntil=time+5
 // Copy the observation. The pooled mesh may be reused before the clue expires.
 clue={...m.userData}
 ping.copy(m.position);tagUntil=clue.at+printLife();mapNext=0
 cue(530);cue(690,.12)
 say(scan?'Trail highlighted · M for search area':'Print inspected · M for search area',1.6)
}
function trackReport(){
 const compass=['S','SE','E','NE','N','NW','W','SW']
 const dir=compass[(Math.round(clue.yaw*4/pi)+8)%8]
 return (clue.pace>3?'Running':'Walking')+' '+dir+' · '+Math.floor(time-clue.at)+' s ago'
}
function drawTrailClue(c){
 const age=time-clue.at
 c.save()
 c.beginPath();c.rect(18,-70,312,352);c.clip()
 c.translate(150+ping.x*4,150+ping.z*4)
 c.rotate(-clue.yaw)
 const radius=4*Math.min(35,2+age*Math.max(1.5,clue.pace))
 c.fillStyle='#ffc46036';c.strokeStyle='#ffcf75';c.lineWidth=2
 c.beginPath();c.moveTo(0,0)
 const spread=Math.min(pi,.35+age*.12)
 c.arc(0,0,radius,pi/2-spread,pi/2+spread);c.closePath();c.fill()
 c.setLineDash([4,5]);c.stroke();c.setLineDash([])
 c.fillStyle='#ffcf75';c.beginPath();c.moveTo(0,21);c.lineTo(-7,7);c.lineTo(0,10);c.lineTo(7,7);c.fill()
 c.restore()
}
function searchPrints(){
 let best=null
 for(let m of prints)if(time-m.userData.at<(weather===2?4:9)&&m.position.distanceTo(ranger)<19&&(!best||best.userData.at<m.userData.at))best=m
 if(!best){say('No recent tracks nearby');return}
 ping.copy(best.position);tagUntil=time+3;say('Print found · '+Math.ceil(time-best.userData.at)+'s old')
}
let duel=false,resolved='',finishAt=0,scope=false,pan=0,tilt=-.075,dragLook=false,scannerAt=0,flightAt=0,tagUntil=0,signal='',signalEnd=0
const rangerCam=new T.PerspectiveCamera(65,1,.04,240),ranger=new V(0,0,5),ping=new V()
let officer,bootShadow,leadRig,turns
let viewKit,lift=0,lateral=0,dartAt=-100,lean=0
function recoil(){
 const age=time-dartAt
 return age<.48?Math.sin(Math.min(1,age/.08)*pi/2)*Math.exp(-9*Math.max(0,age-.08)):0
}
let stress=25, hearts=3, boltUntil=0, still=0, interventionUsed=false
let humanTiger=false, guiding=false, disturbance=0
const careRange=8
// Act boundaries use the match clock, independent of frame rate and pauses.
let act=0,trafficGain
const actTitles=['Find the tiger · morning mist','Guide her home','Hunger · watch the west road','Dawn traffic · bolt at 85']
function boltLimit(){return act===4?85:100}
function tigerPace(){return act===1?.78:act>=3?1.22:1}
function trafficAt(x){
 return act===4?Math.max(0,1-Math.abs(x+34)/15)*(23+6*Math.sin(time*1.8)):0
}
function trafficAudio(){
 if(!ac)return
 if(!trafficGain){
  const buf=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),data=buf.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  const stream=ac.createBufferSource(),filter=ac.createBiquadFilter()
  stream.buffer=buf;stream.loop=true;filter.type='lowpass';filter.frequency.value=320
  trafficGain=ac.createGain();trafficGain.gain.value=0
  stream.connect(filter);filter.connect(trafficGain);trafficGain.connect(ac.destination);stream.start()
 }
 trafficGain.gain.setTargetAtTime(.04+trafficAt(pos.x)*.009,ac.currentTime,.15)
}
function paceMatch(){
 const next=time<30?1:time<120?2:time<150?3:4
 if(next!==act){
  act=next;mapNext=0
  hudText('actLabel',act+' / 4   '+actTitles[act-1])
 if(act===3)say(humanTiger?'Hunger · watch the road':'Vet ready · guide the tiger away from town',4)
 if(act===4)say('Final 30s · traffic rising · bolts at 85',5)
  $('remain').classList.toggle('lastAct',act===4)
  if(act>1)cue(330+act*60)
 }
 if(act===4)trafficAudio()
}
function matchLight(base){
 const smooth=T.MathUtils.smoothstep
 const initial=T.MathUtils.lerp(.48,base,smooth(time,20,35))
 const predawn=T.MathUtils.lerp(initial,.7,smooth(time,105,145))
 return T.MathUtils.lerp(predawn,.08,smooth(time,150,175))
}
const skills={road:0,edge:0,quiet:0,releases:0,underPressure:false}
function rating(success,bolts,road){
 return [success,success&&bolts===0,success&&road<=5+1e-9]
}
function skillTick(dt,stride){
 if(observing&&Math.hypot(pos.x-hover.x,pos.z-hover.z)>=rotorRadius)skills.edge+=dt
 if((walkHeld||keys.KeyB)&&disturbance<=7&&!charging)skills.quiet+=stride
 if(time<boltUntil)return
 if(stress>=50)skills.underPressure=true
 if(skills.underPressure&&stress<40&&disturbance<=7){
  skills.releases++;skills.underPressure=false
 }
}
function pressure(amount){
 if(resolved||time<boltUntil)return
 stress=T.MathUtils.clamp(stress+amount,0,100)
 if(stress<boltLimit())return
 skills.underPressure=false;stress=60;hearts--;boltUntil=time+2;still=0
 resting=false;voice=jump=dashEnd=-10
 if(!hearts)finishMatch('Welfare failure')
 else say('The tiger bolted · give her space',2)
}
// All distances are horizontal metres. Strength is stress per second at source.
// One crew can quiet one noise source at a time. Both use the same
// attenuation curve as the map, the stress model and the guide check.
const footprints=[]
let search=false,found=false,patrolIndex=0,returnIndex=-1
let expedition=false,transfer=-1,arrival=0
const shortStations=[{name:'Trail',x:0,z:20},{name:'Gate',x:0,z:26.8}]
let stations=shortStations
const stationButton=p=>$(p.name.toLowerCase()+'Crew')
let crew=-1
function routeNoise(){
 if(humanTiger)return -1
 return stations.findIndex((p,i)=>crew!==i&&Math.hypot(pos.x-p.x,pos.z-p.z)<(expedition?2.05:2.64))
}
function dispatchCrew(i){
 if(!duel||humanTiger||paused||resolved)return
 if(!stations[i]||i===crew||transfer!==-1)return
 if(expedition){
  // Time to relocate is proportional to the distance between posts.
  const p=stations[i],from=stations[crew]||ranger
  transfer=i;arrival=time+1.6+Math.hypot(p.x-from.x,p.z-from.z)*.14
  crew=-1;mapNext=0;$('calm').hidden=true
  if(!unlockWanted)capture()
  cue(420);return
 }
 crew=i;mapNext=0
 $('calm').hidden=true
 if(!unlockWanted)capture()
 say(stations[i].name+' quiet · crew in position')
 cue(510)
}
let postLights=[]
const {noise,emit,noiseAt}=createNoiseField(trafficAt)
const hover=new V(),alarm=new V(),barrier=new T.Group()
const revealRadius=18, rotorRadius=7
let alarmEnd=-20,barrierEnd=-20,mapNext=0,observing=false
S.add(barrier);barrier.visible=false
for(let x of [-.87,.87]){
 rounded(barrier,0x303d37,x,.47,0,.095,.94,.09)
 rounded(barrier,0x26332b,x,.06,0,.29,.12,.5)
}
for(let i=-4;i<=4;i++)rounded(barrier,i%2?0xffffff:0xff9440,i*.24,.78,0,.24,.25,.095)
function barrierNear(x,z,r){
 if(!barrier.visible)return false
 const dx=x-barrier.position.x,dz=z-barrier.position.z
 const c=Math.cos(barrier.rotation.y),s=Math.sin(barrier.rotation.y)
 return Math.abs(dx*c-dz*s)<1.08+r&&Math.abs(dx*s+dz*c)<.14+r
}
function deploy(){
 if(time<barrierEnd+4){say('Barricade cooling down');return}
 const x=ranger.x+3*Math.sin(pan),z=ranger.z+3*Math.cos(pan)
 if(Math.max(Math.abs(x),Math.abs(z))>31||Math.hypot(x+14,z+10)<6.4||
    Math.hypot(x-pos.x,z-pos.z)<3.3||blocked(x,z,1.2)){
  say('Need open ground 3 m ahead');return
 }
 barrier.position.set(x,0,z);barrier.rotation.y=pan;barrier.visible=true
 barrierEnd=time+12;cue(195);cue(145,.14);say('Barricade · 12s')
}

let trust=0,callUntil=-1,calls=0
function keeperCall(dt,stride){
 if(humanTiger)return 0
 const gap=pos.distanceTo(ranger),quiet=disturbance<=7&&time>=boltUntil
 const canCall=quiet&&stride<.0001&&gap>=3&&gap<=14
 if(!canCall)callUntil=-1
 if(quiet&&gap>=6&&gap<=11&&guiding&&time>=callUntil){
  const before=trust
  trust=Math.min(100,trust+dt*20)
  if(before<100&&trust===100){cue(587);cue(784,.21)}
 }else if(trust<100&&(!quiet||gap<3))trust=Math.max(0,trust-dt*10)
 if(trust===100&&stress>=50&&canCall){
  trust=0;callUntil=time+2;calls++
  cue(784);cue(587,.21)
 }
 const calling=time<callUntil
 hudText('bondText',calling?'The tiger hears you · stay still':trust===100?'Trust full · stop to calm her':'Trust '+Math.floor(trust)+'% · quiet at 6–11 m')
 $('bondFill').style.width=trust+'%'
 return calling?12:0
}
function welfare(dt,stride,flying){
 for(const [i,lamp] of postLights.entries()){
  lamp.color.setHex(i===crew?0x64ffd2:i===transfer?0xffeba4:0xff8439)
  lamp.color.multiplyScalar(i===crew?1:.74+.26*Math.sin(time*(i===transfer?13:4)))
 }
 if(transfer>=0&&time>=arrival){
  crew=transfer;transfer=-1;mapNext=0
  say(stations[crew].name+' quiet · move ahead',1.3);cue(610)
 }
 noise.length=0
 // The 40-unit source falls to the recovery rate of 7 at 2.64 m.
 if(!humanTiger)stations.forEach((p,i)=>{if(i!==crew)emit(p,3.2,40)})
 if(stride>.0001)emit(ranger,charging?18:(walkHeld||keys.KeyB)?6:14,charging?52:(walkHeld||keys.KeyB)?4:19)
 if(expedition&&stride>.0001&&(!backStep||!walkHeld))emit(ranger,8,28)
 if(Math.abs(speed)>5)emit(pos,8,19)
 if(flying)emit(hover,rotorRadius,32)
 if(time<alarmEnd)emit(alarm,22,56)
 if(time>=barrierEnd)barrier.visible=false
 if(time<barrierEnd-10)emit(barrier.position,10,30)
 disturbance=noiseAt(pos.x,pos.z)
 pressure(dt*(disturbance-7-keeperCall(dt,stride)))
 if(!resolved)skillTick(dt,stride)
 drawCalm(flying)
}
const field=canvas(96),pixels=field.createImageData(96,96)
let terrain,waypoint
function clearPin(){
 waypoint=null;mapNext=0
 $('clearPin').hidden=true
 hudText('pinNav','')
}
$('clearPin').onclick=clearPin
$('closeMap').onclick=()=>tool('KeyT')
$('heat').onclick=e=>{
 const rect=$('heat').getBoundingClientRect()
 const x=(e.clientX-rect.left)*100/rect.width-44
 const z=(e.clientY-rect.top)*100/rect.height-61
 if(x<=-32||x>=45||z<=-55||z>=33){hudText('pinHint','Choose a spot inside the reserve');return}
 waypoint=new V(x,0,z);mapNext=0
 $('clearPin').hidden=false
}
function navigate(){
 if(waypoint){
  const distance=Math.hypot(waypoint.x-ranger.x,waypoint.z-ranger.z)
  const turn=wrap(Math.atan2(waypoint.x-ranger.x,waypoint.z-ranger.z)-pan)
  const bearing=Math.abs(turn)<.1?'Ahead':(turn>0?'Left ':'Right ')+Math.round(Math.abs(turn)*180/pi)+'°'
  const hint='Waypoint · '+bearing+' · '+Math.ceil(distance)+' m'
  hudText('pinHint',hint);hudText('pinNav',$('calm').hidden?hint:'')
  if(distance<1.8){clearPin();say('Waypoint reached')}
 }else hudText('pinHint','Click the map to set a waypoint')
}
function drawCalm(flying){
 navigate()
 if($('calm').hidden||time<mapNext)return
 mapNext=time+.1
 const c=$('heat').getContext('2d')
 c.save()
 terrain??=terrainMap(trees,points,patrol)
 c.drawImage(terrain,0,0)
 c.setTransform(2.25,0,0,2.25,58.5,211.5)
 for(let j=0;j<96;j++)for(let i=0;i<96;i++){
  const value=noiseAt((i-47.5)*100/96+6,(j-47.5)*100/96-11)
  const k=4*(j*96+i),d=pixels.data
  d[k]=value>7?255:48;d[k+1]=value>7?Math.max(59,212-4*value):184
  d[k+2]=value>7?47:146;d[k+3]=value>7?195:0
 }
 field.putImageData(pixels,0,0);c.drawImage(field.canvas,-26,-94,400,400)
 const mark=(p,color,label,r=4)=>{
  const x=150+p.x*4,y=150+p.z*4
  c.beginPath();c.arc(x,y,r,0,pi*2);c.fillStyle=color;c.strokeStyle='#10231a';c.lineWidth=2;c.fill();c.stroke()
  c.font='bold 12px Segoe UI';c.lineWidth=3
  const tx=x>310?x-10-c.measureText(label).width:x+8
  c.strokeText(label,tx,y-5);c.fillText(label,tx,y-5)
 }
 if(waypoint){
  c.save();c.setLineDash([4,4]);c.strokeStyle='#95deff';c.lineWidth=1.5
  c.beginPath();c.moveTo(150+ranger.x*4,150+ranger.z*4);c.lineTo(150+waypoint.x*4,150+waypoint.z*4);c.stroke();c.restore()
  mark(waypoint,'#93ddff','Pin',5)
 }
 mark({x:0,z:29},'#a6ffbe','Home')
 if(expedition){
  c.strokeStyle='#ffe3a1';c.lineWidth=1.6;c.beginPath()
  for(let d=0;d<=roadbook;d++){
   const r=routePoint(d);c.lineTo(150+r.x*4,150+r.z*4)
  }
  c.stroke()
 }
 if(!humanTiger)stations.forEach((p,i)=>{
  const y=150+p.z*4
  c.fillStyle=i===crew?'#96ffc8':'#ffb373'
  c.textAlign='right';c.font='bold 12px Arial'
  c.strokeStyle='#11251f';c.lineWidth=3;c.strokeText(p.name,150+p.x*4-16,y+4);c.fillText(p.name,150+p.x*4-16,y+4);c.textAlign='left'
  const button=stationButton(p)
  button.disabled=transfer>=0||i===crew
  if(expedition){
   const x=150+p.x*4
   c.beginPath();c.arc(x,y,9,0,2*pi)
   c.strokeStyle=i===crew?'#86f8bd':i===transfer?'#fff':'#ffb050';c.lineWidth=2;c.stroke()
  }
  button.setAttribute('aria-pressed',String(i===crew))
  button.classList.toggle('pulse',routeNoise()===i)
 })
 if(flying){
  for(const r of [revealRadius,rotorRadius]){
   c.beginPath();c.arc(150+hover.x*4,150+hover.z*4,r*4,0,pi*2)
   c.strokeStyle=r===revealRadius?'#98dcff':'#ffb15d';c.lineWidth=1.5;c.stroke()
  }
  mark(hover,'#a3deff','U')
 }
 if(barrier.visible)mark(barrier.position,'#fff','Gate')
 if(time<alarmEnd)mark(alarm,'#ffb866','Siren')
 const tracking=search&&clue&&time<tagUntil&&!observing
 if(tracking)drawTrailClue(c)
 mark(ranger,'#fff','You',5)
 c.save();c.translate(150+ranger.x*4,150+ranger.z*4);c.rotate(-pan)
 c.fillStyle='#fff';c.strokeStyle='#122d23';c.lineWidth=2;c.beginPath();c.moveTo(-6,6);c.lineTo(0,18);c.lineTo(6,6);c.closePath();c.stroke();c.fill();c.restore()
 if(!humanTiger&&(!search||found&&pos.distanceTo(ranger)<15)||observing)mark(pos,'#ffcf61','Tiger')
 else if(time<tagUntil)mark(ping,'#ffcf61',tracking?'Print':'Last')
 c.restore()
 hudText('mapLegend',tracking?'Gold = estimated search area':'Orange = pressure · Blue = sight')
 hudText('trend',tracking?trackReport():transfer>=0?'Crew moving to '+stations[transfer].name:trafficAt(pos.x)>7?'Road noise · move east':disturbance>7?'Stress rising':'Quiet · recovering')
}
function eligibility(){
 if(biteTime>0)return 'Back away from Tiger'
 if(!humanTiger&&time<120)return 'Vet arrives in '+Math.ceil(120-time)+'s'
 if(interventionUsed)return 'Intervention used'
 if(time<boltUntil||stress>=50)return 'Wait for stress below 50'
 if(still+1e-9<1)return 'Wait for 1s stillness'
 const dist=pos.distanceTo(ranger)
 if(dist>careRange)return 'Outside 8 m'
 if(charging||time<readyAt)return 'Stop sprinting'
 for(let i=.1;i<dist;i+=.1){
  let f=i/dist
  if(blocked(ranger.x+(pos.x-ranger.x)*f,ranger.z+(pos.z-ranger.z)*f,.035))return 'View obstructed'
 }
 return ''
}
function intervene(){
 if(!duel||resolved||paused||idx<0||interventionUsed||time>=180||time<boltUntil)return
 const reason=eligibility()
 if(!humanTiger&&time<120){say(reason);return}
 dartAt=time;bloom=.045;sfxShot()
 const from=rangerCam.position.clone().add(new V(0,-.12,0))
 const to=new V(pos.x,reason?.4:1.0,pos.z)
 spawnTracer(from,to,reason?0x78ffe0:0xffc15e)
 spawnBurst(to,reason?'dirt':'head')
 tigerShake=.7;const fl=$('tigerFlash');if(fl)fl.animate([{opacity:.68},{opacity:0}],380)
 interventionUsed=true
 if(reason){say('Spooked · +35 stress · '+reason,3);pressure(35)}
 else finishMatch('Sedated safely')
}


function say(s,d=1.6){signal=s;signalEnd=time+d}
let aimScale=1,frameAverage=17,lastTune=0,limit=1,ratio=1,unlockWanted=true
const locked=()=>document.pointerLockElement===$('view')
function capture(){
 if(!duel||paused||resolved||locked()||!$('calm').hidden)return
 unlockWanted=false
 try{ $('view').requestPointerLock?.()?.catch(()=>{}) }catch{}
}
function release(){dragLook=false;if(locked())document.exitPointerLock()}
function tuneAim(v){
 aimScale=T.MathUtils.clamp(Math.round(v*10)/10,.2,2.5)
 $('sensitivity').value=aimScale
 $('senseValue').textContent=aimScale.toFixed(1)+'×'
 try{localStorage.setItem('t37-look',aimScale)}catch{}
}
$('sensitivity').oninput=e=>tuneAim(+e.target.value)
try{tuneAim(+localStorage.getItem('t37-look')||1)}catch{}

document.addEventListener('pointerlockchange',()=>{

 if(!duel)return
 dragLook=false
 if(locked()){
  if(unlockWanted||paused||resolved||!$('calm').hidden){release();return}
 }else if(!paused&&!resolved&&$('calm').hidden){
  unlockWanted=true
  say('Click the forest to resume mouse look',2)
 }
 $('aimHelp').textContent=locked()?'Mouse look · Right zoom · F release':'Right-drag look · Wheel zoom · F lock'
})
let fineAim=false
// Rescue posts stand against the enclosure wall, leaving the gate lane clear.
for(let side of [-1,1]){
 const base=new T.Group();S.add(base);base.position.set(5.62*side,0,21.65)
 solid(base.position.x,21.65,1.09,.75)
 shadow(base.position.x,21.65,3.4,2.8)
 for(let x of [-1,1])for(let z of [-.65,.65]){
 beam(base,0x354338,[x,0,z],[x,2.38,z],.038)
 rounded(base,0x252e25,x,.067,z,.17,.134,.17)
 }
 for(let j of [-1,1]){
 let roof=rounded(base,side>0?0x55603f:0x3d6251,j*.61,2.51,0,1.29,.075,1.86)
 roof.rotation.z=-j*.29
 }
 rounded(base,0x593e29,0,.87,0,2.04,.09,.78)
 for(let x of [-.79,.79])rounded(base,0x39413a,x,.435,0,.09,.87,.63)
 for(let x of [-.58,.48]){
 rounded(base,0x556140,x,.28,0,.68,.54,.55)
 rounded(base,0x384432,x,.53,0,.716,.087,.58)
 rounded(base,0xcbad74,x,.29,-.28,.26,.11,.014)
 }
 rounded(base,0xe3dec8,.56,1.1,0,.53,.38,.34)
 for(let j of [-1,1])rounded(base,0xb53220,.56,1.1,-.176,j===1?.19:.052,j===1?.052:.19,.012)
 rounded(base,black,-.41,1.08,0,.58,.34,.053).rotation.x=.18
 rounded(base,0x6cbfb5,-.41,1.08,-.029,.53,.29,.01).rotation.x=.18
 rounded(base,black,-.41,.928,-.15,.58,.03,.33)
 combineParts(base)
 placard(base,side>0?'FIELD VET':'RADIO POST',0,2.22,-.72,1.96,.34,side>0?'#80402c':'#194139','#fff3cb',pi)
}
for(let [x,z,label] of [[-11,4.4,'WATER HOLE'],[12,-12,'EAST TRAIL'],[-18,-12,'BAMBOO GROVE']]){
 if(blocked(x,z,1.2))continue
 solid(x,z,.87,.125)
 for(let k of [-1,1])beam(S,0x654934,[x+k*.65,0,z],[x+k*.65,1.42,z],.066)
 rounded(S,0x493822,x,1.19,z,1.77,.42,.094)
 for(let k of [-1,1])placard(S,label,x,1.19,z+k*.05,1.7,.36,'#304636','#f5dfae',k<0?pi:0)
 shadow(x,z,2.4,1)
}
function precision(active){
 fineAim=active

}
window.addEventListener('keydown',e=>{if(duel&&!paused&&e.code==='KeyH')precision(true)})
window.addEventListener('keyup',e=>{if(e.code==='KeyH')precision(false)})
let scopeGain=1
$('zoomGain').oninput=e=>{scopeGain=+e.target.value;$('zoomValue').textContent=scopeGain.toFixed(1)+'×'}
let lastLook=-10
function mouseAim(e){
 if(!e.movementX&&!e.movementY)return
 lastLook=time
 const sticky=aimTarget==='head'?.68:aimTarget==='body'?.80:1
 ;[pan,tilt]=aim(e,{aimScale:aimScale*sticky,scope,scopeGain,fineAim,rangerCam,pan,tilt,pi})
}

document.addEventListener('mousemove',e=>{
 if(!duel||paused||resolved||!$('calm').hidden)return
 if(locked()||(!unlockWanted&&!dragLook&&e.target===$('view')))mouseAim(e)
})
let sampleTime=0,frames=0,shadowStamp=-5
let slowSamples=0
function adaptive(dt){
 frames++;sampleTime+=dt
 if(sampleTime>=.8){
 const fps=frames/sampleTime
 slowSamples=limit>=1&&fps<25?slowSamples+1:0
 if(slowSamples>=3){
  $('quality').value='.7';limit=.7;ratio=Math.min(.7,ratio)
  R.setPixelRatio(ratio);sun.castShadow=false;layers();slowSamples=0
 }
 hudText('fps',Math.round(fps)+(limit<1?' FPS · Eco':' FPS'))
 frames=0;sampleTime=0
 }
 if(dt<=0||time<.6||limit<1)return;dt=Math.min(dt,.09)
 frameAverage+=.055*(dt*1000-frameAverage)
 if(time-lastTune<(frameAverage>29?.85:2.8))return
 lastTune=time
 let q=T.MathUtils.clamp(ratio+(frameAverage>31?-.15:frameAverage>21?-.075:frameAverage<17.45?.05:0),.62,Math.min(limit,Math.max(.62,Math.sqrt(2350000/(innerWidth*innerHeight)))))
 if(Math.abs(q-ratio)>.02){ratio=q;R.setPixelRatio(q)}
}
function climate(){lightIndex=+$('skyTime').value;let w=+$('climate').value;if(weather!==w){weather=(w+2)%3;changeWeather()}}
for(let id of ['climate','skyTime']){let select=$(id);try{let saved=localStorage.getItem('t37-'+id);if(saved&&[...select.options].some(o=>o.value===saved))select.value=saved}catch{}select.onchange=()=>{try{localStorage.setItem('t37-'+id,select.value)}catch{}}}
function launchMatch(){
 if(live)return
 humanTiger=$('role').value==='versus'
 $('bond').hidden=humanTiger
 search=$('role').value==='search'
 expedition=$('role').value==='field'
 if(search){
  ranger.set(0,0,-22);pan=pi;heading=angle=-pi/2
  patrolIndex=1
  ping.set(0,0,-45);tagUntil=180
 }
 stations=expedition?fieldStations:shortStations
 if(expedition){
  postLights=installPosts(S,fieldStations,solid,blocked,shadow)
  ranger.set(-22,0,-15);pan=heading=angle=Math.atan2(7,20);tilt=-.10
  tiger.rotation.y=heading
 }
 for(const p of fieldStations)stationButton(p).hidden=true
 stations.forEach((p,i)=>{
  const el=stationButton(p)
  el.hidden=false;el.textContent='Quiet '+p.name+' · '+(i+3)
  el.onclick=()=>dispatchCrew(i)
 })
 $('roleName').textContent=expedition?'01 / TIGER · EXPEDITION':humanTiger?'01 / TIGER · EVADE':'01 / TIGER'
 $('guideBtn').hidden=humanTiger
 $('fieldKeys').textContent=humanTiger?'Arrows · R Shift sprint · Space jump · C hide':search?'WASD · Shift sprint · M map · F mouse look':'V camera · M map · G guide'
 duel=true;explore=true;solo=true;start(false);time=0;gateZone.visible=townLine.visible=true
 $('hud').hidden=true;$('versus').hidden=false
 document.body.classList.add('match');climate()
 $('switchCamera').hidden=humanTiger||search
 selectCamera(humanTiger?'split':search?'lead':'tiger')
 officer=leadRig||staff[0].parent.clone();officer.position.copy(ranger);S.add(officer);bootShadow=shadow(0,5,1.1,1.1)
 if(!leadRig){
  const kit=veterinaryKit()
  kit.userData.pose(0)
  kit.position.z=-.26
  officer.add(kit)
 }
 viewKit=veterinaryKit()
 viewKit.visible=false
 rangerCam.add(viewKit)
 S.add(rangerCam)
 $('pause').querySelector('h2').textContent='Rescue tools'
 $('resume').textContent='Back to field (P)'
 $('panelClock').textContent='LIVE · Clock running'
 $('dispatch').hidden=humanTiger
 $('trailProgress').hidden=!expedition

 $('pause').querySelectorAll('p').forEach((p,i)=>p.textContent=$('instructions').children[i].textContent)
 limit=+$('quality').value;ratio=Math.min(limit,1,Math.max(.62,Math.sqrt(2100000/(innerWidth*innerHeight))))
 R.setPixelRatio(ratio)
}
function tool(k){
 if(resolved)return
 if(/^Digit[3-6]$/.test(k)){dispatchCrew(Number(k.slice(-1))-3);return}
 if(k==='KeyT'){
  if(locked())release()
  $('calm').hidden=!$('calm').hidden;mapNext=0
  if(!$('calm').hidden)drawCalm(time<flightAt-20)
  else if(!unlockWanted)capture()
  return
 }
 if(k==='Digit1'){
  if(time<alarmEnd+8){say('Siren cooling down');return}
  alarm.copy(ranger);alarmEnd=time+2
  for(let i=0;i<6;i++)cue(i%2?530:760,i*.3)
  say('Siren · 2s');return
 }
 if(k==='Digit2'){deploy();return}
 if(k==='KeyO'){scope=!scope;return}
 if(k==='KeyU'&&time>=flightAt){
 flightAt=time+26
 hover.set(ranger.x+6*Math.sin(pan),4.2,ranger.z+6*Math.cos(pan))
 say('Drone hovering · 6s')
 cue(620)
 }
 if(search&&(k==='KeyE'||k==='KeyY')){readTrail(k==='KeyY');return}
 if(k==='KeyY'&&time>=scannerAt){
 scannerAt=time+10
 if(concealed)searchPrints();else if(ranger.distanceTo(pos)<19){ping.copy(pos);tagUntil=Math.max(tagUntil,time+3);say('Tracks found · last position')}
 else say('No tracks within 19 m')
 }
 if(k==='KeyK')intervene()
}
const explanations={
 'Guided home':'You whistle twice. The tiger steps through the gate. A small head rises from the grass and her cub runs to meet her.',
 'Sedated safely':'The vet takes over. Inside the enclosure, a keeper stays with her cub until the tiger wakes.',
 'Timeout':'Three minutes elapsed before the tiger reached safety.',
 'Ranger bitten':'The tiger bit the ranger. The team called off the rescue. Stay at least 3 m away and retreat at the growl.',
 'Town breach':'The tiger crossed the western road boundary.',
 'Welfare failure':'Three bolts exhausted the tiger. The team stopped the rescue for her welfare.'
}
let clockArmed=false,deadlineHandle
function expireMatch(){
 if(!resolved){time=180;finishMatch('Timeout')}
}
function finishMatch(result){
 if(resolved)return
 clearTimeout(deadlineHandle)
 $('pause').hidden=true;paused=false;walkHeld=false
 resolved=result;finishAt=time;keys={};dragLook=false;scope=false;release()
 ambience?.stop();if(ac)ac.suspend().catch(()=>{})
 $('versus').hidden=true
 const success=result==='Guided home'||result==='Sedated safely'
 $('end').querySelector('small').textContent=success?'RESCUE COMPLETE':humanTiger&&result==='Ranger bitten'?'TIGER WINS':humanTiger&&result==='Timeout'?'TIGER EVADED THE TEAM':'RESCUE FAILED'
 $('end').querySelector('h1').textContent=result
 $('end').querySelector('p').textContent=explanations[result]
 const earned=rating(success,3-hearts,skills.road)
 $('stars').replaceChildren(...['Rescued','Gentle','Safe'].map((name,i)=>{
  const el=document.createElement('span')
  el.className=earned[i]?'earned':'empty'
  el.textContent=(earned[i]?'★ ':'☆ ')+name
  return el
 }))
 const use=result==='Sedated safely'?'Used safely':interventionUsed?'Spent unsuccessfully':success?'Saved':'Unused'
 $('skills').textContent='Road zone '+skills.road.toFixed(2)+' s · Edge observation '+skills.edge.toFixed(1)+' s\nQuiet walk '+skills.quiet.toFixed(1)+' m · Quiet recoveries '+skills.releases+'\nIntervention · '+use
 const score=Math.max(0,(success?100:50)-(3-hearts)*20-(interventionUsed?10:0))
 $('result').textContent='Welfare score '+score+' / 100  ·  '+(3-hearts)+' bolts'
 $('end').hidden=false
 const restScene=result==='Sedated safely'||result==='Welfare failure'
 $('end').dataset.home=String(result==='Guided home')
 if(!humanTiger)$('result').textContent+=' · '+calls+' calming calls'
 $('skipSleep').hidden=!restScene
 if(restScene)motions['Idle_Lie Prone'].reset().play()
 else if(result==='Guided home')prepareReunion()
 else if(result==='Ranger bitten'){
  $('end').animate([{boxShadow:'inset 0 0 140px #cc401d'},{boxShadow:'none'}],550)
  done=true
 }
 else done=true
}
// The guide band starts at 3 m. Breaking contact resets the entire warning.
let biteTime=0
function canBite(distance){
 if(distance>=3||time<boltUntil||time-jump<.85||Math.hypot(pos.x+14,pos.z+10)<3.6)return false
 for(let i=1;i<16;i++){
  const f=i/16
  if(blocked(pos.x+(ranger.x-pos.x)*f,pos.z+(ranger.z-pos.z)*f,.2))return false
 }
 return true
}
function updateBite(dt,distance){
 const warning=$('biteWarning')
 if(!canBite(distance)){
  biteTime=0;warning.hidden=true
  return
 }
 if(!biteTime){
  resting=false;dashEnd=-10
  motions.Howl.reset().play()
  if(!muted)sound(true)
  warning.hidden=false
 }
 biteTime+=dt
 const face=Math.atan2(ranger.x-pos.x,ranger.z-pos.z)
 heading+=T.MathUtils.clamp(wrap(face-heading),-8*dt,8*dt)
 speed=0
 warning.style.setProperty('--danger',Math.min(100,100*biteTime/.9)+'%')
 if(biteTime>.9){
  const step=Math.min(Math.max(0,distance-1.45),7*Math.min(dt,biteTime-.9))
  pos.x+=Math.sin(face)*step
  pos.z+=Math.cos(face)*step
  tigerShake=.75
 }
}
function boundary(){
 if(time>=180)return finishMatch('Timeout')
 if(pos.x<=-32)return finishMatch('Town breach')
 if(Math.abs(pos.x)<=2.5&&pos.z>=28)return finishMatch('Guided home')
}
function steerTiger(d,wet,now){
 if(search&&now>=boltUntil&&returnIndex<2){
  const gap=pos.distanceTo(ranger)
  if(!found&&gap<=13){
   found=true;say('Tiger spotted · Guide from 6–11 m',3);cue(660)
  }
  if(found&&gap<=15){clue=null;ping.copy(pos);tagUntil=time+10}
  if(returnIndex<0){
   // Complete the forest circuit up to its western exit. A guide cannot
   // summon the tiger across the map, and a sprint at close range scares her.
   const [x,z]=patrol[patrolIndex]
   if(Math.hypot(x-pos.x,z-pos.z)<1.5){
    if(patrolIndex===2&&guiding)returnIndex=0
    else patrolIndex=(patrolIndex+1)%patrol.length
   }
  }
  const home=[[-22,-15],[-15,5]]
  const [x,z]=returnIndex<0?patrol[patrolIndex]:home[returnIndex]
  const turn=wrap(Math.atan2(x-pos.x,z-pos.z)-heading)
  const flee=gap<5||charging&&gap<10
  const target=flee?6.3:guiding?(gap>10?.7:1.35):returnIndex>=0?0:3.6
  heading+=T.MathUtils.clamp(turn,-5*d,5*d)
  speed=T.MathUtils.damp(speed,target*Math.max(0,Math.cos(turn)),6,d)
  if(returnIndex>=0&&Math.hypot(x-pos.x,z-pos.z)<1.6)returnIndex++
  return
 }

 [heading,speed]=steer(d,wet,now,{boltUntil,pos,ranger,guiding,act,time,followGuide,keys,points,noiseAt,wrap,heading,tigerPace})
 if(search&&guiding&&pos.distanceTo(ranger)>10)speed=Math.min(speed,.85)
}

function updateRanger(dt){
 if(resolved)return
 let turn=(keys.ArrowLeft||0)-(keys.ArrowRight||0),up=(keys.KeyI||0)-(keys.PageDown||0)
 let steering=Math.min(dt,.1)*(fineAim?.38:1)
 pan+=turn*steering*(scope?.6:2.25);tilt=T.MathUtils.clamp(tilt+up*steering*(scope?.28:.8),-1.1,1.1)
 const gap=pos.distanceTo(ranger)
 if(search&&found){
  if(!footprints.length||footprints.at(-1).distanceTo(pos)>.6)footprints.push(pos.clone())
  while(footprints.length>32||footprints.length>1&&ranger.distanceTo(footprints[0])<1.5)footprints.shift()
 }
 const assisted=((search&&found)||expedition)&&(walkHeld||keys.KeyB&&keys.ArrowUp)&&!turn&&!dragLook&&!keys.KeyJ&&!keys.KeyL
 let travelPan=pan
 if(assisted){
  const here=trailProgress(ranger),ahead=trailProgress(pos)
  const target=search?footprints[0]:ahead>here+3&&Math.abs(here-ahead)<22?routePoint(here+2.7):pos
  // Follow the bends instead of cutting through trees at the hairpin.
  travelPan=Math.atan2(target.x-ranger.x,target.z-ranger.z)
  if(time-lastLook>1.5)pan+=wrap(Math.atan2(pos.x-ranger.x,pos.z-ranger.z)-pan)*(1-Math.exp(-5*dt))
 }
 let forward=(walkHeld?1:keys.ArrowUp||0)-(keys.ArrowDown||0),side=(keys.KeyJ||0)-(keys.KeyL||0)
 // Keep manual inputs independent. Releasing and pressing again inside the
 // minimum distance lets a mouse-only player step back without rotating.
 if(walkHeld&&!humanTiger){
  if(backStep)forward=gap<6?-1:0
  else if(gap<3.8)forward=0
  if(backStep)travelPan=Math.atan2(pos.x-ranger.x,pos.z-ranger.z)
 }
 charging=!!(keys.KeyN&&forward>0&&!walkHeld&&!keys.KeyB&&!scope&&!exhausted&&runPower>0)
 if(charging)readyAt=time+.28
 let n=Math.ceil(dt*60),d=(charging?6.4:(walkHeld||keys.KeyB)?1.15:scope?1.8:4.35)*dt/Math.max(n,1)/Math.max(1,Math.hypot(forward,side))
 function legal(x,z){for(let k=-.85;k<1.6;k+=.48)if(Math.hypot(pos.x+k*Math.sin(heading)-x,pos.z+k*Math.cos(heading)-z)<.85)return false;return x> -33&&x<45&&z> -55&&z<33&&!blocked(x,z,.36)&&Math.hypot(x+14,(z+10)*1.04)>3.8&&Math.hypot(pos.x-x,pos.z-z)>1.25}
 for(let i=0;i<n;i++){
 let x=ranger.x+d*(forward*Math.sin(travelPan)-side*Math.cos(travelPan)),z=ranger.z+d*(forward*Math.cos(travelPan)+side*Math.sin(travelPan))
 if(legal(x,ranger.z))ranger.x=x
 if(legal(ranger.x,z))ranger.z=z
 }
 const stride=Math.hypot(ranger.x-officer.position.x,ranger.z-officer.position.z)
 runPower=T.MathUtils.clamp(runPower+dt*(charging?(stride>.001?-25:0):12),0,100)
 if(runPower<=0)exhausted=true
 if(runPower>=30)exhausted=false
 pace=T.MathUtils.damp(pace,dt>0?Math.min(1,stride/dt*.5):0,15,dt)
 const motion=Math.hypot(side,forward)
 lateral=T.MathUtils.damp(lateral,motion?-side/ motion*(forward<0?-1:1):0,14,dt)
 lean=T.MathUtils.damp(lean,charging?.15:.045*pace,9,dt)
 lift=T.MathUtils.damp(lift,scope||recoil()>.01||(!interventionUsed&&pace<.15&&!eligibility())?1:0,12,dt)
 stridePhase+=Math.min(.65,stride)*(charging?2.45:3.7)*(forward<0?-1:1)
 officer.position.copy(ranger);officer.position.y=ranger.y-.014*pace*Math.sin(stridePhase)**2
 officer.rotation.order='YXZ'
 officer.rotation.x=lean
 officer.rotation.z=-lateral*pace*.064+.017*pace*Math.sin(stridePhase)
 if(leadRig)officer.userData.animate(stridePhase,pace,charging,time,lift,lateral,recoil(),tilt)
 else for(let k of [-1,1]){
 let phase=stridePhase+(k>0?pi:0)
 officer.getObjectByName('hip'+k).rotation.x=-.47*pace*Math.sin(phase)
 officer.getObjectByName('shin'+k).rotation.x=.62*pace*Math.max(0,Math.cos(phase))
 officer.getObjectByName('sleeve'+k).rotation.set(-tilt*.62+.054*pace*k*Math.sin(phase),0,0)
 }
 officer.rotation.y=pan;bootShadow.position.set(ranger.x,.025,ranger.z)
 // Smooth Free Fire camera bob, jump dip, crouch eye height, bloom, and dynamic FOV
 const moveSpd=dt>0?stride/dt:0
 if((keys.Period||keys.Slash)&&!rangerAir&&!walkHeld){rangerVy=5.2;rangerAir=true;keys.Period=keys.Slash=0}
 if(rangerAir){ranger.y+=rangerVy*dt;rangerVy-=15.5*dt;if(ranger.y<=0){ranger.y=0;rangerVy=0;rangerAir=false;landDip=.14;spawnPuff(ranger.x,.08,ranger.z,0,.35,0,0xbba883,.5,.32,2.6,0,2)}}
 landDip*=Math.exp(-12*dt)
 rangerCrouch=T.MathUtils.damp(rangerCrouch,(walkHeld||keys.KeyB)&&!rangerAir?1:0,12,dt)
 bobPhase+=dt*(moveSpd>.3?Math.min(11,moveSpd*2.1):1.4)
 bloom=Math.max(0,bloom-dt*.06)
 const bobY=moveSpd>.35&&!rangerAir?Math.sin(bobPhase*2)*.02*Math.min(1,moveSpd/4.5):Math.sin(bobPhase)*.004
 const bobX=moveSpd>.35&&!rangerAir?Math.cos(bobPhase)*.012*Math.min(1,moveSpd/4.5):0
 const sway=(scope&&!fineAim)?Math.sin(time*1.35)*.0022*(keys.KeyB?.35:1):0
 rangerCam.position.set(ranger.x+Math.cos(pan)*bobX,ranger.y+1.59-.38*rangerCrouch+bobY-landDip,ranger.z-Math.sin(pan)*bobX)
 rangerCam.rotation.set(tilt+.025*recoil()+sway,pan+pi,-lateral*.028*pace,'YXZ')
 rangerCam.fov=T.MathUtils.damp(rangerCam.fov,scope?26:charging?68:perspective==='lead'?52:60,18,dt)
 checkAimLock()
 const aimEl=$('aim');if(aimEl){const spread=rangerAir?.06:charging?.048:moveSpd>.4?(keys.KeyB?.007:.021):(scope?.001:.004);aimEl.style.setProperty('--spread',Math.max(4,Math.min(32,Math.round((spread+bloom)*520)))+'px')}
 const sl=$('speedLines');if(sl)sl.style.opacity=(Math.abs(speed)>6.4||time<boltUntil)?'.7':'0'
 const flying=time<flightAt-20
 drone.visible=flying
 if(flying)drone.position.copy(hover)
 observing=flying&&!concealed&&Math.hypot(pos.x-hover.x,pos.z-hover.z)<=revealRadius
 if(observing){clue=null;tagUntil=flightAt-20;ping.copy(pos)}

 let left=Math.ceil(180-time);$('remain').style.background=left<=10?'#a83520':left<=30?'#80521c':'#102822'
 const clock=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
 hudText('remain',clock)
 if(paused){
  hudText('panelClock','LIVE · '+clock+' remaining')
  updateToolInfo()
 }
 welfare(dt,stride,flying)
 if(resolved)return
 if(biteTime>=1.14&&canBite(pos.distanceTo(ranger))){
  finishMatch('Ranger bitten');return
 }
 hudText('vitals','Stress '+Math.floor(stress)+' / '+boltLimit()+'   ·   Welfare '+'♥'.repeat(hearts)+'♡'.repeat(3-hearts))
 $('stressRail').style.setProperty('--limit',5000/boltLimit()+'%')
 $('versus').dataset.urgent=String(time>=150)
 $('stress').style.width=Math.min(100,100*stress/boltLimit())+'%'
 $('stress').style.background=stress>=boltLimit()-25?'#ff9466':stress>=50?'#ffc66b':'#8be5c0'
 const dist=pos.distanceTo(ranger)
 hudText('evade',time<boltUntil?'Bolting · back away':pos.x< -25?'Town road to the west!':disturbance>7?'Too noisy · slow down':humanTiger?(concealed?'Under cover':'Evade until time runs out'):guiding?'Following the guide':stress>=50?'Give her quiet':dist>14?'Move within 14 m':dist<3?'Too close · step back':'Click Guide or hold G')
 coach(dist)
 if(!expedition)hudText('runStatus','Tiger '+dist.toFixed(1)+' m away · Gate '+Math.round(Math.hypot(pos.x,pos.z-28))+' m')
 if(search&&(!found||dist>15)){
  hudText('actLabel','01 / NORTH WOODS')
  hudText('runStatus',time<scannerAt?'Scan in '+Math.ceil(scannerAt-time)+' s · U drone':'Y scan for tracks · U drone')
  hudText('evade',clue&&time<tagUntil?trackReport():time<tagUntil?'M map · gold marks the last sighting':'Trail cold · scan again near a bend')
  hudText('tips',newestPrint(3)?'E · Inspect nearby pawprints':'Follow the forest trail · Y to scan')
  $('spacing').hidden=true
 }
 hudText('care',scope||humanTiger?(eligibility()||(aimTarget==='body'?'Left click · safe dart':'Aim at body')):disturbance>7?'Noise rising':'Quiet')
 hudText('signal',time<signalEnd?signal:'')
 $('lens').hidden=!scope||!humanTiger&&perspective!=='split'

 let delta=wrap(Math.atan2(ping.x-ranger.x,ping.z-ranger.z)-pan)
 hudText('bearing',time<tagUntil?(observing?'LIVE · ':clue?'PAWPRINT · ':'LAST SEEN · ')+(Math.abs(delta)<.09?'Ahead':(delta>0?'◀ Left ':'Right ▶ ')+Math.round(Math.abs(delta)*180/pi)+'°')+'   /   '+Math.round(ping.distanceTo(ranger))+' m':'')
}
let perspective='split'
function selectCamera(view){
 perspective=view
 $('versus').dataset.camera=view
 $('switchCamera').textContent=({tiger:'Tiger cam',lead:'Lead cam',split:'Split view'})[view]+'  ↻'
 C.fov=view==='tiger'?49:58
}
function cycleCamera(){
 if(!duel||humanTiger||search||paused||resolved)return
 scope=false
 selectCamera(perspective==='tiger'?'lead':perspective==='lead'?'split':'tiger')
 if(perspective==='lead')capture()
 else{unlockWanted=true;release()}
}
$('switchCamera').onclick=cycleCamera
function split(){
 gradeFrame('match',sun,sky,fillLight,drawBoth)
}
function drawBoth(){
 let usePost=+$('quality').value>=.95&&ratio>=.78
 R.getDrawingBufferSize(viewportSize)
 let lw=innerWidth,lh=innerHeight
 let pw=usePost?viewportSize.x:lw,ph=usePost?viewportSize.y:lh,half=Math.floor(pw/2)
 R.shadowMap.autoUpdate=false
 const wantShadow=time-shadowStamp>=(frameAverage>23?1/24:1/48)
 if(wantShadow)shadowStamp=time
 if(usePost){
  if(splitTarget.width!==pw||splitTarget.height!==ph)splitTarget.setSize(pw,ph)
  splitTarget.scissorTest=false;splitTarget.viewport.set(0,0,pw,ph);splitTarget.scissor.set(0,0,pw,ph)
  R.setRenderTarget(splitTarget);R.autoClear=true;R.setScissorTest(false);R.clear(true,true,true)
 }else{
  R.setRenderTarget(null);R.setScissorTest(false);R.clear(true,true,true)
 }
 R.autoClear=false
 function render(cam,x,width,updateShadow){
  cam.aspect=width/ph;cam.updateProjectionMatrix()
  const zooming=cam===rangerCam&&scope
  const economy=limit<1
  for(const {mesh,full,levels} of foliagePatches){
   const d=cam.position.distanceTo(mesh.boundingSphere.center)*(zooming?.61:1)
   mesh.visible=d<(economy?41:55)
   mesh.geometry=d>(economy?18:26)?levels[1]:d>(economy?11:15)?levels[0]:full
   mesh.castShadow=full!==grass&&d<19
  }
  R.shadowMap.needsUpdate=updateShadow
  if(usePost){
   splitTarget.viewport.set(x,0,width,ph);splitTarget.scissor.set(x,0,width,ph);splitTarget.scissorTest=true
   R.setRenderTarget(splitTarget)
  }else{
   R.setScissorTest(true);R.setScissor(x,0,width,ph);R.setViewport(x,0,width,ph)
  }
  R.clearDepth();R.render(S,cam)
 }
 const splitView=perspective==='split'
 const watchTiger=splitView||perspective==='tiger'&&!scope
 officer.visible=bootShadow.visible=true
 if(watchTiger)render(C,0,splitView?half:pw,wantShadow)
 officer.visible=bootShadow.visible=false;tiger.visible=true
 // Keep zoom and versus in first person. Pull in near solid scenery.
 if(!scope&&(splitView||!watchTiger)){
  const eye=rangerCam.position.clone(),focus=new V(0,0,-10).applyQuaternion(rangerCam.quaternion).add(eye)
  for(let i=1;i<=12;i++){
   const p=new V((.074-.027*lift)*i,(.077-.04*lift)*i,(.355-.15*lift)*i).applyQuaternion(rangerCam.quaternion).add(eye)
   if(p.y<.45||blocked(p.x,p.z,.22))break
   rangerCam.position.copy(p)
  }
  officer.visible=bootShadow.visible=rangerCam.position.distanceTo(eye)>1.2
  if(officer.visible)rangerCam.lookAt(focus)
  else rangerCam.position.copy(eye)
 }
 if(splitView||!watchTiger){
  if(!officer.visible&&(scope||recoil()>0)){
   viewKit.visible=true
   viewKit.position.set(.065,-.245-.18*(1-lift),-.53+recoil()*.04)
   viewKit.rotation.set(.045+recoil()*.08,pi+.055,0,'YXZ')
  }
  render(rangerCam,splitView?half:0,splitView?pw-half:pw,watchTiger?false:wantShadow)
  viewKit.visible=false
 }
 R.autoClear=true;R.setScissorTest(false);R.shadowMap.autoUpdate=true
 if(usePost){
  splitTarget.scissorTest=false;splitTarget.viewport.set(0,0,pw,ph);splitTarget.scissor.set(0,0,pw,ph)
  fx.uniforms.source.value=splitTarget.texture;fx.uniforms.depthMap.value=splitTarget.depthTexture
  fx.uniforms.pixel.value.set(1/pw,1/ph);fx.uniforms.limits.value.set(C.near,C.far)
  fx.uniforms.radius.value=ph*.105;fx.uniforms.splitMode.value=splitView?1:0
  R.setRenderTarget(null);R.setViewport(0,0,lw,lh);R.render(postScene,postCam)
 }else R.setViewport(0,0,lw,lh)
}
let cub,cubMixer,cubWalk,cubStand
function prepareReunion(){
 cub=new T.Group()
 const rig=cloneRig(body)
 rig.position.y=0
 cub.add(rig);S.add(cub)
 cub.scale.setScalar(.44)
 cubMixer=new T.AnimationMixer(rig)
 cubWalk=cubMixer.clipAction(walk.getClip()).play()
 cubStand=cubMixer.clipAction(motions.Stand.getClip()).play()
 cubStand.timeScale=0
 turns.reset()
 for(const [name,a] of Object.entries(motions))a.weight=+(name==='Stand')
 motions.Stand.timeScale=0
 pos.set(0,0,29);tiger.rotation.set(0,-1.2,0)
 cub.rotation.y=1.94
}
function reunion(t,dt){
 const approach=T.MathUtils.smoothstep(t,0,2.6)
 cub.position.set(-3.3+1.25*approach,0,30.28-.53*approach)
 cubStand.weight=T.MathUtils.smoothstep(t,2,2.6)
 cubWalk.weight=1-cubStand.weight
 cubStand.time=cubStand.getClip().duration*(.066+.02*Math.sin(3*t))
 cubMixer.update(dt*1.6)
 motions.Stand.time=motions.Stand.getClip().duration*(.066+.022*Math.sin(t*2))
 body.scale.y=1-.08*approach
 mix.update(dt);ground()
 cub.children[0].position.y=body.position.y
 C.aspect=innerWidth/innerHeight;C.fov=39;C.updateProjectionMatrix()
 const focus=-.75-Math.min(1.25,.72*C.aspect)
 C.position.set(focus,1.05,33.8-.7*approach)
 C.lookAt(focus,.64,29.3)
 R.render(S,C)
 if(t>=4)done=true
}
function finale(dt){
 // The result is already visible. This short sleep animation never delays it.
 if(done)return
 const t=time-finishAt
 officer.visible=bootShadow.visible=drone.visible=false;tiger.visible=true
 if(resolved==='Guided home')return reunion(t,dt)
 for(const [name,action] of Object.entries(motions)){
  action.weight=T.MathUtils.damp(action.weight,+(name==='Idle_Lie Prone'),3,dt)
  action.timeScale=.65
 }
 turns.reset();mix.update(dt);ground()
 if(t<.46&&leadRig){
  officer.visible=true
  officer.userData.animate(stridePhase,0,false,time,1,0,recoil(),tilt)
  rangerCam.rotation.set(tilt+.025*recoil(),pan+pi,0,'YXZ')
  rangerCam.position.copy(ranger).add(new V(.63,.28,1.85).applyQuaternion(rangerCam.quaternion))
  rangerCam.position.y+=1.59
  rangerCam.fov=46;rangerCam.aspect=innerWidth/innerHeight;rangerCam.updateProjectionMatrix()
  R.render(S,rangerCam)
  return
 }
 C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()
 C.position.copy(pos).add(new V(3,1.45,3));C.lookAt(pos.x,1.1,pos.z);clipCamera()
 R.render(S,C)
 if(t>=3){done=true;$('skipSleep').hidden=true}
}
$('skipSleep').onclick=()=>{done=true;$('skipSleep').hidden=true}

let followGuide=false,walkHeld=false,backStep=false
function routeCaption(){
 const mode=$('role').value
 $('routeInfo').textContent=mode==='search'?'North woods · find the tiger, then guide her home':mode==='field'?'Bamboo grove to recovery yard · 4 noise zones':mode==='versus'?'Two players · evade the rescue lead until time runs out':'Short trail · 2 noise zones · recommended for first play'
}
$('role').onchange=routeCaption
routeCaption()
$('start').onclick=event=>{
 const hunt=$('role').value==='search',vs=$('role').value==='versus',field=$('role').value==='field'
 $('introTitle').textContent=hunt?'Search the north woods':vs?'Ranger vs Tiger':field?'The tiger is in the bamboo grove':'The tiger knows your whistle'
 $('plan').textContent=vs?'Ranger uses WASD and K. Tiger uses arrows to evade for 3 minutes.':hunt?'Click Guide within 13 m. Hold Walk to follow. M opens the map.':'Click Guide. Hold Walk 3–14 m behind. Stop at noise.'
 $('briefMap').textContent=hunt?'WASD move · mouse to look. Y scans tracks. E reads prints up close.':vs?'U drone · M map. Tiger hides with C and dashes with Q.':field?'Use Map to quiet the next orange zone. One crew, four posts.':'On Map, move one crew from Trail to Gate.'
 $('briefWin').textContent=vs?'Lead wins by enclosure or safe sedation (K). Tiger wins on a bite or timeout.':'Win at the green enclosure. After two minutes, safe sedation (K) also wins.'
 $('briefCare').textContent=vs?'Stay below 50 stress for safe sedation.':'Guide quietly at 6–11 m. At full trust, stop in quiet at 50 stress to whistle.'
 $('intro').showModal()
 const ok=!R.getContext().isContextLost()
 $('begin').disabled=!ok
 hudText('graphicsCheck',ok?'Graphics ready':'Graphics lost · reload')
 hudText('inputCheck',event.isTrusted?'Input ready':'Use mouse or keyboard')
 hudText('audioCheck','Checking audio…')
 try{
  ac??=new AudioContext()
  const status=()=>hudText('audioCheck',ac.state==='running'&&!muted?'Audio ready':'Audio muted')
  status()
  ac.resume().then(()=>{status();if($('intro').open)cue(440)},status)
 }catch{hudText('audioCheck','Audio unavailable')}
}
$('cancelBrief').onclick=()=>$('intro').close()
$('begin').onclick=event=>{
 $('intro').close();launchMatch();$('begin').blur();$('start').blur()
 if(event.isTrusted&&(search||humanTiger))capture()
}
$('advanced').onclick=()=>pauseGame(true)
$('guideBtn').onclick=()=>{followGuide=!followGuide}

$('mapBtn').onclick=()=>tool('KeyT')
$('lookBtn').onclick=()=>tool('KeyO')
$('walk').onpointerdown=e=>{
 if(e.button!==0)return
 backStep=!humanTiger&&pos.distanceTo(ranger)<3.8
 $('walk').setPointerCapture(e.pointerId);walkHeld=true
}
$('walk').onpointerup=$('walk').onpointercancel=$('walk').onlostpointercapture=()=>walkHeld=false
for(const button of document.querySelectorAll('[data-tool]'))button.onclick=()=>{
 const k=button.dataset.tool
 pauseGame(false);tool(k)
}
$('quietNow').onclick=()=>{
 const zone=routeNoise()
 if(zone>=0&&time>=boltUntil)dispatchCrew(zone)
}
function coach(distance){
 hudText('walk',!humanTiger&&(walkHeld?backStep:distance<3.8)?'Back up':'Hold Walk')
 const zone=routeNoise()
 const waiting=transfer<0&&zone>=0&&time>=boltUntil
 $('quietNow').hidden=!waiting||!$('calm').hidden
 if(waiting)hudText('quietNow','Send crew to '+stations[zone].name+'  ·  '+(zone+3))
 $('mapBtn').classList.toggle('pulse',waiting&&$('calm').hidden)
 if(waiting)hudText('evade','Noise ahead · quiet the '+stations[zone].name.toLowerCase())
 showCoach(distance,{expedition,station:waiting?stations[zone].name:'',bolting:time<boltUntil,followGuide,keys,time,humanTiger,stress,walkHeld,scope})
 if(!humanTiger&&distance<3.8&&!waiting)hudText('tips',walkHeld&&!backStep?'Release Walk. Hold Back up.':'Hold Back up to make space.')
 if(transfer>=0&&time>=boltUntil){
  hudText('tips','Hold position · '+stations[transfer].name+' quiet in '+Math.ceil(arrival-time)+' s')
  $('walk').classList.remove('pulse')
 }
 if(expedition){
  if(transfer>=0&&time>=boltUntil)hudText('evade','Crew en route to '+stations[transfer].name)
  const metres=Math.max(0,Math.ceil(roadbook-trailProgress(pos)))
  hudText('runStatus',metres+' m by trail · '+(crew>=0?stations[crew].name+' quiet':transfer>=0?'Crew moving':'Crew ready'))
  $('trailFill').style.width=(100*trailProgress(pos)/roadbook).toFixed(1)+'%'
 }
}

const oldDown=$('view').onpointerdown,oldMove=$('view').onpointermove
$('view').oncontextmenu=e=>{if(duel)e.preventDefault()}
$('view').onpointerdown=e=>{
 if(!duel)return oldDown(e)
 if(paused||resolved)return
 if(e.button===1){e.preventDefault();tool('KeyU');return}
 if(!$('calm').hidden)return
 if(e.button===0&&perspective!=='tiger'&&!locked()&&!scope){
  capture();return
 }
 if(e.button===0&&(perspective!=='tiger'||scope)){
  if(perspective==='split'&&!locked()&&e.clientX<innerWidth/2)return
  if(!scope){say('Aim with O or scroll up first');return}
  if(eligibility()){say(eligibility());return}
  if(aimTarget!=='body'){say('Centre the reticle on her body');return}
  intervene();return
 }
 if(locked()){if(e.button===2)scope=true;return}
 if(e.button===2){if(perspective==='split'&&e.clientX<innerWidth/2)return;if(perspective==='tiger'&&!scope)selectCamera('lead');dragLook=true;try{$('view').setPointerCapture(e.pointerId)}catch{}}


}
$('view').onpointermove=e=>{
 if(!duel)return oldMove(e)
 if(!locked()&&!paused&&!resolved&&$('calm').hidden&&dragLook)mouseAim(e)}


window.addEventListener('mouseup',e=>{if(e.button===2){dragLook=false;if(locked())scope=false}})
window.addEventListener('pointerup',e=>{if(e.button===2)dragLook=false})
window.addEventListener('blur',()=>dragLook=false)
init().catch(e=>{$('start').textContent='Load error · '+e.message;console.error(e)})

