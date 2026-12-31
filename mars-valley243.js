// Local, seamless Mars sedimentology. All lengths in metres. Generated once
// on level load, with mipmaps; no texture download, atlas borders or UV seams.
import {THREE} from './engine.js?v=5.25';
import {marsValleyWave,marsRoadDistance,MAX_SLOPE,MAX_WALKABLE_HEIGHT} from './mars-terrain243.js';

const TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}
const PALE=[212,155,122],SEDIMENT=[194,132,99],FISSURE=[140,85,59],DUST_LIGHT=[182,119,84],DUST_DARK=[156,92,60];

export function createMarsValleyTextures(renderer){
 const n=1024,mask=n-1,N=n*n;
 const tex=(data,srgb)=>{
  const t=new THREE.DataTexture(data,n,n);
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;
  t.generateMipmaps=true;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t;
 };
 function bake(mode){
  const tile=mode==='plate'?8.4:mode==='sand'?2.8:3.6;
  const rng=random(mode==='plate'?243112:mode==='sand'?243114:243116);
  const heights=new Float32Array(N),ao=new Float32Array(N),rough=new Float32Array(N),rgb=new Uint8Array(N*4),packed=new Uint8Array(N*4);
  const index=(x,y)=>(y&mask)*n+(x&mask);
  // Six irregular Voronoi cells per 8.4 m edge: nominal diameter 1.4 m.
  // Periodic jitter, a staggered row layout and smoothly distorted coordinates
  // form non-square slabs with narrow fracture gaps rather than square tiles.
  const cells=6,step=tile/cells,seeds=[];
  for(let y=0;y<cells;y++)for(let x=0;x<cells;x++)seeds.push({x:.20+.60*rng(),y:.17+.66*rng(),tone:rng(),relief:.010+.016*rng(),weight:(rng()-.5)*.25,burial:rng()});
  function seedAt(x,y){return seeds[((y%cells+cells)%cells)*cells+(x%cells+cells)%cells];}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=y*n+x,k=i*4,u=x/n*TAU,v=y/n*TAU;
   const fine=(rng()-.5),broad=.5+.21*Math.sin(3*u+2*v)+.19*Math.cos(2*u-3*v);
   if(mode==='plate'){
    const px=x/n*tile+.11*Math.sin(3*v+u)+.032*Math.sin(11*v+5*u)+.016*Math.sin(31*v+19*u);
    const py=y/n*tile+.08*Math.sin(4*u-2*v)+.029*Math.cos(9*u-11*v)+.016*Math.sin(21*u-27*v);
    const ix=Math.floor(px/step),iy=Math.floor(py/step);
    let d1=Infinity,d2=Infinity,ax=0,ay=0,bx=0,by=0,tone=.5,relief=.018,burial=0.;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     const cx=ix+dx,cy=iy+dy,q=seedAt(cx,cy);
     const sx=(cx+q.x+(cy%2===0?0:.13))*step,sy=(cy+q.y)*step;
     const d=(px-sx)**2+(py-sy)**2-q.weight*step*step;
     if(d<d1){d2=d1;bx=ax;by=ay;d1=d;ax=sx;ay=sy;tone=q.tone;relief=q.relief;burial=q.burial;}
     else if(d<d2){d2=d;bx=sx;by=sy;}
    }
    const edge=(d2-d1)/(2*Math.max(.001,Math.hypot(ax-bx,ay-by)));
    // Filled fracture, chamfer then broad top. The height map is in metres.
    const drift=.5+.27*Math.sin(2*u-3*v+.4*Math.sin(u))+.19*Math.cos(5*u+v);
    // Variable-width, partially sand-filled fractures and softly buried
    // slabs create discontinuous exposed bedrock, not uniform paving.
    const fractureWidth=.021+.042*(.5+.5*Math.sin(7*u+9*v))**2+.08*smooth(.55,.90,drift);
    const chamfer=smooth(fractureWidth*.30,fractureWidth+.035,edge);
    const buried=smooth(.55,.90,drift)*(.30+.70*smooth(.35,.86,burial));
    const top=chamfer*(1-.91*buried);
    const thinBed=.0011*Math.sin(31*v+2*u+.35*Math.sin(4*u)+tone*14);
    const fineFissure=(1-smooth(.012,.046,Math.abs(Math.sin(5*u+7*v+.13*Math.sin(8*v)+tone*4))))*smooth(.65,.96,tone)*top;
    heights[i]=top*(relief+thinBed+.0006*fine)-fineFissure*.004;
    const seamCore=1-smooth(.005,.018+fractureWidth*.12,edge);
    ao[i]=1-.19*seamCore*(1-buried)-fineFissure*.10;
    rough[i]=mix(.965,.91,top);
    const variation=4.4*fine+3.4*(broad-.5)+1.05*Math.sin(31*v+2*u+tone*14);
    for(let c=0;c<3;c++){
     const gap=mix(DUST_LIGHT[c],FISSURE[c],seamCore*(.40+.60*(1-buried)));
     rgb[k+c]=clamp(mix(gap,mix(SEDIMENT[c],PALE[c],.10+.90*tone),top)+variation-fineFissure*8,0,255);
    }
   }else{
    const ripples=Math.sin(13*v+3*u+.91*Math.sin(2*u)+.7*Math.sin(3*v)+.27*Math.sin(4*u-2*v));
    heights[i]=.00095*ripples+.00033*fine;
    rough[i]=.96;ao[i]=1;
    for(let c=0;c<3;c++)rgb[k+c]=clamp(mix(DUST_DARK[c],DUST_LIGHT[c],clamp(.28+.65*broad))+1.5*ripples+2.4*fine,0,255);
   }
   rgb[k+3]=255;
  }
  if(mode==='gravel'){
   // Sparse embedded 1–6 cm chips in dust, NEVER a continuous gravel carpet.
   for(let j=0;j<2100;j++){
    const x=Math.floor(rng()*n),y=Math.floor(rng()*n),r=1.3+8.2*rng()**2.6,aspect=.45+.48*rng(),a=rng()*TAU,cs=Math.cos(a),sn=Math.sin(a);
    const col=rng()<.23?[101,82,69]:[176+14*rng(),116+11*rng(),84+9*rng()],extent=Math.ceil(r*1.2);
    for(let dy=-extent;dy<=extent;dy++)for(let dx=-extent;dx<=extent;dx++){
     const xx=(cs*dx+sn*dy)/r,yy=(-sn*dx+cs*dy)/(r*aspect),theta=Math.atan2(yy,xx);
     const dist=Math.hypot(xx,yy)/(.88+.13*Math.cos(theta*5+a));
     if(dist>=1)continue;
     const i=index(x+dx,y+dy),k=i*4,f=1-smooth(.66,1,dist),h=.0018+.006*r/9;
     heights[i]+=h*f;rough[i]=.93;ao[i]=Math.min(ao[i],1-.13*(1-f));
     for(let c=0;c<3;c++)rgb[k+c]=mix(rgb[k+c],col[c],f*.83);
    }
   }
  }
  const unit=tile/n;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=index(x,y),k=i*4;
   // Central differences with wrapped texels: no border derivative seam.
   const dx=(heights[index(x+1,y)]-heights[index(x-1,y)])/(2*unit);
   const dz=(heights[index(x,y+1)]-heights[index(x,y-1)])/(2*unit);
   packed[k]=Math.round(127.5*(1-clamp(dx,-1,1)));
   packed[k+1]=Math.round(127.5*(1-clamp(dz,-1,1)));
   packed[k+2]=Math.round(255*rough[i]);packed[k+3]=Math.round(255*clamp(ao[i],.64,1));
  }
  return {color:tex(rgb,true),packed:tex(packed,false)};
 }
 return {plate:bake('plate'),sand:bake('sand'),gravel:bake('gravel')};
}

