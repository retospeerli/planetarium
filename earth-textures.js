// Seasonal NASA photographs supplied by Reto. Browser-local calendar month for
// normal exhibits; explicit simulated calendar date for astronomy controls.
import {THREE} from './engine.js?v=5.25';
export const EARTH_TEXTURES=Object.freeze({
 winter:'./assets/earth/world.200401.3x5400x2700.webp',
 spring:'./assets/earth/world.topo.200404.3x5400x2700.webp',
 summer:'./assets/earth/world.topo.200406.3x5400x2700.webp',
 autumn:'./assets/earth/world.topo.200409.3x5400x2700.webp'
});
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
 const bank=new Map(),loader=new THREE.TextureLoader();let alive=true;
 const initial=document.createElement('canvas');initial.width=2;initial.height=1;
 const ctx=initial.getContext('2d');ctx.fillStyle='#173955';ctx.fillRect(0,0,2,1);
 function get(date=initialDate){
  const season=earthSeason(date);
  if(bank.has(season))return bank.get(season);
  const t=new THREE.Texture(initial);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;
  t.anisotropy=Math.min(8,renderer?.capabilities.getMaxAnisotropy()??4);t.needsUpdate=true;
  t.userData.season=season;t.userData.ready=false;bank.set(season,t);
  loader.load(EARTH_TEXTURES[season],source=>{
   if(!alive){source.dispose();return;}
   t.image=source.image;t.userData.ready=true;t.needsUpdate=true;source.dispose();onReady(t);
  },undefined,error=>{if(alive)console.error('Erdtextur fehlt:',EARTH_TEXTURES[season],error);});
  return t;
 }
 get(initialDate);
 if(preload)for(const m of [0,3,5,8])get(new Date(2004,m,15,12));
 return {get,dispose(){alive=false;for(const t of bank.values())t.dispose();bank.clear();}};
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
