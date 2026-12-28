// An orthographic coverage mask of the ORIGINAL mesh geometry. No directional
// light shadow map, perspective enlargement, ellipse approximation or UV guess.
import {THREE} from './engine.js?v=5.25';
export function createFootprints(renderer,width,depth,zCenter){
 const size=Math.min(4096,renderer.capabilities.maxTextureSize),target=new THREE.WebGLRenderTarget(size,Math.round(size*depth/width),{depthBuffer:false,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
 const scene=new THREE.Scene();scene.background=new THREE.Color(0);
 const material=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,depthTest:false,depthWrite:false,toneMapped:false});
 const camera=new THREE.OrthographicCamera(-width/2,width/2,depth/2,-depth/2,.01,100);
 camera.position.set(0,50,zCenter);camera.up.set(0,0,-1);camera.lookAt(0,0,zCenter);camera.updateMatrixWorld();
 let dirty=true,disposed=false;const replacements=new Map(),mask={value:target.texture},enabled={value:0};
 function add(model){model.updateWorldMatrix(true,true);model.traverseVisible(o=>{if(!o.isMesh)return;const clone=new THREE.Mesh(o.geometry,material);clone.matrixAutoUpdate=false;clone.matrix.copy(o.matrixWorld);clone.frustumCulled=false;scene.add(clone);});dirty=true;}
 function update(){if(!dirty||disposed)return;const old=renderer.getRenderTarget();if(old)return;try{renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera);enabled.value=1;dirty=false;}finally{renderer.setRenderTarget(old);}}
 function apply(o){if(!o.isMesh)return;o.castShadow=o.receiveShadow=false;o.raycast=()=>{};
  const convert=m=>{if(!m)return m;if(replacements.has(m))return replacements.get(m);
   // Preserve the aerial photograph, independent of spotlight or room exposure.
   const n=new THREE.MeshBasicMaterial({map:m.map,color:m.map?0xffffff:m.color||0xffffff,vertexColors:m.vertexColors,side:m.side,toneMapped:false,transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest});
   n.onBeforeCompile=s=>{s.uniforms.footprintMask=mask;s.uniforms.footprintEnabled=enabled;s.uniforms.footprintRect={value:new THREE.Vector4(width,depth,zCenter,0)};s.uniforms.footprintPixel={value:new THREE.Vector2(1/target.width,1/target.height)};
    s.vertexShader='varying vec3 vFootprintWorld;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvFootprintWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 vFootprintWorld;uniform sampler2D footprintMask;uniform float footprintEnabled;uniform vec4 footprintRect;uniform vec2 footprintPixel;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 projectionUV=vec2(vFootprintWorld.x/footprintRect.x+.5,.5-(vFootprintWorld.z-footprintRect.z)/footprintRect.y);
      if(footprintEnabled>.5 && all(greaterThanEqual(projectionUV,vec2(0.))) && all(lessThanEqual(projectionUV,vec2(1.)))){
       float coverage=texture2D(footprintMask,projectionUV).r;
       float originalLuma=dot(outgoingLight,vec3(.2126,.7152,.0722));
       outgoingLight*=mix(1.,.30,coverage);
       // On near-black lake pixels only, a thin INSIDE edge makes the
       // otherwise invisible black footprint measurable without enlarging it.
       vec2 px=footprintPixel*1.25;
       float inner=min(min(texture2D(footprintMask,projectionUV+vec2(px.x,0.)).r,texture2D(footprintMask,projectionUV-vec2(px.x,0.)).r),min(texture2D(footprintMask,projectionUV+vec2(0.,px.y)).r,texture2D(footprintMask,projectionUV-vec2(0.,px.y)).r));
       outgoingLight+=vec3(.065,.073,.079)*max(0.,coverage-inner)*(1.-smoothstep(.025,.11,originalLuma));
      }
      #include <opaque_fragment>`);
   };n.customProgramCacheKey=()=> 'zurich-orthographic-198';replacements.set(m,n);return n;};
  o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);
 }
 return {add,apply,update,dispose(){disposed=true;target.dispose();material.dispose();scene.clear();for(const m of replacements.values())m.dispose();}};
}
