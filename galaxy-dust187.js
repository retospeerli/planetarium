// Translucent, spatial point clouds. No flat background or additional GLB.
// The original galaxy determines the orientation of the dust disk.
import {THREE} from './engine.js?v=5.25';
export function buildGalaxyDust(parent,bounds,sprite){
 const s=bounds.getSize(new THREE.Vector3()),axes=['x','y','z'].sort((a,b)=>s[b]-s[a]),[u,v,n]=axes;
 let seed=97337;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const gaussian=()=>Math.sqrt(-2*Math.log(Math.max(random(),1e-8)))*Math.cos(2*Math.PI*random());
 const group=new THREE.Group();group.name='Galaxienkern · räumlicher Staub und Sternenlicht';parent.add(group);
 function cloud(count,dark){
  const positions=new Float32Array(count*3),colors=new Float32Array(count*3),warm=new THREE.Color(),point=new THREE.Vector3();
  for(let i=0;i<count;i++){
   const a=random()*Math.PI*2,rad=dark?90+random()**.8*420:18+Math.abs(gaussian())*110;
   const spiral=a+(dark?Math.log(rad/90)*1.7:0);
   const band=dark?(Math.sin(spiral*2.0)+.5*Math.sin(spiral*5.0+rad*.045)):.0;
   const r=dark?rad+band*23:Math.min(420,rad);
   point[u]=Math.cos(a)*r;point[v]=Math.sin(a)*r*.72;
   point[n]=gaussian()*(dark?23+rad*.018:Math.max(22,97-r*.17));point.toArray(positions,i*3);
   if(dark)warm.setRGB(.075+random()*.035,.047+random()*.025,.035+random()*.018);
   else warm.setRGB(.72+random()*.28,.44+random()*.26,.19+random()*.25);
   warm.toArray(colors,i*3);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(positions,3));g.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const m=new THREE.PointsMaterial({map:sprite,color:0xffffff,vertexColors:true,size:dark?48:34,sizeAttenuation:true,transparent:true,opacity:dark?.14:.10,depthWrite:false,blending:dark?THREE.NormalBlending:THREE.AdditiveBlending,toneMapped:false});
  m.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <logdepthbuf_vertex>','gl_PointSize = clamp(gl_PointSize, 1.0, 78.0);\n#include <logdepthbuf_vertex>');};
  const p=new THREE.Points(g,m);p.name=dark?'Durchscheinende dunkle Staubbänder':'Warmes Sternenlicht im Bulge';p.renderOrder=dark?2:1;p.frustumCulled=false;group.add(p);return p;
 }
 const clouds=[cloud(2500,false),cloud(1800,true)];
 return {group,setAppearance(scale=1,fade=1){for(let i=0;i<clouds.length;i++){clouds[i].material.size=(i===0?34:48)*scale;clouds[i].material.opacity=(i===0?.10:.14)*fade;}group.visible=fade>.0001;},dispose(){for(const p of clouds){p.geometry.dispose();p.material.dispose();}group.removeFromParent();}};
}
