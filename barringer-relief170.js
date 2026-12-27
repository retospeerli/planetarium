// Standalone, floor-to-terrain relief based on the existing licensed Barringer
// survey/model. Real crater elevations and UV-aligned photograph, no furniture.
import {THREE} from './engine.js?v=5.25';
import {barringerHeight} from './impact-terrain164.js?v=1.64';
import {impactTexture} from './impact-textures170.js?v=1.70';
export const BARRINGER_RELIEF=Object.freeze({diameter:6.1,surveyRadius:2.45,datum:1.01,x:-8.15,z:-10.40});
export function reliefElevation(x,z){
 const s=BARRINGER_RELIEF,scale=s.diameter/(2*s.surveyRadius);
 return s.datum+barringerHeight(x/scale,z/scale)*scale;
}
export function buildBarringerRelief(parent){
 const s=BARRINGER_RELIEF,r=s.diameter/2,scale=r/s.surveyRadius,segments=192,rings=96;
 const root=new THREE.Group();root.name='Barringer-Krater · freistehendes grosses 3D-Relief';root.position.set(s.x,0,s.z);parent.add(root);
 const pos=[],uv=[],indices=[],positions=[];const v=(x,z)=>{const n=positions.length;positions.push([x,z]);pos.push(x,reliefElevation(x,z),z);uv.push(.5+x/scale/9.6,.5-z/scale/9.6);return n;};
 v(0,0);
 for(let j=1;j<=rings;j++)for(let i=0;i<segments;i++){const a=i/segments*Math.PI*2;v(r*j/rings*Math.cos(a),r*j/rings*Math.sin(a));}
 for(let i=0;i<segments;i++)indices.push(0,1+(i+1)%segments,1+i);
 for(let j=1;j<rings;j++)for(let i=0;i<segments;i++){
  const a=1+(j-1)*segments+i,b=1+(j-1)*segments+(i+1)%segments,c=b+segments,d=a+segments;
  indices.push(a,b,c,a,c,d);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();
 const photo=impactTexture('./assets/impact/barringer164.webp',{kind:'earth',photo:true}),soil=impactTexture('./assets/impact/earth-soil.webp',{kind:'earth',repeat:1});
 const mat=new THREE.MeshStandardMaterial({map:photo,roughness:.95,metalness:0});
 mat.onBeforeCompile=sh=>{
  sh.uniforms.uReliefSoil={value:soil};
  sh.fragmentShader='uniform sampler2D uReliefSoil;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
   vec4 photograph=texture2D(map,vMapUv);
   vec3 background=texture2D(uReliefSoil,vMapUv*35.).rgb;
   diffuseColor.rgb*=mix(background,photograph.rgb,photograph.a);
  `);
 };
 mat.customProgramCacheKey=()=> 'barringer-relief170';
 const surface=new THREE.Mesh(g,mat);surface.name='Barringer · originales Höhenprofil und Fototextur';surface.castShadow=surface.receiveShadow=true;root.add(surface);
 // The cutaway geological perimeter is integral to the model, from the actual
 // irregular top edge down to the floor, with no intermediate tabletop or legs.
 const sideP=[],sideUV=[],sideC=[],sideIdx=[];
 for(let i=0;i<=segments;i++){
  const a=i/segments*Math.PI*2,x=r*Math.cos(a),z=r*Math.sin(a),y=reliefElevation(x,z);
  // A few continuous strata in natural cross-section colours.
  for(let j=0;j<=10;j++){
   const h=j/10,yy=y*h;sideP.push(x,yy,z);sideUV.push(i/segments*18,yy*2.2);
   const layer=.83+.14*Math.sin(yy*37+Math.sin(a*3)*.9)+.08*Math.sin(yy*65+a*2);
   sideC.push(.60*layer,.45*layer,.31*layer);
   if(i<segments&&j<10){const q=i*11+j;sideIdx.push(q,q+1,q+12,q,q+12,q+11);}
  }
 }
 const sideG=new THREE.BufferGeometry();sideG.setAttribute('position',new THREE.Float32BufferAttribute(sideP,3));sideG.setAttribute('uv',new THREE.Float32BufferAttribute(sideUV,2));sideG.setAttribute('color',new THREE.Float32BufferAttribute(sideC,3));sideG.setIndex(sideIdx);sideG.computeVertexNormals();
 const side=new THREE.Mesh(sideG,new THREE.MeshStandardMaterial({color:0xffffff,map:soil,vertexColors:true,roughness:1}));side.name='Integrierter Gesteinsquerschnitt bis zum Boden';side.castShadow=side.receiveShadow=true;root.add(side);
 return {root,surface,side,photo,soil,radius:r,dispose(){photo.dispose();soil.dispose();}};
}
