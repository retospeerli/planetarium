// Level 4: replace only the optical halo in the existing sky. No light,
// terrain, reflection or camera settings are changed.
import * as THREE from 'three';
export function installSharpMoonSun(world,camera,renderer){
 const sky=world.root.getObjectByName('Planetarischer Himmel');
 const previous=sky?.material;
 let skyMaterial=null;
 if(previous?.uniforms?.uMoon?.value===1){
  const fragment=previous.fragmentShader
   .replace(/c=vec3\(star\*\.72\)\+vec3\(1\.,\.98,\.92\)\*\(2\.8\*exp\(-a\*a\/\.00020\)\+\.22\*exp\(-a\*a\/\.003\)\);/,'c=vec3(star*.72);')
   .replace(/c\+=vec3\(16\.\)\*\(1\.-smoothstep\(\.0043,\.0054,a\)\);/,'');
  if(fragment!==previous.fragmentShader&&!fragment.includes('2.8*exp(-a*a/.00020)')){
   skyMaterial=previous.clone();skyMaterial.uniforms.uSun.value=previous.uniforms.uSun.value;skyMaterial.fragmentShader=fragment;sky.material=skyMaterial;
  }else{
   console.warn('Mondsonne: unbekannter Himmelshader; vorhandene Sonnendarstellung bleibt erhalten.');
   return {update(){},dispose(){}};
  }
 }else return {update(){},dispose(){}};
 // True angular diameter 0.533°. Same *direction* as the existing sunlight;
 // camera-relative placement keeps the distant Sun free of nearby-light parallax.
 const distance=Math.min(180,camera.far*.75),radius=distance*Math.tan(0.2665*Math.PI/180);
 const disk=new THREE.Mesh(new THREE.SphereGeometry(radius,48,32),new THREE.MeshStandardMaterial({
  color:0xffffff,emissive:0xffffff,emissiveIntensity:15,toneMapped:false,fog:false,roughness:1,metalness:0
 }));
 disk.name='Mond · scharfe Sonnenscheibe';disk.raycast=()=>{};disk.castShadow=false;disk.receiveShadow=false;
 world.root.add(disk);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d'),im=ctx.createImageData(512,512);
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const px=(x+.5-256)/256,py=(y+.5-256)/256,r=Math.hypot(px,py);
  let alpha=.32*Math.exp(-Math.pow((r-.182)/.021,2)); // tightly confined diffraction at disc edge
  for(let i=0;i<3;i++){
   const a=.20+i*Math.PI/3,along=Math.abs(px*Math.cos(a)+py*Math.sin(a)),across=Math.abs(-px*Math.sin(a)+py*Math.cos(a));
   const extent=i===0?.95:i===1?.76:.84;
   const width=.012+.026*Math.max(0,1-along/extent);
   alpha+=.94*Math.exp(-Math.pow(across/width,2))*Math.pow(Math.max(0,1-along/extent),.85);
  }
  const n=(y*512+x)*4;im.data[n]=255;im.data[n+1]=250;im.data[n+2]=238;im.data[n+3]=255*Math.min(1,alpha);
 }
 ctx.putImageData(im,0,0);const diffraction=new THREE.CanvasTexture(canvas);diffraction.colorSpace=THREE.SRGBColorSpace;diffraction.generateMipmaps=false;diffraction.minFilter=THREE.LinearFilter;
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:diffraction,color:0xffffff,transparent:true,depthWrite:false,depthTest:true,toneMapped:false,fog:false,blending:THREE.AdditiveBlending}));
 sprite.name='Mond · kompakter optischer Blendenstern';sprite.scale.setScalar(radius*11.0);sprite.raycast=()=>{};world.root.add(sprite);
 let disposed=false,bloom=null,pass=null,resizeBloom=null,bakedSize=0,ready=Promise.resolve();
 // Isolated HDR bloom: render ONLY the photosphere into a tiny offscreen target.
 // The main world renderer, exposure, light direction, shadow camera and all other
 // scene objects are deliberately excluded from postprocessing.
 if(renderer?.extensions.has('EXT_color_buffer_float')){
  ready=import('three/addons/postprocessing/UnrealBloomPass.js').then(({UnrealBloomPass})=>{
   if(disposed)return;
   resizeBloom=()=>{
   if(disposed)return;
   const w=globalThis.window?.innerWidth||512,h=globalThis.window?.innerHeight||512;
   const res=Math.max(1,Math.min(256,Math.floor(w*.5),Math.floor(h*.5)));
   if(res===bakedSize)return;bakedSize=res;
   const target=new THREE.WebGLRenderTarget(res,res,{type:THREE.HalfFloatType,depthBuffer:false});
   const mini=new THREE.Scene();mini.background=new THREE.Color(0);
   const eye=new THREE.OrthographicCamera(-1,1,1,-1,.1,5);eye.position.z=2;
   const source=new THREE.Mesh(new THREE.CircleGeometry(2/3.2,64),new THREE.MeshBasicMaterial({color:new THREE.Color(15,15,15),toneMapped:false}));
   // Circle radius must correspond to real sun radius on a quad 3.2 diameters wide.
   source.scale.setScalar(.5);mini.add(source);
   const oldTarget=renderer.getRenderTarget(),oldAutoClear=renderer.autoClear,oldAlpha=renderer.getClearAlpha(),oldColor=renderer.getClearColor(new THREE.Color());
   try{
    const oldPass=pass;pass=new UnrealBloomPass(new THREE.Vector2(res,res),.28,.05,1.0);
    renderer.setRenderTarget(target);renderer.autoClear=true;renderer.render(mini,eye);
    pass.render(renderer,null,target,0,false);
    if(bloom){bloom.material.uniforms.glow.value=pass.renderTargetsHorizontal[0].texture;oldPass?.dispose();update();return;}
    const mat=new THREE.ShaderMaterial({uniforms:{glow:{value:pass.renderTargetsHorizontal[0].texture}},
     vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:`uniform sampler2D glow;varying vec2 vUv;
      void main(){float r=length(vUv-.5);float edge=1.-smoothstep(.27,.46,r);
       vec3 c=clamp(texture2D(glow,vUv).rgb*.055,0.,.52)*edge;
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
      }`,
     transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,toneMapped:false});
    bloom=new THREE.Mesh(new THREE.PlaneGeometry(radius*6.4,radius*6.4),mat);
    bloom.name='Mond · isolierter HDR-Sonnenbloom';bloom.raycast=()=>{};world.root.add(bloom);update();
   }catch(error){pass?.dispose();pass=null;console.warn('Mondsonne: lokaler HDR-Bloom nicht verfügbar; optischer Blendenstern bleibt.',error);}
   finally{renderer.setRenderTarget(oldTarget);renderer.autoClear=oldAutoClear;renderer.setClearColor(oldColor,oldAlpha);target.dispose();source.geometry.dispose();source.material.dispose();}
   };resizeBloom();globalThis.window?.addEventListener('resize',resizeBloom);
  }).catch(error=>{if(!disposed)console.warn('Mondsonne: lokaler HDR-Bloom nicht verfügbar; optischer Blendenstern bleibt.',error);});
 }
 const pos=new THREE.Vector3(),q=new THREE.Quaternion(),rootQ=new THREE.Quaternion();
 function place(o,d){camera.getWorldPosition(pos);pos.addScaledVector(world.sunDirection,d);world.root.worldToLocal(pos);o.position.copy(pos);}
 function update(){
  place(disk,distance);place(sprite,distance+radius*1.03);
  if(bloom){place(bloom,distance+radius*1.07);camera.getWorldQuaternion(q);world.root.getWorldQuaternion(rootQ);bloom.quaternion.copy(rootQ.invert().multiply(q));}
 }
 update();
 return {update,ready,dispose(){disposed=true;if(resizeBloom)globalThis.window?.removeEventListener('resize',resizeBloom);disk.removeFromParent();disk.geometry.dispose();disk.material.dispose();
  sprite.removeFromParent();sprite.material.dispose();diffraction.dispose();
  if(bloom){bloom.removeFromParent();bloom.geometry.dispose();bloom.material.dispose();}pass?.dispose();
  if(sky.material===skyMaterial)sky.material=previous;skyMaterial.dispose();}};
}
