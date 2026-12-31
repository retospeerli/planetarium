import {createMarsTerrainGrid,marsRoadDistance} from './mars-terrain239.js';
import {createEarthTextures} from './earth-textures-v168.js';
import {litMaterial} from './astro-room.js?v=1.68';
// Lunar/Martian landscape environments. One Three.js unit = one metre.
// Near the exhibits the ground is almost level, while real 3-D relief continues
// far beyond the invisible circular walk boundary. No room walls or ceiling.
import {THREE} from './engine.js?v=5.25';
import {createRegolith,APOLLO_REGOLITH,MARS_ATLASES,MOON_PACKED_ATLAS} from './mars-regolith239.js';
import {marsGeology} from './mars-geology.js?v=1.67';
import {createLunarShadowCache} from './lunar-render-budget.js?v=1.70';

const TAU=2*Math.PI,SURFACE_RADIUS=240;
const MAPS={
 moon:['./assets/surface/moon-regolith117.webp','./assets/surface/moon-normal117.webp','./assets/surface/moon-rough117.webp'],
 mars:['./assets/surface/mars-regolith117.webp','./assets/surface/mars-normal117.webp','./assets/surface/mars-rough117.webp']
};
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
// Spatially index the compact support of the smoothstep site masks.
// A skipped zone would have contributed exactly 1. The original order and
// distance formula are kept for all overlapping masks.
export function createSiteFalloff(zones,margin,cell=12){
 const grid=new Map(),id=(x,z)=>x+','+z;
 for(const q of zones){
  const r=q.r+margin;
  for(let j=Math.floor((q.z-r)/cell);j<=Math.floor((q.z+r)/cell);j++)
   for(let i=Math.floor((q.x-r)/cell);i<=Math.floor((q.x+r)/cell);i++){
    const key=id(i,j);if(!grid.has(key))grid.set(key,[]);grid.get(key).push(q);
   }
 }
 return (x,z)=>{
  const group=grid.get(id(Math.floor(x/cell),Math.floor(z/cell)));
  if(!group)return 1;
  let f=1;
  for(const q of group){f*=smooth(q.r,q.r+margin,Math.hypot(x-q.x,z-q.z));if(f===0)break;}
  return f;
 };
}
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}
// Open rock faces with a broad plateau, fractured cliff rim and talus.
 // Heights and cliff widths are metres. Used only beyond the Mars mission
 // field, so the traversable routes and rover positions remain unchanged.
