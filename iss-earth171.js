// Only the user's May Earth upload is permitted for orbital mission 7.
// No seasonal or alternative terrestrial colour map, even on load failure.
import {THREE} from './engine.js?v=5.25';
import {EARTH_CLOUDS} from './earth-textures-v168.js';
export const ISS_DAY='./assets/iss/earth-may-upload.webp';
const images=new Map(),pending=new Map();
function imageFor(path){
 if(images.has(path))return Promise.resolve(images.get(path));
 if(pending.has(path))return pending.get(path);
 const request=new Promise((resolve,reject)=>{
  new THREE.ImageLoader().load(path,image=>{
   if(!image.width||!image.height){reject(new Error('Ungültige Bilddatei für die ISS-Mission: '+path));return;}
   images.set(path,image);resolve(image);
  },undefined,()=>reject(new Error('ISS-Mission: Bild fehlt oder ist nicht lesbar: '+path+' – bitte die Datei aus dem Update hochladen.')));
 }).finally(()=>pending.delete(path));
 pending.set(path,request);return request;
}
export function preloadISSImages(){return Promise.all([imageFor(ISS_DAY),imageFor(EARTH_CLOUDS)]);}
export function createISSTextures(renderer){
 function texture(path,linear){
  const image=images.get(path);
  if(!image)throw new Error('ISS-Mission: Textur noch nicht geladen: '+path);
  const max=renderer?.capabilities?.maxTextureSize;
  if(max&&Math.max(image.width,image.height)>max)throw new Error('ISS-Textur überschreitet die maximale Texturgrösse dieser Grafikkarte ('+max+' Pixel).');
  const t=new THREE.Texture(image);
  t.colorSpace=linear?THREE.NoColorSpace:THREE.SRGBColorSpace;
  t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;
  t.anisotropy=Math.max(1,Math.min(16,renderer?.capabilities?.getMaxAnisotropy?.()??4));
  t.userData.path=path;t.userData.ready=true;t.needsUpdate=true;return t;
 }
 const day=texture(ISS_DAY,false),cloud=texture(EARTH_CLOUDS,true);
 return {day,cloud,dispose(){day.dispose();cloud.dispose();}};
}
