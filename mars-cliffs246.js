import {THREE as T} from './engine.js?v=5.25';
import {marsRoadDistance} from './mars-terrain246.js';
import {SOLAR_HILL,RADIO_SITE} from './mars-layout.js?v=1.67';

const TAU=Math.PI*2,N=1024,M=N-1;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const idx=(x,y)=>(y&M)*N+(x&M);

// One periodic baked colour/height field. Horizontal laminae have varied
// thickness, uneven erosion and occasional interrupted vertical fractures.
export function createSedimentTextures(renderer){
 const rand=rng(246611),size=N*N,relief=new Float32Array(size),rgba=new Uint8ClampedArray(size*4),norm=new Uint8ClampedArray(size*4);
 const tones=new Float32Array(N),beds=new Float32Array(N),seams=new Float32Array(N);
 for(let y=0;y<N;){
  const h=Math.min(N-y,2+Math.floor(rand()**1.45*13)),tone=.25+.62*rand(),depth=.18+.58*rand();
  for(let j=0;j<h;j++){
   const t=j/Math.max(1,h-1);tones[y+j]=tone+.075*Math.sin(t*Math.PI);
   seams[y+j]=j===0?.68+.28*rand():j===1&&h>4?.26:0;
   beds[y+j]=depth*(.76+.24*Math.sin(t*Math.PI))-.22*seams[y+j];
  }
  y+=h;
 }
 function noise(n){
  const v=Float32Array.from({length:n*n},()=>rand()),q=n-1;
  return (x,y)=>{const a=x*n/N,b=y*n/N,i=Math.floor(a),j=Math.floor(b),u=smooth(0,1,a-i),w=smooth(0,1,b-j);
   return mix(mix(v[(j&q)*n+(i&q)],v[(j&q)*n+((i+1)&q)],u),mix(v[((j+1)&q)*n+(i&q)],v[((j+1)&q)*n+((i+1)&q)],u),w);};
 }
 const macro=noise(8),broad=noise(16),medium=noise(64),fine=noise(256),grain=noise(512);
 const strataGroups=new Float32Array(N);for(let y=0;y<N;){const h=Math.min(N-y,18+Math.floor(rand()*62)),value=rand();for(let j=0;j<h;j++)strataGroups[y+j]=value;y+=h;}
 const fractures=Array.from({length:21},()=>({x:rand()*N,y:rand()*N,h:55+rand()*250,w:.5+rand()*1.65,phase:rand()*TAU}));
 const dark=[77,53,39],ochre=[156,107,73],light=[196,150,114];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=idx(x,y),k=i*4,coarse=broad(x,y),m=medium(x,y),f=fine(x,y),g=grain(x,y),macroTone=macro(x,y);
  // Layers remain almost horizontal; gentle lateral height variation only.
  const shift=3.2*Math.sin(TAU*x/N*2)+1.2*Math.sin(TAU*x/N*5+.6)+(coarse-.5)*8+(m-.5)*1.9;
  const sy=y+shift,j=Math.floor(sy),w=sy-j;
  const tone=mix(tones[j&M],tones[(j+1)&M],w),seam=mix(seams[j&M],seams[(j+1)&M],w);
  const bed=mix(beds[j&M],beds[(j+1)&M],w);
  const group=mix(strataGroups[j&M],strataGroups[(j+1)&M],w);
  const shade=clamp(tone+(group-.5)*.63+(macroTone-.5)*.34+(coarse-.5)*.29+(m-.5)*.16);
  let crack=0;
  for(const q of fractures){
   const dy=((y-q.y+N*1.5)%N)-N*.5;if(Math.abs(dy)>q.h*.5)continue;
   const cx=q.x+4.0*Math.sin(y*.025+q.phase)+.9*Math.sin(y*.21+q.phase)+dy*.039+(m-.5)*3;
   const dx=Math.abs(((x-cx+N*1.5)%N)-N*.5);
   if(dx<q.w+2)crack=Math.max(crack,(1-smooth(q.w*.25,q.w+2,dx))*(1-smooth(q.h*.36,q.h*.5,Math.abs(dy))));
  }
  const shadeMicro=(m-.5)*8+(f-.5)*18+(g-.5)*12+(rand()-.5)*5;
  const weathering=smooth(.48,.85,coarse)*smooth(.28,.76,macroTone);
  const wornSeam=seam*(.35+.65*smooth(.22,.79,m))*(1-.52*weathering);
  for(let c=0;c<3;c++){
   const hue=mix(ochre[c],light[c],shade*.91);
   rgba[k+c]=mix(hue,dark[c],clamp(.07+.46*wornSeam+.34*crack+(1-shade)*.23+.26*(1-group)))+shadeMicro;
  }
  rgba[k+3]=255;relief[i]=bed*.65+(m-.5)*.19+(f-.5)*.13+(g-.5)*.05-crack*.38-weathering*.08-wornSeam*.16;
 }
 // Wrap ALL Sobel neighbours so both texture maps tile without visible seams.
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const k=idx(x,y)*4,tl=relief[idx(x-1,y-1)],t=relief[idx(x,y-1)],tr=relief[idx(x+1,y-1)],
   l=relief[idx(x-1,y)],r=relief[idx(x+1,y)],bl=relief[idx(x-1,y+1)],b=relief[idx(x,y+1)],br=relief[idx(x+1,y+1)];
  const dx=(tr+2*r+br-tl-2*l-bl)*.74,dy=(bl+2*b+br-tl-2*t-tr)*.74,m=Math.hypot(dx,dy,1);
  norm[k]=127.5*(1-dx/m);norm[k+1]=127.5*(1+dy/m);norm[k+2]=127.5*(1+1/m);norm[k+3]=255;
 }
 function texture(bytes,srgb){
  const c=document.createElement('canvas');c.width=c.height=N;const ctx=c.getContext('2d'),image=ctx.createImageData(N,N);
  image.data.set(bytes);ctx.putImageData(image,0,0);
  const t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=renderer.capabilities.getMaxAnisotropy();
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;return t;
 }
 return {map:texture(rgba,true),normalMap:texture(norm,false)};
}
function hull(points){
 const sorted=points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const a=[],b=[];
 for(const p of sorted){while(a.length>=2&&cross(a.at(-2),a.at(-1),p)<=0)a.pop();a.push(p);}
 for(let i=sorted.length-1;i>=0;i--){const p=sorted[i];while(b.length>=2&&cross(b.at(-2),b.at(-1),p)<=0)b.pop();b.push(p);}
 return a.slice(0,-1).concat(b.slice(0,-1));
}