export function marsEscarpment(x,z,cx,cz,r,H){
 const dx=x-cx,dz=z-cz;if(dx*dx+dz*dz>(1.35*r)**2)return 0;
 const a=Math.atan2(dz,dx),outline=1+.10*Math.sin(a*5+.9)+.055*Math.cos(a*11)+.026*Math.sin(a*23);
 const d=Math.hypot(dx,dz)/(r*outline);
 const cliff=.53*(1-smooth(.75,.86,d))+.19*(1-smooth(.86,.94,d))+.28*(1-smooth(.94,1.20,d));
 const fissure=.90+.065*Math.sin(a*13+d*4)+.035*Math.cos(a*27-d*7);
 const crown=.96+.04*Math.sin(x*.26+z*.19);
 return H*cliff*(THREE.MathUtils.lerp(crown,fissure,smooth(.55,.72,d)));
}
export function surfaceHeight(kind,half,zones=[],habitat=false){
 const moon=kind==='moon',marsMask=moon?null:createSiteFalloff(zones,1.8);
 // Distant topography, not an invented map of a specific historic landing site.
 const craters=moon?[[36,-39,11,2.1],[-42,28,14,2.6],[-70,-55,23,3.4],[78,39,19,3.1],[22,98,24,3.7]]:[[-55,-49,22,2.1],[67,64,27,3.0]];
 return (x,z)=>{
  const r=Math.hypot(x,z),a=Math.atan2(z,x);
  let h=.022*Math.sin(x*.83+Math.sin(z*.43))+.016*Math.cos(z*1.14-x*.31)+.009*Math.sin(x*2.4+z*1.6);
  if(habitat){
   h+=.16*Math.sin(x*.23+Math.sin(z*.20)*1.5)+.12*Math.cos(z*.29-x*.12)+.065*Math.sin(x*.72+z*.77);
   for(const [cx,cz,rad,depth] of craters){const d=Math.hypot(x-cx,z-cz)/rad;if(d<1.5)h+=-depth*Math.max(0,1-d*d)**2+depth*.25*Math.exp(-(((d-1)/.19)**2));}
  }
  if(marsMask)h*=marsMask(x,z);else for(const q of zones){const d=Math.hypot(x-q.x,z-q.z);h*=smooth(q.r,q.r+1.8,d);}
  // Keep the existing door/tunnel floor flush with the planetary surface.
  if(Math.abs(x)<2.0&&z< -half+3)h*=smooth(.9,2,Math.abs(x));
  const far=smooth(half+4,half+38,r);
  const broad=Math.sin(x*.071+Math.sin(z*.043)*1.6)*.9+Math.cos(z*.073-x*.019)*.7;
  h+=far*(broad*(moon?1.55:2.4)+Math.sin(x*.14+z*.13)*.45);
  h+=smooth(half+17,half+42,r)*(1-smooth(140,218,r))*
    Math.max(0,Math.sin(a*4+.3)+.52*Math.sin(a*9+1.1)+.21*Math.sin(a*21))*((moon?4:6.5)+2.5*Math.sin(r*.055));
  for(const [cx,cz,rad,depth] of craters){
   const d=Math.hypot(x-cx,z-cz)/rad;
   if(d<1.6)h+=far*(-depth*Math.max(0,1-d*d)**1.7+depth*.36*Math.exp(-(((d-1)/.19)**2)));
  }
  if(habitat){
   if(moon){
    for(const [cx,cz,rad,H] of [[70,-110,36,9],[-90,-85,33,11],[150,40,42,13]]){const d=Math.hypot(x-cx,z-cz)/rad;h+=H*(1-smooth(.02,1.20,d))*(.84+.16*Math.sin(x*.13+z*.12));}
   }else{
    // Irregular layered mesas and scarps line the horizon in every
    // direction. Keep the actual mission sites and pathways clear.
    const cliffs=[[85,-131,39,25],[-113,-106,37,30],[150,56,41,27],[-67,145,40,22],[35,174,50,24],[-170,32,45,30],[12,-175,40,21],[180,-72,42,25]];
    let rock=0;for(const [cx,cz,rad,H] of cliffs)rock+=marsEscarpment(x,z,cx,cz,rad,H);
    h+=rock*smooth(half+2,half+14,r);
   }
  }
  return h;
 };
}
function texture(file,linear,renderer,fallback=null){
 const configure=t=>{t.colorSpace=linear?THREE.NoColorSpace:THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer?.capabilities.getMaxAnisotropy()??1);return t;};
 if(!fallback)return configure(new THREE.TextureLoader().load(file,undefined,undefined,error=>console.error('Geländetextur:',file,error)));
 // Mars only: the same texture object is shared by terrain, roof and rocky
 // foundations. A valid coloured image exists even before the download and
 // remains present on a failed request, instead of a black GPU placeholder.
 // Keep the canvas dimensions fixed: WebGL2 uses immutable texture storage.
 // Replacing a 2px texture with a 1536px image after its first frame can
 // otherwise produce GL_INVALID_VALUE and leave the terrain black.
 const c=document.createElement('canvas');c.width=c.height=file.includes('mars-rock161')?512:768;const ctx=c.getContext('2d');ctx.fillStyle='rgb('+fallback.join(',')+')';ctx.fillRect(0,0,c.width,c.height);
 const t=configure(new THREE.CanvasTexture(c));t.userData.marsFallback=true;
 new THREE.ImageLoader().load(file,img=>{ctx.drawImage(img,0,0,c.width,c.height);t.userData.marsFallback=false;t.needsUpdate=true;},undefined,error=>console.error('Geländetextur (Ersatzfarbe aktiv):',file,error));return t;
}
function terrainMesh(kind,half,height,renderer,opts={}){
 // Dense near mesh, gradually coarser far mesh. Polar topology makes a round horizon.
 if(opts.grid){const [color,normal,rough]=opts.maps??MAPS[kind],palette=opts.palette;
 const map=texture(color,false,renderer,palette?.sand??null),normalMap=texture(normal,true,renderer,palette?[128,128,255]:null),roughnessMap=texture(rough,true,renderer,palette?[237,237,237]:null);
 const material=new THREE.MeshPhysicalMaterial({specularIntensity:.12,map,normalMap,roughnessMap,normalScale:new THREE.Vector2(palette?.normalScale??.63,palette?.normalScale??.63),roughness:1,metalness:0,vertexColors:true,...(palette?{emissive:0xffffff,emissiveMap:map,emissiveIntensity:palette.emissiveIntensity,envMapIntensity:.85}:{})});
 const m=new THREE.Mesh(opts.grid.geometry,material);m.name='Durchgehendes Gelände';m.receiveShadow=true;m.raycast=()=>{};return m;}
 const n=opts.segments??256,inner=opts.innerHole??0,radii=[inner>0?inner-.5:.001];for(let r=opts.radialStep??.25;r<=half+5;r+=opts.radialStep??.25)if(r>radii[0])radii.push(r);
 for(let r=half+5.8;r<SURFACE_RADIUS;r+=Math.max(.8,(r-half-5)*(kind==='mars'?.041:.065)))radii.push(r);
 radii.push(SURFACE_RADIUS);
 const p=[],uv=[],colors=[],idx=[];
 for(const r of radii)for(let j=0;j<=n;j++){
  const a=TAU*j/n,x=r*Math.cos(a),z=r*Math.sin(a),y=height(x,z);
  p.push(x,y,z);uv.push(x/(opts.tile??2.4),z/(opts.tile??2.4));
  const shade=1+.09*Math.sin(x*.38+Math.sin(z*.19))+.075*Math.cos(z*.25-x*.17)+.04*Math.sin(x*.93+z*.61);
  colors.push(shade,shade,shade);
 }
 for(let i=0;i<radii.length-1;i++)for(let j=0;j<n;j++){
  const a=i*(n+1)+j,b=a+n+1;idx.push(a,a+1,b,b,a+1,b+1);
 }
 // Explicit centre plug, covering the negligible inner ring.
 if(!inner){const center=p.length/3;p.push(0,height(0,0),0);uv.push(0,0);colors.push(1,1,1);
 for(let j=0;j<n;j++)idx.push(center,j+1,j);}
 // Mars terrain: weld the angular seam by index (keep the original grid
 // stride for sector sampling) and seal the far perimeter below ground.
 if(kind==='mars'&&!inner){
  const stride=n+1,outer=(radii.length-1)*stride;
  for(let i=0;i<idx.length;i++)if(idx[i]<radii.length*stride&&idx[i]%stride===n)idx[i]-=n;
  let bottom=Infinity;for(let i=1;i<p.length;i+=3)bottom=Math.min(bottom,p[i]);bottom-=8;
  const base=p.length/3;p.push(0,bottom,0);uv.push(0,0);colors.push(1,1,1);
  const rim=p.length/3;for(let j=0;j<n;j++){const a=outer+j;p.push(p[a*3],bottom,p[a*3+2]);uv.push(uv[a*2],uv[a*2+1]);colors.push(1,1,1);}
  for(let j=0;j<n;j++){const next=(j+1)%n,a=outer+j,b=outer+next,c=rim+j,d=rim+next;idx.push(a,b,d,a,d,c,base,c,d);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
 if(kind==='mars')g.userData.terrainGrid={radii,segments:n};
 // The replaced moon material never uses the three old terrain maps.
 if(inner){const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x585654,roughness:.95}));m.name='Durchgehendes Gelände';m.userData.terrainGrid={radii,segments:n};m.receiveShadow=true;m.raycast=()=>{};return m;}
 const [color,normal,rough]=opts.maps??MAPS[kind],palette=opts.palette;
 const map=texture(color,false,renderer,palette?.sand??null),normalMap=texture(normal,true,renderer,palette?[128,128,255]:null),roughnessMap=texture(rough,true,renderer,palette?[237,237,237]:null);
 const nScale=palette?.normalScale??(kind==='moon'?.9:.63);
 const material=new THREE.MeshPhysicalMaterial({specularIntensity:kind==='moon'?.30:.12,map,normalMap,roughnessMap,normalScale:new THREE.Vector2(nScale,nScale),roughness:1,metalness:0,vertexColors:true,...(palette?{emissive:0xffffff,emissiveMap:map,emissiveIntensity:palette.emissiveIntensity,envMapIntensity:.85}: {})});
 const m=new THREE.Mesh(g,material);m.name="Durchgehendes Gelände";m.userData.terrainGrid={radii,segments:n};m.receiveShadow=true;m.raycast=()=>{};return m;
}
// Exact original polar-triangle interpolation at the boundary of a lazy
// refined sector. No crack, overlap or vertical step at the mesh transition.
export function polarMeshSampler(geometry,fallback){
 const {radii,segments}=geometry.userData.terrainGrid??{};
 if(!radii||!segments)return fallback;
 const p=geometry.attributes.position,step=TAU/segments,stride=segments+1;
 function triangle(x,z,a,b,c){
  const ax=p.getX(a),az=p.getZ(a),bx=p.getX(b)-ax,bz=p.getZ(b)-az,cx=p.getX(c)-ax,cz=p.getZ(c)-az,det=bx*cz-bz*cx;
  if(Math.abs(det)<1e-14)return null;
  const dx=x-ax,dz=z-az,u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det;
  return u>=-1e-5&&v>=-1e-5&&u+v<=1.00001?p.getY(a)*(1-u-v)+p.getY(b)*u+p.getY(c)*v:null;
 }
 return (x,z)=>{
  const ang=(Math.atan2(z,x)+TAU)%TAU,j=Math.min(segments-1,Math.floor(ang/step));
  const r=Math.hypot(x,z)*Math.cos(ang-(j+.5)*step)/Math.cos(step*.5);
  if(r<radii[0])return triangle(x,z,radii.length*stride,j+1,j)??fallback(x,z);
  let lo=0,hi=radii.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(r>=radii[m])lo=m;else hi=m;}
  const a=lo*stride+j,b=a+stride;
  return triangle(x,z,a,a+1,b)??triangle(x,z,b,a+1,b+1)??fallback(x,z);
 };
}
// Angular sky radiance: the solar disc and forward-scattered dust share the
// actual direction of the shadow-casting light. Lunar glare is optical, not atmosphere.
function planetarySky(moon,sunDir){
 const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:true,
 uniforms:{uSun:{value:sunDir},uMoon:{value:moon?1:0}},
 vertexShader:'varying vec3 vWorld; void main(){vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:`varying vec3 vWorld;uniform vec3 uSun;uniform int uMoon;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){vec3 d=normalize(vWorld-cameraPosition);float a=acos(clamp(dot(d,uSun),-1.,1.));vec3 c;
 if(uMoon==1){
  vec2 uv=vec2(atan(d.z,d.x)/6.283185+.5,asin(d.y)/3.14159+.5)*vec2(1250.,625.);
  vec2 cell=floor(uv),f=fract(uv)-.5;float star=step(.9975,hash(cell))*exp(-dot(f,f)*110.);
  c=vec3(star*.72)+vec3(1.,.98,.92)*(2.8*exp(-a*a/.00020)+.22*exp(-a*a/.003));
  c+=vec3(16.)*(1.-smoothstep(.0043,.0054,a));
 }else{
  float y=max(0.,d.y);vec3 horizon=vec3(.60,.35,.19),high=vec3(.24,.14,.095);
  c=mix(horizon,high,smoothstep(0.,.9,y));
  float forward=exp(-a*a/.025);c=mix(c,vec3(.20,.44,.76),forward*.92);
  c+=vec3(.25,.52,1.)*(.85*exp(-a*a/.0018));
  c+=vec3(.32,1.5,3.5)*(1.-smoothstep(.0030,.0044,a));
 }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(SURFACE_RADIUS+25,64,40),m);mesh.name='Planetarischer Himmel';mesh.renderOrder=-100;mesh.raycast=()=>{};return mesh;
}
// Spatial lookup of visible rocks, used by footprints. Each entry encloses
// the actual projected rock geometry, not the whole terrain cell.
export function createRockMask(cell=2){
 const cells=new Map(),key=(i,j)=>i+','+j;
 return {add(x,z,r){
  const e={x,z,r};for(let j=Math.floor((z-r)/cell);j<=Math.floor((z+r)/cell);j++)for(let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++){const k=key(i,j);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(e);}
 },contains(x,z,margin=0){
  for(let j=Math.floor((z-margin)/cell);j<=Math.floor((z+margin)/cell);j++)for(let i=Math.floor((x-margin)/cell);i<=Math.floor((x+margin)/cell);i++)for(const e of cells.get(key(i,j))??[]){if((x-e.x)**2+(z-e.z)**2<=(e.r+margin)**2)return true;}
  return false;
 }};
}
function addRocks(root,kind,half,height,zones,excluded,engine,palette=null,groundMaterial=null,broadMars=false){
 const rockMask=createRockMask();
 const rnd=random(kind==='moon'?3491:93619),mars=kind==='mars';
 const shapes=[];
 for(let s=0;s<5;s++){
  const g=new THREE.IcosahedronGeometry(1,mars&&s!==0?1:2),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   // Deterministic per vertex: shared corners stay joined.
   const q=1+.21*Math.sin(x*12.6+y*11.9+z*8.1+s*2.1)+.11*Math.cos(x*21-z*12+s);
   if(mars){
    // Flat bedding planes and asymmetric broken edges rather than rounded
    // boulders. Subdivision keeps the smaller fractures visible up close.
    const yy=y*q,ledge=Math.abs(yy)>.40?Math.sign(yy)*(.40+(Math.abs(yy)-.40)*.56):yy;
    p.setXYZ(i,x*q,ledge*(.59+(s%3)*.045),z*q*(.83+.10*Math.sin(s)));
   }else p.setXYZ(i,x*q,y*q*.65,z*q);
  }
  g.computeVertexNormals();shapes.push(g);
 }
 const stoneMap=mars?texture('./assets/surface/mars-rock161.webp',false,engine?.renderer,[174,165,150]):null;
 const rockMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.94,flatShading:true,...(mars?{map:stoneMap}:palette?{emissive:palette.rockGlow,emissiveIntensity:.12}: {})});
 const groups=shapes.map(g=>new THREE.InstancedMesh(g,rockMat,mars?1250:350));
 const counts=groups.map(()=>0),dummy=new THREE.Object3D(),color=new THREE.Color();
 for(let i=0;i<(mars?6400:1500);i++){
  const r=2+Math.sqrt(rnd())*(half+(mars&&i<4800?3:60)),a=rnd()*TAU,x=r*Math.cos(a),z=r*Math.sin(a);
  if(mars&&rnd()>(broadMars?.22+.73*marsGeology(x,z).rock:.45+.55*Math.abs(Math.sin(x*.16+Math.sin(z*.12))*Math.sin(z*.18+x*.06))))continue;
  if(z < -half+5&&Math.abs(x)<3.8||zones.some(q=>Math.hypot(x-q.x,z-q.z)<q.r+1)||excluded?.(x,z))continue;
  if(mars&&broadMars&&Math.max(Math.abs(height(x+.4,z)-height(x-.4,z)),Math.abs(height(x,z+.4)-height(x,z-.4)))>.64)continue;
  const k=Math.floor(rnd()*groups.length),group=groups[k];if(counts[k]>=group.count)continue;
  const near=r<half+3,scale=near?(mars?.046+.68*rnd()**3:.018+.43*rnd()**4):.14+1.35*rnd()**3;
  dummy.position.set(x,height(x,z)+(mars?scale*.035:scale*.22),z);dummy.rotation.set((rnd()-.5)*.6,rnd()*TAU,(rnd()-.5)*.7);
  dummy.scale.set(scale*(.7+rnd()*.8),scale*(.5+rnd()*.55),scale*(.7+rnd()*.8));dummy.updateMatrix();
  const c=.75+rnd()*.36;
  color.set(mars?[0xecdfd0,0xbdbdb6,0xf6e3c6,0xe1c9aa,0xa9a29b][Math.floor(rnd()*5)]:palette?palette.rocks[Math.floor(rnd()*palette.rocks.length)]:0x777570).multiplyScalar(c);
  if(mars){const r=1.06*Math.max(dummy.scale.x,dummy.scale.z);rockMask.add(x,z,r);}
  group.setMatrixAt(counts[k],dummy.matrix);group.setColorAt(counts[k]++,color);
  if(near&&scale>.24&&engine){const b=new THREE.Box3().setFromCenterAndSize(dummy.position,new THREE.Vector3(scale*1.35,scale*.9,scale*1.35));engine.furniture.push(b);}
 }
 groups.forEach((g,i)=>{g.count=counts[i];g.castShadow=true;g.receiveShadow=true;g.raycast=()=>{};g.instanceMatrix.needsUpdate=true;if(g.instanceColor)g.instanceColor.needsUpdate=true;root.add(g);});
 // Fine gravel in discrete stony patches, instanced low-poly, no expensive
 // individual colliders or shadow-casting passes for millimetre-scale grains.
 if(mars){
  const g=new THREE.IcosahedronGeometry(1,0),p=g.attributes.position;
  if(broadMars){for(let k=0;k<p.count;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k),q=1+.22*Math.sin(x*13+y*7+z*11);p.setXYZ(k,x*q,y*q*.76,z*q);}g.computeVertexNormals();}
  const gravelMaterial=broadMars?new THREE.MeshStandardMaterial({color:0xffffff,roughness:.96,flatShading:true}):rockMat;
  const gravel=new THREE.InstancedMesh(g,gravelMaterial,10500);let j=0,i=0;
  gravel.name=broadMars?'Mars · Basaltgeröll und Schuttkegel':'Feingeröll';gravel.count=0;gravel.castShadow=false;gravel.receiveShadow=true;gravel.raycast=()=>{};
  gravel.boundingSphere=new THREE.Sphere(new THREE.Vector3(),half+30);root.add(gravel);
  if(broadMars){
   // Populate the existing single gravel batch first with 800 angular
   // fragments on the talus and road shoulders. No new colliders or passes.
   const seed=random(239811),palette=[0x3b2b23,0x704632,0x8b5338,0xa86e4f,0x523b31];
   for(let attempt=0;attempt<70000&&j<800;attempt++){
    const r=Math.sqrt(seed())*(half-1),a=seed()*TAU,x=r*Math.cos(a),z=r*Math.sin(a);
    if(excluded?.(x,z)||zones.some(q=>Math.hypot(x-q.x,z-q.z)<q.r+.65))continue;
    const y=height(x,z),dx=(height(x+.4,z)-height(x-.4,z))/.8,dz=(height(x,z+.4)-height(x,z-.4))/.8,grade=Math.hypot(dx,dz);
    if(grade>.65||y>5.4)continue;
    const up=Math.max(height(x+3,z),height(x-3,z),height(x,z+3),height(x,z-3))-y,road=marsRoadDistance(x,z);
    if(up<.45&&!(road>3&&road<5.6))continue;
    const t=.034+.17*seed()**1.9;
    dummy.position.set(x,y+t*.11,z);dummy.rotation.set((seed()-.5)*.55,seed()*TAU,(seed()-.5)*.55);
    dummy.scale.set(t*(.85+seed()*.6),t*(.42+seed()*.28),t*(.7+seed()*.5));dummy.updateMatrix();
    gravel.setMatrixAt(j,dummy.matrix);gravel.setColorAt(j++,color.set(palette[Math.floor(seed()*palette.length)]));
   }
   gravel.count=j;gravel.instanceMatrix.needsUpdate=true;if(gravel.instanceColor)gravel.instanceColor.needsUpdate=true;
  }
  function growGravel(budget=broadMars?350:950){
   if(i>=24000||j>=10500)return;
   const from=j,end=Math.min(24000,i+budget);
   for(;i<end&&j<10500;i++){
   const r=2+Math.sqrt(rnd())*(half+3),a=rnd()*TAU,x=r*Math.cos(a),z=r*Math.sin(a);
   if(rnd()>(broadMars?.17+.78*marsGeology(x,z).rock:.36+.58*Math.abs(Math.sin(x*.23+Math.sin(z*.25))*Math.cos(z*.19+x*.07)))||excluded?.(x,z)||zones.some(q=>Math.hypot(x-q.x,z-q.z)<q.r+.5))continue;
   if(broadMars&&Math.max(Math.abs(height(x+.25,z)-height(x-.25,z)),Math.abs(height(x,z+.25)-height(x,z-.25)))>.40)continue;
   const t=.012+.065*rnd()**2;dummy.position.set(x,height(x,z)+t*.17,z);dummy.rotation.set(rnd()*.4,rnd()*TAU,rnd()*.4);dummy.scale.set(t*(.8+rnd()*.6),t*.48,t*(.75+rnd()*.55));dummy.updateMatrix();
   gravel.setMatrixAt(j,dummy.matrix);gravel.setColorAt(j++,color.set((broadMars?[0x644738,0x96705a,0x81543d,0x513c31]:[0xc0b7a9,0xaba69c,0xdbccb4,0x8e8b85])[Math.floor(rnd()*4)]));
   }
   gravel.count=j;if(j>from){gravel.instanceMatrix.addUpdateRange(from*16,(j-from)*16);gravel.instanceMatrix.needsUpdate=true;if(gravel.instanceColor){gravel.instanceColor.addUpdateRange(from*3,(j-from)*3);gravel.instanceColor.needsUpdate=true;}}
  }
  // Generate in small batches while the player is still in the habitat.
  // No delayed rock collisions: only tiny decorative gravel expands here.
  if(engine)rockMask.update=growGravel;else growGravel(24000);
 }
 return rockMask;
}
// A simple outdoor PBR environment (only sky and regolith, not an indoor RoomEnvironment).
function surfaceEnvironment(engine,kind){
 const old=engine.scene.environment,intensity=engine.scene.environmentIntensity;
 let target;
 try{
  const scene=new THREE.Scene();scene.background=new THREE.Color(kind==='moon'?0x020202:0x9c6549);
  const g=new THREE.SphereGeometry(10,32,16,0,TAU,Math.PI/2,Math.PI/2);
  const ground=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:kind==='moon'?0x686766:0x976344,side:THREE.BackSide}));scene.add(ground);
  const bright=new THREE.Mesh(new THREE.SphereGeometry(.75,16,12),new THREE.MeshBasicMaterial({color:new THREE.Color(5,4.7,4.2),toneMapped:false}));bright.position.set(-6,8,4);scene.add(bright);
  const pmrem=new THREE.PMREMGenerator(engine.renderer);try{target=pmrem.fromScene(scene,.025);engine.scene.environment=target.texture;engine.scene.environmentIntensity=kind==='moon'?.55:.85;}finally{pmrem.dispose();g.dispose();ground.material.dispose();bright.geometry.dispose();bright.material.dispose();}
 }catch(error){console.error('Gelände-PBR-Umgebung:',error);}
 return ()=>{engine.scene.environment=old;engine.scene.environmentIntensity=intensity;target?.dispose();};
}
export function surfaceRoom(engine,{kind,half,zones=[],excluded,habitat=false,terrainOptions={}}){
 const scene=engine.scene,prev={far:engine.camera.far,bg:scene.background,fog:scene.fog,ambient:engine.ambientLight.intensity,main:engine.mainLight.intensity,fill:engine.fillLight.intensity};
 engine.setMainTableVisible(false);engine.roomHalf=half;engine.circularWalk=true;engine.doorShiftZ=8.5-half;
 engine.roomShell.forEach(o=>o.visible=false);for(const {object,z} of engine.portalParts)object.position.z=z+engine.doorShiftZ;
 const moon=kind==='moon',optimized=moon&&habitat,baseHeight=surfaceHeight(kind,half,zones,habitat),rawHeight=terrainOptions.height?((x,z)=>terrainOptions.height(baseHeight(x,z),x,z)):baseHeight;
 const grid=moon?null:createMarsTerrainGrid(rawHeight,terrainOptions.tile),height=grid?.height??rawHeight;engine.groundHeight=height;engine.interactionReach=2.1;
 scene.background=new THREE.Color(moon?0x020202:0xc1a98d);
 scene.fog=moon?null:new THREE.FogExp2(terrainOptions.fogColor??0xb17b58,terrainOptions.fogDensity??.010);
 engine.camera.far=SURFACE_RADIUS+40;engine.camera.updateProjectionMatrix();
 engine.ambientLight.intensity=0;engine.mainLight.intensity=0;engine.fillLight.intensity=0;
 // The inherited lab lights have zero intensity, but their shader slots and
 // spotlight shadow pass still cost GPU time. Disable only for this level.
 const oldVisibility=habitat?[engine.ambientLight,engine.mainLight,engine.fillLight].map(l=>[l,l.visible]):[];
 oldVisibility.forEach(([l])=>l.visible=false);
 const root=new THREE.Group();root.name=moon?'Mondoberfläche':'Marsoberfläche';engine.add(root,{solid:false});
 const sunDir=new THREE.Vector3(moon?-.72:-.55,moon?Math.hypot(.72,.84)*Math.tan(Math.PI/12):.145,-.84).normalize();
 root.add(planetarySky(moon,sunDir));
 const earthTextures=moon?createEarthTextures({renderer:engine.renderer}):null;
 if(moon){
  const rng=random(1969),p=[],col=[];for(let i=0;i<2100;i++){const y=rng()*.98+.02,a=rng()*TAU,r=Math.sqrt(1-y*y),c=.18+rng()*.48;p.push(230*r*Math.cos(a),230*y,230*r*Math.sin(a));col.push(c,c,c*1.05);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));sg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));const star=new THREE.Points(sg,new THREE.PointsMaterial({vertexColors:true,size:1.15,sizeAttenuation:false,transparent:true,opacity:.82,fog:false,depthWrite:false,toneMapped:false}));star.raycast=()=>{};root.add(star);
  const map=earthTextures.get();const earth=new THREE.Mesh(new THREE.SphereGeometry(3.65,64,40),litMaterial(map,{earth:true,cloud:earthTextures.clouds()}));earth.material.uniforms.sunDir.value.copy(sunDir);earth.position.set(146,40,-163);earth.name="Erde am Mondhorizont";root.add(earth);earth.raycast=()=>{};}
 // The inner square is already covered by the sector grid. The original outer
 // polar mesh no longer sends invisible interior triangles to the GPU.
 const terrain=terrainMesh(kind,half,height,engine.renderer,optimized?{...terrainOptions,innerHole:Math.ceil((half+4)/12)*12}:{...terrainOptions,grid});root.add(terrain);
 // Sunlight and shadows: very directional on the airless Moon, softer on Mars.
 const hemi=new THREE.HemisphereLight(moon?0xd5d2cb:0xf6e0d1,moon?0x65605a:0xb89578,moon?0:terrainOptions.hemiIntensity??.85);if(!optimized)root.add(hemi);
 const sun=new THREE.DirectionalLight(moon?0xfffaf3:0xbfd6ff,moon?7.0:2.15);sun.position.copy(sunDir).multiplyScalar(150);sun.target.position.set(0,0,0);root.add(sun,sun.target);
 sun.castShadow=true;const d=half+4;Object.assign(sun.shadow.camera,{left:-d,right:d,top:d,bottom:-d,near:1,far:310});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=moon?-.00008:-.00018;sun.shadow.normalBias=moon?.008:.024;sun.shadow.radius=moon?1:2;
 const rocks=addRocks(root,kind,half,height,zones,excluded,habitat?engine:null,terrainOptions.palette??null,terrain.material,terrainOptions.broadMars??false);
 let regolith=moon&&habitat?createRegolith(engine.renderer,{root,height,half:half+4,sector:12,resolution:1024,outer:terrain,photoURL:APOLLO_REGOLITH,optimizeMoon:optimized,packedAtlasURL:MOON_PACKED_ATLAS}):null;
 // Historical, fixed boot trail now uses the very same displaced soil as player prints.
 if(moon&&regolith){const r=random(19690720);for(const [sx,sz,n,a] of [[0,4.8,17,.30],[1.1,8.4,11,-1.04]])for(let i=0;i<n;i++){
   const x=sx+Math.sin(a)*i*.44+(i%2?1:-1)*.135+(.5-r())*.045,z=sz+Math.cos(a)*i*.44+(.5-r())*.06;
   regolith.stamp(x,z,Math.sin(a),Math.cos(a),{depth:.018});
 }}
 // The lunar environment intensity was already zero; removing the unused
 // cube map avoids PMREM generation and invisible IBL work on every material.
 const originalEnv=scene.environment,originalEnvIntensity=scene.environmentIntensity;
 const restoreEnv=optimized?()=>{scene.environment=originalEnv;scene.environmentIntensity=originalEnvIntensity;}:surfaceEnvironment(engine,kind);
 if(optimized)scene.environment=null;
 const shadowCache=(optimized||terrainOptions.broadMars)?createLunarShadowCache(sun,scene):null;
 // Lunar soil has no atmospheric/environment fill; the cabin's lights remain.
 if(moon)engine.scene.environmentIntensity=0;
 return {root,height,terrain,rockAt:(x,z,margin=0)=>rocks.contains(x,z,margin),get regolith(){return regolith;},sun,sunDirection:sunDir.clone(),
  updateLunarRendering(dt){
   if(!optimized)return;
   const p=engine.camera.position;regolith.updateDetail(p.x,p.z,p.y);
   shadowCache.update(dt,regolith.revision);
  },
  updateMarsRendering(dt=0){if(!moon&&regolith){const p=engine.camera.position;rocks.update?.();regolith.updateDetail(p.x,p.z,p.y);shadowCache?.update(dt,regolith.revision);}},
  enableMarsRegolith(){
   if(moon||!habitat||regolith)return regolith;
   // Roof and launch pad have already cloned the original mapped material.
   // Only the actual exposed terrain is upgraded; mesh sectors are lazy.
   regolith=createRegolith(engine.renderer,{kind:'mars',root,height,half:half+4,sector:8,resolution:1024,detailSegments:128,outer:terrain,atlasURLs:terrainOptions.broadMars?['./assets/surface/mars-landscape167-albedo.webp','./assets/surface/mars-landscape167-packed.webp']:MARS_ATLASES,broadMars:!!terrainOptions.broadMars,sparse:true,baseMeshHeight:height});
   return regolith;
  },restore(){
  earthTextures?.dispose();shadowCache?.dispose();regolith?.dispose();restoreEnv();oldVisibility.forEach(([l,visible])=>l.visible=visible);scene.background=prev.bg;scene.fog=prev.fog;engine.camera.far=prev.far;engine.camera.updateProjectionMatrix();engine.ambientLight.intensity=prev.ambient;engine.mainLight.intensity=prev.main;engine.fillLight.intensity=prev.fill;engine.setPlanetariumMode(false);
 }};
}
// Surface-conforming decal, with no collision and no floating rectangle.
function strip(root,height,texture,point,width,segments=120){
 const p=[],uv=[],idx=[];
 for(let i=0;i<=segments;i++){
  const t=i/segments;
  for(const side of [-1,1]){
   const a=point(t,side*width/2);p.push(a[0],height(a[0],a[1])+.009,a[1]);uv.push((side+1)/2,1-t);
  }
  if(i<segments){const a=2*i;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:texture,transparent:true,depthWrite:false,roughness:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 m.receiveShadow=true;m.raycast=()=>{};m.renderOrder=1;root.add(m);return m;
}
function trackTexture(style,length,pitch){
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=2048;const c=canvas.getContext('2d'),W=128,H=2048,rnd=random(9264+style.length);
 const grad=c.createLinearGradient(0,0,W,0);grad.addColorStop(0,'rgba(69,39,26,0)');grad.addColorStop(.13,'rgba(69,44,32,.61)');grad.addColorStop(.5,'rgba(78,49,34,.52)');grad.addColorStop(.87,'rgba(69,44,32,.61)');grad.addColorStop(1,'rgba(69,39,26,0)');c.fillStyle=grad;c.fillRect(0,0,W,H);
 const rows=length/pitch;
 for(let i=0;i<rows;i++){
  const y=(i+.4)*H/rows,thick=Math.max(2,H/rows*.21);
  c.lineCap='round';c.lineWidth=thick;c.strokeStyle='rgba(60,37,25,.82)';c.beginPath();c.moveTo(11+rnd()*3,y);
  if(style==='perseverance')c.quadraticCurveTo(W*.52,y+thick*1.2,W-12,y-thick*.30);
  else if(style==='mer'){c.lineTo(W*.50,y+thick*1.75);c.lineTo(W-12,y-thick*.2);}
  else c.lineTo(W-12,y+thick*.25);
  c.stroke();c.lineWidth=thick*.40;c.strokeStyle='rgba(218,145,88,.57)';c.stroke();
 }
 // Fine grains and loose dust in the compressed band.
 for(let i=0;i<10000;i++){const x=8+rnd()*112,y=rnd()*H;c.fillStyle=rnd()<.45?'rgba(69,36,19,.13)':'rgba(224,155,103,.14)';c.fillRect(x,y,1+rnd()*2,1+rnd()*2);}
 c.globalCompositeOperation='destination-in';const fade=c.createLinearGradient(0,0,0,H);fade.addColorStop(0,'rgba(255,255,255,1)');fade.addColorStop(.78,'rgba(255,255,255,1)');fade.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=fade;c.fillRect(0,0,W,H);
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
export function wheelTracks(world,ex,track){
 // Native contact coordinates from the uploaded GLBs, transformed by the
 // exact same uniform scale and centre correction as the real rover.
 const {meta,modelScale:k,modelBounds:b}=ex,center=b.getCenter(new THREE.Vector3()),yaw=meta.yaw??0;
 const rear=(track.rear-center.z)*k,gauge=track.gauge*k,width=track.width*k,length=track.length??9;
 const tex=trackTexture(track.style,length,track.pitch*k);
 for(const sign of [-1,1]){
  const point=(t,offset)=>{
   const x=sign*gauge+offset+(track.curve??.6)*t*t,z=rear-t*length;
   return [meta.x+x*Math.cos(yaw)+z*Math.sin(yaw),meta.z-x*Math.sin(yaw)+z*Math.cos(yaw)];
  };
  strip(world.root,world.height,tex,point,width,Math.ceil(length/.07));
 }
}
function bootPrintTexture(){
 const cv=document.createElement('canvas');cv.width=96;cv.height=192;const c=cv.getContext('2d'),rnd=random(6472);
 c.beginPath();c.moveTo(48,9);c.bezierCurveTo(12,8,12,30,13,58);c.lineTo(22,155);c.quadraticCurveTo(23,179,47,182);c.quadraticCurveTo(75,182,75,151);c.lineTo(83,59);c.quadraticCurveTo(87,10,48,9);c.closePath();
 c.fillStyle='rgba(53,50,47,.62)';c.fill();c.save();c.clip();
 for(let i=0;i<10;i++){const y=16+i*16;c.fillStyle='rgba(43,40,37,.82)';c.fillRect(10,y,75,7);c.fillStyle='rgba(204,196,186,.64)';c.fillRect(10,y+7,75,3);}
 for(let i=0;i<1000;i++){c.fillStyle=rnd()<.5?'rgba(42,41,39,.15)':'rgba(190,186,180,.19)';c.fillRect(10+rnd()*76,8+rnd()*178,1+rnd()*3,1+rnd()*3);}
 c.restore();const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
export function lunarFootprints(world){
 const tex=bootPrintTexture(),rnd=random(19690720);
 // A short alternating boot-print trail from the LM ladder, plus a branch.
 // These initial historical-style traces are independent of the player trail.
 for(const [sx,sz,count,heading] of [[0,4.8,17,.30],[1.1,8.4,11,-1.04]]){
  for(let i=0;i<count;i++){
   const a=heading+Math.sin(i*.17)*.10,x=sx+Math.sin(heading)*i*.44+(i%2?1:-1)*.135+(.5-rnd())*.045,
    z=sz+Math.cos(heading)*i*.44+(.5-rnd())*.06;
   const g=new THREE.PlaneGeometry(.20,.36,3,5);g.rotateX(-Math.PI/2);g.rotateY(a+(i%2?.06:-.06));g.translate(x,0,z);
   const p=g.attributes.position;for(let j=0;j<p.count;j++)p.setY(j,world.height(p.getX(j),p.getZ(j))+.009);g.computeVertexNormals();
   const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
   m.receiveShadow=true;m.raycast=()=>{};m.renderOrder=1;world.root.add(m);
  }
 }
}
