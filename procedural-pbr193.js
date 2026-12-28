// Deterministic synthetic material maps. All image data is calculated locally
// into canvases, not fetched. Linear-space normal/roughness maps.
import {THREE} from './engine.js?v=5.25';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
function hash(x,y,seed){let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(seed|0,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
function noise(x,y,seed,period=0){const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,a=u*u*(3-2*u),b=v*v*(3-2*v),mod=k=>period?((k%period)+period)%period:k;return mix(mix(hash(mod(ix),mod(iy),seed),hash(mod(ix+1),mod(iy),seed),a),mix(hash(mod(ix),mod(iy+1),seed),hash(mod(ix+1),mod(iy+1),seed),a),b);}
function fbm(u,v,seed,base=4){let f=base,w=.52,n=0,sum=0;for(let o=0;o<5;o++){n+=w*noise(u*f,v*f,seed+o*137,f);sum+=w;f*=2;w*=.5;}return n/sum;}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function fromPixels(c,bytes,srgb,repeat){const ctx=c.getContext('2d');const d=ctx.createImageData(c.width,c.height);d.data.set(bytes);ctx.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=repeat===1?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=4;return t;}
const specs={
 earth:{base:[145,124,93],rough:.87,bump:.70},
 'earth-final':{base:[174,143,105],rough:.91,bump:.76},
 moon:{base:[128,124,116],rough:.87,bump:.82},
 'moon-final':{base:[146,144,137],rough:.88,bump:.85},
 concrete:{base:[148,137,125],rough:.84,bump:.82},
 metal:{base:[151,153,152],rough:.53,bump:.28},
 frost:{base:[212,222,224],rough:.67,bump:.46},
 glass:{base:[61,49,43],rough:.25,bump:.46},
 dust:{base:[143,124,101],rough:.96,bump:.54}
};
export function makeProceduralPBR(kind,{size=512,seed=193,repeat=1}={}){
 const s=specs[kind]||specs.earth,N=size,h=new Float32Array(N*N),color=new Uint8ClampedArray(N*N*4),rough=new Uint8ClampedArray(N*N*4),norm=new Uint8ClampedArray(N*N*4);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const u=i/N,v=j/N,x=u-.5,y=v-.5,k=j*N+i,p=4*k;
  const broad=fbm(u,v,seed,4),mid=fbm(u,v,seed+319,13),small=noise(u*119,v*119,seed+99,119),grain=hash(i,j,seed+11);
  let level=.66+.57*broad+.23*(mid-.5)+.14*(small-.5)+.09*(grain-.5),r=s.rough+.22*(mid-.5),tint=[1,1,1];
  h[k]=.49*mid+.33*small+.18*grain;
  if(kind==='earth'){const scrub=smooth(.51,.69,broad)*(1-smooth(.55,.84,mid));tint=[1-.26*scrub,1+.05*scrub,1-.18*scrub];}
  if(kind==='earth-final'){const erosion=.5+.5*Math.sin(Math.atan2(y,x)*33+mid*13+Math.hypot(x,y)*22);level*=.93+.13*erosion;h[k]+=.12*erosion;}
  if(kind==='moon-final'){
   const a=Math.atan2(y,x),rad=Math.hypot(x,y),rim=.229;
   const ray= Math.pow(.5+.5*Math.sin(a*19+1.4*Math.sin(a*5)+.65*Math.sin(rad*18)),5)*.64+Math.pow(.5+.5*Math.sin(a*37+mid*4),8)*.36;
   const blanket=Math.exp(-Math.pow((rad-rim)/.123,2))*.22;
   const rays=smooth(rim*.88,rim*1.15,rad)*(1-smooth(.39,.70,rad))*ray*.72;
   const streak=smooth(.07,.15,rad)*(1-smooth(.19,.24,rad))*(.5+.5*Math.sin(a*57+mid*7));
   level*=.94+blanket+rays+.19*streak;h[k]+=.10*streak;
  }
  if(kind==='concrete'){
   const crack=Math.abs(Math.sin(u*31+Math.sin(v*19)*2.7+mid*3.5));const soot=smooth(.47,.73,broad);
   level*=1-.52*soot-.25*(1-smooth(.0,.045,crack));h[k]-=.13*(1-smooth(0,.06,crack));r=.82+.14*soot;
  }
  if(kind==='metal'){const brush=noise(u*256,v*24,seed+28);level*=.91+.14*brush;h[k]=.32*brush+.12*mid+.07*grain;r=.32+.31*broad;}
  if(kind==='frost'){const frost=smooth(.36,.76,broad);level*=.83+.22*frost;h[k]=.45*mid+.28*small+.22*grain;r=.38+.40*frost;}
  if(kind==='glass'){const fracture=Math.abs(Math.sin(u*42+Math.sin(v*37)*3+mid*4));level*=.7+.45*broad;r=.11+.39*mid;h[k]-=.20*(1-smooth(.0,.07,fracture));}
  for(let c=0;c<3;c++){color[p+c]=s.base[c]*level*tint[c];rough[p+c]=clamp(r,.06,.99)*255;}color[p+3]=rough[p+3]=255;
 }
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*4;
  const dx=(h[j*N+((i+1)%N)]-h[j*N+((i+N-1)%N)])*s.bump*2.2;
  const dy=(h[((j+1)%N)*N+i]-h[((j+N-1)%N)*N+i])*s.bump*2.2;const z=1/Math.hypot(dx,dy,1);
  norm[k]=(dx*z*.5+.5)*255;norm[k+1]=(-dy*z*.5+.5)*255;norm[k+2]=(z*.5+.5)*255;norm[k+3]=255;
 }
 const map=fromPixels(canvas(N,N),color,true,repeat),normalMap=fromPixels(canvas(N,N),norm,false,repeat),roughnessMap=fromPixels(canvas(N,N),rough,false,repeat);
 return {map,normalMap,roughnessMap,dispose(){map.dispose();normalMap.dispose();roughnessMap.dispose();}};
}
// 16 independently shaped soft density profiles, tiled in one canvas.
// Layered sprites act as preintegrated volume slices (no external atlas).
export function makeDensityAtlas(seed=193){
 const N=512,S=128,pixels=new Uint8ClampedArray(N*N*4);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const u=(i%S+.5)/S,v=(j%S+.5)/S,cell=Math.floor(i/S)+4*Math.floor(j/S),x=(u-.5)*2,y=(v-.5)*2;
  const n=fbm(u,v,seed+cell*83,4),n2=fbm(u,v,seed+cell*107+41,9);
  const r=Math.hypot(x,y),vol=clamp((1-r*1.03)+(n-.5)*.85);
  const alpha=smooth(.02,.73,vol)*(1-smooth(.78,1,r))*(.57+.43*n2);
  const light=clamp(.60+.25*n+.21*n2-.12*y),p=(j*N+i)*4;
  pixels[p]=light*255;pixels[p+1]=light*252;pixels[p+2]=light*246;pixels[p+3]=alpha*255;
 }
 return fromPixels(canvas(N,N),pixels,true,1);
}
export function makeMeltCracks(seed=193){
 const N=512,pixels=new Uint8ClampedArray(N*N*4);for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const u=i/N,v=j/N,x=(u-.5)*9.6,z=(v-.5)*9.6,r=Math.hypot(x,z)/2.2;
  const a=fbm(u,v,seed,14),b=fbm(u,v,seed+245,23);
  const crack=Math.pow(1-Math.abs(Math.sin(x*11.4+z*5.2+a*12)),21)*.72+Math.pow(1-Math.abs(Math.sin(x*3.1-z*15.2+b*12)),21)*.48;
  const mask=(1-smooth(.27,.69,r))*smooth(.03,.32,crack+.04*a),p=4*(j*N+i);
  pixels[p]=255;pixels[p+1]=90+145*clamp(crack);pixels[p+2]=25+82*clamp(crack);pixels[p+3]=mask*255;
 }return fromPixels(canvas(N,N),pixels,true,1);
}
export function makeLocalPMREM(renderer,source){
 let generator=null,target=null;try{
  if(!source?.isTexture)return null;generator=new THREE.PMREMGenerator(renderer);target=generator.fromEquirectangular(source);return target;
 }catch(e){console.warn('Prozedurale Reflexionen: Standardumgebung',e);return null;}finally{generator?.dispose();}
}
// Transparent foliage cutout for the existing crossed-plane palmetto geometry.
export function makeScrubTexture(seed=193){
 const c=canvas(512,512),ctx=c.getContext('2d');
 for(let i=0;i<19;i++){
  const a=hash(i,1,seed),b=hash(i,2,seed),x=85+a*340,y=475-b*60,tipX=x+(hash(i,3,seed)-.5)*190,tipY=80+hash(i,4,seed)*225;
  ctx.strokeStyle='#65553a';ctx.lineWidth=3+7*b;ctx.beginPath();ctx.moveTo(256,498);ctx.quadraticCurveTo(x,y,tipX,tipY);ctx.stroke();
  for(let j=0;j<35;j++){const t=hash(i,j+10,seed),xx=x*(1-t)+tipX*t+(hash(i,j+71,seed)-.5)*85,yy=y*(1-t)+tipY*t;const w=15+hash(i,j+99,seed)*28;
   ctx.save();ctx.translate(xx,yy);ctx.rotate((hash(i,j+122,seed)-.5)*2.5);ctx.fillStyle=`hsl(${75+hash(i,j+169,seed)*35} ${23+hash(i,j+211,seed)*21}% ${25+hash(i,j+271,seed)*28}%)`;ctx.beginPath();ctx.ellipse(0,0,w,3+w*.18,0,0,Math.PI*2);ctx.fill();ctx.restore();}
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