// Three closed relief geometries, not stacked cubes. Offset sediment beds,
// eroded notches, bevels, broad crowns and vertical buttresses all have
// genuine depth. Side UVs follow the 3D perimeter independently of the top.
export function createSedimentGeometry(variant){
 const rand=rng(24601+variant*807),sides=28,layers=[13,17,11][variant],p=[],uv=[],colors=[],indices=[],rings=[],outline=[];
 const phase=rand()*TAU,asym=rand()*TAU;
 for(let i=0;i<sides;i++){
  const a=TAU*i/sides+(rand()-.5)*.12,c=Math.cos(a),s=Math.sin(a),exponent=[.64,.83,.72][variant];
  const erosion=.88+.07*Math.sin(a*5+phase)+.055*Math.cos(a*9+asym)+.07*rand()-(i%7===3?.10:0);
  outline.push([.5*Math.sign(c)*Math.abs(c)**exponent*erosion,.5*Math.sign(s)*Math.abs(s)**exponent*erosion,a]);
 }
 const lengths=[0];
 for(let i=0;i<sides;i++){const a=outline[i],b=outline[(i+1)%sides];lengths.push(lengths[i]+Math.hypot(b[0]-a[0],b[1]-a[1]));}
 const bands=Array.from({length:layers},()=>.60+rand()*.8),sum=bands.reduce((a,b)=>a+b,0);let y=0;
 function ring(y,scale,ledge,layer,shade){
  const start=p.length/3,offsetX=.052*Math.sin(y*5.5+phase)+.024*Math.sin(layer*1.47+phase),
    offsetZ=.036*Math.cos(y*7.0+asym)+.020*Math.cos(layer*1.1);
  for(let i=0;i<=sides;i++){
   const [x,z,a]=outline[i%sides];
   const rib=1+.10*Math.sin(a*4+phase+y*2.4)+.052*Math.cos(a*7+layer*.42);
   // Break each horizontal ledge into offset faulted sectors. Some
   // beds weather back into a vertical face; others project locally.
   const face=.28+.83*smooth(-.65,.75,Math.sin(a*3+layer*.65+phase))+.42*Math.sin(a*5+asym+layer*.27)**2;
   const joint=.041*Math.sin(a*3+layer*.71+phase)+.021*Math.cos(a*8-layer*.32);
   const stepHeight=.0035*Math.sin(a*4+phase)*Math.sin(layer*.8)+.0022*Math.cos(a*7+asym+layer*.23);
   const crack=i%sides%7===3?.86+.07*Math.sin(layer*.69+y*2):1;
   const topRough=smooth(.66,1,y)*(.041*Math.cos(a*2+asym)+.019*Math.sin(a*5+phase)+.008*Math.sin(a*9));
   const jitter=.004*Math.sin(a*6+layer*.22)*Math.sin(y*17);
   const xx=x*(scale+ledge*face+joint)*rib*crack+offsetX,zz=z*(scale+ledge*face+joint)*rib*crack+offsetZ,yy=y+topRough+jitter+stepHeight;
   p.push(xx,yy,zz);uv.push(lengths[i]/lengths[sides]*2,y);
   const tint=mix(shade,1,.18+.38*smooth(-.5,.8,Math.sin(a*3+layer*.41+phase)))*(.93+.07*Math.sin(a*7+phase)*Math.cos(layer*.27));colors.push(tint,tint,tint);
  }
  rings.push(start);
 }
 const slope=variant===2?.30:variant===1?.14:.20;
 const taper=y=>1-slope*y-.07*smooth(.72,1,y)+.12*(1-smooth(0,.15,y));
 for(let l=0;l<layers;l++){
  const h=bands[l]/sum,step=(rand()-.5)*.055,lip=.007+.039*rand()**1.4,erode=.006+.021*rand();
  // Shelves have a recessed lower seam, steep fractured face, and a
  // protruding lip with a bevel before the next bed begins.
  ring(y,taper(y),step-erode,l,.73);
  ring(y+h*.14,taper(y+h*.14),step+lip*.24,l,.91);
  ring(y+h*.79,taper(y+h*.79),step+lip,l,1.0);
  ring(y+h*.94,taper(y+h*.94),step+lip*.55,l,.94);
  y+=h;
 }
 ring(1,taper(1),-.015,layers,.96);
 for(let r=0;r<rings.length-1;r++)for(let i=0;i<sides;i++){
  const a=rings[r]+i,b=rings[r+1]+i;indices.push(a,b,a+1,b,b+1,a+1);
 }
 // The top has its own planar map, not the stretched side map.
 const last=rings.at(-1),top=p.length/3;
 let cy=0,cx=0,cz=0;
 for(let i=0;i<sides;i++){
  const j=(last+i)*3,x=p[j],y=p[j+1],z=p[j+2];p.push(x,y,z);uv.push(x+0.5,z+0.5);
  colors.push(.96,.96,.96);cx+=x/sides;cy+=y/sides;cz+=z/sides;
 }
 const center=p.length/3;p.push(cx,cy+.008,cz);uv.push(cx+.5,cz+.5);colors.push(.98,.98,.98);
 for(let i=0;i<sides;i++)indices.push(center,top+(i+1)%sides,top+i);
 const bottom=p.length/3;
 for(let i=0;i<sides;i++){const j=i*3;p.push(p[j],p[j+1],p[j+2]);uv.push(p[j]+.5,p[j+2]+.5);colors.push(.8,.8,.8);}
 const bc=p.length/3;p.push(0,-.006,0);uv.push(.5,.5);colors.push(.8,.8,.8);
 for(let i=0;i<sides;i++)indices.push(bc,bottom+i,bottom+(i+1)%sides);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);
 g.computeVertexNormals();
 // Smooth the duplicate vertices at the wrapping seam, while allowing the
 // actual steep ledges and fissures to retain their normal variation.
 const normals=g.attributes.normal,v=new T.Vector3();
 for(const r of rings){v.set(normals.getX(r)+normals.getX(r+sides),normals.getY(r)+normals.getY(r+sides),normals.getZ(r)+normals.getZ(r+sides)).normalize();
  normals.setXYZ(r,v.x,v.y,v.z);normals.setXYZ(r+sides,v.x,v.y,v.z);}
 g.computeBoundingBox();const b=g.boundingBox,dx=b.max.x-b.min.x,dz=b.max.z-b.min.z,dy=b.max.y-b.min.y;
 g.translate(-(b.min.x+b.max.x)*.5,-b.min.y,-(b.min.z+b.max.z)*.5);g.scale(1/dx,1/dy,1/dz);
 // Non-uniform normal transform is handled by BufferGeometry.scale().
 g.computeBoundingBox();g.computeBoundingSphere();
 const a=g.attributes.position,points=[];for(let i=0;i<a.count;i++)points.push([a.getX(i),a.getZ(i)]);
 g.userData.footprint=hull(points);return g;
}

