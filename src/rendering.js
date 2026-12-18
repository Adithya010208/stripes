export function createRenderer(T,canvas){
 const options={canvas,antialias:true,powerPreference:'high-performance'}
 try {
  const context=canvas.getContext('webgl2',options)
  if(!context)throw Error('WebGL2 not available')
  const r=new T.WebGLRenderer({...options,context})
  r.toneMapping=T.ACESFilmicToneMapping
  r.toneMappingExposure=1.08
  r.outputColorSpace=T.SRGBColorSpace
  return r
 }catch(error){
  document.body.innerHTML='<main role="alert" style="position:fixed;inset:0;padding:12%;background:#10231f;color:white;font:20px system-ui"><h1>WebGL2 not available</h1>Enable graphics acceleration in Chrome or Edge, restart the browser and reopen Chase.html.</main>'
  throw error
 }
}
export function drawFrame({R,S,C,viewportSize,targetFrame,fx,postScene,postCam},quality){
 if(quality<1){R.render(S,C);return}
 R.getDrawingBufferSize(viewportSize)
 if(targetFrame.width!==viewportSize.x||targetFrame.height!==viewportSize.y)targetFrame.setSize(viewportSize.x,viewportSize.y)
 fx.uniforms.source.value=targetFrame.texture;fx.uniforms.depthMap.value=targetFrame.depthTexture
 fx.uniforms.pixel.value.set(1/viewportSize.x,1/viewportSize.y)
 fx.uniforms.limits.value.set(C.near,C.far);fx.uniforms.radius.value=viewportSize.y*.115
 if(fx.uniforms.splitMode)fx.uniforms.splitMode.value=0
 R.setRenderTarget(targetFrame);R.render(S,C);R.setRenderTarget(null);R.render(postScene,postCam)
}
