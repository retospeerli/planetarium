// Full source resolution, streamed virtual texture. Source: one user JPEG.
// 18x9 exact-pixel tiles, each with an 8-pixel wrap/clamp border.
import {THREE} from './engine.js?v=5.25';
export const ISS_HD=Object.freeze({width:21600,height:10800,tile:1200,gutter:8,cols:18,rows:9,side:1216,count:162,slots:16,overview:'./assets/iss-hd/overview.webp'});
export const issTilePath=id=>'./assets/iss-hd/tiles/'+String(id).padStart(3,'0')+'.webp';
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const wrap=x=>((x%1)+1)%1;
export function mapUV(normal,basis,spin){
 const n=normal.clone().applyMatrix3(basis),c=Math.cos(spin),s=Math.sin(spin);
 const x=c*n.x-s*n.z,z=s*n.x+c*n.z;
 return [wrap(Math.atan2(z,-x)/TAU+1),.5-Math.asin(clamp(n.y,-1,1))/Math.PI];
}
export function hitSurface(origin,d){
 const b=origin.dot(d),perp=new THREE.Vector3().crossVectors(origin,d),h=1-perp.lengthSq();
 if(b>=0||h<0)return null;
 const t=-b-Math.sqrt(Math.max(0,h));
 return t>=0?origin.clone().addScaledVector(d,t).normalize():null;
}
export function visibleTileIds(origin,basis,spin,camera,max=ISS_HD.slots){
 // The camera looks at only a small part of Earth from LEO. A view-space
 // grid weights tiles actually visible and lightly prefetches their neighbours.
 if(origin.length()>2||!camera?.quaternion)return [];
 const scores=new Map(),fov=Math.tan(THREE.MathUtils.degToRad(camera.fov??60)/2),aspect=camera.aspect||1;
 const {cols,rows}=ISS_HD;
 function add(x,y,score){if(y<0||y>=rows)return;const i=y*cols+((x%cols+cols)%cols);scores.set(i,(scores.get(i)||0)+score);}
 for(let iy=0;iy<=12;iy++)for(let ix=0;ix<=20;ix++){
  const x=ix/10-1,y=iy/6-1;
  const dir=new THREE.Vector3(x*fov*aspect,y*fov,-1).normalize().applyQuaternion(camera.quaternion);
  const n=hitSurface(origin,dir);if(!n)continue;
  const [u,v]=mapUV(n,basis,spin),tx=clamp(Math.floor(u*cols),0,cols-1),ty=clamp(Math.floor(v*rows),0,rows-1);
  const weight=1+.4*(1-Math.min(1,Math.hypot(x,y)));
  add(tx,ty,weight);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)add(tx+dx,ty+dy,.12*weight);
 }
 return [...scores].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,max).map(a=>a[0]);
}
export function createISSStreaming({loadImage=null,readPixels=null,clock=()=>performance.now(),slots=ISS_HD.slots}={}){
 const {side,cols,rows,count}=ISS_HD,layerBytes=side*side*4;
 const data=new Uint8Array(layerBytes*slots);
 const array=new THREE.DataArrayTexture(data,side,side,slots);
 array.colorSpace=THREE.SRGBColorSpace;array.minFilter=array.magFilter=THREE.LinearFilter;
 // The overview handles minification. No costly whole-array mip regeneration
 // on every arrival; at native/near-native scale a bilinear sample is sharper.
 array.generateMipmaps=false;array.needsUpdate=true;
 const lutData=new Uint8Array(count*4);
 const lookup=new THREE.DataTexture(lutData,cols,rows,THREE.RGBAFormat,THREE.UnsignedByteType);
 lookup.minFilter=lookup.magFilter=THREE.NearestFilter;lookup.needsUpdate=true;
 const records=Array.from({length:slots},(_,slot)=>({slot,id:-1,used:0,ready:false,fade:0}));
 const pending=new Map(),retry=new Map();let desired=[],tick=0,active=true,lastSelection=-Infinity,lastFade=clock(),canvas=null,ctx=null;
 const load=loadImage||((path)=>new Promise((resolve,reject)=>new THREE.ImageLoader().load(path,resolve,undefined,reject)));
 const pixels=readPixels||((image)=>{
  if(image.width!==side||image.height!==side)throw Error('Ungültige ISS-Kachelgrösse');
  if(!canvas){canvas=document.createElement('canvas');canvas.width=canvas.height=side;ctx=canvas.getContext('2d',{willReadFrequently:true});}
  ctx.drawImage(image,0,0,side,side);return ctx.getImageData(0,0,side,side).data;
 });
 const byId=id=>records.find(r=>r.id===id);
 function clear(r){if(r.id>=0){lutData.fill(0,r.id*4,r.id*4+4);lookup.needsUpdate=true;}r.id=-1;r.ready=false;r.fade=0;}
 function place(id,buf){
  let r=records.find(z=>z.id<0);
  if(!r)r=records.filter(z=>!desired.includes(z.id)).sort((a,b)=>a.used-b.used)[0];
  if(!r)return false;
  clear(r);r.id=id;r.used=++tick;r.ready=true;r.fade=0;
  data.set(buf,r.slot*layerBytes);array.addLayerUpdate(r.slot);array.needsUpdate=true;
  lutData[id*4]=r.slot+1;lookup.needsUpdate=true;return true;
 }
 function pump(){
  if(!active)return;
  for(const id of desired){
   if(pending.size>=2)break;
   if(byId(id)||pending.has(id)||(retry.get(id)||0)>clock())continue;
   const task=Promise.resolve().then(()=>load(issTilePath(id))).then(image=>{
    if(!active||!desired.includes(id))return;
    const buf=pixels(image);if(buf.length!==layerBytes)throw Error('Ungültige ISS-Kacheldaten');
    place(id,buf);
   }).catch(err=>{if(active){retry.set(id,clock()+12000);console.warn('ISS-Kachel fehlt, Übersicht aus demselben Originalbild bleibt sichtbar:',issTilePath(id),err);}}).finally(()=>{pending.delete(id);if(active)pump();});
   pending.set(id,task);
  }
 }
 function request(ids){
  desired=[...new Set(ids)].filter(i=>Number.isInteger(i)&&i>=0&&i<count).slice(0,slots);
  for(const id of desired){const r=byId(id);if(r)r.used=++tick;}
  pump();
 }
 function update(origin,basis,spin,camera){
  const now=clock(),dt=clamp((now-lastFade)/1000,0,.1);lastFade=now;
  if(now-lastSelection>=180){lastSelection=now;request(visibleTileIds(origin,basis,spin,camera,slots));}
  for(const r of records)if(r.ready&&r.fade<1){
   r.fade=Math.min(1,r.fade+dt*4);const val=Math.round(r.fade*255);
   if(lutData[r.id*4+1]!==val){lutData[r.id*4+1]=val;lookup.needsUpdate=true;}
  }
 }
 return {array,lookup,request,update,records,pending,get desired(){return desired.slice();},dispose(){active=false;desired=[];array.dispose();lookup.dispose();canvas=null;ctx=null;}};
}
