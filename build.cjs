const fs=require('fs'),es=require('esbuild')
const js=es.buildSync({entryPoints:['src/Chase.js'],bundle:true,minify:true,write:false}).outputFiles[0].text
const assets={},refs={}
for(const file of fs.readdirSync('docs/assets').sort()){
 const name=file.split('.')[0]
 refs[name]='assets/'+file
 assets[name]=fs.readFileSync('docs/'+refs[name]).toString('base64')
}
fs.writeFileSync('Chase.html',fs.readFileSync('src/Chase.html','utf8').replace('ASSETS',()=> 'const webBuild=false,models='+JSON.stringify(assets)).replace('>GAME<',()=> '>'+js.replace(/<\/script/gi,'<\\/script')+'<'))


const dir='docs/'
fs.writeFileSync(dir+'game.js','const webBuild=true,models='+JSON.stringify(refs)+';'+js)
fs.writeFileSync(dir+'index.html',fs.readFileSync('src/Chase.html','utf8').replace('<script>ASSETS</script><script>GAME</script>','<script src="game.js"></script>'))

