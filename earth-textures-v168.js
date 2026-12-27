// Seasonal NASA photographs supplied by Reto. Browser-local calendar month for
// normal exhibits; explicit simulated calendar date for astronomy controls.
import {THREE} from './engine.js?v=5.25';
export const EARTH_TEXTURES=Object.freeze({
 winter:'./assets/earth/world.200401.3x5400x2700.webp',
 spring:'./assets/earth/world.topo.200404.3x5400x2700.webp',
 summer:'./assets/earth/world.topo.200406.3x5400x2700.webp',
 autumn:'./assets/earth/world.topo.200409.3x5400x2700.webp'
});
export const EARTH_CLOUDS='./assets/earth/Solarsystemscope_texture_8k_earth_clouds.webp';
// The complete, exclusive image bank. Images (CPU-side) are cached once;
// GPU textures are owned by each level. No solid-colour texture is ever
// resized after WebGL2's immutable texStorage2D allocation.
const decoded=new Map(),loading=new Map();
function imageFor(path){
 if(decoded.has(path))return Promise.resolve(decoded.get(path));
 if(loading.has(path))return loading.get(path);
 const promise=new Promise((resolve,reject)=>{
  new THREE.ImageLoader().load(path,image=>{
   if(!image.width||!image.height){reject(new Error('Ungültige Erdtextur: '+path));return;}
   decoded.set(path,image);resolve(image);
  },undefined,()=>reject(new Error('Erdtextur fehlt oder kann nicht gelesen werden: '+path+' – bitte alle fünf Dateien aus dem Update hochladen.')));
 }).finally(()=>loading.delete(path));
 loading.set(path,promise);return promise;
}
export function preloadEarthImages(){
 return Promise.all([...Object.values(EARTH_TEXTURES),EARTH_CLOUDS].map(imageFor));
}
export function earthSeason(date=new Date()){
 const m=date.getMonth();
 return m===11||m<2?'winter':m<5?'spring':m<8?'summer':'autumn';
}
// The level-2 orbit places December at +X; 0, pi/2, pi, 3pi/2 are
// the solstice/equinox stations; use the displayed calendar, independent of wall time.
export function earthOrbitDate(angle){
 const f=((angle/(2*Math.PI))%1+1)%1;
 return new Date(2004,11,21+Math.round(f*365.2422),12);
}
export function createEarthTextures({renderer=null,initialDate=new Date(),preload=false,onReady=()=>{}}={}){
 const bank=new Map();let alive=true;
 function acquire(key,path,linear=false){
  if(bank.has(key))return bank.get(key);
  // In the game, preloadEarthImages() completes BEFORE level construction.
  // Standalone consumers can also use the native loader's empty texture:
  // it is not uploaded until the actual photo exists.
  const cached=decoded.get(path);
  const t=cached?new THREE.Texture(cached):new THREE.Texture();
  t.colorSpace=linear?THREE.NoColorSpace:THREE.SRGBColorSpace;
  t.wrapS=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer?.capabilities?.getMaxAnisotropy()??4);
  t.userData.season=key;t.userData.path=path;t.userData.ready=!!cached;bank.set(key,t);
  if(cached){t.needsUpdate=true;onReady(t);}
  else imageFor(path).then(image=>{if(!alive)return;t.image=image;t.userData.ready=true;t.needsUpdate=true;onReady(t);}).catch(error=>{if(alive){t.userData.error=error.message;console.error(error);}});
  return t;
 }
 function get(date=initialDate){const season=earthSeason(date);return acquire(season,EARTH_TEXTURES[season]);}
 function clouds(){return acquire('clouds',EARTH_CLOUDS,true);}
 get(initialDate);
 if(preload)for(const m of [0,3,5,8])get(new Date(2004,m,15,12));
 return {get,clouds,dispose(){alive=false;for(const t of bank.values())t.dispose();bank.clear();}};
}
// Raw maps have extremely dark blue ocean pixels. Interpret the photographs as
// land/ice colour plus an ocean mask and recover a sunlit blue water surface.
// All glint computations use the actual world-space normal / view / sun.
export const EARTH_WATER_GLSL=`
 float earthWater(vec3 raw){
  float brightest=max(raw.r,max(raw.g,raw.b));
  return (1.-smoothstep(.018,.060,brightest))*smoothstep(.0005,.006,raw.b-raw.r);
 }
 vec3 earthSurface(vec3 raw){
  return mix(raw,max(raw,vec3(.009,.038,.102)),earthWater(raw)*.96);
 }
 float earthGlint(vec3 n,vec3 v,vec3 s){
  float nl=max(dot(n,s),0.),nv=max(dot(n,v),0.);
  vec3 h=normalize(s+v+vec3(.000001));
  return pow(max(dot(n,h),0.),90.)*sqrt(nl*nv);
 }`;