// Angular rock meshes with vertex-colour dust on the upper facets. The unit
// geometry is normalised to 1 m across its largest local footprint axis.
function fragmentGeometry(flat){
 const geo=new THREE.IcosahedronGeometry(1,flat?0:1),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.18*Math.sin(x*7.7+y*6.2+z*4.7)+.10*Math.cos(z*9.1-x*6.3);
  const yy=y*k;
  p.setXYZ(i,x*k,Math.sign(yy)*Math.min(Math.abs(yy),.65)+(flat?.04:.12)*Math.sin(x*3.7+z*4.2),z*k*.89);
 }
 geo.computeBoundingBox();const size=geo.boundingBox.getSize(new THREE.Vector3());const center=geo.boundingBox.getCenter(new THREE.Vector3());
 geo.translate(-center.x,-center.y,-center.z);geo.scale(1/Math.max(size.x,size.z),1/size.y,1/Math.max(size.x,size.z));
 geo.computeVertexNormals();const col=[],low=new THREE.Color(flat?0x9d6348:0x4a423d),high=new THREE.Color(flat?0xb87c5a:0x947963),c=new THREE.Color();
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),x=p.getX(i),z=p.getZ(i);
  c.copy(low).lerp(high,smooth(-.10,.49,y)*(flat?.94:.65)).multiplyScalar(.93+.07*Math.sin(x*21+z*17));
  col.push(c.r,c.g,c.b);
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeBoundingSphere();return geo;
}
export function addMarsValleyStones(root,height,half,zones,excluded,rockMask){
 const rng=random(243619),dummy=new THREE.Object3D(),color=new THREE.Color(),counts=[320,680],batches=[];
 const shared=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.94,metalness:.02,flatShading:true});
 for(let kind=0;kind<2;kind++){
  const flat=kind===1,mesh=new THREE.InstancedMesh(fragmentGeometry(flat),shared,counts[kind]);
  mesh.name=flat?'Mars · 680 flache Sedimentsplitter':'Mars · 320 kantige Basaltbrocken';
  mesh.castShadow=false;mesh.receiveShadow=true;mesh.raycast=()=>{};
  let count=0;
  for(let attempt=0;count<counts[kind]&&attempt<100000;attempt++){
   const radius=Math.sqrt(rng())*(half-1),angle=rng()*TAU,x=radius*Math.cos(angle),z=radius*Math.sin(angle);
   if(excluded?.(x,z)||zones.some(q=>(x-q.x)**2+(z-q.z)**2<(q.r+.75)**2))continue;
   const y=height(x,z),dx=(height(x+.3,z)-height(x-.3,z))/.6,dz=(height(x,z+.3)-height(x,z-.3))/.6,slope=Math.hypot(dx,dz);
   if(y>MAX_WALKABLE_HEIGHT||slope>MAX_SLOPE||y<-.9)continue;
   const road=marsRoadDistance(x,z);
   if(road<1.2)continue;
   const toe=Math.max(height(x+3,z),height(x-3,z),height(x,z+3),height(x,z-3))-y;
   const ridge=smooth(-.20,.47,marsValleyWave(x,z)),shoulder=smooth(1.5,2.8,road)*(1-smooth(4.5,7.0,road));
   // More stones near exposed bedrock and at the lower slope/road margins,
   // but large open sandy areas remain visibly fine and almost stone-free.
   if(rng()>(flat?.14+.35*ridge:.10+.19*ridge)+.37*smooth(.18,.85,toe)+.24*shoulder)continue;
   const d=flat?.05+.15*rng():.15+.30*rng()**1.35;
   const w=d*(.75+.25*rng()),h=d*(flat?.16+.14*rng():.50+.20*rng());
   const lift=h*.33;
   dummy.position.set(x,y+lift,z);dummy.rotation.set((rng()-.5)*.38,rng()*TAU,(rng()-.5)*.38);
   dummy.scale.set(d,h,w);dummy.updateMatrix();
   mesh.setMatrixAt(count,dummy.matrix);mesh.setColorAt(count,color.setScalar(.83+.30*rng()));
   rockMask.add(x,z,d*.54);count++;
  }
  if(count!==counts[kind])console.warn('Mars: verfügbare Geröllplätze',count,counts[kind]);
  mesh.count=count;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);batches.push(mesh);
 }
 return batches;
}

