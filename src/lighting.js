// Apply calibrated light ratios only while drawing. Restoring the exact inputs
// prevents drift between frames and preserves the weather and day cycle.
export function gradeFrame(scene,sun,sky,fill,draw){
 const key=sun.intensity,ambient=sky.intensity,bounce=fill.intensity
 const a=sun.color,b=sky.color,g=sky.groundColor
 const red=a.r,blue=a.b,skyRed=b.r,skyBlue=b.b,earthRed=g.r,earthGreen=g.g
 if(scene!=='park'){
  sun.intensity*=1.19
  a.b*=1.18
 }
 sky.intensity*=1.18
 fill.intensity*=1.28
 a.r*=.92
 b.r*=.90
 b.b*=1.14
 if(scene!=='portrait'){
  g.r*=.82
  g.g*=1.12
 }
 try{return draw()}finally{
  sun.intensity=key
  sky.intensity=ambient
  fill.intensity=bounce
  a.r=red
  a.b=blue
  b.r=skyRed
  b.b=skyBlue
  g.r=earthRed
  g.g=earthGreen
 }
}
