const fs=require('fs'),{MeshoptEncoder:E,MeshoptDecoder:D}=require('meshoptimizer')
const source=process.argv[2]
if(!source)throw Error('Pass a directory of original uncompressed GLBs')
const ext='EXT_meshopt_compression'
;(async()=>{
await Promise.all([E.ready,D.ready])
for(const name of fs.readdirSync(source).filter(f=>f.endsWith('.glb'))){
 const src=fs.readFileSync(source+'/'+name),len=src.readUInt32LE(12),j=JSON.parse(src.toString('utf8',20,20+len)),data=src.subarray(28+len)
 if(j.extensionsUsed?.includes(ext))throw Error('Already compressed '+name)
 let chunks=[],length=0,raw=0,compressed=0
 const images=new Set(j.images.map(m=>m.bufferView))
 for(const [i,v] of j.bufferViews.entries()){
  const bytes=data.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)
  let out=bytes
  if(!images.has(i)&&bytes.length%4===0&&bytes.length>=128){
   const a=j.accessors.find(x=>x.bufferView===i)
   const step=v.byteStride||({VEC3:12,VEC4:16,MAT4:64,VEC2:8}[a?.type]||4)
   const stride=bytes.length%step===0?step:4,count=bytes.length/stride
   const encoded=E.encodeGltfBuffer(bytes,count,stride,'ATTRIBUTES')
   if(encoded.length+135<bytes.length){
    const verify=new Uint8Array(bytes.length)
    D.decodeGltfBuffer(verify,count,stride,encoded,'ATTRIBUTES')
    if(Buffer.compare(bytes,verify))throw Error(name)
    v.buffer=1;v.byteOffset=raw;raw+=bytes.length
    v.extensions={[ext]:{buffer:0,byteOffset:length,byteLength:encoded.length,byteStride:stride,count,mode:'ATTRIBUTES'}}
    compressed++;out=encoded
   }
  }
  if(v.buffer===0)v.byteOffset=length
  const pad=(4-out.length%4)%4
  chunks.push(out,Buffer.alloc(pad));length+=out.length+pad
 }
 if(!compressed)throw Error('No compression '+name)
 j.buffers=[{byteLength:length},{byteLength:raw,extensions:{[ext]:{fallback:true}}}]
 j.extensionsUsed=[...j.extensionsUsed||[],ext];j.extensionsRequired=[ext]
 let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
 const header=Buffer.from(src.subarray(0,20)),bin=Buffer.alloc(8)
 header.writeUInt32LE(28+json.length+length,8);header.writeUInt32LE(json.length,12)
 bin.writeUInt32LE(length);bin.write('BIN\0',4)
 const result=Buffer.concat([header,json,bin,...chunks])
 fs.writeFileSync('docs/assets/'+name,result)
 console.log(name,compressed,src.length,result.length)
}
})()
