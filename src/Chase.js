import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
const $=id=>document.getElementById(id),S=new T.Scene(),C=new T.PerspectiveCamera(58,1,.045,240),R=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'}),V=T.Vector3,pi=Math.PI
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.1;R.outputColorSpace=T.SRGBColorSpace
let motions={},body,headBone=null,solo=false,jump=-10,voice=-10,snarl=false,resting=false,ac,drone=new T.Group(),rotors=[],lastAct='',extra=0,completed=false
S.add(drone)
function sound(low){if(!ac)return;let n=ac.sampleRate*(low?1:2),b=ac.createBuffer(1,n,ac.sampleRate),v=b.getChannelData(0)
for(let i=0;i<n;i++)v[i]=(Math.random()*2-1)*Math.sin(pi*i/n)*(.7+.3*Math.cos(i*.0018))
let o=ac.createBufferSource(),f=ac.createBiquadFilter();o.buffer=b;f.frequency.value=low?185:530;f.frequency.exponentialRampToValueAtTime(120,ac.currentTime+n/ac.sampleRate);f.Q.value=6;o.connect(f);f.connect(ac.destination);o.start()}
function sfxShot(headshot=false){
 if(!ac||muted||paused)return
 const t=ac.currentTime
 // Compressed-air snap + pneumatic hiss
 let n=Math.ceil(ac.sampleRate*.22),b=ac.createBuffer(1,n,ac.sampleRate),v=b.getChannelData(0)
 for(let i=0;i<n;i++){let u=i/ac.sampleRate;v[i]=(Math.random()*2-1)*Math.exp(-u*26)*(1-Math.exp(-u*900))}
 let s=ac.createBufferSource(),bp=ac.createBiquadFilter(),g=ac.createGain()
 s.buffer=b;bp.type='bandpass';bp.frequency.setValueAtTime(1850,t);bp.frequency.exponentialRampToValueAtTime(420,t+.16);bp.Q.value=1.2
 g.gain.setValueAtTime(.34,t);g.gain.exponentialRampToValueAtTime(.001,t+.21)
 s.connect(bp);bp.connect(g);g.connect(ac.destination);s.start(t)
 // Punchy low mechanical thump
 let osc=ac.createOscillator(),og=ac.createGain()
 osc.type='triangle';osc.frequency.setValueAtTime(175,t);osc.frequency.exponentialRampToValueAtTime(48,t+.12)
 og.gain.setValueAtTime(.28,t);og.gain.exponentialRampToValueAtTime(.001,t+.14)
 osc.connect(og);og.connect(ac.destination);osc.start(t);osc.stop(t+.15)
 // Bolt cycle metallic click
 let clk=ac.createOscillator(),cg=ac.createGain()
 clk.type='square';clk.frequency.setValueAtTime(1400,t+.09);clk.frequency.exponentialRampToValueAtTime(620,t+.13)
 cg.gain.setValueAtTime(.0001,t);cg.gain.setValueAtTime(.035,t+.09);cg.gain.exponentialRampToValueAtTime(.0001,t+.135)
 clk.connect(cg);cg.connect(ac.destination);clk.start(t+.09);clk.stop(t+.14)
}
function sfxHit(isHead){
 if(!ac||muted||paused)return
 const t=ac.currentTime
 if(isHead){
  // Crisp Free Fire-style headshot double chime + crunch
  for(let [f,d,amp,dur] of [[1320,0,.14,.18],[1980,.035,.16,.28],[2640,.06,.07,.22]]){
   let o=ac.createOscillator(),g=ac.createGain()
   o.type='sine';o.frequency.setValueAtTime(f,t+d);o.frequency.exponentialRampToValueAtTime(f*1.06,t+d+dur)
   g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(amp,t+d+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d+dur)
   o.connect(g);g.connect(ac.destination);o.start(t+d);o.stop(t+d+dur+.01)
  }
 }else{
  let o=ac.createOscillator(),g=ac.createGain()
  o.type='triangle';o.frequency.setValueAtTime(520,t);o.frequency.exponentialRampToValueAtTime(210,t+.09)
  g.gain.setValueAtTime(.14,t);g.gain.exponentialRampToValueAtTime(.0001,t+.11)
  o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.12)
 }
}
function sfxReady(){
 if(!ac||muted||paused)return
 const t=ac.currentTime
 for(let [f,d] of [[680,0],[1020,.055]]){
  let o=ac.createOscillator(),g=ac.createGain()
  o.type='triangle';o.frequency.value=f
  g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(.045,t+d+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d+.075)
  o.connect(g);g.connect(ac.destination);o.start(t+d);o.stop(t+d+.08)
 }
}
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
 float sun=max(0.,dot(d,normalize(vec3(-.78,.62,.49))));
 c+=vec3(1.,.72,.38)*(pow(sun,52.)*.5+pow(sun,1900.)*2.)*(1.-dusk);
 c+=smoothstep(.998,1.,hash(floor(d.xz/(h+.22)*210.)))*dusk*smoothstep(.25,.55,h);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})
