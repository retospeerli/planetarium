// A microscopic copy of the excavating bowl and ballistic ejecta curtain.
// Local high-resolution inserts replace only the few centimetres of terrain
// affected by an individual secondary impact. No change to the main heightfield.
import {THREE} from './engine.js?v=5.25';
import {FIELD_SIZE,IMPACT_R,scaledGravity,random,smooth,clamp} from './impact-physics.js?v=1.88';
const H=FIELD_SIZE/2,TAU=Math.PI*2,N=2048,RINGS=[0,.10,.20,.30,.40,.50,.60,.70,.80,.87,.92,.95,.975,1,1.025,1.05,1.08,1.12,1.18,1.25,1.32,1.40,1.48],S=64;
export function makeMicroImpacts(field,kind,geo,groundMat,fallbackMat,renderer,baseHeight,mainRadius,visualRadius=mainRadius){
 const earth=kind==='earth',segments=Math.round(Math.sqrt(geo.attributes.position.count))-1,stride=segments+1,g=scaledGravity(kind);
 const marks=[],patches=[],puffs=[],data=new Uint8Array(N*N),mask=new THREE.DataTexture(data,N,N,THREE.RedFormat);
 mask.minFilter=mask.magFilter=THREE.NearestFilter;mask.needsUpdate=true;const uMask={value:mask};
 const group=new THREE.Group();group.name='Sekundärkrater · fein aufgelöste lokale Kratermulden';field.add(group);
 geo.setAttribute('microInsert',new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count),1));
 function cutout(m){
  const prev=m.onBeforeCompile,cache=m.customProgramCacheKey();
  m.onBeforeCompile=function(s,r){prev.call(this,s,r);s.uniforms.microMask=uMask;
   s.vertexShader='attribute float microInsert; varying vec3 vMicro;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMicro=vec3(position.xz/'+FIELD_SIZE.toFixed(6)+'+.5,microInsert);');
   s.fragmentShader='uniform sampler2D microMask; varying vec3 vMicro;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vMicro.z<.5 && texture2D(microMask,vMicro.xy).r>.5)discard;');
  };m.customProgramCacheKey=()=>cache+'-micro211';m.needsUpdate=true;
 }
 cutout(groundMat);cutout(fallbackMat);
 let age=0;
 function delta(m,r){
  const depth=m.depth*(1-age)*m.progress;
  if(r<=1)return depth*(.26-1.26*Math.pow(Math.max(0,1-r*r),.85));
  return depth*.26*Math.exp(-(r-1)/.048)*(1-smooth(1.13,1.37,r));
 }
 function radiusAt(m,a){return m.radius*(1+.018*Math.sin(a*5+m.seed)+.012*Math.sin(a*9-m.seed));}
 function displacement(x,z){for(const m of marks){const dx=x-m.x,dz=z-m.z;if(Math.abs(dx)>m.radius*1.5||Math.abs(dz)>m.radius*1.5)continue;return delta(m,Math.hypot(dx,dz)/radiusAt(m,Math.atan2(dz,dx)));}return 0;}
 function interpolated(attr,x,z,k){
  const u=clamp((x/H+1)*segments/2,0,segments),v=clamp((z/H+1)*segments/2,0,segments),i=Math.min(segments-1,Math.floor(u)),j=Math.min(segments-1,Math.floor(v)),a=u-i,b=v-j,n=j*stride+i;
  const vals=attr.array,step=attr.itemSize,read=(idx)=>vals[idx*step+k];
  return a+b<=1?read(n)+(read(n+1)-read(n))*a+(read(n+stride)-read(n))*b:read(n+stride+1)+(read(n+stride)-read(n+stride+1))*(1-a)+(read(n+1)-read(n+stride+1))*(1-b);
 }
 function refreshPatch(m,patch){
  const geom=patch.geometry,p=geom.attributes.position,c=geom.attributes.color,b=geom.attributes.impactBurn;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),r=patch.userData.radii[i],h=baseHeight(x,z)+delta(m,r)+.00055*smooth(1.30,1.48,r);
   p.setY(i,h);
   const rim=Math.exp(-Math.pow((r-1.035)/.072,2))*.49*(1-age)*m.progress,bowl=(1-smooth(.15,1,r))*.22*(1-age)*m.progress;
   const tint=earth?[.061,.039,.025]:[.63,.62,.59];
   const rgb=[0,1,2].map(k=>{const value=interpolated(geo.attributes.color,x,z,k);return value*(1-rim-bowl*.38)+tint[k]*rim;});
   c.setXYZ(i,...rgb);b.setX(i,interpolated(geo.attributes.impactBurn,x,z,0));
  }
  p.needsUpdate=c.needsUpdate=b.needsUpdate=true;geom.computeVertexNormals();
  // Smoothly match the original vertex normals beyond the sharp crest;
  // otherwise a circular patch outline is visible on the surrounding soil.
  const n=geom.attributes.normal,original=geo.attributes.normal;
  if(original)for(let i=0;i<n.count;i++){
   const blend=smooth(1.09,1.33,patch.userData.radii[i]);if(!blend)continue;
   const x=p.getX(i),z=p.getZ(i),nx=n.getX(i)*(1-blend)+interpolated(original,x,z,0)*blend,ny=n.getY(i)*(1-blend)+interpolated(original,x,z,1)*blend,nz=n.getZ(i)*(1-blend)+interpolated(original,x,z,2)*blend,L=Math.hypot(nx,ny,nz)||1;
   n.setXYZ(i,nx/L,ny/L,nz/L);
  }n.needsUpdate=true;geom.computeBoundingSphere();
 }
 function maskMark(m){
  const step=FIELD_SIZE/N,r=m.radius*1.36,loX=Math.max(0,Math.floor((m.x-r+H)/step)),hiX=Math.min(N-1,Math.ceil((m.x+r+H)/step)),loZ=Math.max(0,Math.floor((m.z-r+H)/step)),hiZ=Math.min(N-1,Math.ceil((m.z+r+H)/step));
  for(let j=loZ;j<=hiZ;j++)for(let i=loX;i<=hiX;i++){const x=(i+.5)*step-H-m.x,z=(j+.5)*step-H-m.z;if(Math.hypot(x,z)<radiusAt(m,Math.atan2(z,x))*1.36)data[j*N+i]=255;}
  mask.needsUpdate=true;
 }
 function makePatch(m){
  const pos=[],uv=[],idx=[],rs=[];
  for(let j=0;j<RINGS.length;j++)for(let i=0;i<S;i++){
   const a=i/S*TAU,r=RINGS[j],d=radiusAt(m,a)*r,x=m.x+Math.cos(a)*d,z=m.z+Math.sin(a)*d;
   pos.push(x,0,z);uv.push(x/FIELD_SIZE+.5,.5-z/FIELD_SIZE);rs.push(r);
   if(j<RINGS.length-1){const a0=j*S+i,b0=j*S+(i+1)%S,c0=b0+S,d0=a0+S;idx.push(a0,b0,d0,b0,c0,d0);}
  }
  const geom=new THREE.BufferGeometry(),count=rs.length;geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geom.setAttribute('color',new THREE.BufferAttribute(new Float32Array(count*3),3));geom.setAttribute('impactBurn',new THREE.BufferAttribute(new Float32Array(count),1));geom.setAttribute('microInsert',new THREE.BufferAttribute(new Float32Array(count).fill(1),1));geom.setIndex(idx);
  const patch=new THREE.Mesh(geom,groundMat);patch.userData.radii=rs;patch.receiveShadow=true;patch.raycast=()=>{};group.add(patch);refreshPatch(m,patch);return patch;
 }
 // Separate round dust and needle-like incandescent point systems. A point's
 // diameter is in model metres, not screen pixels or a scaled-up main plume.
 function points(name,count,hot){
  const p=new Float32Array(count*3),s=new Float32Array(count),a=new Float32Array(count),geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.BufferAttribute(p,3).setUsage(THREE.DynamicDrawUsage));geom.setAttribute('aSize',new THREE.BufferAttribute(s,1).setUsage(THREE.DynamicDrawUsage));geom.setAttribute('aAlpha',new THREE.BufferAttribute(a,1).setUsage(THREE.DynamicDrawUsage));
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:hot?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{pixels:{value:1},tint:{value:hot?new THREE.Color(3.7,1.25,.21):new THREE.Color(earth?0x967555:0xbcbab1)}},
   vertexShader:`attribute float aSize,aAlpha;uniform float pixels;varying float opacity;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float d=aSize*pixels*projectionMatrix[1][1]/max(.12,-m.z)*.5;gl_PointSize=clamp(d,1.,32.);opacity=aAlpha*min(1.,d*d);gl_Position=projectionMatrix*m;}`,
   fragmentShader:`uniform vec3 tint;varying float opacity;void main(){float d=length(gl_PointCoord*2.-1.);float a=pow(1.-smoothstep(0.,1.,d),1.65)*opacity;if(a<.002)discard;gl_FragColor=vec4(tint,a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});
  const o=new THREE.Points(geom,material);o.name=name;o.frustumCulled=false;o.raycast=()=>{};o.visible=false;o.renderOrder=hot?8:3;field.add(o);
  return {o,p,s,a,count,set(i,x,y,z,size,alpha){if(i>=count)return;p.set([x,y,z],i*3);s[i]=size;a[i]=alpha;},flush(n){geom.setDrawRange(0,Math.min(count,n));o.visible=n>0;material.uniforms.pixels.value=renderer.getDrawingBufferSize(new THREE.Vector2()).y;for(const v of Object.values(geom.attributes))v.needsUpdate=true;},dispose(){o.removeFromParent();geom.dispose();material.dispose();}};
 }
 const dust=points('Sekundärkrater · mikroskopischer 45°-Staubschleier',128*48,false),sparks=points('Sekundärkrater · Nadelspitzenfunken und kurze Zentrumsglut',128*9,true);
 function add(x,z,size,seed,time){
  if(size<.014||marks.length>=128)return false;
  const R=visualRadius(),radius=R*(1/30+clamp((size-.014)/.013)*(1/20-1/30)),m={x,z,radius,depth:radius*.215,seed,progress:0,at:time};
  if(Math.hypot(x,z)<mainRadius()*1.17+radius*1.5||Math.max(Math.abs(x),Math.abs(z))>H-radius*1.55||marks.some(k=>Math.hypot(k.x-x,k.z-z)<(k.radius+radius)*1.51))return false;
  marks.push(m);maskMark(m);patches.push(makePatch(m));
  const rng=random(Math.floor(seed*1e7)+marks.length*8191),origin=baseHeight(x,z)+.009,grains=[];
  function grain(hot){const a=rng()*TAU,angle=Math.PI/4+(rng()-.5)*.22,v=Math.sqrt(g*radius)*(.62+.72*rng())*(hot?1.22:1),r=radius*(.15+.40*rng());return {x:x+Math.cos(a)*r,z:z+Math.sin(a)*r,y:origin,vx:Math.cos(a)*v*Math.cos(angle),vz:Math.sin(a)*v*Math.cos(angle),vy:v*Math.sin(angle),size:hot?.0011+.0009*rng():.0008+.0021*rng(),life:2*v*Math.sin(angle)/g+.04,opacity:hot?.95:.25+.15*rng()};}
  for(let i=0;i<48;i++)grains.push(grain(false));const fire=Array.from({length:8},()=>grain(true));puffs.push({x,z,y:origin,time,grains,fire});return true;
 }
 function update(time){
  for(let i=0;i<marks.length;i++){const m=marks[i];if(m.progress<1){const progress=smooth(0,.065,time-m.at);if(progress!==m.progress){m.progress=progress;refreshPatch(m,patches[i]);}}}
  let nd=0,ns=0;for(let j=puffs.length-1;j>=0;j--){const puff=puffs[j],t=time-puff.time;if(t>2){puffs.splice(j,1);continue;}let active=false;
   const draw=(list,system,hot)=>{for(const q of list){if(t<0||t>q.life)continue;const d=earth?Math.exp(-t*.5):1,x=q.x+q.vx*t*d,z=q.z+q.vz*t*d,y=q.y+q.vy*t-.5*g*t*t;if(t>.025&&y<=baseHeight(x,z)+displacement(x,z))continue;const alpha=q.opacity*(1-smooth(q.life*.42,q.life,t));system.set(hot?ns++:nd++,x,y,z,q.size,alpha);active=true;}};
   draw(puff.grains,dust,false);draw(puff.fire,sparks,true);if(t<.14){sparks.set(ns++,puff.x,puff.y,puff.z,.008,.72*(1-t/.14));active=true;}if(!active&&t>.10)puffs.splice(j,1);
  }dust.flush(nd);sparks.flush(ns);
 }
 function refresh(nextAge){age=earth?nextAge:0;group.visible=age<.995;for(let i=0;i<marks.length;i++)refreshPatch(marks[i],patches[i]);if(age>=.995){data.fill(0);mask.needsUpdate=true;}}
 function reset(){for(const p of patches){p.removeFromParent();p.geometry.dispose();}marks.length=patches.length=puffs.length=0;data.fill(0);mask.needsUpdate=true;age=0;group.visible=true;update(0);}
 return {marks,puffs,add,update,refresh,reset,displacement,dispose(){reset();group.removeFromParent();mask.dispose();dust.dispose();sparks.dispose();}};
}