export const MARS_VALLEY_GLSL=`
uniform sampler2D mvPlateColor,mvPlatePacked,mvSandColor,mvSandPacked,mvGravelColor,mvGravelPacked;
struct MVSample{vec3 color,grain;float rough,ao;};
MVSample mvTri(sampler2D albedo,sampler2D packedMap,vec3 p,vec3 dx,vec3 dy,vec3 weights){
 MVSample s;s.color=vec3(0.);s.grain=vec3(0.);s.rough=0.;s.ao=0.;
 if(weights.y>.001){
  vec4 g=textureGrad(packedMap,p.xz,dx.xz,dy.xz);
  s.color+=textureGrad(albedo,p.xz,dx.xz,dy.xz).rgb*weights.y;
  s.grain+=vec3(g.r*2.-1.,0.,g.g*2.-1.)*weights.y;s.rough+=g.b*weights.y;s.ao+=g.a*weights.y;
 }
 if(weights.x>.001){
  vec4 g=textureGrad(packedMap,p.zy,dx.zy,dy.zy);
  s.color+=textureGrad(albedo,p.zy,dx.zy,dy.zy).rgb*weights.x;
  s.grain+=vec3(0.,g.g*2.-1.,g.r*2.-1.)*weights.x;s.rough+=g.b*weights.x;s.ao+=g.a*weights.x;
 }
 if(weights.z>.001){
  vec4 g=textureGrad(packedMap,p.xy,dx.xy,dy.xy);
  s.color+=textureGrad(albedo,p.xy,dx.xy,dy.xy).rgb*weights.z;
  s.grain+=vec3(g.r*2.-1.,g.g*2.-1.,0.)*weights.z;s.rough+=g.b*weights.z;s.ao+=g.a*weights.z;
 }
 return s;
}
MVSample mvMix(MVSample a,MVSample b,float t){
 MVSample c;c.color=mix(a.color,b.color,t);c.grain=mix(a.grain,b.grain,t);c.rough=mix(a.rough,b.rough,t);c.ao=mix(a.ao,b.ao,t);return c;
}
float mvWave(vec2 p){
 return .34*sin(p.x*.105+p.y*.082+.55*sin(p.y*.12))+.20*cos(p.y*.16-p.x*.071)+.085*sin(p.x*.31-p.y*.23+.35*cos(p.x*.14));
}
float mvTracks(vec2 p,vec2 a,vec2 b){
 vec2 d=b-a;float len=length(d);vec2 dir=d/max(len,.001);float along=dot(p-a,dir);
 float lateral=abs(dot(p-a,vec2(-dir.y,dir.x))+.14*sin(along*.15));
 float groove=1.-smoothstep(.13,.29,abs(lateral-.72));
 return groove*smoothstep(.0,2.5,along)*(1.-smoothstep(len-3.,len,along));
}
`;

