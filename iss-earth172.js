import {THREE} from './engine.js?v=5.25';
import {EARTH_CLOUDS} from './earth-textures-v168.js';
import {ISS_HD,createISSStreaming} from './iss-terrain-stream172.js?v=1.72';
export const ISS_DAY=ISS_HD.overview;
const images=new Map(),pending=new Map();
function imageFor(path){
 if(images.has(path))return Promise.resolve(images.get(path));
 if(pending.has(path))return pending.get(path);
 const request=new Promise((resolve,reject)=>{
  new THREE.ImageLoader().load(path,image=>{
   if(!image.width||!image.height){reject(new Error('Ungültige Bilddatei für die ISS-Mission: '+path));return;}
   images.set(path,image);resolve(image);
  },undefined,()=>reject(new Error('ISS-Mission: Bild fehlt oder ist nicht lesbar: '+path+' – bitte alle Dateien des Updates hochladen.')));
 }).finally(()=>pending.delete(path));
 pending.set(path,request);return request;
}
export function preloadISSImages(){return Promise.all([imageFor(ISS_DAY),imageFor(EARTH_CLOUDS)]);}
export function createISSTextures(renderer,streamOptions={}){
 function texture(path,linear){
  const image=images.get(path);
  if(!image)throw new Error('ISS-Mission: Textur noch nicht geladen: '+path);
  const max=renderer?.capabilities?.maxTextureSize;
  if(max&&Math.max(image.width,image.height)>max)throw new Error('ISS-Textur überschreitet die maximale Texturgrösse dieser Grafikkarte ('+max+' Pixel).');
  const t=new THREE.Texture(image);t.colorSpace=linear?THREE.NoColorSpace:THREE.SRGBColorSpace;
  t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;
  t.anisotropy=Math.max(1,Math.min(16,renderer?.capabilities?.getMaxAnisotropy?.()??4));
  t.userData.path=path;t.userData.ready=true;t.needsUpdate=true;return t;
 }
 const day=texture(ISS_DAY,false),cloud=texture(EARTH_CLOUDS,true),stream=createISSStreaming(streamOptions);
 return {day,cloud,stream,dispose(){day.dispose();cloud.dispose();stream.dispose();}};
}