const dome=mesh(new T.SphereGeometry(147,44,28),heavens);dome.renderOrder=-10
let sun=new T.DirectionalLight(0xffe0b0,2.75),sky=new T.HemisphereLight(0xeef6ff,0x9e8458,1.25)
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
let alt=texture('aerial_grass_rock',0,1)
earthMat.onBeforeCompile=q=>{
 q.uniforms.grassland={value:alt};q.uniforms.raining=wetness
 Object.assign(q.uniforms,{pathD:{value:pathD},pathN:{value:pathN},floorD:{value:floorD},floorN:{value:floorN}})
 q.fragmentShader='uniform float raining;uniform sampler2D pathD,pathN,floorD,floorN;varying float canopy;varying vec3 worldGround;\n'+q.fragmentShader
 q.vertexShader='attribute float ambientCover;attribute float footpath;varying float trailMix;varying float canopy;varying vec3 worldGround;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrailMix=footpath;canopy=ambientCover;worldGround=(modelMatrix*vec4(position,1.)).xyz;')
 q.fragmentShader='varying float trailMix;\n'+q.fragmentShader
 q.fragmentShader='uniform sampler2D grassland;\n'+q.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec2 p=vMapUv;
 float blend=smoothstep(-.9,1.7,sin(p.x*1.77+cos(p.y*2.))+cos(p.y*2.33)+.45*sin(p.x*6.+p.y*3.));
 diffuseColor.rgb=mix(diffuseColor.rgb*1.24,texture2D(grassland,p*.54).rgb*.87,blend*.84);
 float tracks=smoothstep(.08,.92,trailMix+.17*sin(58.*p.y+13.*p.x)*sin(p.x*44.));
 vec2 detailUV=p*1.35+vec2(.019*sin(p.y*3.4),.019*cos(p.x*2.48));
 vec3 loam=texture2D(floorD,detailUV).rgb;
 float variation=smoothstep(-.6,.8,sin(p.x*1.06+.55*cos(p.y))+sin(p.y*1.72));
 vec3 dirt=texture2D(pathD,detailUV*1.22).rgb*vec3(.92,.72,.5);
 float wet=1.-smoothstep(4.7,6.4,length((worldGround.xz+vec2(14.,10.))*vec2(1.,1.04))+.22*loam.g);
 diffuseColor.rgb=mix(diffuseColor.rgb,loam*1.25,.45+.36*variation);
 diffuseColor.rgb=mix(diffuseColor.rgb,dirt,tracks*.93);
 wet=max(wet,raining*(.65+.35*sin(p.x*4.3)*cos(p.y*3.7)));diffuseColor.rgb*=canopy*(1.-.52*wet)*(.82+.36*variation);
 `).replace('#include <normal_fragment_maps>',`
 #include <normal_fragment_maps>
 vec3 soilNormal=mix(texture2D(floorN,detailUV).xyz,texture2D(pathN,detailUV*1.22).xyz,tracks)*2.-1.;
 normal=normalize(mix(normal,normalize(tbn*soilNormal),.72));
 `).replace('#include <roughnessmap_fragment>',`
 #include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor,.39,wet);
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
const points=[[0,16,'Forest threshold','T37 leaves the wildlife rescue centre.'],[-15,5,'Dry forest','The search expands into dense scrub.'],[-22,-15,'Bamboo grove','Teams comb the forest with elephants.'],[0,-22,'Rocky ridge','The forest offers cover near the city.'],[18,-14,'Eastern trail','Search teams follow signs in the undergrowth.'],[22,6,'Camera clearing','Camera images confirm T37 is still in the forest.'],[6,2,'Deep cover','An attempted recovery leaves T37 still at large.'],[-8.52,-9,'Water hole','Rescuers close in near a new water source.']]
let route=[[0,30],...points]
function trail(x,z){return points.some(([a,b],i)=>{let [u,v]=route[i],dx=a-u,dz=b-v,t=T.MathUtils.clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-u-dx*t,z-v-dz*t)<3.3})}
let trailValues=new Float32Array(gp.count)
for(let j=0;j<gp.count;j++){
 let x=gp.getX(j),z=-gp.getY(j)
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
 if(trail(x,z)||Math.abs(x)<6&&z>13||z>22&&Math.abs(x)<22||Math.hypot(x+13,z+10)<6)continue
 let h=5.1+rand()*6,w=1.3+rand()*2
 if(Math.hypot(x-26.7,z-4)<5.1||Math.abs(x)<24&&z>33&&z<42)continue
 trees.push([x,z,w,h]);let rad=.13+wild()*.17
 put(twig,[0xe0cfbc,0xb1a992,0xf8f4ec,0xada99e][i%4],x,h*.42,z,rad,h*.86,rad)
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
darken(26.7,4,3,3,.65);darken(0,-27,8,4,.61)
groundGeo.setAttribute('ambientCover',new T.BufferAttribute(ao,1))
// Retain the original samples inside the park and coarsen the flat outer apron.
{
 let axis=[],ix=[]
 for(let i=0;i<=420;i++)if(i%6===0||Math.abs(i-210)<=108)axis.push(i)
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
 vec2 waves=vec2(sin(p.x*6.5+p.y*2.6+t*1.27)+.45*cos(13.3*p.y+t*2.5+sin(p.x*5.3)),cos(9.3*p.y-.88*t+sin(2.2*p.x))+.46*sin(p.x*19.+p.y*3.-t*2.7))*.018;
 waves+=offset/max(.01,r)*sin(18.*r-6.*t)*.083*exp(-.95*r)*swimmer;
 vec2 ringCoord=fract(p*2.9)-.5;
 float dropAge=fract(t*1.58+fract(sin(dot(floor(p*2.9),vec2(141.,58.)))*677.));
 float ring=sin(54.*(length(ringCoord)-dropAge*.4))*exp(-18.*abs(length(ringCoord)-dropAge*.4));
 waves+=rainLevel*ringCoord*ring*.34;
 vec3 n=normalize(vec3(waves.x,1.,waves.y)),v=normalize(cameraPosition-world);
 float fresnel=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec2 uv=proj.xy/proj.w;
 vec3 reflected=textureCube(forest,reflect(-v,n)).rgb*lightTint;
 if(real>.5){
 vec2 distorted=clamp(uv+waves*vec2(.21,.48),.004,.996);
 reflected=texture2D(tDiffuse,distorted).rgb;
 }
 float shore=smoothstep(3.,5.,length((p+vec2(14.,10.))*vec2(1.,1.04)));
 vec3 tint=mix(vec3(.012,.057,.049),vec3(.099,.094,.039),shore)*(.23+.78*lightTint);
 float glint=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.72,.34,.59)))),360.);
 gl_FragColor=vec4(mix(tint,reflected,.39+.57*fresnel)+glint*.66,1.);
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
for(let j=0;j<18;j++)put(rock,0xd0c5b5,Math.sin(j)*4,j%3*.25,-27+Math.cos(j)*1.6,1.6,1.4,1.6,j)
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
let litter=new T.CircleGeometry(1,6)
for(let i=0;i<3400;i++){
 let x=wild()*66-33,z=wild()*55-33
 if(Math.hypot(x+14,z+10)<5.15||trail(x,z)&&wild()<.58)continue
 let w=.026+.062*wild()
 put(litter,[0x93612f,0x9f763f,0x705436,0x876640,0xc19143][i%5],x,.012+wild()*.016,z,w,w*.39,1,wild()*6.28,-pi/2+.12)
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
let reed=new T.CylinderGeometry(.27,1,1,5),pad=new T.CircleGeometry(1,22,.15,6.01)
for(let j=0;j<500;j++){
 let a=rand()*pi*2,d=4.65+rand()*.76
 if(Math.cos(a)>.51||Math.sin(a*6)<-.36)continue
 let x=-14+Math.cos(a)*d,z=-10+Math.sin(a)*d*.96,h=.24+rand()*.91
 put(reed,0x78843b,x,h*.46-.1,z,.013,h+.25,.013,a,.1)
 if(j%5===0)put(pole,0x70401d,x+.05*Math.sin(a),h-.05,z+.05*Math.cos(a),.028,.18,.028,a,.1)
}
for(let j=0;j<60;j++){
 let a=1.6+rand()*3,d=2.85+rand()*1.58,w=.06+rand()*.11
 put(pad,[0x627f36,0x546d37,0x839341][j%3],-14+d*Math.cos(a),-.031+rand()*.008,-10+d*Math.sin(a),w,w*.88,1,a,-pi/2)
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
 put(block,0xb2a482,a,.56,34.56,.35,.42,.35)
 if(i===0){
 put(box,0x25473f,a,1.64,36.13,1.8,2.47,.17)
 for(let d of [-1,1]){
 put(box,0x54716e,a+d*.416,2.05,36.032,.72,1.07,.032)
 put(pole,0xb9b195,a+d*.08,1.51,35.97,.026,.46,.026)}
 }else{
 put(box,0x38453f,a,2.11,36.19,1.81,1.72,.18)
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
// Shaded service gate with an elevated sign, stonework, side rails and lamp housings.
put(tile,0xffede1,0,4.26,23,8.18,.19,1.96,0,-.08)

for(let side of [-1,1]){
 put(foundation,0xdcc494,side*3,1.88,23,.82,3.76,.82)
 put(block,0x887d68,side*3,.41,23,1.02,.82,1.03)
 put(iron,0x24392d,side*3,3.61,23,.95,.19,.96)
 for(let k=0;k<5;k++)put(block,0xf1d7ae,side*3,.97+k*.47,23,.87,.05,.866)
 let z=22.47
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
const lowShrub=shrub.clone(),bushes=[];lowShrub.setDrawRange(0,60*18)
const meadow=[],sparse=grass.clone(),medium=grass.clone()
sparse.setDrawRange(0,36);medium.setDrawRange(0,81)
const crownMaps=Array.from({length:4},()=>foliage(true));let crownId=0;
for(let [g,all] of batches)for(let arr of sectors(all)){let o=new T.InstancedMesh(g,g===panes?windowGlass:g===planks?timber:g===tile?terracotta:g===foundation?limeWash:g===iron?new T.MeshStandardMaterial({roughness:.46,metalness:.24}):g===rock||g===pebble?stone:g===block?cast:g===metal?paint:g===vineLeaf||g===bambooLeaf||g===shrub||g===palm||g===fern?new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}):g===rootGeo||g===twig||g===branch?bark:g===grass?new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}):g===leaves?crownMaps[crownId++%4]:g===shadeGeo?shadowMat:new T.MeshStandardMaterial({flatShading:true}),arr.length);arr.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)});if(g===vineLeaf||g===bambooLeaf||g===leaves||g===grass||g===fern||g===palm||g===shrub)sway(o.material,g===leaves?.021:g===fern?.044:.079)
if(g===shrub){o.computeBoundingSphere();bushes.push(o)}if(g===grass){o.computeBoundingSphere();meadow.push(o)}
o.castShadow=g!==caneGeo&&g!==vineLeaf&&g!==shadeGeo&&g!==grass;o.receiveShadow=g!==shadeGeo;S.add(o)}
let tiger=new T.Group(),mix,walk,run,eleMix,truck=new T.Group()
S.add(tiger,truck);shadow(0,0,2.25,4.35,tiger);shadow(0,0,1.42,3.35,tiger)
let loader=new GLTFLoader()
async function load(n){if(webBuild)return loader.loadAsync(models[n]);return loader.parseAsync(Uint8Array.from(atob(models[n]),c=>c.charCodeAt(0)).buffer,'')}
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
 for(let a of lamps)a.intensity=1.5
}
$('tourBtn').onclick=()=>{touring=true;$('tour').hidden=false;$('cover').hidden=true;visit(0)}
$('prevStop').onclick=()=>visit(sceneIndex-1)
$('nextStop').onclick=()=>visit(sceneIndex+1)
$('exitTour').onclick=closeTour
function landscape(now,dt){
 let [title,from,to,drift,dusk]=stops[sceneIndex],f=Math.sin((now-tourStart)*.00021)
 let targetPoint=new V(...to)
 C.position.set(...from);C.position.x+=drift*f;C.position.y+=.13*f;C.lookAt(targetPoint);C.fov=sceneIndex===0?65:53;C.updateProjectionMatrix()
 sun.target.position.copy(targetPoint);sun.position.copy(targetPoint).add(new V(-25,31,17))
 rail.position.y=sceneIndex===0?0:3.15
 sun.intensity=3.2-dusk*2.5;sky.intensity=1.8-dusk*.9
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
function groom(m){
 for(let k=1;k<=5;k++){
 let f=k/5,mat=m.material.clone()
 mat.side=T.FrontSide;mat.alphaTest=.32;mat.transparent=true;mat.opacity=.38*(1-f*.52);mat.depthWrite=false;mat.roughness=.88
 if(mat.emissive)mat.emissive.setScalar(.06)
 mat.customProgramCacheKey=()=>'guardhair_v2_'+k
 mat.onBeforeCompile=q=>{
 let depth=f.toFixed(4)
 q.vertexShader=q.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 float reach=mix(.0065,.0012,smoothstep(1.16,1.45,position.z))*smoothstep(.05,.32,position.y);
 transformed+=reach*${depth}*(normal+vec3(.0,-.52,-.64)*${depth});
 `)
 q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec2 fiber=floor(vMapUv*vec2(880.,680.));
 vec3 h=fract(fiber.xyx*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 float rnd=fract((h.x+h.y)*h.z);
 float keep=smoothstep(.42+.38*${depth},.88,rnd);
 if(keep<.04) discard;
 diffuseColor.a*=keep;
 diffuseColor.rgb*=mix(.80,1.08,rnd);
 `).replace('#include <opaque_fragment>',`
 float back=pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),3.2);
 outgoingLight+=vec3(.21,.105,.034)*back;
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
 fillLight.position.copy(C.position).add(new V(2,2,1));fillLight.target.position.copy(pos);fillLight.intensity=1.18;sun.position.set(-8,12,27);sun.target.position.copy(pos)
 drawWorld()
}
async function init(){
 let [g,...animals]=await Promise.all(['felis','elephant','gazelle','bear','elk','coyote'].map(load));tiger.add(g.scene);g.scene.traverse(o=>{if(o.isSkinnedMesh){o.material.emissiveMap=o.material.map;o.material.emissive.setScalar(.11);o.material.color.setScalar(1.26);o.material.map.anisotropy=12;o.material.roughness=.86
 o.material.onBeforeCompile=q=>{
 q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec2 strand=floor(vMapUv*vec2(1800.,820.));
 float hair=fract(sin(dot(strand,vec2(12.9898,78.233)))*43758.5453);
 diffuseColor.rgb*=.95+.10*hair;
 `).replace('#include <opaque_fragment>',`
 float edge=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.8);
 outgoingLight+=vec3(.19,.102,.038)*edge*(.42+.58*hair);
 #include <opaque_fragment>
 `)}
 }});mix=new T.AnimationMixer(g.scene)
 ;[run,walk]=['Run','Walk'].map(n=>mix.clipAction(g.animations.find(a=>a.name.includes(n))).play());run.weight=0;mix.update(.1);body=g.scene
for(let a of g.animations){let clip=mix.clipAction(a);motions[a.name.split('|')[1]]=clip;clip.play();clip.weight=0}
walk.weight=1;body.traverse(o=>{if(o.isSkinnedMesh)feet.push(o)
if(o.isBone&&/(Toe0|Finger0)$/.test(o.name)){let pad=shadow(0,0,.53,.62,tiger);pad.material=shadowMat.clone();pad.material.color.set(0x050504);paws.push([o,pad])}})
 headBone=body.getObjectByName('Bip01_Head')||null
 // The supplied howl starts with all four paws planted. Sample its quiet lead-in independently.
 let neutral=motions.Howl.getClip().clone();neutral.name='Stand'
 motions.Stand=mix.clipAction(neutral).play()
 motions.Stand.time=neutral.duration/16;motions.Stand.timeScale=0
 motions.Stand.weight=1;walk.weight=0;mix.update(0)
 for(let [n,x,z,h] of [['elephant',-16,-17,3],['gazelle',-6,27,1.3],['bear',11,30,1.5],['elk',-11,30,2.2],['coyote',6,26,.85]]){
 let a=animals.shift();fit(a.scene,x,z,h);solidModel(a.scene);shadow(x,z,h*2,h)
 if(n==='elephant'&&a.animations.length){eleMix=new T.AnimationMixer(a.scene);eleMix.clipAction(a.animations[0]).play()}
 }
 S.traverse(o=>{if(o.isSkinnedMesh){o.castShadow=true;o.receiveShadow=true}})
