// Micro-surface only. All imported GLB base-colour textures and decals remain.
import {THREE} from './engine.js?v=5.25';
export function makeHullMaps(tile=false){
 const size=512,h=new Float32Array(size*size),rough=new Float32Array(h.length);let seed=19677;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const brush=Array.from({length:size},rnd);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x;let v=0,r=0.93;
  if(tile){
    // Periodic staggered hex lattice; a narrow recessed joint and bevel.
    const px=x/size*8,py=y/size*8*Math.sqrt(3);let best=10,second=10;
    for(let j=Math.floor(py/1.5)-1;j<=Math.floor(py/1.5)+1;j++)for(let k=Math.floor(px/Math.sqrt(3))-2;k<=Math.floor(px/Math.sqrt(3))+2;k++){
      const d=Math.hypot(px-(k+.5*(j&1))*Math.sqrt(3),py-j*1.5);if(d<best){second=best;best=d;}else if(d<second)second=d;
    }
    v=THREE.MathUtils.smoothstep(second-best,0,.095)*.14;r=.88+.09*rnd();
  }else{const f=y%128,dist=Math.min(f,128-f);v=.18*Math.exp(-dist*dist/6)+.026*(brush[y]-.5)+.004*Math.sin(x*.26+y*.08);r=.90+.08*(brush[y]-.5)+.07*Math.exp(-dist*dist/9);}
  h[i]=v+(rnd()-.5)*(tile?.012:.003);rough[i]=r;
 }
 const make=normal=>{const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d'),data=ctx.createImageData(size,size);
 const at=(x,y)=>h[((y+size)%size)*size+(x+size)%size];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=y*size+x,k=i*4;
 if(normal){const a=-(at(x+1,y)-at(x-1,y))*2.8,b=-(at(x,y+1)-at(x,y-1))*2.8,n=Math.hypot(a,b,1);data.data[k]=128+127*a/n;data.data[k+1]=128+127*b/n;data.data[k+2]=128+127/n;}
 else data.data[k]=data.data[k+1]=data.data[k+2]=Math.round(255*THREE.MathUtils.clamp(rough[i],0,1));data.data[k+3]=255;}
 ctx.putImageData(data,0,0);const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(tile?12:2,tile?18:12);tex.anisotropy=8;return tex;};
 const normalMap=make(true),roughnessMap=make(false);return {normalMap,roughnessMap,dispose(){normalMap.dispose();roughnessMap.dispose();}};
}
export function physicalHull(old,pattern,tile){
 const m=new THREE.MeshPhysicalMaterial();
 THREE.MeshStandardMaterial.prototype.copy.call(m,old);
 m.defines={STANDARD:'',PHYSICAL:''};
 m.metalness=tile?.06:.92;m.roughness=tile?.85:.22;m.clearcoat=tile?0:.3;m.clearcoatRoughness=.24;
 if(tile&&!m.map)m.color.setHex(0x25282c);
 if(!m.normalMap){m.normalMap=pattern.normalMap;m.normalScale.set(tile?.44:.28,tile?.44:.28);}
 if(!m.roughnessMap)m.roughnessMap=pattern.roughnessMap;
 m.needsUpdate=true;return m;
}
