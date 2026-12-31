import {THREE as T} from './engine.js?v=5.25';
import {marsRoadDistance,STONE_SCATTER_MAX_HEIGHT,MAX_SLOPE} from './mars-terrain247.js';
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const N=1024,M=N-1,idx=(x,y)=>(y&M)*N+(x&M);
// sRGB palette supplied with the photographic reference; neutral sand and basalt.
const BASE=[156,126,104],SAND=[163,143,125],BASALT=[110,92,80];
export function createMarsGroundTextures(renderer){
 const random=rng(2451024),size=N*N,height=new Float32Array(size),rough=new Float32Array(size),rgb=new Uint8ClampedArray(size*4);
 // Periodic multi-octave interpolated noise. Wrap the grid at every octave,
 // including the actual Sobel neighbours, not just the texture sampler.
 function noiseGrid(n){
  const vals=Float32Array.from({length:n*n},()=>random());
  return (x,y)=>{const u=x*n/N,v=y*n/N,i=Math.floor(u),j=Math.floor(v),a=smooth(0,1,u-i),b=smooth(0,1,v-j),q=n-1;
   return mix(mix(vals[(j&q)*n+(i&q)],vals[(j&q)*n+((i+1)&q)],a),mix(vals[((j+1)&q)*n+(i&q)],vals[((j+1)&q)*n+((i+1)&q)],a),b);};
 }
 const broad=noiseGrid(8),drift=noiseGrid(32),fine=noiseGrid(128),grain=noiseGrid(512);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=idx(x,y),k=i*4,a=broad(x,y),b=drift(x,y),c=fine(x,y),d=grain(x,y),f=random();
  const light=smooth(.30,.85,a)*.39,streak=smooth(.48,.94,b)*.36;
  const ripple=Math.sin(TAU*(y*13/N+x*3/N)+.8*Math.sin(TAU*x*2/N)+1.1*Math.sin(TAU*y*3/N));
  const detail=(c-.5)*7+(d-.5)*8+(f-.5)*5+ripple*.6;
  for(let j=0;j<3;j++)rgb[k+j]=mix(mix(BASE[j],SAND[j],light),BASALT[j],streak)+detail;
  rgb[k+3]=255;height[i]=.10*c+.065*d+.026*f+.032*ripple;rough[i]=.98-.025*c;
 }
 // Small embedded irregular chips, not connected cracks or polygon cells.
 // Their slight darker contact edge, warm dusty top and relief are baked.
 const chips=[[74,65,58],[92,77,67],[136,110,86],[158,142,126],[184,169,154],[168,152,136],[110,92,80]];
 for(let n=0;n<18000;n++){
  const x=(random()*N)|0,y=(random()*N)|0,r=.55+2.05*random()**2.4,aspect=.43+.57*random(),ang=random()*TAU,cs=Math.cos(ang),sn=Math.sin(ang),col=chips[(random()*chips.length)|0],rad=Math.ceil(r*1.15);
  const relief=.16+.27*r/2.6,variation=(random()-.5)*14;
  for(let j=-rad;j<=rad;j++)for(let i=-rad;i<=rad;i++){
   const u=(i*cs+j*sn)/r,v=(-i*sn+j*cs)/(r*aspect),theta=Math.atan2(v,u),dist=Math.hypot(u,v)/(.90+.12*Math.sin(5*theta+ang));
   if(dist>1.12)continue;
   const p=idx(x+i,y+j),k=p*4,f=(1-smooth(.50,1.04,dist))*.91,edge=(1-smooth(.87,1.12,dist))*(1-f)*.23;
   const shade=variation+7*(-u-v)*clamp(1-dist);
   for(let c=0;c<3;c++)rgb[k+c]=mix(rgb[k+c]*(1-edge),col[c]+shade,f);
   height[p]=Math.max(height[p],height[p]+relief*f);rough[p]=mix(rough[p],.94,f);
  }
 }
 const norm=new Uint8ClampedArray(size*4),roughRGBA=new Uint8ClampedArray(size*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=idx(x,y),k=i*4;
  const tl=height[idx(x-1,y-1)],t=height[idx(x,y-1)],tr=height[idx(x+1,y-1)],l=height[idx(x-1,y)],r=height[idx(x+1,y)],bl=height[idx(x-1,y+1)],b=height[idx(x,y+1)],br=height[idx(x+1,y+1)];
  const dx=(tr+2*r+br-tl-2*l-bl)*.65,dy=(bl+2*b+br-tl-2*t-tr)*.65,len=Math.hypot(dx,dy,1);
  // Canvas v increases downwards, while Three's tangent-space +v points up.
  norm[k]=127.5*(1-dx/len);norm[k+1]=127.5*(1+dy/len);norm[k+2]=127.5*(1+1/len);norm[k+3]=255;
  const q=255*rough[i];roughRGBA[k]=roughRGBA[k+1]=roughRGBA[k+2]=q;roughRGBA[k+3]=255;
 }
 function texture(data,srgb){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=N;const ctx=canvas.getContext('2d'),image=ctx.createImageData(N,N);image.data.set(data);ctx.putImageData(image,0,0);
  const t=new T.CanvasTexture(canvas);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(45,45);
  t.anisotropy=renderer.capabilities.getMaxAnisotropy();t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;return t;
 }
 return {map:texture(rgb,true),normalMap:texture(norm,false),roughnessMap:texture(roughRGBA,false)};
}
export function createMarsGroundMaterial(renderer){
 return new T.MeshStandardMaterial({color:0xffffff,...createMarsGroundTextures(renderer),normalScale:new T.Vector2(.8,.8),roughness:.95,metalness:.02,flatShading:false,vertexColors:true});
}
function stoneGeometry(flat){
 const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.17*Math.sin(x*7.7+y*6.2+z*4.7)+.10*Math.cos(z*9.1-x*6.3);
  const yy=y*k;p.setXYZ(i,x*k,Math.sign(yy)*Math.min(Math.abs(yy),.69)+(flat?.045:.10)*Math.sin(x*3.7+z*4.2),z*k*.89);
 }
 g.computeBoundingBox();const size=g.boundingBox.getSize(new T.Vector3()),center=g.boundingBox.getCenter(new T.Vector3());
 g.translate(-center.x,-center.y,-center.z);g.scale(1/Math.max(size.x,size.z),1/size.y,1/Math.max(size.x,size.z));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 const color=[],low=new T.Color(flat?0xa89888:0x4a413a),high=new T.Color(flat?0xb8a99a:0x706257),c=new T.Color();
 for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i),z=p.getZ(i);c.copy(low).lerp(high,smooth(-.10,.49,y)*(flat?.62:.46)).multiplyScalar(.94+.06*Math.sin(x*21+z*17));color.push(c.r,c.g,c.b);}
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));return g;
}
export function addMarsValleyStones(root,height,half,zones,excluded,rockMask,cliffDistance=null){
 const random=rng(245619),dummy=new T.Object3D(),color=new T.Color(),counts=[400,800],batches=[];
 const material=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.94,metalness:.02,flatShading:false});
 for(let k=0;k<2;k++){
  const flat=k===1,g=stoneGeometry(flat),mesh=new T.InstancedMesh(g,material,counts[k]),point=new T.Vector3();
  mesh.name=flat?'Mars · 800 flache Sedimentsplitter':'Mars · 400 kantige Basaltbrocken';mesh.castShadow=false;mesh.receiveShadow=true;mesh.raycast=()=>{};
  let count=0;
  for(let tries=0;count<counts[k]&&tries<150000;tries++){
   const aroundScan=flat&&count<45;
   const r=aroundScan?1.04+random()*1.0:Math.sqrt(random())*(half-1),a=random()*TAU,x=(aroundScan?-31:0)+r*Math.cos(a),z=(aroundScan?-40:0)+r*Math.sin(a);
   if(excluded?.(x,z)||zones.some(q=>!(aroundScan&&q.x===-31&&q.z===-40)&&(x-q.x)**2+(z-q.z)**2<(q.r+.75)**2))continue;
   const y=height(x,z),dx=(height(x+.3,z)-height(x-.3,z))/.6,dz=(height(x,z+.3)-height(x,z-.3))/.6,slope=Math.hypot(dx,dz);
   if(y>STONE_SCATTER_MAX_HEIGHT||slope>MAX_SLOPE||y<-.9)continue;
   const road=marsRoadDistance(x,z);if(!aroundScan&&(road<1.3||Math.abs(x+36)<2.0&&z>=-27&&z<=10))continue;
   const toe=Math.max(height(x+3,z),height(x-3,z),height(x,z+3),height(x,z-3))-y;
   const shoulder=smooth(1.5,2.8,road)*(1-smooth(4.5,8,road)),cluster=.5+.5*Math.sin(x*.17+Math.sin(z*.21))*Math.cos(z*.15-x*.075);
   const scree=cliffDistance?1-smooth(.5,5.0,cliffDistance(x,z)):0;
   if(!aroundScan&&random()>(flat?.17:.10)+.17*cluster+.30*smooth(.15,.80,toe)+.22*shoulder+.65*scree)continue;
   const d=flat?.05+.15*random():.15+.30*random()**1.35,w=d*(.75+.25*random()),h=d*(flat?.16+.14*random():.50+.20*random());
   dummy.position.set(x,y,z);dummy.rotation.set((random()-.5)*.36,random()*TAU,(random()-.5)*.36);dummy.scale.set(d,h,w);dummy.updateMatrix();
   // Seat the actual irregular mesh on the sampled surface, not by guess.
   let lift=-Infinity;const p=g.attributes.position;
   for(let i=0;i<p.count;i++){point.fromBufferAttribute(p,i).applyMatrix4(dummy.matrix);lift=Math.max(lift,height(point.x,point.z)-point.y);}
   dummy.position.y+=lift-h*.16;dummy.updateMatrix();
   mesh.setMatrixAt(count,dummy.matrix);mesh.setColorAt(count,color.setScalar(.86+.23*random()));rockMask.add(x,z,d*.54);count++;
  }
  if(count!==counts[k])throw new Error('Mars: nicht genügend freie Geröllplätze '+count+'/'+counts[k]);
  mesh.count=count;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);batches.push(mesh);
 }
 return batches;
}
