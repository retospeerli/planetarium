// Keep the sampler valid from the first frame, even with a missing/slow WEBP.
// The same Texture object remains bound when the real image arrives.
import {THREE} from './engine.js?v=5.25';
export function impactTexture(file,{kind='moon',normal=false,photo=false,repeat=1}={}){
 const c=document.createElement('canvas');c.width=c.height=64;
 const ctx=c.getContext('2d'),d=ctx.createImageData(64,64);
 let seed=3741;
 const color=kind==='earth'?[148,118,89]:[136,135,130];
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const i=(y*64+x)*4;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const n=normal||photo?0:((seed/4294967296-.5)*20+3*Math.sin(x*.49)*Math.cos(y*.49));
  for(let k=0;k<3;k++)d.data[i+k]=normal?(k===2?255:128):photo?0:color[k]+n;
  d.data[i+3]=photo?0:255;
 }
 ctx.putImageData(d,0,0);
 const t=new THREE.CanvasTexture(c);t.name=file;t.colorSpace=normal?THREE.NoColorSpace:THREE.SRGBColorSpace;
 t.wrapS=t.wrapT=photo?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=8;
 t.userData.assetState='fallback';
 let disposed=false;
 t.addEventListener('dispose',()=>{disposed=true;});
 new THREE.TextureLoader().load(file+'?v=1.70',real=>{
  if(!disposed){t.image=real.image;t.needsUpdate=true;t.userData.assetState='loaded';}
  real.dispose();
 },undefined,()=>{if(!disposed)t.userData.assetState='fallback-error';console.warn('Einschlaglabor: Textur fehlt, sichtbare Ersatzoberfläche bleibt:',file);});
 return t;
}
