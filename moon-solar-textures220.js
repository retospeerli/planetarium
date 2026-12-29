// Entirely procedural 1024² colour, Sobel tangent Normal and Roughness maps.
// Only the Level 4 service arrays use these textures.
import * as THREE from 'three';
const N=1024,PI=Math.PI,TAU=2*PI,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),fract=x=>x-Math.floor(x),lerp=(a,b,t)=>a+(b-a)*t;
function hash(x,y,s=0){let h=Math.imul(x+s*29,374761393)+Math.imul(y-s*13,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
function noise(x,y,s){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return lerp(lerp(hash(i,j,s),hash(i+1,j,s),u),lerp(hash(i,j+1,s),hash(i+1,j+1,s),u),v);}
function smooth(a,b,v){const t=clamp((v-a)/(b-a));return t*t*(3-2*t);}
function canvas(){const c=document.createElement('canvas');c.width=c.height=N;return c;}
function tex(c,renderer,name,srgb){const t=new THREE.CanvasTexture(c);t.name=name;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}
function maps(renderer,name,fn,strength){
 const h=new Float32Array(N*N),al=canvas(),nm=canvas(),rm=canvas(),ac=al.getContext('2d'),nc=nm.getContext('2d'),rc=rm.getContext('2d');
 const a=ac.createImageData(N,N),n=nc.createImageData(N,N),r=rc.createImageData(N,N),rgb=[0,0,0];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,k=i*4,[height,rough]=fn(x,y,rgb);h[i]=height;a.data[k]=rgb[0];a.data[k+1]=rgb[1];a.data[k+2]=rgb[2];a.data[k+3]=255;r.data[k]=r.data[k+1]=r.data[k+2]=255*clamp(rough);r.data[k+3]=255;}
 const at=(x,y)=>h[((y+N)%N)*N+(x+N)%N];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const dx=(at(x-1,y-1)+2*at(x-1,y)+at(x-1,y+1)-at(x+1,y-1)-2*at(x+1,y)-at(x+1,y+1))*strength/4;
  const dy=(at(x-1,y-1)+2*at(x,y-1)+at(x+1,y-1)-at(x-1,y+1)-2*at(x,y+1)-at(x+1,y+1))*strength/4;
  const inv=1/Math.hypot(dx,dy,1),k=(y*N+x)*4;
  n.data[k]=127.5*(dx*inv+1);n.data[k+1]=127.5*(dy*inv+1);n.data[k+2]=127.5*(inv+1);n.data[k+3]=255;
 }
 ac.putImageData(a,0,0);nc.putImageData(n,0,0);rc.putImageData(r,0,0);
 return {map:tex(al,renderer,name+' / Albedo',true),normalMap:tex(nm,renderer,name+' / Sobel',false),roughnessMap:tex(rm,renderer,name+' / Rauheit',false)};
}
function cellMap(renderer,cols,rows){
 const pitchX=N/cols,pitchY=N/rows;
 return maps(renderer,'GaAs · '+cols+' × '+rows+' Triple-Junction-Zellen',(x,y,rgb)=>{
  const cx=Math.floor(x/pitchX),cy=Math.floor(y/pitchY),u=fract(x/pitchX),v=fract(y/pitchY);
  const dx=Math.min(u,1-u)*pitchX,dy=Math.min(v,1-v)*pitchY,edge=Math.min(dx,dy);
  const chamfer=Math.min(u,1-u)+Math.min(v,1-v);
  const inside=smooth(.65,1.55,edge)*smooth(.049,.083,chamfer);
  const variation=hash(cx,cy,29),grain=(hash(x,y,41)-.5)*3,film=Math.sin(u*PI)*Math.sin(v*PI);
  const red=27+variation*21+film*7+grain,green=40+variation*24+film*8+grain,blue=82+variation*34+film*8+grain;
  rgb[0]=lerp(38,red,inside);rgb[1]=lerp(41,green,inside);rgb[2]=lerp(48,blue,inside);
  // Three thin vertical collector busbars plus fine horizontal grid fingers.
  const busD=Math.min(Math.abs(u-.23),Math.abs(u-.50),Math.abs(u-.77))*pitchX;
  const bus=(1-smooth(.55,1.20,busD))*inside,band=(1-smooth(.14,.52,Math.abs(fract(v*11+.5)-.5)*pitchY/11))*inside;
  const tab=(1-smooth(1.15,2.15,Math.abs(u-.50)*pitchX))*(1-smooth(2.7,5.0,dy));
  const bright=Math.max(bus*.88,band*.38,tab*.92);
  const silver=variation>.82?[183,155,123]:[176,193,211];
  for(let k=0;k<3;k++)rgb[k]=lerp(rgb[k],silver[k],bright);
  return [inside*.31+bus*.40+band*.075+tab*.30,lerp(.95,.74,bright)];
 },.65);
}
export function createSolarMaps(renderer){
 return {
  small:cellMap(renderer,18,14),large:cellMap(renderer,7,7),
  carbon:maps(renderer,'Kohlefaser · Kreuzgewebe',(x,y,rgb)=>{
   const ix=Math.floor(x/12),iy=Math.floor(y/12),u=fract(x/12),v=fract(y/12),over=(ix+iy)%2===0;
   const a=over?u:v,b=over?v:u;
   const bundle=Math.sin(PI*a)**.65,thread=.5+.5*Math.cos(TAU*b*5),q=.64+.24*bundle+.045*thread;
   const grain=(hash(x,y,36)-.5)*6;rgb[0]=q*255+grain;rgb[1]=q*255+grain;rgb[2]=q*255+grain;
   return [.24*bundle+.028*thread,.86+.10*(1-bundle)];
  },.60),
  metal:maps(renderer,'Titan · gefräst und gebürstet',(x,y,rgb)=>{
   const brush=(hash(0,y,71)-.5)*.11+(hash(x>>5,y,28)-.5)*.034,wear=noise(x/93,y/77,51)-.5,grain=(hash(x,y,17)-.5)*.035;
   const c=229+brush*170+wear*13+grain*120;rgb[0]=c;rgb[1]=c;rgb[2]=c+3;return [brush*.45+grain*.34+wear*.1,.86+.09*wear];
  },.75),
  foil:maps(renderer,'Kapton · Schutzmantel',(x,y,rgb)=>{
   const u=x/N,v=y/N,a=noise(u*14+noise(u*4,v*5,8)*.85,v*38,12),b=noise(u*57,v*76,27),r=1-Math.abs(a*2-1),q=.88+.12*r;
   rgb[0]=q*251;rgb[1]=q*224;rgb[2]=q*177;return [r*2+b*.22,.83+.14*a];
  },.45),
  braid:maps(renderer,'Hochstrom-Kabel · Geflecht',(x,y,rgb)=>{
   const u=(x+y)/14,v=(x-y)/14,over=(Math.floor(u)+Math.floor(v))%2===0,thread=Math.sin(PI*fract(over?u:v))**.8,small=.5+.5*Math.cos(TAU*fract(over?v:u)*4);
   const c=111+108*thread+20*small;rgb[0]=c;rgb[1]=c;rgb[2]=c;return [.34*thread+.04*small,.87+.10*(1-thread)];
  },.8)
 };
}
