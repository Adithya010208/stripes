export function createNoiseField(trafficAt){
 const noise=[]
function emit(p,r,power){noise.push({x:p.x,z:p.z,r,power})}
function noiseAt(x,z){
 let sum=trafficAt(x)
 for(const n of noise){
  const d2=(x-n.x)**2+(z-n.z)**2
  if(d2<n.r*n.r)sum+=n.power*(1-Math.sqrt(d2)/n.r)
 }
 return sum
}
 return {noise,emit,noiseAt}
}
