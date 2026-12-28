// Scoped HDR pipeline for the two upgraded scenes. No changes to the engine,
// pointer handling, level clocks, or other levels' renderer configuration.
import {THREE} from './engine.js?v=5.25';
export function installCinematicRenderer(engine,{threshold,strength=.65,radius=.36,exposure=1.0}={}){
 const renderer=engine.renderer,scene=engine.scene,camera=engine.camera;
 const original=renderer.render,oldTone=renderer.toneMapping,oldExposure=renderer.toneMappingExposure;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=exposure;
 let composer=null,bloom=null,output=null,shimmer=null,disposed=false,inside=false,failed=false,gain=strength;
 let width=0,height=0,ratio=0;
 const size=new THREE.Vector2();
 function release(){if(renderer.render===wrapped)renderer.render=original;composer?.dispose();bloom?.dispose();output?.dispose();shimmer?.dispose();composer=bloom=output=shimmer=null;}
 function wrapped(s,c,...rest){
  if(disposed||inside||!composer||s!==scene||c!==camera||renderer.getRenderTarget()!==null)return original.call(renderer,s,c,...rest);
  inside=true;
  try{
   renderer.getSize(size);const nextRatio=Math.min(renderer.getPixelRatio(),1.25);
   if(size.x!==width||size.y!==height||ratio!==nextRatio){width=size.x;height=size.y;ratio=nextRatio;composer.setPixelRatio(ratio);composer.setSize(width,height);}
   bloom.strength=gain;composer.render();
  }catch(error){failed=true;console.warn('HDR-Pipeline: Standard-Rendering bleibt aktiv.',error);renderer.setRenderTarget(null);release();original.call(renderer,s,c,...rest);}
  finally{inside=false;}
 }
 // Use the same pinned release as the existing importmap. A missing add-on
 // cannot stop the laboratory or prevent a rocket from taking off.
 const ready=Promise.all([
  import('three/addons/postprocessing/EffectComposer.js'),
  import('three/addons/postprocessing/RenderPass.js'),
  import('three/addons/postprocessing/UnrealBloomPass.js'),
  import('three/addons/postprocessing/OutputPass.js'),
  import('three/addons/postprocessing/ShaderPass.js')
 ]).then(([{EffectComposer},{RenderPass},{UnrealBloomPass},{OutputPass},{ShaderPass}])=>{
  if(disposed)return false;
  try{
   if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('HDR-Farbpuffer nicht verfügbar');
   composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
   shimmer=new ShaderPass({uniforms:{tDiffuse:{value:null},center:{value:new THREE.Vector2(.5,.5)},radius:{value:new THREE.Vector2(.1,.12)},power:{value:0},time:{value:0}},
   vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 center,radius;uniform float power,time;varying vec2 vUv;
   void main(){vec2 p=(vUv-center)/max(radius,vec2(.001));float mask=(1.-smoothstep(.25,1.,length(p)))*power;
   vec2 uv=vUv+mask*vec2(sin(p.y*37.+p.x*12.-time*41.)+sin(p.y*71.+time*26.),cos(p.x*39.-time*34.))*.0019;
   gl_FragColor=texture2D(tDiffuse,clamp(uv,.001,.999));}`});
   shimmer.enabled=false;composer.addPass(shimmer);
   bloom=new UnrealBloomPass(new THREE.Vector2(1,1),strength,radius,threshold);composer.addPass(bloom);
   output=new OutputPass();composer.addPass(output);renderer.render=wrapped;return true;
  }catch(error){failed=true;release();console.warn('HDR nicht verfügbar:',error);return false;}
 }).catch(error=>{failed=true;console.warn('Postprocessing nicht verfügbar:',error);return false;});
 return {ready,setHeat(center,radius,power,time){if(!shimmer)return;shimmer.enabled=power>.003;shimmer.uniforms.center.value.copy(center);shimmer.uniforms.radius.value.copy(radius);shimmer.uniforms.power.value=power;shimmer.uniforms.time.value=time;},setStrength(v){gain=Math.max(0,v);},get enabled(){return !!composer&&!disposed&&!failed;},get bloom(){return bloom;},dispose(){if(disposed)return;disposed=true;release();renderer.toneMapping=oldTone;renderer.toneMappingExposure=oldExposure;}};
}
