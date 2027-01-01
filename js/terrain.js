import * as T from '../vendor/three.module.js';
import {clamp} from './geo.js';
export function terrain(scene,data,tex){
 const [x0,z0,x1,z1]=data.manifest.bounds;const N=8,dx=(x1-x0)/N,dz=(z1-z0)/N,cells=[];
 const mat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,...tex,roughness:.92,normalScale:new T.Vector2(.28,.28)});
 const portalA=Array.from({length:20},()=>new T.Vector4(0,0,0,0)),portalB=Array.from({length:20},()=>new T.Vector4(0,0,0,0)),portalCount={value:0};
 mat.onBeforeCompile=shader=>{shader.uniforms.portalA={value:portalA};shader.uniforms.portalB={value:portalB};shader.uniforms.portalCount=portalCount;
 shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vTerrainWorld;').replace('#include <begin_vertex>','#include <begin_vertex>\nvTerrainWorld=(modelMatrix*vec4(position,1.)).xyz;');
 shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTerrainWorld; uniform vec4 portalA[20]; uniform vec4 portalB[20]; uniform int portalCount;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
 for(int i=0;i<20;i++){if(i>=portalCount)break;vec2 a=portalA[i].xy,b=portalB[i].xy,d=b-a;float t=clamp(dot(vTerrainWorld.xz-a,d)/max(dot(d,d),.001),0.,1.);float y=mix(portalA[i].z,portalB[i].z,t);if(length(vTerrainWorld.xz-(a+d*t))<portalA[i].w && vTerrainWorld.y<y+4.75 && vTerrainWorld.y>y-1.5)discard;}
 `);};mat.customProgramCacheKey=()=> 'portal-mask-v2';
 const c=new T.Color(), grass=new T.Color('#718a4e'),soil=new T.Color('#9d997a'),rock=new T.Color('#88877d'),forest=new T.Color('#4c653e'),field=new T.Color('#84984e'),urban=new T.Color('#a39d87'),water=new T.Color('#426266');
 function mesh(ix,iz,segments){const g=new T.PlaneGeometry(dx,dz,segments,segments);g.rotateX(-Math.PI/2);const p=g.attributes.position,uv=g.attributes.uv,colors=new Float32Array(p.count*3);
 const mx=x0+(ix+.5)*dx,mz=z0+(iz+.5)*dz;
 for(let i=0;i<p.count;i++){let x=mx+p.getX(i),z=mz+p.getZ(i),y=data.height(x,z),slope=Math.hypot(data.base(x+20,z)-data.base(x-20,z),data.base(x,z+20)-data.base(x,z-20))/40; p.setY(i,y);uv.setXY(i,x/14,z/14);c.copy(grass).lerp(soil, .25+.2*Math.sin(x*.013)*Math.cos(z*.009)).lerp(rock,clamp((slope-.5)*1.2,0,1));let b=data.biome(x,z);if(b===1)c.lerp(field,.78);if(b===2)c.lerp(forest,.82);if(b===3)c.lerp(water,.75);if(b===4)c.lerp(urban,.75);c.toArray(colors,i*3)}
 g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeVertexNormals();const m=new T.Mesh(g,mat);m.position.set(mx,0,mz);m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();scene.add(m);return m}
 for(let z=0;z<N;z++)for(let x=0;x<N;x++)cells.push({x,z,m:mesh(x,z,64),detail:null,center:[x0+(x+.5)*dx,z0+(z+.5)*dz]});
 return {update(x,z){const portals=data.transport.portalSegments(x,z,20);portalCount.value=portals.length;portals.forEach((p,i)=>{portalA[i].set(p.a[0],p.a[1],p.a[2],p.w/2+.18);portalB[i].set(p.b[0],p.b[1],p.b[2],0)});for(const t of cells){const near=Math.hypot(x-t.center[0],z-t.center[1])<2600;if(near&&!t.detail){t.detail=mesh(t.x,t.z,192);t.m.visible=false}else if(!near&&t.detail){scene.remove(t.detail);t.detail.geometry.dispose();t.detail=null;t.m.visible=true}}},mat}
}