export function addMarsCliffs(root,height,half,zones,renderer){
 const random=rng(246981),geos=[0,1,2].map(createSedimentGeometry),formations=[];
 const mat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,...createSedimentTextures(renderer),normalScale:new T.Vector2(.83,.83),roughness:.92,metalness:.03,flatShading:false});
 const near=[],far=[];
 const segmentDistance=(x,z,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1));return Math.hypot(x-ax-t*dx,z-az-t*dz);};
 const rectDistance=(x,z)=>Math.hypot(Math.max(-19-x,0,x-19),Math.max(5-z,0,z-36));
 function acceptNear(x,z,r){
  if(rectDistance(x,z)<r+3.2||marsRoadDistance(x,z)<r+3.3||segmentDistance(x,z,-36,-26,-36,9)<r+4.5)return false;
  if(Math.hypot(x-SOLAR_HILL.x,z-SOLAR_HILL.z)<r+23||Math.hypot(x-RADIO_SITE.x,z-RADIO_SITE.z)<r+24)return false;
  if(z>=5-r-3&&z<=36+r+3&&Math.abs(x)<19+r+3)return false;
  if(zones.some(q=>Math.hypot(x-q.x,z-q.z)<r+q.r+3.2))return false;
  if(near.some(q=>Math.hypot(x-q.x,z-q.z)<r+q.radius+1.8))return false;
  return true;
 }
 function add(arr,x,z,w,h,d,angle,variant){
  const g=geos[variant],c=Math.cos(angle),s=Math.sin(angle),poly=g.userData.footprint.map(([u,v])=>[x+c*u*w+s*v*d,z-s*u*w+c*v*d]);
  // Embed the foot across rolling terrain to avoid floating rock shelves.
  let floor=height(x,z);for(const [px,pz] of poly)floor=Math.min(floor,height(px,pz));
  const radius=Math.max(...poly.map(([px,pz])=>Math.hypot(px-x,pz-z)));
  const f={x,z,w,h,d,angle,variant,poly,radius,y:floor-.19,tint:.84+.18*random()};arr.push(f);formations.push(f);
 }
 // Asymmetric outcrops in open pockets beside, never ON, the existing routes.
 // Their wide, low profiles resemble eroded mesa remnants in the references.
 for(let i=0;i<19000&&near.length<19;i++){
  const a=random()*TAU,r=18+random()*63,x=Math.cos(a)*r,z=Math.sin(a)*r;
  const w=4.5+random()*9.5,d=2.8+random()*5.0,h=1.8+random()*4.7,rr=Math.hypot(w,d)*.5;
  if(marsRoadDistance(x,z)>rr+14||!acceptNear(x,z,rr))continue;
  if(Math.hypot(x,z)+rr>half-3)continue;
  add(near,x,z,w,h,d,random()*TAU,near.length%3);
 }
 // Broad staggered canyon masses at the valley boundary and a second
 // row on the horizon. Vary angular spacing, footprint, height and yaw:
 // avoid the repetitive silhouette of a ring of identical towers.
 for(let i=0;i<23;i++){
  const a=TAU*(i+(random()-.5)*.48)/23,r=116+random()*19,
    w=31+random()*38,d=19+random()*19,h=25+random()*15;
  add(far,Math.cos(a)*r,Math.sin(a)*r,w,h,d,-a-Math.PI/2+(random()-.5)*.7,i%3);
 }
 for(let i=0;i<17;i++){
  const a=TAU*(i+.45+(random()-.5)*.55)/17,r=171+random()*22,
    w=45+random()*30,d=24+random()*22,h=30+random()*15;
  add(far,Math.cos(a)*r,Math.sin(a)*r,w,h,d,-a-Math.PI/2+(random()-.5)*.8,(i+1)%3);
 }
 const dummy=new T.Object3D(),color=new T.Color(),batches=[];
 for(let v=0;v<3;v++){
  const rows=formations.filter(q=>q.variant===v),mesh=new T.InstancedMesh(geos[v],mat,rows.length);
  mesh.name='Sedimentfels · '+(v+1);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=true;mesh.raycast=()=>{};
  rows.forEach((q,i)=>{dummy.position.set(q.x,q.y,q.z);dummy.rotation.set(0,q.angle,0);dummy.scale.set(q.w,q.h,q.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color.setScalar(q.tint));});
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;root.add(mesh);batches.push(mesh);
 }
 // Broad-phase distance plus exact convex footprint/capsule intersection.
 // Covers all the stratum ledges without an invisible axis-aligned big box.
 // Physics already sweeps in <= 7.5 cm steps and slides along blocked axes.
 function contains(x,z,radius=0){
  for(const q of formations){
   const dx=x-q.x,dz=z-q.z,reach=q.radius+radius;if(dx*dx+dz*dz>reach*reach)continue;
   let inside=true;const poly=q.poly;
   for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];
    if((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])<0)inside=false;
    if(radius>0&&segmentDistance(x,z,a[0],a[1],b[0],b[1])<radius)return true;
   }
   if(inside)return true;
  }
  return false;
 }
 function distance(x,z){
  let d=Infinity;for(const q of formations){
   if(Math.hypot(x-q.x,z-q.z)-q.radius>=d)continue;
   for(let i=0;i<q.poly.length;i++){const a=q.poly[i],b=q.poly[(i+1)%q.poly.length];d=Math.min(d,segmentDistance(x,z,a[0],a[1],b[0],b[1]));}
  }return d;
 }
 return {batches,formations,near,far,contains,distance};
}