water.visible=false;tiger.visible=false
 await Promise.all([bark,stone,cast,concrete,paint,earthMat].map(m=>m.map.image?.decode?.().catch(()=>{})))
 probeCam.update(R,S);
 try{let pmrem=new T.PMREMGenerator(R);pmrem.compileCubemapShader();S.environment=pmrem.fromCubemap(env.texture).texture;S.environmentIntensity=.52;pmrem.dispose()}catch{}
 water.visible=true;tiger.visible=true
 groom(feet[0]);layers();$('roam').disabled=false;$('tourBtn').disabled=false;$('inspect').disabled=false;$('solo').disabled=false;resize();frame(performance.now());$('start').disabled=$('film').disabled=false;$('start').textContent='Play versus  →'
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
for(let i=0;i<18;i++)solid(Math.sin(i)*4,-27+Math.cos(i)*1.6,1.68,1.68,true)
for(let side of [-1,1]){
 solid(side*18,23,15.4,.36);solid(side*3,28.8,.21,5.8);solid(side*4,21,.55,.55,true)}
const empty=[]
function blocked(x,z,r){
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
 pad.material.opacity=T.MathUtils.clamp(1.2-probe.y*2.7,0,1)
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
 vec3 p=vec3(xz.x-.028*top,age+.31*top,xz.y-.004*top);
 float mist=1.-smoothstep(8.,16.,length(flatPos));
 float roof=float((abs(xz.x)<19.6&&xz.y>34.&&xz.y<42.5&&age<4.8)||(abs(xz.x)<4.2&&abs(xz.y-23.)<1.&&age<4.4)||(abs(abs(xz.x)-13.75)<3.3&&abs(xz.y-26.8)<1.7&&age<2.8));
 brightness=(1.-roof)*mist*(.048+.26*top)*smoothstep(.6,2.,length(flatPos));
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
 let a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='T37-'+seasons[lightIndex].replace(' ','-')+'-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 },'image/png')
}
$('savePhoto').onclick=savePhoto
function photo(){
 if(!explore||paused)return
 photograph=!photograph;document.body.classList.toggle('clean',photograph)
 if(!photograph){pitch=0;orbit=0}
}
$('cleanView').onclick=photo
$('roam').onclick=()=>{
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
function pauseGame(p){
 if(!live||done||resolved)return
 if(duel&&p){release();precision(false)}dragLook=false;paused=p;if(duel&&!p&&!unlockWanted)capture();keys={};drag=false;last=0;$('pause').hidden=!paused;syncAudio()
}
$('resume').onclick=()=>pauseGame(false)
$('leave').onclick=()=>location.reload()
$('skip').onclick=()=>{if(!paused&&time<0){time=0;last=0}}
$('pauseBtn').onclick=()=>pauseGame(true)
$('soundBtn').onclick=()=>{muted=!muted;syncAudio();$('soundBtn').textContent=muted?'Muted':'Sound on'}
onkeydown=e=>{if(touring){if(e.code==='Escape')closeTour();if(e.code==='ArrowRight')visit(sceneIndex+1);if(e.code==='ArrowLeft')visit(sceneIndex-1);return}if(inspecting){if(e.code==='Escape')back();return}
 if(!live||done||resolved)return
 if(['Space','KeyP','Escape','Enter'].includes(e.code))e.preventDefault()
 if(duel&&e.code==='Tab')e.preventDefault()
 if(e.repeat)return
 if(e.code==='Escape'&&photograph){photo();return}
 if(e.code==='KeyP'||e.code==='Escape'){pauseGame(!paused);return}
 if(duel&&e.code==='KeyM'){unlockWanted=locked();if(locked())release();else capture();return}
 if(duel&&['Equal','Minus'].includes(e.code)){tuneAim(aimScale+(e.code==='Equal'?.1:-.1));say('Sensitivity '+aimScale.toFixed(1)+'×');return}
 if(e.code==='KeyM'){$('soundBtn').click();return}
 if(paused)return
 if(time<0&&e.code==='Enter'){$('skip').click();return}
 if(time<0||(!explore&&time>=180)||auto)return
 if(duel&&e.code==='KeyQ'&&time>dashEnd+3&&energy>=24&&!winded&&time-jump>.85&&Math.hypot(pos.x+14,pos.z+10)>5&&!keys.KeyS&&!keys.KeyC){dashEnd=time+.64;energy-=24;resting=false;voice=-10}
 if(duel&&e.code==='KeyZ'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});return}
 if(duel){tool(e.code);if(e.code.startsWith('Arrow'))e.preventDefault()}
 if(!duel&&explore&&e.code==='KeyL')lightMode();if(!duel&&explore&&e.code==='KeyT')changeWeather()
 if(!duel&&explore&&e.code==='KeyB')photo();if(!duel&&explore&&e.code==='KeyJ')savePhoto()
 if(!duel&&explore&&e.code==='KeyN')selectLocation(selected+1)
 keys[e.code]=1
 let pond=Math.hypot(pos.x+14,(pos.z+10)*1.04)
 if(e.code==='Space'){
  if(time-jump>.72&&pond>5)tigerJumpBuf=time+.16
  if(time-jump>1.05&&time-voice>2&&pond>5){
   if(energy>=15&&!winded){jump=time;tigerJumpBuf=-10;resting=false;energy-=15;if(duel&&time<dashEnd)speed=Math.max(speed,8.8)}else notice('Rest to recover stamina')}
 }
 if(['KeyR','KeyG'].includes(e.code)&&time-voice>2&&time-jump>.85&&pond>4.9&&Math.abs(speed)<.35){
 resting=false;snarl=e.code==='KeyG';voice=time;motions.Howl.reset().play();if(!muted)sound(snarl)}
 if(e.code==='KeyX'&&time-jump>.85&&pond>4.9&&Math.abs(speed)<.35){resting=!resting;voice=-10}
 if(e.code==='KeyV'){eye=!eye;angle=heading;orbit=0}
 if(!duel&&e.code==='KeyH'){$('keys').hidden=!$('keys').hidden}
}
onkeyup=e=>keys[e.code]=0
onblur=()=>{keys={};drag=false;if(live&&!done)pauseGame(true)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame(true)})
$('solo').onclick=()=>{solo=true;start(false)}
$('quality').onchange=()=>{let q=+$('quality').value;R.setPixelRatio(q);sun.castShadow=q>.7;layers();resize()}
function start(a){if(live)return;keys={};time=-11;last=0;walk.reset().play();walk.weight=0;motions.Stand.weight=1;try{ac=new AudioContext();forestAudio()}catch{};auto=a;live=true;layers();document.body.classList.add(auto?'film':solo?'solo':'team');$('cover').hidden=true;$('hud').hidden=false;pos.set(0,0,30);resize();$('order').textContent=a?'Story mode · Automatic guidance':solo?'Solo • Follow the arrow to six stops and drink on day eight.':'Click inside the gold circle. Keep your guide there until T37 arrives.'}
$('start').onclick=()=>start(false);$('film').onclick=()=>start(true);$('home').onclick=()=>location.reload()
let wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
let ambience,stepSample
const prints=[],lastPrint=new V(0,0,16)
let pawIndex=0
const ink=canvas(128)
ink.fillStyle='#221809'
for(let [x,y,w,h] of [[64,86,33,26],[23,52,12,16],[49,34,12,17],[79,34,12,17],[105,52,12,16]]){
 ink.beginPath();ink.ellipse(x,y,w,h,0,0,pi*2);ink.fill()
}
const pawStamp=new T.CanvasTexture(ink.canvas),stampPlane=new T.PlaneGeometry(.245,.26)
function tracks(wet,air,quiet){
 for(let m of prints){let age=time-m.userData.at;let ttl=weather===2?4:9;m.visible=age<ttl;m.material.opacity=.62*(1-T.MathUtils.smoothstep(age,ttl*.44,ttl))}
 if(pos.distanceTo(lastPrint)<.84)return
 lastPrint.copy(pos)
 if(wet||air||quiet||pos.z>22||Math.hypot(pos.x+14,pos.z+10)<5.3)return
 let i=pawIndex++%16,m=prints[i]??=mesh(stampPlane,new T.MeshBasicMaterial({map:pawStamp,transparent:true,depthWrite:false}),0,0,0)
 m.visible=true;m.material.opacity=.62;m.userData.at=time
 let lateral=i%2?.17:-.17
 m.position.set(pos.x+Math.cos(heading)*lateral,.019,pos.z-Math.sin(heading)*lateral)
 m.rotation.set(-pi/2,heading+pi,0,'YXZ')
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
function frame(now){
 if(!live&&!inspecting&&!touring&&last&&now-last<32){requestAnimationFrame(frame);return}
 let dt=last?(now-last)/1000:0;last=now
 if(done)return;requestAnimationFrame(frame);if(paused)return
 wind.value=now*.001+wetness.value*.31*Math.sin(now*.0017);leafFall(now*.001);if(touring){landscape(now,dt);return}if(inspecting){studio(dt,now);return}
 fillLight.intensity=live?.31:.78;fillLight.position.copy(C.position).add(new V(2,3,1));fillLight.target.position.copy(pos);if(!live){
 pos.set(0,0,19);tiger.rotation.y=-.16;C.position.set(1.96+.085*Math.sin(now*.0004),.98,22.4);C.lookAt(-1.13,.8,20.45);motions.Stand.time=motions.Stand.getClip().duration*(.066+.027*Math.sin(now*.0014));body.scale.y=1+.007*Math.sin(now*.0026);mix.update(dt);ground()
 }else{
 time+=dt;dt=Math.min(dt,duel?.12:20);if(duel&&resolved){finale(dt);return}
 $('skip').hidden=time>=0;$('toast').hidden=time>=toastUntil||time<0
 document.body.classList.toggle('cinema',time<0||(!explore&&time>=180))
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
$('day').textContent='05 DECEMBER   /   DRAMATIZED ESCAPE';$('chapter').textContent=f<.45?'Inside the rescue yard':'Into the forest';$('story').textContent='The exact way T37 got out remains unconfirmed.';$('clock').textContent='03:00';map(0,16);drawWorld();return}
if(idx===-1){rail.position.y=3.15;if(time<.1&&dt===0){motions.Stand.weight=1;walk.weight=0;mix.update(0);ground()}pos.set(0,0,duel?16:explore?30:20);dt=Math.min(dt,time)};let i=explore?0:Math.floor(time/22.5),u=time%22.5/22.5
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
 
 let prevHeadingTick=heading
 const ticks=Math.ceil(dt*90)
 for(let j=0;j<ticks;j++){
 let prev=heading,ox=pos.x,oz=pos.z,d=dt/ticks
 let age=time-dt+j*d-jump,aloft=age>=0&&age<.85
 // Execute buffered jump immediately on touchdown for snappy Free Fire agility
 if(!aloft&&tigerJumpBuf>=time-dt+j*d&&time-dt+j*d-jump>1.0&&energy>=15&&!winded&&Math.hypot(ox+14,(oz+10)*1.04)>5){
  jump=time-dt+j*d;tigerJumpBuf=-10;resting=false;energy-=15;age=0;aloft=true
  if(duel&&time<dashEnd)speed=Math.max(speed,8.8)
 }
 let wet=Math.hypot(ox+14,(oz+10)*1.04)<4.4
 let burst=duel&&time-dt+j*d<dashEnd&&!aloft&&!wet&&!keys.KeyC&&!keys.KeyS
 let sedated=duel&&time-dt+j*d<tigerSlowUntil
 let sprint=!auto&&!aloft&&!wet&&!keys.KeyS&&keys.KeyW&&(keys.ShiftLeft||keys.ShiftRight)&&!keys.KeyC&&!winded
 if(auto){
 dist=Math.hypot(x-ox,z-oz);aim=Math.atan2(x-ox,z-oz)
 heading+=T.MathUtils.clamp(wrap(aim-heading),-d*2,d*2)
 speed=Math.min(1.75,Math.max(0,dist-.4))*Math.max(0,Math.cos(heading-aim))
 }else{
 const grip=(wet?.66:(trail(ox,oz)?1.05:.92))*(1-.20*wetness.value)
 const turn=(keys.KeyA||0)-(keys.KeyD||0)
 const turnRate=aloft?.95:Math.min(2.65,11.8/Math.max(1,Math.abs(speed)))*Math.sqrt(grip)
 heading+=turn*d*turnRate
 if(!aloft){
  const dir=(burst||keys.KeyW?1:0)-(keys.KeyS||0)
  let targetSpeed=dir*(dir<0?(wet?1.1:1.8):wet?1.45:keys.KeyC?1.15:burst?9.8:sprint?(turn?6.4:8.4):winded?2.2:keys.KeyE?4.8:2.6)
  if(sedated)targetSpeed*=.68
  const braking=speed*targetSpeed<0||Math.abs(targetSpeed)<Math.abs(speed)
  const impulse=d*(wet&&Math.abs(speed)>1.4?18:grip*(braking?19:burst?34:14))
  speed+=T.MathUtils.clamp(targetSpeed-speed,-impulse,impulse)
 }
 }
 if(!fits(ox,oz,heading)){
 let changed=false
 for(let side of [1,-1]){
 let x=ox+side*Math.cos(heading)*d*1.85,z=oz-side*Math.sin(heading)*d*1.85
 if(Math.abs(x)<=33&&Math.abs(z)<=33&&fits(x,z,heading)){pos.set(x,0,z);changed=true;break}}
 if(!changed)heading=prev}
 let nx=T.MathUtils.clamp(pos.x+Math.sin(heading)*speed*d,-33,33),nz=T.MathUtils.clamp(pos.z+Math.cos(heading)*speed*d,-33,33)
 if(fits(nx,nz,heading))pos.set(nx,0,nz)
 else{
 jam=true
 if(fits(nx,pos.z,heading))pos.x=nx
 else if(fits(pos.x,nz,heading))pos.z=nz
 }
 let moved=Math.hypot(pos.x-ox,pos.z-oz)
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
 let drink=pond<6&&!swim&&!air&&!roar&&Math.abs(speed)<.15&&(keys.KeyF||auto&&i===7&&dist<1)
 let crouch=!air&&!swim&&!drink&&!roar&&(keys.KeyC||auto&&i===2)
 if(drink||swim||crouch||Math.abs(speed)>.2)resting=false
 if(drink&&i===7&&dist<3.3){let turn=wrap(Math.atan2(-14-pos.x,-10-pos.z)-heading);let h=heading+T.MathUtils.clamp(turn,-dt*3,dt*3);if(fits(pos.x,pos.z,h))heading=tiger.rotation.y=h}
  drone.visible=i>=2&&i<7;drone.rotation.y=time*.34;drone.rotation.z=.08*Math.sin(time*1.3);drone.position.set((mark?.x??x)+4*Math.sin(time),3.7,(mark?.z??z)+4*Math.cos(time));rotors.forEach(o=>o.rotation.y=time*50)
 let alert=drone.visible&&Math.hypot(pos.x-drone.position.x,pos.z-drone.position.z)<5||Math.hypot(pos.x+16,pos.z+17)<5||Math.hypot(pos.x-3,pos.z-21)<4
 let hidden=crouch&&!trail(pos.x,pos.z)&&trees.some(([x,z])=>Math.hypot(x-pos.x,z-pos.z)<3);drone.visible=drone.visible&&!hidden;let action=swim?'Swimming':air?'Jump':drink?'Drinking':roar?snarl?'Growl':'Roar':resting?'Resting':crouch?'Crouch':Math.abs(speed)>6?'Sprint':Math.abs(speed)>3?'Run':Math.abs(speed)>.1?'Walk':alert?'Alert':'Breathing'
 let gait=Math.abs(speed),mode=swim?'Walk Fast':air?'Run':drink?'Eat':roar?'Howl':resting?'Idle_Lie Prone':gait<.12?'Stand':gait>=4.1?'Run':gait>2.6?'Walk Fast':'Walk'
 if(mode!==lastAct){
 let a=motions[mode],old=motions[lastAct]
 if(['Eat','Idle_Lie Prone'].includes(mode))a.time=0
 else if(old&&['Walk','Run','Walk Fast'].includes(lastAct)&&['Walk','Run','Walk Fast'].includes(mode))a.time=old.time/old.getClip().duration*a.getClip().duration
 lastAct=mode}
 for(let [name,a] of Object.entries(motions)){
 a.weight=T.MathUtils.damp(a.weight,+(name===mode),resting?5:air?16:9,dt)
 a.timeScale=name==='Eat'||name==='Idle_Lie Prone'||name==='Howl'?1:air?.52:swim?.7:speed/(name==='Run'?6:name==='Walk Fast'?3:1.65)
 if(name==='Stand'){a.timeScale=0;a.time=a.getClip().duration*(.065+.026*Math.sin(time*1.5))}
 }
 mix.update(dt)
 let elevation=(air?4.905*leap*(.85-leap):0)-.7*T.MathUtils.smoothstep(5-pond,0,1.4)+(swim?.024*Math.sin(time*5):0)
 let bodyPitch=air?-.22*Math.sin(leap/.85*2*pi):swim?-.14:0
 const turnDelta=dt>0?wrap(heading-prevHeadingTick)/dt:0
 tigerTurnLean=T.MathUtils.damp(tigerTurnLean,T.MathUtils.clamp(-turnDelta*Math.min(1,Math.abs(speed)/5)*.11,-.22,.22),10,dt)
 body.rotation.x=T.MathUtils.damp(body.rotation.x,bodyPitch,14,dt)
 body.rotation.z=tigerTurnLean
 body.scale.y=T.MathUtils.damp(body.scale.y,(crouch?.77:alert?.96:1)+.009*Math.sin(time*(alert?6:3)),10,dt)
 // Landing dip & paw dust/water splash VFX
 if(wasTigerAir&&!air){tigerLandDip=.16;spawnBurst(new V(pos.x,.08,pos.z),pond<4.6?'water':'dirt')}
 wasTigerAir=air;tigerLandDip*=Math.exp(-11*dt)
 puffClock+=dt
 if(!air&&Math.abs(speed)>3.4&&puffClock>(time<dashEnd?.045:.11)){
  puffClock=0
  spawnPuff(pos.x-Math.sin(heading)*.5+(Math.random()-.5)*.35,.07,pos.z-Math.cos(heading)*.5+(Math.random()-.5)*.35,(Math.random()-.5)*.7,.6+Math.random()*.5,(Math.random()-.5)*.7,pond<4.6?0xcaf5ff:0xbca47d,time<dashEnd?.68:.44,.38,2.4,pond<4.6?5:0,2.5)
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
  $('status').textContent=linked?'Contact confirmed.':valid?'Guide placed. Bring T37 into the circle.':mark?'Guide outside target. Click closer.':'Waiting for a guide.'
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
 let night=explore?[.025,.39,.97,.5-.5*Math.cos(time*pi/60)][lightIndex]:.5-.5*Math.cos(u*2*pi);for(let l of lamps)l.intensity=1.5+night*10
 heavens.uniforms.dusk.value=night;S.background.set(0xffe5ba).lerp(new T.Color(0x465979),night);S.fog.color.copy(S.background);sun.intensity=3.15-2.8*night;sky.intensity=1.58-.78*night;sky.color.set(0xfffaff).lerp(new T.Color(0x8fb5ff),night)
 atmosphere(night,dt)
 if(explore)conditions(night,dt)
 let f=new V(Math.sin(heading),0,Math.cos(heading))
 let rear=duel&&keys.Tab;tiger.visible=!eye||!!rear
 // Dynamic tiger FOV punch on sprint/dash + dart-hit camera shake
 tigerShake*=Math.exp(-11*dt)
 const shakeX=tigerShake>.01?(Math.random()-.5)*tigerShake*.16:0
 const shakeY=tigerShake>.01?(Math.random()-.5)*tigerShake*.12:0
 const desiredTigerFov=duel?(time<dashEnd?70:Math.abs(speed)>5.2?64:58):58
 tigerFov=T.MathUtils.damp(tigerFov,desiredTigerFov,9,dt)
 if(Math.abs(C.fov-tigerFov)>.05){C.fov=tigerFov;C.updateProjectionMatrix()}
 if(eye&&!rear){C.position.copy(pos).addScaledVector(f,1.25);C.position.y=(resting?.53:drink?.64:1.09*body.scale.y)+body.position.y+.035*Math.sin(time*9)*Math.min(1,Math.abs(speed))-tigerLandDip*.5+shakeY;C.lookAt(pos.clone().addScaledVector(f,10).add(new V(shakeX,.74+shakeY,0)))}
 else{if(!drag&&!photograph)orbit*=Math.exp(-dt*1.8)
 angle+=wrap(heading-angle)*(1-Math.exp(-dt*15))
 let a=angle+(rear?pi:auto?1.12*Math.sin(time*.33):orbit+.15),radius=auto?3.85:zoom
 for(let [x,z] of trees){let dx=pos.x-x,dz=pos.z-z,k=dx*Math.sin(a)+dz*Math.cos(a);if(k>1&&k<radius+.4&&Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<.47)radius=Math.min(radius,Math.max(1.55,k-.48))}
 if(!photograph&&!drag)pitch*=Math.exp(-dt*2)
 C.position.set(pos.x-radius*Math.cos(pitch)*Math.sin(a)+shakeX,auto?1.1+1.05*u:Math.max(.24,1.23+radius*.116+body.position.y*.47+Math.sin(pitch)*radius-tigerLandDip+shakeY),pos.z-radius*Math.cos(pitch)*Math.cos(a));C.lookAt(pos.clone().addScaledVector(f,photograph?0:auto?.23:.52).add(new V(0,.81+body.position.y*.46,0)))}
 clipCamera()
 }else{
 if(idx!==8){for(let f of flock)f.bird.visible=false;sparks.visible=false;sun.color.set(0xffdfae);S.fog.density=.022;for(let a of lamps)a.intensity=3;$('toast').hidden=true;rail.visible=false;drone.visible=false;body.position.y=body.rotation.x=0;body.scale.y=1;idx=8;target.visible=guide.visible=false;tiger.visible=true;heading=pi;pos.set(-8.52,0,-9);ground();$('chapter').textContent='Back into care';$('day').textContent='13 DEC   /   EARLY MORNING';$('story').textContent='Teams secure T37 near water and return him to the rescue centre.';$('foot').hidden=true;$('status').textContent='Recovery complete';$('order').textContent='Transport to veterinary care';$('score').textContent=links+' / 8 coordinated arrivals';mark=null}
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
 if(duel)split();else drawWorld()
}
let staff=[],crewArms=[],stridePhase=0,pace=0,dashEnd=-10
function joint(root,name,x,y,z,items){
 const j=new T.Group();j.name=name;j.position.set(x,y,z);root.add(j)
 for(const obj of items){j.add(obj);obj.position.sub(j.position)}
 return j
}
function fieldActivity(t){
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
// One depth-aware finishing pass (supports both full-screen and split-screen cleanly).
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
 vec2 shade=smoothstep(margin,margin+.07,w)*(1.-smoothstep(vec2(.17),vec2(.56),w));
 occ+=max(0.,shade.x+shade.y-.42);
 rot=mat2(-.7374,.6755,-.6755,-.7374)*rot;
 }
 color*=1.-.068*occ*(1.-smoothstep(14.,34.,depth));
 }
 // Subtle highlight bloom lift
 vec3 hi=max(vec3(0.),color-vec3(.92));
 vec3 blur=(max(vec3(0.),texture2D(source,uvp+pixel*vec2(3.,0.)).rgb-vec3(.92))+max(vec3(0.),texture2D(source,uvp-pixel*vec2(3.,0.)).rgb-vec3(.92))+max(vec3(0.),texture2D(source,uvp+pixel*vec2(0.,3.)).rgb-vec3(.92))+max(vec3(0.),texture2D(source,uvp-pixel*vec2(0.,3.)).rgb-vec3(.92)))*.25;
 color+=(hi*.18+blur*.22);
 // Crisp split-tone contrast + ACES filmic look
 float lum=dot(color,vec3(.2126,.7152,.0722));
 color=mix(vec3(lum),color,1.12);
 color*=mix(vec3(.93,.985,1.035),vec3(1.06,1.015,.96),smoothstep(.05,.55,lum));
 color=aces(max(color,vec3(0.))*1.04);
 // Subtle per-viewport edge vignette
 vec2 vuv=splitMode>.5?vec2(fract(uvp.x*2.),uvp.y):uvp;
 float vig=smoothstep(.92,.36,length((vuv-.5)*vec2(1.05,1.15)));
 color*=mix(.84,1.,vig);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`})
mesh(new T.PlaneGeometry(2,2),fx,0,0,0,postScene)
let viewportSize=new T.Vector2()
function drawWorld(){
 if(+$('quality').value<1){R.render(S,C);return}
 R.getDrawingBufferSize(viewportSize)
 if(targetFrame.width!==viewportSize.x||targetFrame.height!==viewportSize.y)targetFrame.setSize(viewportSize.x,viewportSize.y)
 fx.uniforms.source.value=targetFrame.texture;fx.uniforms.depthMap.value=targetFrame.depthTexture
 fx.uniforms.pixel.value.set(1/viewportSize.x,1/viewportSize.y)
 fx.uniforms.limits.value.set(C.near,C.far);fx.uniforms.radius.value=viewportSize.y*.115;fx.uniforms.splitMode.value=0
 R.setRenderTarget(targetFrame);R.render(S,C);R.setRenderTarget(null);R.render(postScene,postCam)
}
// Reusable VFX pools: glowing dart tracers, impact bursts, and dust/splash puffs.
const vfxPuffs=[],vfxTracers=[]
const puffGeo=new T.IcosahedronGeometry(.09,1)
for(let i=0;i<64;i++){
 let mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false})
 let m=mesh(puffGeo,mat);m.visible=false
 vfxPuffs.push({m,vel:new V(),life:0,max:1,grow:1,grav:0,drag:0})
}
let puffCursor=0
function spawnPuff(x,y,z,vx,vy,vz,col,scale=.5,max=.45,grow=2.2,grav=0,drag=2.5){
 let p=vfxPuffs[puffCursor++%vfxPuffs.length]
 p.m.visible=true;p.m.position.set(x,y,z);p.m.scale.setScalar(scale)
 p.m.material.color.setHex(col);p.m.material.opacity=.92
 p.vel.set(vx,vy,vz);p.life=max;p.max=max;p.grow=grow;p.grav=grav;p.drag=drag
}
function spawnBurst(pt,kind){
 const n=kind==='head'?16:kind==='body'?11:kind==='water'?12:7
 for(let i=0;i<n;i++){
  let a=Math.random()*pi*2,spd=(kind==='head'?2.6:1.7)+Math.random()*2.5
  let vy=(kind==='water'?2.8:kind==='head'?1.6:.8)+Math.random()*2.2
  let col=kind==='head'?(i%2?0xffd54a:0xff3b28):kind==='body'?(i%2?0xffa43b:0x66ffe0):kind==='water'?0xcff8ff:0xc9b48a
  spawnPuff(pt.x,pt.y,pt.z,Math.cos(a)*spd,vy,Math.sin(a)*spd,col,kind==='head'?.65:.45,kind==='head'?.5:.38,kind==='water'?1.8:2.6,kind==='water'?8:3.5,3)
 }
}
const dartGeo=new T.CylinderGeometry(.012,.012,1,6);dartGeo.rotateX(pi/2)
function spawnTracer(from,to,col=0x78ffe0){
 let mat=new T.MeshBasicMaterial({color:col,transparent:true,opacity:.95,depthWrite:false})
 let m=mesh(dartGeo,mat)
 let dir=to.clone().sub(from),len=dir.length();if(len<.05)len=.05
 m.position.copy(from).lerp(to,.5);m.lookAt(to)
 m.scale.set(1.2,1.2,Math.min(len,4.2))
 vfxTracers.push({m,from:from.clone(),to:to.clone(),dir:dir.normalize(),len,t:0,dur:Math.max(.08,Math.min(.22,len/120))})
}
function tickVfx(dt){
 for(let i=vfxTracers.length-1;i>=0;i--){
  let tr=vfxTracers[i];tr.t+=dt
  let f=tr.t/tr.dur
  if(f>=1){S.remove(tr.m);tr.m.material.dispose();vfxTracers.splice(i,1);continue}
  let head=Math.min(1,f*1.35),tail=Math.max(0,head-.38)
  let p0=tr.from.clone().lerp(tr.to,tail),p1=tr.from.clone().lerp(tr.to,head)
  tr.m.position.copy(p0).lerp(p1,.5);tr.m.lookAt(p1)
  tr.m.scale.set(1-f*.5,1-f*.5,Math.max(.25,p0.distanceTo(p1)))
  tr.m.material.opacity=(1-f)*1.05
 }
 for(let p of vfxPuffs){
  if(p.life<=0)continue
  p.life-=dt
  if(p.life<=0){p.m.visible=false;continue}
  let k=p.life/p.max
  p.vel.y-=p.grav*dt
  p.vel.multiplyScalar(Math.exp(-p.drag*dt))
  p.m.position.addScaledVector(p.vel,dt)
  p.m.scale.multiplyScalar(1+p.grow*dt)
  p.m.material.opacity=k*.86
 }
}
let concealed=false,coverTime=0,locksBroken=0,runPower=100,charging=false,exhausted=false,readyAt=0
function coverTick(under,dt){
 const before=concealed
 coverTime=under?Math.min(.6,coverTime+dt):0
 concealed=coverTime>=.59999
 if(concealed&&!before&&time<flightAt-20){
 locksBroken++;say('Signal lost · search for tracks');signalEnd=time+1.2
 }
}
function searchPrints(){
 let best=null
 for(let m of prints)if(time-m.userData.at<(weather===2?4:9)&&m.position.distanceTo(ranger)<19&&(!best||best.userData.at<m.userData.at))best=m
 if(!best){say('No recent tracks nearby');return}
 ping.copy(best.position);tagUntil=time+3;say('Print found · '+Math.ceil(time-best.userData.at)+'s old')
}
let duel=false,resolved='',finishAt=0,hp=100,shots=0,hits=0,headshots=0,reloadAt=0,scope=false,pan=.225,tilt=-.075,dragLook=false,scannerAt=0,flightAt=0,tagUntil=0,signal='',signalEnd=0
const rangerCam=new T.PerspectiveCamera(65,1,.04,240),ranger=new V(0,0,5),ping=new V(),castDart=new T.Raycaster(),weapon=new T.Group()
let officer,bootShadow
function say(s,d=1.6){signal=s;signalEnd=time+d}
let aimScale=1,frameAverage=17,lastTune=0,limit=1,ratio=1,unlockWanted=false
const locked=()=>document.pointerLockElement===$('view')
function capture(){
 if(!duel||paused||resolved||locked())return
 try{ $('view').requestPointerLock()?.catch(()=>{}) }catch{}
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
function placeSight(e){
 const a=$('aim'),free=e&&e.clientX>=innerWidth/2
 a.style.left=free?e.clientX+'px':'75%'
 a.style.top=free?e.clientY+'px':'50%'
}
document.addEventListener('pointerlockchange',()=>{
 placeSight()
 if(!duel)return
 dragLook=false
 $('aimHelp').textContent=locked()?'Mouse aim · Right scope · Left fire · Hold H for precision':'Click target · Right-drag turn · Wheel zoom · M lock'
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
 placard(base,side>0?'FIELD VET':'RADIO POST',0,2.22,-.72,1.96,.34,side>0?'#80402c':'#194139','#fff3cb',pi)
}
for(let [x,z,label] of [[-11,7,'WATER HOLE'],[12,-12,'EAST TRAIL'],[-18,-12,'BAMBOO GROVE']]){
 if(blocked(x,z,1.2))continue
 solid(x,z,.87,.125)
 for(let k of [-1,1])beam(S,0x654934,[x+k*.65,0,z],[x+k*.65,1.42,z],.066)
 rounded(S,0x493822,x,1.19,z,1.77,.42,.094)
 for(let k of [-1,1])placard(S,label,x,1.19,z+k*.05,1.7,.36,'#304636','#f5dfae',k<0?pi:0)
 shadow(x,z,2.4,1)
}
function precision(active){
 fineAim=active
 $('aim').classList.toggle('precise',active)
}
window.addEventListener('keydown',e=>{if(duel&&!paused&&e.code==='KeyH')precision(true)})
window.addEventListener('keyup',e=>{if(e.code==='KeyH')precision(false)})
let scopeGain=1
$('zoomGain').oninput=e=>{scopeGain=+e.target.value;$('zoomValue').textContent=scopeGain.toFixed(1)+'×'}
let bloom=0,recoilPitch=0,recoilYaw=0,weaponKick=0,weaponRoll=0,aimTarget='none',muzzleTime=0,reloadWasActive=false
let rangerVel=new V(),rangerVy=0,rangerAir=false,rangerCrouch=0,landDip=0,tigerShake=0,tigerSlowUntil=-10,tigerFlashUntil=-10,tigerJumpBuf=-10,tigerTurnLean=0,tigerLandDip=0,wasTigerAir=false,tigerFov=58,puffClock=0
let boltHandle,vialMat,muzzleTip,muzzleFlash,muzzleLight,bobPhase=0,prevTigerPos=new V()
function getSpread(){
 const spd=Math.hypot(rangerVel.x,rangerVel.z)
 let base=rangerAir?.064:charging?.048:spd>.35?(keys.KeyB?(scope?.0022:.007):(scope?.0085:.022)):(scope?.0006:keys.KeyB?.0012:.0038)
 if(fineAim)base*=.52
 if(keys.KeyB&&!rangerAir)base*=.62
 return base+bloom
}
function getStanceLabel(){
 if(rangerAir)return ['AIRBORNE','loose']
 if(charging)return ['SPRINT','loose']
 const spd=Math.hypot(rangerVel.x,rangerVel.z)
 if(keys.KeyB&&spd<.35)return [scope?'CROUCH · LASER':'CROUCH · STEADY','tight']
 if(spd<.35)return [scope?'SCOPED · LASER':fineAim?'HOLD · STEADY':'STEADY','tight']
 if(keys.KeyB)return ['STEALTH WALK','']
 return [scope?'STRAFE ADS':'MOVING','loose']
}
function buildRifle(){
 const gunMat=new T.MeshStandardMaterial({color:0x2b3634,metalness:.74,roughness:.30})
 const tanMat=new T.MeshStandardMaterial({color:0x786847,metalness:.14,roughness:.62})
 const steelMat=new T.MeshStandardMaterial({color:0xa3b0ad,metalness:.88,roughness:.22})
 const rubberMat=new T.MeshStandardMaterial({color:0x171c1b,metalness:.06,roughness:.85})
 const opticGlass=new T.MeshStandardMaterial({color:0x2ee6b8,emissive:0x18a382,emissiveIntensity:.75,metalness:.2,roughness:.08,transparent:true,opacity:.86})
 vialMat=new T.MeshStandardMaterial({color:0x5cffdd,emissive:0x22d9b4,emissiveIntensity:.85,roughness:.16,metalness:.12})
 // Upper/lower machined receiver
 rounded(weapon,gunMat,0,0,-.02,.082,.092,.36,.014)
 rounded(weapon,tanMat,0,-.028,.16,.076,.086,.26,.016) // buttstock / chassis
 rounded(weapon,rubberMat,0,-.03,.30,.078,.098,.032,.01) // recoil pad
 rounded(weapon,tanMat,0,.024,.18,.056,.038,.14,.012) // cheek rest
 // Pistol grip & angled foregrip
 rounded(weapon,rubberMat,0,-.092,.095,.046,.11,.056,.01).rotation.x=.32
 rounded(weapon,rubberMat,0,-.075,-.23,.038,.09,.044,.01).rotation.x=-.22
 // Vented handguard shroud
 rounded(weapon,tanMat,0,-.006,-.29,.068,.066,.27,.012)
 for(let i=0;i<4;i++)rounded(weapon,gunMat,0,.008,-.20-i*.055,.074,.018,.026,.004)
 // Top Picatinny rail + notches
 rounded(weapon,gunMat,0,.049,-.11,.034,.016,.44,.004)
 for(let i=0;i<10;i++)rounded(weapon,steelMat,0,.059,.08-i*.042,.038,.006,.018,.002)
 // Heavy fluted barrel & orange rescue muzzle suppressor
 beam(weapon,steelMat,[0,.002,-.39],[0,.002,-.74],.019,.017)
 beam(weapon,gunMat,[0,.002,-.56],[0,.002,-.72],.028,.026)
 beam(weapon,0xff9a2e,[0,.002,-.66],[0,.002,-.70],.031,.031)
 beam(weapon,steelMat,[0,.002,-.72],[0,.002,-.755],.024,.021)
 // Side-mounted tranquilizer pressure vial
 beam(weapon,vialMat,[-.049,-.002,-.15],[-.049,-.002,-.31],.016,.016)
 for(let z of [-.15,-.31])beam(weapon,steelMat,[-.049,-.002,z+.012],[-.049,-.002,z-.012],.019,.019)
 // Tactical ACOG / holographic marksman scope
 rounded(weapon,gunMat,0,.091,-.03,.058,.058,.23,.014)
 beam(weapon,gunMat,[0,.091,-.11],[0,.091,-.17],.036,.033)
 beam(weapon,rubberMat,[0,.091,.065],[0,.091,.105],.031,.033)
 shape(weapon,cylinder,opticGlass,0,.091,.095,.024,.006,.024).rotation.x=pi/2
 rounded(weapon,steelMat,0,.124,-.03,.026,.018,.026,.006) // elevation turret
 rounded(weapon,steelMat,.034,.091,-.03,.018,.024,.024,.006) // windage turret
 // Animated bolt handle
 boltHandle=new T.Group();weapon.add(boltHandle);boltHandle.position.set(.046,.012,.04)
 beam(boltHandle,steelMat,[0,0,0],[.038,-.008,0],.008,.006)
 shape(boltHandle,sphere,rubberMat,.042,-.01,0,.014,.014,.014)
 // Muzzle flash cone + light
 muzzleTip=new T.Object3D();muzzleTip.position.set(0,.002,-.77);weapon.add(muzzleTip)
 muzzleFlash=mesh(new T.ConeGeometry(.095,.28,8),new T.MeshBasicMaterial({color:0xa8fff0,transparent:true,opacity:0,depthWrite:false}),0,.002,-.89,weapon)
 muzzleFlash.rotation.x=-pi/2;muzzleFlash.visible=false
 muzzleLight=new T.PointLight(0x88ffe8,0,6,2);muzzleLight.position.set(0,.02,-.84);weapon.add(muzzleLight)
 weapon.rotation.set(.04,.08,0);weapon.position.set(.18,-.18,-.38)
}
const headProbe=new V(),bodyProbe=new V(),camDir=new V(),toTarget=new V()
function checkAimLock(){
 if(!duel||!headBone||!body||resolved||paused){aimTarget='none';return}
 headBone.getWorldPosition(headProbe)
 // Offset slightly forward along head direction toward snout center
 headProbe.y+=.04
 bodyProbe.set(pos.x,.72,pos.z)
 rangerCam.getWorldDirection(camDir)
 const checkSphere=(center,r)=>{
  toTarget.copy(center).sub(rangerCam.position)
  const dist=toTarget.length();if(dist>34||dist<.5)return false
  const proj=toTarget.dot(camDir);if(proj<=0)return false
  return toTarget.lengthSq()-proj*proj<=r*r
 }
 if(checkSphere(headProbe,.36))aimTarget='head'
 else if(checkSphere(bodyProbe,.68))aimTarget='body'
 else aimTarget='none'
 const el=$('aim')
 el.classList.toggle('on-head',aimTarget==='head')
 el.classList.toggle('on-target',aimTarget==='body')
}
function mouseAim(e){
 const sticky=aimTarget==='head'?.68:aimTarget==='body'?.80:1
 const sensitivity=.00215*aimScale*(scope?scopeGain:1)*(fineAim?.38:1)*sticky*Math.tan(rangerCam.fov*pi/360)/Math.tan(65*pi/360)
 pan-=e.movementX*sensitivity
 tilt=T.MathUtils.clamp(tilt-e.movementY*sensitivity,-1.1,1.1)
}
document.addEventListener('mousemove',e=>{
 if(duel&&!paused&&!resolved&&locked())mouseAim(e)
})
let sampleTime=0,frames=0,shadowStamp=-5
function adaptive(dt){
 frames++;sampleTime+=dt
 if(sampleTime>=.8){
 hudText('fps',Math.round(frames/sampleTime)+' FPS')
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
 duel=true;capture();explore=true;solo=true;start(false);time=0
 $('hud').hidden=true;$('versus').hidden=false
 document.body.classList.add('match');climate()
 officer=staff[0].parent.clone();officer.position.copy(ranger);S.add(officer);bootShadow=shadow(0,5,1.1,1.1)
 rounded(officer,0x23302d,0,1.27,.45,.14,.14,.55)
 beam(officer,0x353832,[0,1.29,.55],[0,1.29,1.04],.042)
 beam(officer,0xff9c38,[0,1.29,.95],[0,1.29,1.01],.047)
 S.add(rangerCam);rangerCam.add(weapon)
 buildRifle()
 $('pause').querySelector('h2').textContent='Survive or rescue'
 $('pause').querySelectorAll('p').forEach((p,i)=>p.textContent=$('instructions').children[i].textContent)
 limit=+$('quality').value;ratio=Math.min(limit,1,Math.max(.62,Math.sqrt(2100000/(innerWidth*innerHeight))))
 R.setPixelRatio(ratio)
}
function tool(k){
 if(resolved)return
 if(k==='KeyO'){scope=!scope;return}
 if(k==='KeyU'&&time>=flightAt){
 flightAt=time+26
 if(!concealed){tagUntil=time+6;ping.copy(pos);say('Drone tracking · 6s')}
 else say('Canopy blocks signal')
 cue(620)
 }
 if(k==='KeyY'&&time>=scannerAt){
 scannerAt=time+10
 if(concealed)searchPrints();else if(ranger.distanceTo(pos)<19){ping.copy(pos);tagUntil=Math.max(tagUntil,time+3);say('Tracks found · last position')}
 else say('No tracks within 19 m')
 }
 if(k==='Enter'||k==='NumpadEnter')shoot()
}
function showDamagePop(text,isHead){
 const el=$('dmgPop');if(!el)return
 el.textContent=text;el.classList.toggle('head',isHead)
 el.animate([{opacity:1,transform:'translate(-50%,-50%) scale('+(isHead?1.35:1.12)+')'},{opacity:1,transform:'translate(-50%,-135%) scale(1)'},{opacity:0,transform:'translate(-50%,-220%) scale(.92)'}],{duration:isHead?820:620,easing:'cubic-bezier(.16,1,.3,1)'})
}
function shoot(e){
 if(e&&!locked()&&!dragLook&&e.clientX<innerWidth/2)return
 if(!duel||idx<0||paused||resolved||done||time<reloadAt||time>=180)return
 // Free Fire responsive firing: clicking while sprinting snaps out of sprint instead of ignoring input!
 const wasCharging=charging
 if(charging){charging=false;keys.KeyN=0;readyAt=time+.12}
 const spreadRad=getSpread()+(wasCharging?.018:0)
 reloadAt=time+2.4;shots++;reloadWasActive=true
 weaponKick=1;muzzleTime=.075
 bloom=Math.min(.085,bloom+.028)
 // Punchy vertical recoil + subtle horizontal drift (reduced when crouched/scoped)
 const recScale=(keys.KeyB?.62:1)*(scope?.72:1)*(fineAim?.75:1)
 recoilPitch+=.028*recScale
 recoilYaw+=(Math.random()-.5)*.012*recScale
 sfxShot(false)
 rangerCam.rotation.set(tilt+recoilPitch,pan+pi+recoilYaw,0,"YXZ");rangerCam.updateMatrixWorld();tiger.updateMatrixWorld(true)
 let point=e&&!locked()&&!dragLook?{x:e.clientX*4/innerWidth-3,y:1-2*e.clientY/innerHeight}:{x:0,y:0}
 // Apply Free Fire movement inaccuracy bloom (near 0 when standing still / scoped!)
 if(spreadRad>.0012){
  const ang=Math.random()*pi*2,mag=Math.sqrt(Math.random())*spreadRad
  const ndcScale=1/Math.tan(rangerCam.fov*pi/360)
  point={x:point.x+Math.cos(ang)*mag*ndcScale/rangerCam.aspect,y:point.y+Math.sin(ang)*mag*ndcScale}
 }
 castDart.setFromCamera(point,rangerCam);castDart.far=34
 const muzzleWorld=new V()
 if(muzzleTip&&!scope)muzzleTip.getWorldPosition(muzzleWorld)
 else muzzleWorld.copy(rangerCam.position).add(new V(0,-.08,0))
 // Refresh bounds for the current skeletal pose before triangle testing.
 for(const m of feet){if(!m.boundingSphere)m.computeBoundingSphere()
 if(!m.userData.wide){m.boundingSphere.radius*=3;m.userData.wide=true}}
 let hit=castDart.intersectObjects(feet,false)[0]
 if(!hit){
  // Check if shot hits ground or obstacle for tracer + impact puff
  const endPt=new V();let blockedPt=null,hitWater=false
  for(let t=.25;t<34;t+=.25){
   castDart.ray.at(t,endPt)
   if(endPt.y<=0){endPt.y=.02;hitWater=Math.hypot(endPt.x+14,(endPt.z+10)*1.04)<5;blockedPt=endPt.clone();break}
   if(blocked(endPt.x,endPt.z,.035)){blockedPt=endPt.clone();break}
  }
  const dest=blockedPt||castDart.ray.at(32,new V())
  spawnTracer(muzzleWorld,dest,0x78ffe0)
  if(blockedPt)spawnBurst(blockedPt,hitWater?'water':'dirt')
  say(spreadRad>.018?'Moving shot · wide spread':'Miss · reloading')
  return
 }
 let p=new V()
 for(let t=.04;t<hit.distance;t+=.055){
  castDart.ray.at(t,p)
  if(p.y<0||blocked(p.x,p.z,.035)){
   spawnTracer(muzzleWorld,p,0x78ffe0);spawnBurst(p,'dirt')
   say('Blocked by cover');return
  }
 }
 // Headshot detection using Bip01_Head world position (rewarding Free Fire drag-headshots!)
 let isHead=false
 if(headBone){
  headBone.getWorldPosition(headProbe);headProbe.y+=.03
  if(hit.point.distanceTo(headProbe)<.40)isHead=true
 }
 const dmg=isHead?55:34
 hits++;if(isHead)headshots++
 spawnTracer(muzzleWorld,hit.point,isHead?0xff5436:0xffc15e)
 spawnBurst(hit.point,isHead?'head':'body')
 sfxHit(isHead)
 const ch=$('confirmHit');ch.classList.toggle('head',isHead)
 ch.animate([{opacity:1,transform:'scale('+(isHead?1.7:1.4)+')'},{opacity:0,transform:'scale(.88)'}],isHead?460:370)
 showDamagePop(isHead?'-'+dmg+' HEADSHOT!':'-'+dmg,isHead)
 hp=Math.max(0,hp-dmg)
 tigerShake=Math.max(tigerShake,isHead?1.1:.68)
 tigerSlowUntil=time+(isHead?1.1:.65)
 tigerFlashUntil=time+(isHead?.52:.32)
 say((isHead?'HEADSHOT · ':'Direct hit · ')+hp+' HP')
 const fl=$('tigerFlash');if(fl)fl.animate([{opacity:isHead?.95:.65},{opacity:0}],isHead?540:360)
 if(!hp)finishMatch('Commander')
}
function finishMatch(w){
 if(resolved)return
 release();resolved=w;finishAt=time;keys={};dragLook=false;scope=false
 $('versus').hidden=true;$('outcome').hidden=false
 $('outcome').textContent=w==='Tiger'?'Tiger wins  /  03:00 survived':'Commander wins  /  T37 sedated'
}
function hudText(id,s){let e=$(id);if(e.textContent!==s)e.textContent=s}
function updateRanger(dt){
 if(time>=180){finishMatch('Tiger');return}
 let turn=(keys.ArrowLeft||0)-(keys.ArrowRight||0),up=(keys.KeyI||0)-(keys.KeyK||0)
 let steering=Math.min(dt,.1)*(fineAim?.38:1)
 pan+=turn*steering*(scope?.65:2.35);tilt=T.MathUtils.clamp(tilt+up*steering*(scope?.3:.88),-1.1,1.1)
 let forward=(keys.ArrowUp||0)-(keys.ArrowDown||0),side=(keys.KeyJ||0)-(keys.KeyL||0)
 const wantCrouch=!!keys.KeyB&&!rangerAir
 charging=!!(keys.KeyN&&forward>0&&!wantCrouch&&!scope&&!exhausted&&runPower>0&&!rangerAir)
 if(charging)readyAt=time+.12
 // Free Fire-style commander jump (. or / key)
 if((keys.Period||keys.Slash)&&!rangerAir){rangerVy=5.3;rangerAir=true;keys.Period=keys.Slash=0}
 // Crisp acceleration/deceleration + air control + rain grip factor
 const wishLen=Math.hypot(forward,side),fx=wishLen?forward/wishLen:0,sx=wishLen?side/wishLen:0
 const maxSpd=charging?6.6:wantCrouch?2.05:scope?2.2:4.65
 const wishVx=(fx*Math.sin(pan)-sx*Math.cos(pan))*maxSpd
 const wishVz=(fx*Math.cos(pan)+sx*Math.sin(pan))*maxSpd
 const grip=(1-.22*wetness.value)
 const accel=rangerAir?9:wishLen>0?28*grip:22*grip
 const blend=1-Math.exp(-accel*dt)
 rangerVel.x+=(wishVx-rangerVel.x)*blend;rangerVel.z+=(wishVz-rangerVel.z)*blend
 function legal(x,z){for(let k=-.85;k<1.6;k+=.48)if(Math.hypot(pos.x+k*Math.sin(heading)-x,pos.z+k*Math.cos(heading)-z)<.85)return false;return Math.abs(x)<33&&Math.abs(z)<33&&!blocked(x,z,.36)&&Math.hypot(x+14,(z+10)*1.04)>3.8&&Math.hypot(pos.x-x,pos.z-z)>1.25}
 const n=Math.max(1,Math.ceil(dt*60)),sd=dt/n
 for(let i=0;i<n;i++){
  let nx=ranger.x+rangerVel.x*sd,nz=ranger.z+rangerVel.z*sd
  if(legal(nx,ranger.z))ranger.x=nx;else rangerVel.x=0
  if(legal(ranger.x,nz))ranger.z=nz;else rangerVel.z=0
 }
 // Vertical jump physics + landing dip
 if(rangerAir){
  ranger.y+=rangerVy*dt;rangerVy-=15.5*dt
  if(ranger.y<=0){ranger.y=0;rangerVy=0;rangerAir=false;landDip=.14;spawnPuff(ranger.x,.08,ranger.z,0,.4,0,0xbba883,.55,.32,2.8,0,2)}
 }
 landDip*=Math.exp(-12*dt)
 rangerCrouch=T.MathUtils.damp(rangerCrouch,wantCrouch?1:0,14,dt)
 const moveSpd=Math.hypot(rangerVel.x,rangerVel.z)
 const stride=Math.hypot(ranger.x-officer.position.x,ranger.z-officer.position.z)
 runPower=T.MathUtils.clamp(runPower+dt*(charging?(moveSpd>.4?-24:0):14),0,100)
 if(runPower<=0)exhausted=true
 if(runPower>=28)exhausted=false
 pace=T.MathUtils.damp(pace,Math.min(1,moveSpd/4.5),14,dt)
 stridePhase+=Math.min(.48,stride)*3.7*(forward<0?-1:1)
 bobPhase+=dt*(moveSpd>0.3?Math.min(12,moveSpd*2.15):1.5)
 officer.position.set(ranger.x,ranger.y-.046*pace*Math.sin(stridePhase)**2-.24*rangerCrouch,ranger.z)
 for(let k of [-1,1]){
  let phase=stridePhase+(k>0?pi:0)
  officer.getObjectByName('hip'+k).rotation.x=-.47*pace*Math.sin(phase)
  officer.getObjectByName('shin'+k).rotation.x=.62*pace*Math.max(0,Math.cos(phase))
  officer.getObjectByName('sleeve'+k).rotation.set(-tilt*.62+.054*pace*k*Math.sin(phase),0,0)
 }
 officer.rotation.y=pan;bootShadow.position.set(ranger.x,.025,ranger.z)
 // Decay recoil, bloom, muzzle flash, weapon kick
 recoilPitch*=Math.exp(-10*dt);recoilYaw*=Math.exp(-11*dt)
 bloom=Math.max(0,bloom-dt*.065)
 weaponKick*=Math.exp(-13*dt)
 muzzleTime=Math.max(0,muzzleTime-dt)
 if(muzzleFlash){muzzleFlash.visible=muzzleTime>0;muzzleFlash.material.opacity=muzzleTime/.075*.9;muzzleFlash.rotation.z+=dt*40}
 if(muzzleLight)muzzleLight.intensity=muzzleTime>0?6.5*(muzzleTime/.075):0
 // Reload complete cue + glowing vial + bolt cycle animation
 const loading=reloadAt>time
 if(reloadWasActive&&!loading){reloadWasActive=false;sfxReady()}
 if(vialMat){vialMat.emissiveIntensity=loading?.15+.38*(1-(reloadAt-time)/2.4):.85;vialMat.color.setHex(loading?0xffa842:0x5cffdd)}
 if(boltHandle){const rprog=loading?Math.max(0,Math.min(1,(reloadAt-time)/2.4)):0;boltHandle.position.z=.04+.065*Math.sin(rprog*pi)}
 // Dynamic camera: crouch eye height, bob, strafe roll, recoil kick, breathing sway
 const bobY=moveSpd>.35&&!rangerAir?Math.sin(bobPhase*2)*.024*Math.min(1,moveSpd/4.5):Math.sin(bobPhase)*.004
 const bobX=moveSpd>.35&&!rangerAir?Math.cos(bobPhase)*.014*Math.min(1,moveSpd/4.5):0
 const sway=(scope&&!fineAim)?Math.sin(time*1.35)*.0022*(wantCrouch?.35:1):0
 weaponRoll=T.MathUtils.damp(weaponRoll,-sx*.045*(moveSpd>0.2?1:0),10,dt)
 rangerCam.position.set(ranger.x+Math.cos(pan)*bobX,ranger.y+1.59-.46*rangerCrouch+bobY-landDip,ranger.z-Math.sin(pan)*bobX)
 rangerCam.rotation.set(tilt+recoilPitch+sway,pan+pi+recoilYaw,weaponRoll*.55,'YXZ')
 const targetFov=scope?26:charging?74:66
 rangerCam.fov=T.MathUtils.damp(rangerCam.fov,targetFov,18,dt)
 weapon.visible=!scope
 const adsX=scope?0:.18,adsY=scope?-.11:-.18
 weapon.position.set(adsX+bobX*.7,adsY+bobY*.65-landDip*.35,-.38+.11*weaponKick)
 weapon.rotation.set(T.MathUtils.damp(weapon.rotation.x,(charging?-.46:.04)+weaponKick*.24,14,dt),.08-sx*.04,weaponRoll)
 // Check target lock (red = body, gold = head) and update dynamic 4-prong crosshair spread!
 checkAimLock()
 const spreadPx=Math.max(4,Math.min(34,Math.round(getSpread()*560)))
 $('aim').style.setProperty('--spread',spreadPx+'px')
 let flying=time<flightAt-20&&!concealed
 drone.visible=flying
 if(flying){tagUntil=flightAt-20;ping.copy(pos);drone.position.set(pos.x+2*Math.sin(time),4.2,pos.z+2*Math.cos(time))}
 const cd=t=>t>time?Math.ceil(t-time)+'s':'ready'
 let left=Math.ceil(180-time);$('remain').style.background=left<=10?'#a83520':left<=30?'#80521c':'#0c221ee6'
 hudText('remain',Math.floor(left/60)+':'+String(left%60).padStart(2,'0'))
 hudText('vitals',hp+' HP   /   '+Math.floor(energy)+'% stamina')
 $('life').style.width=hp+'%';$('dashMeter').style.width=(100*Math.min(1,energy/24,Math.max(0,(time-dashEnd)/3)))+'%';hudText('evade',concealed?'Concealed · stay low':coverTime>0?'Taking cover…':flying?'Drone overhead · crouch near trees':jam?'Blocked · reverse and turn':time<tigerSlowUntil?'Sedative slowing!':winded?'Recovering':resting?'Resting':time<dashEnd?'Dashing':time<dashEnd+3?'Dash '+Math.ceil(dashEnd+3-time)+'s':energy<24||winded?'Dash · recover stamina':Math.hypot(pos.x+14,(pos.z+10)*1.04)<5?'Swimming · reach shore to dash':'Stay awake until 0:00')
 hudText('gear','U  Drone '+cd(flightAt)+'     ·     Y  Tracker '+cd(scannerAt))
 const [stText,stCls]=getStanceLabel()
 hudText('runStatus',(charging?'Sprinting · ':wantCrouch?'Crouching · ':exhausted?'Recovering · ':'N sprint · ')+Math.floor(runPower)+'%  ['+stText+']')
 hudText('ammo',(scope?'Scope  •  ':'')+(loading?'Reload '+(reloadAt-time).toFixed(1)+'s':'Dart ready  ·  34 m'))
 hudText('hitmsg',time<signalEnd?signal:'')
 $('lens').hidden=!scope
 $('round').hidden=!loading
 if(loading)$('round').style.setProperty('--ready',150*(2.4-reloadAt+time)+'deg')
 $('aim').classList.toggle('loading',loading)
 let delta=wrap(Math.atan2(ping.x-ranger.x,ping.z-ranger.z)-pan)
 hudText('bearing',time<tagUntil?(flying?'LIVE · ':'LAST SEEN · ')+(Math.abs(delta)<.09?'Ahead':(delta>0?'◀ Left ':'Right ▶ ')+Math.round(Math.abs(delta)*180/pi)+'°')+'   /   '+Math.round(ping.distanceTo(ranger))+' m':'')
 // Low-HP tiger pulse + speed lines when dashing/sprinting
 const lp=$('lowHpPulse');if(lp)lp.style.opacity=hp<=35?String(.28+.24*Math.sin(time*7)):0
 const sl=$('speedLines');if(sl)sl.style.opacity=(time<dashEnd||Math.abs(speed)>6.8)?'.75':'0'
}
function split(){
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
  for(let o of bushes)o.geometry=cam.position.distanceTo(o.boundingSphere.center)>(cam===rangerCam&&scope?48:29)?lowShrub:shrub
  for(let patch of meadow){
   let d=cam.position.distanceTo(patch.boundingSphere.center)*(cam===rangerCam&&scope?.65:1)
   patch.geometry=d>35?sparse:d>20?medium:grass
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
 officer.visible=true;bootShadow.visible=true;weapon.visible=false
 render(C,0,half,wantShadow)
 officer.visible=false;bootShadow.visible=false;tiger.visible=true;weapon.visible=!scope
 render(rangerCam,half,pw-half,false)
 R.autoClear=true;R.setScissorTest(false);R.shadowMap.autoUpdate=true
 if(usePost){
  splitTarget.scissorTest=false;splitTarget.viewport.set(0,0,pw,ph);splitTarget.scissor.set(0,0,pw,ph)
  fx.uniforms.source.value=splitTarget.texture;fx.uniforms.depthMap.value=splitTarget.depthTexture
  fx.uniforms.pixel.value.set(1/pw,1/ph);fx.uniforms.limits.value.set(C.near,C.far)
  fx.uniforms.radius.value=ph*.105;fx.uniforms.splitMode.value=1
  R.setRenderTarget(null);R.setViewport(0,0,lw,lh);R.render(postScene,postCam)
 }else R.setViewport(0,0,lw,lh)
}
function finale(dt){
 const t=time-finishAt,caught=resolved==='Commander'
 C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()
 officer.visible=bootShadow.visible=weapon.visible=drone.visible=false;tiger.visible=true
 if(caught&&t<3){
 for(let [name,a] of Object.entries(motions)){a.weight=T.MathUtils.damp(a.weight,+(name==='Idle_Lie Prone'),5,dt);a.timeScale=1}
 mix.update(dt);ground();C.position.copy(pos).add(new V(3,1.4,2));C.lookAt(pos.x,.57,pos.z);clipCamera()
 }else if(caught){
 tiger.visible=false;truck.visible=true;rail.visible=false;truck.position.set(0,0,14+(t-3)*2.55)
 wheels.forEach(w=>w.rotation.x=t*5.4);C.position.set(1.95,1.42,32);C.lookAt(0,1.44,truck.position.z)
 sun.target.position.set(0,0,23);sun.position.set(-19,23,36)
 $('outcome').textContent='Returning to Vandalur rehabilitation centre'
 }
 R.render(S,C)
 if(t>(caught?9:2)){
 done=true;ambience?.stop();$('outcome').hidden=true;$('end').hidden=false
 $('end').querySelector('small').textContent='VANDALUR    /    MATCH REPORT'
 $('end').querySelector('h1').textContent=resolved+' wins'
 $('end').querySelector('p').textContent=caught?'T37 fainted and was returned to the Vandalur rehabilitation centre for care.':'T37 stayed awake for three minutes and escaped the search.'
 $('result').textContent=hp+' HP left  ·  '+hits+' hit'+(hits===1?'':'s')+(headshots?' ('+headshots+' headshot'+(headshots===1?'':'s')+')':'')+' from '+shots+' shots · '+(shots?Math.round(hits*100/shots):0)+'% accuracy · '+locksBroken+' drone locks broken'
 }
}

$('start').onclick=launchMatch
const oldDown=$('view').onpointerdown,oldMove=$('view').onpointermove
$('view').oncontextmenu=e=>{if(duel)e.preventDefault()}
$('view').onpointerdown=e=>{
 if(!duel)return oldDown(e)
 if(paused||resolved)return
 if(e.button===1){e.preventDefault();tool('KeyU');return}
 if(locked()){if(e.button===2)scope=!scope;else if(e.button===0)shoot();return}
 if(e.button===0){placeSight(e);shoot(e)}
 if(e.button===2){if(e.clientX<innerWidth/2)return;dragLook=true;placeSight();try{$('view').setPointerCapture(e.pointerId)}catch{}}
}
$('view').onpointermove=e=>{
 if(!duel)return oldMove(e)
 if(!locked()&&!paused&&!resolved){if(dragLook)mouseAim(e);else placeSight(e)}}
// A second mouse button does not emit pointerdown while dragging.
$('view').addEventListener('mousedown',e=>{if(duel&&e.button===0&&(e.buttons&2)&&(locked()||dragLook))shoot()})
window.addEventListener('mouseup',e=>{if(e.button===2)dragLook=false})
window.addEventListener('pointerup',e=>{if(e.button===2)dragLook=false})
window.addEventListener('blur',()=>dragLook=false)
init().catch(e=>{$('start').textContent='Load error · '+e.message;console.error(e)})






