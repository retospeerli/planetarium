// Procedural PBR maps for the Moon's NEW rocks and station hardware only.
import * as THREE from 'three';
const N=1024;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
export const hash=(x,y,z=0,seed=0)=>{let n=Math.imul(x+seed,374761393)+Math.imul(y-seed,668265263)+Math.imul(z+17,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
export function noise3(x,y,z,s=0){
 const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=smooth(x-X),v=smooth(y-Y),w=smooth(z-Z);
 return lerp(lerp(lerp(hash(X,Y,Z,s),hash(X+1,Y,Z,s),u),lerp(hash(X,Y+1,Z,s),hash(X+1,Y+1,Z,s),u),v),lerp(lerp(hash(X,Y,Z+1,s),hash(X+1,Y,Z+1,s),u),lerp(hash(X,Y+1,Z+1,s),hash(X+1,Y+1,Z+1,s),u),v),w);
}
function tileNoise(x,y,period,seed){
 const gx=x*period/N,gy=y*period/N,X=Math.floor(gx),Y=Math.floor(gy),u=smooth(gx-X),v=smooth(gy-Y);
 const h=(a,b)=>hash((a%period+period)%period,(b%period+period)%period,0,seed);
 return lerp(lerp(h(X,Y),h(X+1,Y),u),lerp(h(X,Y+1),h(X+1,Y+1),u),v);
}
function canvas(){const c=document.createElement('canvas');c.width=c.height=N;return c;}
function texture(c,srgb,renderer){const t=new THREE.CanvasTexture(c);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}
function pixelMap(renderer,h,color,rough,strength){
 const c=canvas(),n=canvas(),r=canvas(),cc=c.getContext('2d'),nc=n.getContext('2d'),rc=r.getContext('2d');
 const ci=cc.createImageData(N,N),ni=nc.createImageData(N,N),ri=rc.createImageData(N,N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=y*N+x,j=i*4,co=color(i,x,y),rr=rough(i,x,y);
  ci.data[j]=co[0];ci.data[j+1]=co[1];ci.data[j+2]=co[2];ci.data[j+3]=255;
  ri.data[j]=ri.data[j+1]=ri.data[j+2]=rr;ri.data[j+3]=255;
  const dx=(h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N])*strength,dy=(h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x])*strength;
  const d=1/Math.hypot(dx,dy,1);ni.data[j]=127.5*(1-dx*d);ni.data[j+1]=127.5*(1+dy*d);ni.data[j+2]=127.5*(1+d);ni.data[j+3]=255;
 }
 cc.putImageData(ci,0,0);nc.putImageData(ni,0,0);rc.putImageData(ri,0,0);
 return {map:texture(c,true,renderer),normalMap:texture(n,false,renderer),roughnessMap:texture(r,false,renderer)};
}
export function rockMaps(renderer){
 const h=new Float32Array(N*N),albedo=new Uint8Array(N*N),r=new Uint8Array(N*N);
 // Multi-scale mineral mottling with irregular cellular pores and narrow
 // fracture seams, plus micro-grain. All fields are periodic at the UV seam.
 const seed=1969,grid=82,cell=N/grid;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=y*N+x,a=tileNoise(x,y,7,seed),b=tileNoise(x,y,26,seed+3),c=tileNoise(x,y,99,seed+9),fine=hash(x,y,0,seed+8);
  const X=Math.floor(x/cell),Y=Math.floor(y/cell);let d1=10,d2=10;
  for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
   const I=X+u,J=Y+v,px=(I+.16+.68*hash((I+grid)%grid,(J+grid)%grid,0,25))*cell,py=(J+.16+.68*hash((I+grid)%grid,(J+grid)%grid,0,53))*cell;
   const d=Math.hypot(x-px,y-py)/cell;if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;
  }
  const pit=Math.exp(-d1*d1*28)*(.5+.5*b),crack=Math.exp(-Math.pow((d2-d1)/.055,2))*(a>.51?1:.18);
  h[i]=.29*a+.23*b+.07*c+.075*fine-.20*pit-.045*crack;
  albedo[i]=clamp(156+55*a+24*b+17*c+20*(fine-.5)-56*pit-23*crack,100,244);
  r[i]=clamp(245+10*b-12*pit,220,255);
 }
 return pixelMap(renderer,h,i=>[albedo[i],albedo[i]*.985,albedo[i]*.95],i=>r[i],3.8);
}
export function panelMaps(renderer,kind){
 const foil=kind==='mli',metal=kind==='metal',h=new Float32Array(N*N),albedo=new Uint8Array(N*N*3),rough=new Uint8Array(N*N);
 const base=metal?[169,179,183]:foil?[218,220,218]:[194,203,207];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=y*N+x,px=x%512,py=y%512,dx=Math.min(px,512-px),dy=Math.min(py,512-py),edge=Math.min(dx,dy);
  const grain=hash(x,y,0,73)-.5,macro=tileNoise(x,y,7,31)-.5,wear=tileNoise(x,y,49,37)-.5;
  const brushed=(hash(0,y,0,67)-.5)*.045+(hash(x>>5,y,0,83)-.5)*.022;
  const seam=Math.exp(-edge*edge/6.7),lip=Math.exp(-Math.pow((edge-5)/1.7,2));
  const axis=dx<dy?py:px,bolt=Math.exp(-((Math.min(axis%64,64-axis%64)**2+(edge-13)**2)/5.8));
  const quilt=foil?Math.sin(Math.PI*px/512)*Math.sin(Math.PI*py/512):0;
  const wrinkles=foil?.075*(tileNoise(x,y,21,113)-.5)+.025*(tileNoise(x,y,70,117)-.5):0;
  h[i]=.055*grain+brushed*.25+.018*wear-.20*seam+.095*lip+.15*bolt+.17*quilt+wrinkles;
  let dirty=macro*12+wear*8+grain*(metal?11:6)-37*seam+17*lip+14*bolt;
  if(foil)dirty+=12*quilt+wrinkles*120;
  if(metal)dirty+=brushed*95;
  const subtle=(hash(x>>9,y>>9,0,92)-.5)*11;
  for(let k=0;k<3;k++)albedo[i*3+k]=clamp(base[k]+dirty+subtle,35,255);
  rough[i]=clamp((metal?120:foil?170:185)+25*wear+18*seam-35*bolt,75,245);
 }
 return pixelMap(renderer,h,i=>albedo.subarray(i*3,i*3+3),i=>rough[i],3.0);
}
export function disposeMaps(maps){for(const t of Object.values(maps))t.dispose();}
