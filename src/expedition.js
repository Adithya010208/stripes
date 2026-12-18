// Metres along the forest path. Keep the lead on the same corridor through bends.
const nodes=[[-22,-15],[-15,5],[0,16],[0,28]]
const legs=nodes.slice(1).map(([x,z],i)=>{
 const [a,b]=nodes[i],length=Math.hypot(x-a,z-b)
 return {a,b,length,u:(x-a)/length,v:(z-b)/length}
})
export const roadbook=legs.reduce((sum,l)=>sum+l.length,0)
export function routePoint(d){
 for(const {a,b,u,v,length} of legs){
  if(d<=length)return {x:a+u*d,z:b+v*d}
  d-=length
 }
 return {x:0,z:28}
}
export function trailProgress(p){
 let along=0,start=0,best=Infinity
 for(const {a,b,u,v,length} of legs){
  const x=p.x-a,z=p.z-b,t=Math.max(0,Math.min(length,x*u+z*v))
  const error=(x-u*t)**2+(z-v*t)**2
  if(error<best){along=start+t;best=error}
  start+=length
 }
 return along
}
export const fieldStations=[
 {name:'Grove',...routePoint(18)},
 {name:'Bend',...routePoint(29)},
 {name:'Trail',x:0,z:20},
 {name:'Gate',x:0,z:26.8}
]