// Legacy cliff shader is intentionally retained beyond the playable area.
// The injected code exports the same roughness, compact and grain variables
// as the original material, so existing physical lights / prints stay intact.
export function valleyFragment(legacyFragment){
 const legacy=legacyFragment
  .replace(/^\s*if\(\(lClip[^\n]+\n/,'')
  .replace('vec3 tp=wp/1.6,tx=dFdx(tp),ty=dFdy(tp);','vec3 tp=wp/1.6,tx=mvDx/1.6,ty=mvDy/1.6;')
  .replace('float wy=fwidth(wp.y),wv=fwidth(wp.x+wp.z*.39)*.83;','float wy=abs(mvDx.y)+abs(mvDy.y),wv=(abs(mvDx.x+mvDx.z*.39)+abs(mvDy.x+mvDy.z*.39))*.83;');
 return `
if((lClip>0.&&max(abs(vLunarWorld.x),abs(vLunarWorld.z))<lClip)||lCovered(vLunarWorld.xz))discard;
vec3 wp=vLunarWorld,mvDx=dFdx(wp),mvDy=dFdy(wp);
vec2 lp=wp.xz;
vec3 gn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);
float slope=1.-abs(gn.y);
float legacyWeight=max(smoothstep(87.,94.,length(lp)),max(smoothstep(5.45,6.1,wp.y),smoothstep(.12,.47,slope)*smoothstep(1.2,3.4,wp.y)));
float deformation=lD(lp),compact=smoothstep(.0006,.0045,-deformation),berm=smoothstep(.0002,.0019,deformation);
vec3 baseColor=diffuseColor.rgb,legacyColor=baseColor,legacyGrain=vec3(0.),grainWorld=vec3(0.);
float legacyRough=.96,soilRough=.96;
if(legacyWeight>.001){
 ${legacy}
 legacyColor=diffuseColor.rgb;legacyGrain=grainWorld;legacyRough=soilRough;
}
if(legacyWeight<.999){
 vec3 w=pow(abs(gn),vec3(7.));w/=max(dot(w,vec3(1.)),.0001);
 float wave=mvWave(lp);
 float macro=lNoise(lp*.064+vec2(19.,-8.)),patchNoise=lNoise(lp*.21-vec2(13.,7.));
 float track=max(mvTracks(lp,vec2(0.,5.),vec2(26.,9.)),max(mvTracks(lp,vec2(0.,5.),vec2(39.,16.6)),mvTracks(lp,vec2(0.,5.),vec2(49.,-34.))));
 float plate=smoothstep(.43,.59,macro*.58+.42*smoothstep(-.35,.45,wave)+.12*(patchNoise-.5));
 plate*=1.-smoothstep(.18,.56,slope);plate*=1.-track*.64;
 float gravel=smoothstep(.52,.84,patchNoise)*(.24+.76*smoothstep(.06,.29,slope))*(1.-plate*.80)*(1.-track*.8);
 MVSample surface=mvTri(mvSandColor,mvSandPacked,wp/2.8,mvDx/2.8,mvDy/2.8,w);
 if(plate>.008){
  MVSample b=mvTri(mvPlateColor,mvPlatePacked,wp/8.4,mvDx/8.4,mvDy/8.4,w);
  surface=mvMix(surface,b,plate);
 }
 if(gravel>.008){
  MVSample g=mvTri(mvGravelColor,mvGravelPacked,wp/3.6,mvDx/3.6,mvDy/3.6,w);
  surface=mvMix(surface,g,gravel);
 }
 float distance=length(cameraPosition-wp);
 vec3 col=surface.color*(.94+.12*macro);
 // Subtle broken tire bands in sand; use the supplied dark earth colour in
 // linear colour space. No extra geometry, transparent decals or UV seams.
 col=mix(col,vec3(.156,.053,.025),track*(.16+.29*patchNoise));
 col*=mix(.84,1.,surface.ao)*(1.-.19*compact+.22*berm);
 vec3 grain=surface.grain-gn*dot(surface.grain,gn);
 grain*=1.-smoothstep(22.,44.,distance);
 diffuseColor.rgb=mix(baseColor*col,legacyColor,legacyWeight);
 grainWorld=mix(grain,legacyGrain,legacyWeight);
 soilRough=mix(surface.rough,legacyRough,legacyWeight);
}else{
 diffuseColor.rgb=legacyColor;grainWorld=legacyGrain;soilRough=legacyRough;
}
`;
}
