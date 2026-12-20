const http=require('http'),fs=require('fs'),path=require('path')
const root=path.join(__dirname,'docs')
http.createServer((req,res)=>{
 const file=req.url==='/'?'index.html':req.url.slice(1)
 if(!/^(index\.html|game\.js|assets\/[A-Za-z0-9_-]+\.(jpg|glb))$/.test(file)||!fs.existsSync(path.join(root,file))){res.writeHead(404);return res.end()}
 const p=path.join(root,file)
 res.writeHead(200,{'Content-Type':{'.jpg':'image/jpeg','.js':'text/javascript','.html':'text/html; charset=utf-8','.glb':'model/gltf-binary'}[path.extname(p)],'Content-Length':fs.statSync(p).size,'Cache-Control':file.startsWith('assets/')?'private,max-age=86400':'no-cache'})
 fs.createReadStream(p).pipe(res)
}).listen(8750,'127.0.0.1',()=>console.log('Stripes http://127.0.0.1:8750/'))

