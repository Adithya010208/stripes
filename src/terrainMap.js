﻿// Static terrain is drawn once. All map layers use four units per metre.
export function terrainMap(trees,points,patrol){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=900
 const c=canvas.getContext('2d')
 c.setTransform(2.25,0,0,2.25,58.5,211.5)
 c.fillStyle='#0b201e';c.fillRect(-26,-94,400,400)
 c.fillStyle='#234636';c.fillRect(18,-70,312,352)
 c.save();c.beginPath();c.rect(18,-70,312,352);c.clip()
 for(const [x,z,w] of trees){
  c.fillStyle='#132f27aa'
  c.beginPath();c.arc(150+x*4,150+z*4,w*2.6,0,Math.PI*2);c.fill()
  c.fillStyle='#52754a74'
  c.beginPath();c.arc(149+x*4,148+z*4,w*2,0,Math.PI*2);c.fill()
 }
 for(let n=-60;n<50;n+=10){
  c.fillStyle='#d3f6cb17';c.fillRect(150+n*4,-70,.6,352);c.fillRect(18,150+n*4,312,.6)
 }
 function path(nodes,width,color){
  c.beginPath();c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.lineWidth=width
  for(const [x,z] of nodes)c.lineTo(150+x*4,150+z*4)
  c.stroke()
 }
 const loop=[[0,-22],...patrol,[0,-45],[-22,-45],[-22,-15]]
 for(const trail of [loop,[[0,30],...points]]){
  path(trail,8,'#10281e')
  path(trail,5,'#9f946b')
  path(trail,2,'#d4be8f')
 }
 c.fillStyle='#327785';c.strokeStyle='#94d0bf';c.lineWidth=1.4
 c.beginPath();c.ellipse(94,110,18,16,-.3,0,Math.PI*2);c.fill();c.stroke()
 c.fillStyle='#335e4c';c.fillRect(72,244,156,40)
 c.strokeStyle='#9ad9b0';c.strokeRect(72,244,156,40)
 for(const x of [95,205]){c.fillStyle='#15322a';c.fillRect(x-13,251,26,14)}
 c.restore()
 c.strokeStyle='#789887';c.lineWidth=1;c.strokeRect(18,-70,312,352)
 c.fillStyle='#fc957d';c.fillRect(21,-70,2,352)
 function label(x,y,name,color='#dfebcf'){
  c.font='bold 10px Segoe UI';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#102b23'
  c.strokeText(name,x,y);c.fillStyle=color;c.fillText(name,x,y)
 }
 label(245,-26,'NORTH WOODS')
 label(98,113,'Pond','#d4faff')
 label(262,90,'East trail')
 label(255,194,'Clearing')
 c.save();c.translate(7,110);c.rotate(-Math.PI/2);label(0,0,'TOWN BOUNDARY','#ffac95');c.restore()
 label(352,-49,'N')
 c.fillStyle='#e0f0d7';c.beginPath();c.moveTo(352,-43);c.lineTo(345,-22);c.lineTo(352,-26);c.lineTo(359,-22);c.fill()
 c.fillRect(24,292,40,2);c.fillRect(24,288,1,6);c.fillRect(63,288,1,6);label(84,296,'10 m')
 return canvas
}
