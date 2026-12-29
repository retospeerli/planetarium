// LEM-only procedural atlas generator. Height fields, not painted normal colours.
import * as THREE from 'three';
const TAU=2*Math.PI,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),fract=v=>v-Math.floor(v),mix=(a,b,t)=>a+(b-a)*t;
function hash(x,y,s=0){let k=Math.imul(x+37*s,374761393)+Math.imul(y-19*s,668265263);k=Math.imul(k^(k>>>13),1274126177);return ((k^(k>>>16))>>>0)/4294967296;}
function noise(x,y,s){const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return mix(mix(hash(i,j,s),hash(i+1,j,s),a),mix(hash(i,j+1,s),hash(i+1,j+1,s),a),b);}
const ridge=(x,y,s)=>Math.pow(1-Math.abs(2*noise(x,y,s)-1),2);
function sm(a,b,v){const t=clamp((v-a)/(b-a));return t*t*(3-2*t);}
function blend(out,a,b,t){for(let k=0;k<3;k++)out[k]=mix(a[k],b[k],t);}
const copper=[201,106,18],gold=[242,166,56],shade=[92,44,6],metal=[172,178,181],tape=[205,125,40];
const light=[194,198,204],olive=[142,148,140],black=[21,21,21],blacklight=[41,43,43];
// Individual blanket islands: different tension direction and wrinkle phases.
function foil(u,v,x,y,out,wrapped){
 const row=Math.floor(v*(wrapped?5:3)),fy=fract(v*(wrapped?5:3));
 const skew=wrapped?0:(row%2)*.38+.13*(fy-.5)+.025*Math.sin(fy*TAU);
 const col=Math.floor(u*(wrapped?1:3)+skew),fx=fract(u*(wrapped?1:3)+skew);
 const seed=17+row*19+col*13,angle=(hash(col,row,21)-.5)*2.25+.42;
 const ca=Math.cos(angle),sa=Math.sin(angle),a=fx*ca+fy*sa,b=-fx*sa+fy*ca;
 const warp=noise(fx*3.6,fy*3.4,seed)*.38,warp2=noise(fx*5.1,fy*4.7,seed+1)*.22;
 const r1=ridge(a*4.1+warp,b*10.8+warp2,seed+2);
 const r2=ridge(a*9.2+warp2,b*22.0+warp,seed+3);
 const r3=ridge(a*18.7,b*45.5,seed+4);
 const r4=ridge(u*113,v*146,seed+5);
 const r5=ridge(u*237,v*287,seed+6);
 const tension=Math.pow(Math.abs(Math.sin((b+.08*noise(a*6,b*4,seed+9))*32+seed)),5);
 const fold=.60*r1+.22*r2+.11*r3+.05*r4+.02*r5;
 const tone=clamp(.08+.72*hash(col,row,39)+.18*fold+.12*(noise(u*9,v*10,3)-.5));
 blend(out,copper,gold,tone);
 const trough=.14*Math.pow(1-r1,5)*Math.pow(r2,2);
 for(let k=0;k<3;k++)out[k]=mix(out[k],shade[k],trough);
 let h=9.0*r1+2.4*r2+.66*r3+.18*r4+.05*r5+.9*tension,rough=1.02+.28*(1-fold);
 // Raised overlapping edges plus thin Kapton/silver sealing strips.
 const ed=Math.min(wrapped?1:Math.min(fx,1-fx),fy,1-fy);
 const lap=1-sm(.005,.018,ed),seal=1-sm(.023,.040,ed);
 h+=1.40*seal+.70*lap;
 const strip=hash(col,row,91)>.87?metal:tape;
 for(let k=0;k<3;k++)out[k]=mix(out[k],strip[k],seal*.83);
 rough=mix(rough,1.22,seal);
 if(wrapped){
  // Narrow retaining collars only, not alternating black/gold stripes.
  const collar=1-sm(.008,.015,Math.min(Math.abs(v-.09),Math.abs(v-.91)));
  for(let k=0;k<3;k++)out[k]=mix(out[k],metal[k],collar*.94);
  rough=mix(rough,.74,collar);h+=1.6*collar;
 }
 return [h,rough];
}
function panel(u,v,x,y,out){
 const row=Math.floor(v*3),fy=fract(v*3),col=Math.floor(u*3+(row%2)*.5),fx=fract(u*3+(row%2)*.5);
 const tone=.12+.68*hash(col,row,99);blend(out,light,olive,tone);
 const dx=Math.min(fx,1-fx),dy=Math.min(fy,1-fy),ed=Math.min(dx,dy);
 const seam=1-sm(.004,.009,ed);
 const along=dx<dy?fy:fx;
 const rivetD=Math.hypot((fract(along*11+.5)-.5)/11,ed-.022),rivet=1-sm(.005,.010,rivetD);
 const ind=1-sm(.010,.015,rivetD);
 const hatch=(col+row*2)%4===1&&fx>.17&&fx<.83&&fy>.23&&fy<.78;
 let hd=10,lock=0;
 if(hatch){hd=Math.min(fx-.17,.83-fx,fy-.23,.78-fy);lock=(1-sm(.012,.026,Math.abs(fx-.71)))*(1-sm(.035,.057,Math.abs(fy-.5))); }
 const hs=hatch?1-sm(.004,.012,hd):0;
 const wear=(noise(u*58,v*65,23)-.5)*5+(hash(x,y,16)-.5)*2;
 for(let k=0;k<3;k++)out[k]+=wear-45*seam-31*hs-7*ind+23*rivet+22*lock+(hatch?-5:0);
 const ding=Math.pow(Math.max(0,noise(u*298,v*284,32)-.85)*6,3);
 return [-2.2*seam-1.5*hs+2.6*rivet+1.2*lock-.25*ding+.06*(hash(x,y,5)-.5),.96+.13*seam+.09*hs-.16*rivet+.08*ding];
}
function mylar(u,v,x,y,out){
 const r=ridge(u*17+noise(u*5,v*5,43)*.6,v*39,19),f=ridge(u*61,v*71,89),m=ridge(u*173,v*207,83);
 blend(out,black,blacklight,.18+.48*r+.16*f);return [4*r+1.45*f+.2*m,.87+.28*(1-r)];
}
function pad(u,v,x,y,out){
 const grit=noise(u*115,v*137,71),dust=noise(u*12,v*13,33);
 const brush=noise(u*9,v*240,14);
 blend(out,[153,158,165],[187,187,181],.38*dust+.18*grit+.18*brush);
 return [.48*brush+.29*grit,.91+.17*grit];
}
function texture(canvas,label,renderer,srgb){
 const t=new THREE.CanvasTexture(canvas);t.name=label;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.minFilter=THREE.LinearMipmapLinearFilter;
 return t;
}
function makeMaps(n,label,renderer,fn,strength){
 const cvs=()=>{const c=document.createElement('canvas');c.width=c.height=n;return c;},al=cvs(),rm=cvs(),nm=cvs();
 const ac=al.getContext('2d'),rc=rm.getContext('2d'),nc=nm.getContext('2d'),ai=ac.createImageData(n,n),ri=rc.createImageData(n,n),ni=nc.createImageData(n,n);
 const h=new Float32Array(n*n),color=[0,0,0];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,[hh,rr]=fn(x/n,y/n,x,y,color);h[i]=hh;
  for(let k=0;k<3;k++)ai.data[i*4+k]=color[k];ai.data[i*4+3]=255;
  // Encode roughness with headroom; shader decodes 0..1.35 as multiplier.
  const r=255*clamp(rr/1.35);ri.data[i*4]=ri.data[i*4+1]=ri.data[i*4+2]=r;ri.data[i*4+3]=255;
 }
 const at=(x,y)=>h[((y+n)%n)*n+(x+n)%n];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=(at(x-1,y-1)+2*at(x-1,y)+at(x-1,y+1)-at(x+1,y-1)-2*at(x+1,y)-at(x+1,y+1))*strength/4;
  const dy=(at(x-1,y-1)+2*at(x,y-1)+at(x+1,y-1)-at(x-1,y+1)-2*at(x,y+1)-at(x+1,y+1))*strength/4;
  const z=1/Math.hypot(dx,dy,1),i=(y*n+x)*4;
  ni.data[i]=(dx*z*.5+.5)*255;ni.data[i+1]=(dy*z*.5+.5)*255;ni.data[i+2]=(z*.5+.5)*255;ni.data[i+3]=255;
 }
 ac.putImageData(ai,0,0);rc.putImageData(ri,0,0);nc.putImageData(ni,0,0);
 return {color:texture(al,label+' · Albedo',renderer,true),normal:texture(nm,label+' · Sobel',renderer,false),rough:texture(rm,label+' · Roughness',renderer,false)};
}
export function createLemSurfaceMaps(renderer){
 const maps={
  gold:makeMaps(1024,'LEM · mehrlagige Kaptonbahnen',renderer,(...a)=>foil(...a,false),.40),
  leg:makeMaps(1024,'LEM · umlaufende Kaptonwicklung',renderer,(...a)=>foil(...a,true),.30),
  panel:makeMaps(1024,'LEM · verschraubte Kabinenpaneele',renderer,panel,.72),
  black:makeMaps(512,'LEM · schwarze Mylarfolie',renderer,mylar,.68),
  pad:makeMaps(512,'LEM · gebürsteter Landeteller',renderer,pad,.55)
 };
 return maps;
}
