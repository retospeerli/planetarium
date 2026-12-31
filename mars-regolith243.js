import {createMarsValleyTextures,MARS_VALLEY_GLSL,valleyFragment} from './mars-valley243.js';
import {createMarsRockTextures,MARS_ROCK_GLSL,MARS_ROCK_FRAGMENT} from './mars-rock239.js';
// Photo-derived lunar regolith. Three.js r170 / WebGL2.
// Distances are metres. Height inferred from image contrast, not photogrammetry.
import * as THREE from 'three';
import {sectorDistance,lunarSectorSegments,stampRectangle} from './lunar-render-budget.js?v=1.57';

export const MARS_ATLASES=Object.freeze(['./assets/surface/mars-atlas161-albedo.webp','./assets/surface/mars-atlas161-packed.webp']);
export const MOON_PACKED_ATLAS='./assets/lunar-regolith/moon-atlas157-packed.webp';
export const APOLLO_REGOLITH='./assets/lunar-regolith/apollo11-regolith.webp';
export const ATLAS_SIZE=2048, TILE_COUNT=36, CELL=341, CORE=320, GUTTER=10;
const TAU=2*Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const canvas=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const wrap=(n,m)=>((n%m)+m)%m;
function grain(x,y,s){const v=Math.sin(x*127.1+y*311.7+s*74.79)*43758.5453;return v-Math.floor(v);}
function noise(x,y,s){const i=Math.floor(x),j=Math.floor(y),a=smooth(0,1,x-i),b=smooth(0,1,y-j);return (grain(i,j,s)*(1-a)+grain(i+1,j,s)*a)*(1-b)+(grain(i,j+1,s)*(1-a)+grain(i+1,j+1,s)*a)*b;}
function soil(x,y,s){return .45*noise(x*8,y*8,s)+.24*noise(x*23,y*23,s+1)+.17*noise(x*83,y*83,s+2)+.10*grain(x*512,y*512,s+3)+.04*noise(x*170,y*170,s+4);}

// Deterministic rotated/flipped/cropped cells, opposite-edge cross-fade,
// then periodic Sobel gradients. Packed property channels H/R/AO.
export function generateAtlas(photo=null,{apolloCrop=false,kind='moon'}={}){
 const atlases={albedo:canvas(ATLAS_SIZE),normal:canvas(ATLAS_SIZE),properties:canvas(ATLAS_SIZE)};
 const contexts=Object.fromEntries(Object.entries(atlases).map(([k,c])=>[k,c.getContext('2d')]));
 const sample=canvas(CORE),sc=sample.getContext('2d',{willReadFrequently:true}),rand=rng(19690720);
 const mars=kind==='mars',n=CORE,raw=new Float32Array(n*n),seam=new Float32Array(n*n),h=new Float32Array(n*n),integ=new Float64Array((n+1)*(n+1));
 const iw=photo?.naturalWidth||photo?.width,ih=photo?.naturalHeight||photo?.height;
 for(let tile=0;tile<36;tile++){
  const coarse=tile/35;
  if(photo){
   // Apollo 11 source contains one old boot print: crop untouched soil above it.
   // Other raw photos are accepted without imposing this special crop.
   let side,x,y;
   if(apolloCrop){
    // The uploaded AS11-40-5877 has film reseau crosses on a regular grid.
    // Use only intervals between those crosses, and avoid the original sole.
    // Include the sharply focussed foreground soil to either side of the print.
    const choices=[];
    const xs=[0,.090,.141,.281,.333,.473,.526,.665,.718,.858,.910,1],
          ys=[0,.100,.150,.290,.342,.480,.533,.671,.724,.863,.914,1];
    for(let j=0;j<ys.length-1;j+=2)for(let i=0;i<xs.length-1;i+=2){
     const l=xs[i],r=xs[i+1],t=ys[j],b=ys[j+1];
     if(b>.45&&r>.31&&l<.76)continue;
     if(Math.min((r-l)*iw,(b-t)*ih)<82)continue;
     choices.push([l,r,t,b]);
    }
    const [l,r,t,b]=choices[(tile*7+Math.floor(rand()*choices.length))%choices.length];
    side=Math.min((r-l)*iw,(b-t)*ih)*(.62+coarse*.35);
    x=l*iw+rand()*((r-l)*iw-side);y=t*ih+rand()*((b-t)*ih-side);
   }else{
    side=Math.min(iw,ih)*(.25+coarse*.62);x=rand()*Math.max(0,iw-side);y=rand()*Math.max(0,ih-side);
   }
   sc.save();sc.clearRect(0,0,n,n);sc.translate(n/2,n/2);sc.rotate(Math.floor(rand()*4)*Math.PI/2);sc.scale(rand()<.5?-1:1,rand()<.5?-1:1);sc.drawImage(photo,x,y,side,side,-n/2,-n/2,n,n);sc.restore();
   const p=sc.getImageData(0,0,n,n).data;for(let i=0;i<raw.length;i++)raw[i]=(.2126*p[4*i]+.7152*p[4*i+1]+.0722*p[4*i+2])/255;
  }else{
   for(let y=0;y<n;y++)for(let x=0;x<n;x++)raw[y*n+x]=soil(x/n*(1.8-coarse),y/n*(1.8-coarse),tile+17);
  }
  // Remove most large photographic illumination gradients; retain structural contrast.
  integ.fill(0);for(let y=0;y<n;y++){let row=0;for(let x=0;x<n;x++){row+=raw[y*n+x];integ[(y+1)*(n+1)+x+1]=integ[y*(n+1)+x+1]+row;}}
  const rad=12+Math.round(coarse*12);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const x0=Math.max(0,x-rad),x1=Math.min(n,x+rad+1),y0=Math.max(0,y-rad),y1=Math.min(n,y+rad+1);
   const mean=(integ[y1*(n+1)+x1]-integ[y0*(n+1)+x1]-integ[y1*(n+1)+x0]+integ[y0*(n+1)+x0])/((x1-x0)*(y1-y0));
   let v=.5+(raw[y*n+x]-mean)*(1.25+coarse*.7)+(mean-.5)*.13+(grain(x,y,tile)-.5)*.035;
   if(mars){
    // Iron-rich powder, granular patches and small clasts. The original
    // Mars material supplies the broad tonal structure; add fine geology.
    const u=x/n,w=y/n,gr=soil(u*(1.1+coarse),w*(1.1+coarse),tile+113);
    const ridge=noise(u*34,w*34,tile+61),pebble=smooth(.64,.87,ridge)*coarse;
    v=.5+(raw[y*n+x]-mean)*(1.35+coarse*.65)+(mean-.47)*.42+(gr-.5)*(.35+.32*coarse)+pebble*.30;
   }seam[y*n+x]=clamp(v);
  }
  // Four overlapping samples, feathered together at the original edges.
  // At both ends the shifted sample converges to the same interior location.
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const a=1-smooth(0,n*.21,Math.min(x,n-1-x)),b=1-smooth(0,n*.21,Math.min(y,n-1-y));
   const xx=wrap(x+n/2,n),yy=wrap(y+n/2,n);
   h[y*n+x]=seam[y*n+x]*(1-a)*(1-b)+seam[y*n+xx]*a*(1-b)+seam[yy*n+x]*(1-a)*b+seam[yy*n+xx]*a*b;
  }
  const images=Object.fromEntries(Object.keys(contexts).map(k=>[k,contexts[k].createImageData(CELL,CELL)]));
  const at=(x,y)=>h[wrap(y,n)*n+wrap(x,n)];
  for(let y=0;y<CELL;y++)for(let x=0;x<CELL;x++){
   const u=x-GUTTER,v=y-GUTTER,i=(y*CELL+x)*4,q=at(u,v);
   const dx=(at(u+1,v-1)+2*at(u+1,v)+at(u+1,v+1)-at(u-1,v-1)-2*at(u-1,v)-at(u-1,v+1))*.55;
   const dy=(at(u-1,v+1)+2*at(u,v+1)+at(u+1,v+1)-at(u-1,v-1)-2*at(u,v-1)-at(u+1,v-1))*.55;
   const norm=Math.hypot(dx,dy,1),a=clamp(.095+(q-.5)*.095,.07,.12),r=.85+.13*(1-q),ao=clamp(.65+q*.48,.62,1);
   // Albedo atlas stored sRGB, so the shader receives linear reflectance.
   const srgb=t=>Math.round(255*(1.055*t**(1/2.4)-.055));
   if(mars){
    const tone=clamp(.42+(q-.5)*.36+(coarse-.5)*.027,.18,.60);
    images.albedo.data.set([srgb(tone*1.16),srgb(tone*.94),srgb(tone*.69),255],i);
   }else images.albedo.data.set([srgb(a*1.02),srgb(a),srgb(a*.96),255],i);
   images.normal.data.set([Math.round(127.5*(1-dx/norm)),Math.round(127.5*(1-dy/norm)),Math.round(127.5*(1+1/norm)),255],i);
   images.properties.data.set([Math.round(q*255),Math.round(r*255),Math.round(ao*255),255],i);
  }
  // CanvasTexture flipY=false: atlas origin follows the canvas rows.
  for(const k of Object.keys(contexts))contexts[k].putImageData(images[k],tile%6*CELL,Math.floor(tile/6)*CELL);
 }
 return atlases;
}

const atlasGLSL=`
uniform sampler2D lAlbedo,lNormal,lProps,lField;
uniform vec4 lBounds;
uniform float lEnabled,lBias,lFieldRes,lTile,lSharp,lNormalStrength,lOpposition,lClip,lFade,lMars;
uniform sampler2D lActiveTiles;uniform vec3 lTileGrid;uniform float lSparseOuter;
varying vec3 vLunarWorld;
float lHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float lNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lHash(i),lHash(i+vec2(1,0)),f.x),mix(lHash(i+vec2(0,1)),lHash(i+vec2(1,1)),f.x),f.y);}
bool lCovered(vec2 p){vec2 q=(p+vec2(lTileGrid.x))/lTileGrid.y,cell=floor(q),f=fract(q);return lSparseOuter>.5&&all(greaterThanEqual(cell,vec2(0.)))&&all(lessThan(cell,vec2(lTileGrid.z)))&&all(greaterThan(f,vec2(.006/lTileGrid.y)))&&all(lessThan(f,vec2(1.-.006/lTileGrid.y)))&&texture2D(lActiveTiles,(cell+.5)/lTileGrid.z).r>.5;}
float lD(vec2 p){if(lEnabled<.5)return 0.;return (texture2D(lField,clamp((p-lBounds.xy)/lBounds.zw,0.,1.)).r-lBias)*.24*lEnabled*lFade;}
vec2 lUV(vec2 local,float index){return (vec2(mod(index,6.),floor(index/6.))*341.+10.+fract(local)*320.)/2048.;}
mat2 lRotate(float k){float a=floor(k*4.)*1.57079632679;float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
struct LSample{vec3 c;vec3 n;vec3 h;};
LSample lCell(vec2 p,vec2 id,float freq,float geology,vec2 dpdx,vec2 dpdy){
 float h=lHash(id+vec2(9.2,31.7)),group=floor(clamp(geology*.82+h*.18,0.,.999)*6.);
 float index=group*6.+floor(lHash(id+7.71)*6.);
 mat2 rot=lRotate(lHash(id+11.));vec2 uv=rot*(p*freq)+vec2(lHash(id+6.),lHash(id-4.));
 vec2 dx=rot*dpdx*freq*(320./2048.),dy=rot*dpdy*freq*(320./2048.);
 // Clamp gradients to the texture gutter at distant mips; macro sampling
 // supplies the distant detail rather than bleeding into an unrelated tile.
 float k=min(1.,(8./2048.)/max(max(length(dx),length(dy)),1e-7));dx*=k;dy*=k;
 vec2 a=lUV(uv,index);
 LSample r;
 #ifdef LUNAR_PACKED
 // RGB = original height, normal X, normal Y. The original atlas's soil
 // color, roughness and AO are algebraic functions of that same height.
 vec3 packedSoil=textureGrad(lProps,a,dx,dy).rgb;
 float q=packedSoil.r,aL=clamp(.095+(q-.5)*.095,.07,.12);
 r.c=aL*vec3(1.02,1.,.96);r.h=vec3(q,.85+.13*(1.-q),clamp(.65+q*.48,.62,1.));
 vec2 xy=packedSoil.gb*2.-1.;vec3 n=vec3(xy,sqrt(max(.001,1.-dot(xy,xy))));
 #elif defined(MARS_PACKED)
 vec3 packedSoil=textureGrad(lProps,a,dx,dy).rgb;
 float q=packedSoil.r;
 r.c=textureGrad(lAlbedo,a,dx,dy).rgb;r.h=vec3(q,.85+.13*(1.-q),clamp(.72+q*.39,.72,1.));
 vec2 xy=packedSoil.gb*2.-1.;vec3 n=vec3(xy,sqrt(max(.001,1.-dot(xy,xy))));
 #else
 r.c=textureGrad(lAlbedo,a,dx,dy).rgb;r.h=textureGrad(lProps,a,dx,dy).rgb;
 vec3 n=textureGrad(lNormal,a,dx,dy).rgb*2.-1.;
 #endif
 r.n=vec3(transpose(rot)*n.xy,n.z);return r;
}
LSample lTriGrad(vec2 p,float freq,float geo,vec2 dx,vec2 dy){
 vec2 q=p*freq*.53;vec2 s=vec2(q.x-q.y*.57735027,q.y*1.15470054),i=floor(s),f=fract(s);
 vec2 a=i,b=i+vec2(1,0),c=i+vec2(0,1);vec3 w=vec3(1.-f.x-f.y,f.x,f.y);
 if(f.x+f.y>1.){a=i+1.;w=vec3(f.x+f.y-1.,1.-f.y,1.-f.x);}
 LSample x=lCell(p,a,freq,geo,dx,dy),y=lCell(p,b,freq,geo,dx,dy),z=lCell(p,c,freq,geo,dx,dy);
 vec3 heights=vec3(x.h.r,y.h.r,z.h.r);
 w*=exp2((heights-max(max(heights.x,heights.y),heights.z))*lSharp);w/=max(dot(w,vec3(1.)),.00001);
 LSample r;r.c=x.c*w.x+y.c*w.y+z.c*w.z;r.n=normalize(x.n*w.x+y.n*w.y+z.n*w.z);r.h=x.h*w.x+y.h*w.y+z.h*w.z;return r;
}
LSample lTri(vec2 p,float freq,float geo){return lTriGrad(p,freq,geo,dFdx(p),dFdy(p));}
// A short, bounded height ray search (dominant tile) before the triangular
// blend. It approximates shallow pore occlusion at oblique viewing angles.
vec2 lParallaxGrad(vec2 p,vec3 v,float geo,vec2 dpdx,vec2 dpdy){
 float freq=1./lTile;vec2 dx=dpdx*freq*320./2048.,dy=dpdy*freq*320./2048.;
 if(length(cameraPosition-vLunarWorld)>14.||v.y>.92)return p;vec2 id=floor(p*freq*.53),shift=-v.xz/max(.30,v.y)*.010;
 float ix=floor(clamp(geo,0.,.999)*6.)*6.+floor(lHash(id+7.71)*6.);
 vec2 uv=p*freq;float prev=0.;
 for(int j=1;j<=6;j++){float t=float(j)/6.;float h=textureGrad(lProps,lUV(uv+shift*freq*t,ix),dx,dy).r;if(t>=1.-h)return p+shift*(prev+t)*.5;prev=t;}
 return p+shift;
}
vec2 lParallax(vec2 p,vec3 v,float geo){return lParallaxGrad(p,v,geo,dFdx(p),dFdy(p));}
float lRoughDiffuse(vec3 n,vec3 v,vec3 l){
 float nv=max(dot(n,v),.001),nl=max(dot(n,l),.001),s2=.36;
 vec3 vt=v-n*nv,lt=l-n*nl;float gamma=max(0.,dot(vt,lt)/max(length(vt)*length(lt),.0001));
 float sa=sqrt(max(0.,1.-min(nv,nl)*min(nv,nl))),tb=sqrt(max(0.,1.-max(nv,nl)*max(nv,nl)))/max(max(nv,nl),.08);
 float oren=1.-.5*s2/(s2+.33)+.45*s2/(s2+.09)*gamma*sa*tb;
 float phase=acos(clamp(dot(v,l),-1.,1.));
 return mix(oren,1.,lMars*.45)*(1.+lOpposition*exp(-phase/.12));
}
`;
const vertexGLSL=`
uniform sampler2D lProps,lField;uniform vec4 lBounds;uniform float lEnabled,lBias,lTile,lClip,lFade,lMars,lVertexMicro;
varying vec3 vLunarWorld;
float lVHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float lVCell(vec2 p,vec2 id,float f,float geo){
 float index=floor(clamp(geo*.82+lVHash(id+vec2(9.2,31.7))*.18,0.,.999)*6.)*6.+floor(lVHash(id+7.71)*6.);
 float a=floor(lVHash(id+11.)*4.)*1.57079632679;mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a));
 vec2 uv=(vec2(mod(index,6.),floor(index/6.))*341.+10.+fract(rot*(p*f)+vec2(lVHash(id+6.),lVHash(id-4.)))*320.)/2048.;
 return texture2D(lProps,uv).r;
}
float lVertexHeight(vec2 p){
 vec2 uv=(p-lBounds.xy)/lBounds.zw;float d=0.;if(lEnabled>.5)d=(texture2D(lField,clamp(uv,0.,1.)).r-lBias)*.24*lEnabled*lFade;
 if(lVertexMicro<.5)return d;
 float freq=1./max(lTile,.001);vec2 q=p*freq*.53;
 vec2 s=vec2(q.x-q.y*.57735027,q.y*1.15470054),i=floor(s),f=fract(s);
 vec2 a=i,b=i+vec2(1,0),c=i+vec2(0,1);vec3 w=vec3(1.-f.x-f.y,f.x,f.y);
 if(f.x+f.y>1.){a=i+1.;w=vec3(f.x+f.y-1.,1.-f.y,1.-f.x);}
 vec2 j=floor(p*.115),k=fract(p*.115);k=k*k*(3.-2.*k);float geo=mix(mix(lVHash(j),lVHash(j+vec2(1,0)),k.x),mix(lVHash(j+vec2(0,1)),lVHash(j+1.),k.x),k.y);
 vec3 h=vec3(lVCell(p,a,freq,geo),lVCell(p,b,freq,geo),lVCell(p,c,freq,geo));
 w*=exp2((h-max(max(h.x,h.y),h.z))*4.);w/=max(dot(w,vec3(1.)),.00001);
 return d+(dot(w,h)-.5)*mix(.004,.001,lMars);

}`;
const insertVertex=(shader)=>{shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+vertexGLSL).replace('#include <begin_vertex>',`#include <begin_vertex>
 vLunarWorld=(modelMatrix*vec4(transformed,1.)).xyz;
 float lunarDisplacement=lVertexHeight(vLunarWorld.xz);
 transformed.y+=lunarDisplacement;vLunarWorld.y+=lunarDisplacement;`);};
const stampFragment=`
uniform sampler2D previous;uniform float first,bias,depth,kind,rimRatio,decay;
uniform vec2 texel;
uniform vec2 center,direction,fieldOrigin,fieldSize,dimensions;
varying vec2 uvField;
void main(){
 if(kind>1.5){
  // Wind transport erodes both the depressed tread and raised dust rim.
  // The slight directional diffusion removes fine ribs before broad contours.
  float a=texture2D(previous,uvField).r-bias;
  vec2 w=texel*vec2(1.,.45);
  float b=texture2D(previous,uvField+w).r+texture2D(previous,uvField-w).r-2.*bias;
  float c=texture2D(previous,uvField+vec2(-w.y,w.x)).r+texture2D(previous,uvField-vec2(-w.y,w.x)).r-2.*bias;
  gl_FragColor=vec4(clamp(bias+(a*.59+b*.15+c*.055)*decay,0.,1.),0.,0.,1.);return;
 }
 vec2 d=fieldOrigin+uvField*fieldSize-center;
 vec2 q=vec2(dot(d,vec2(direction.y,-direction.x)),dot(d,direction))/dimensions;
 float width=mix(.78,1.,smoothstep(-.8,.4,q.y));
 float radius=pow(pow(abs(q.x)/width,4.)+pow(abs(q.y),4.),.25);
 float inner=1.-smoothstep(.80,1.,radius),rib=.60+.40*smoothstep(.10,.55,abs(sin(q.y*15.708)));
 if(kind>.5){radius=max(abs(q.x),abs(q.y));inner=1.-smoothstep(.82,1.,radius);rib=.48+.52*smoothstep(.2,.8,abs(sin(q.y*12.+abs(q.x)*2.7)));}
 float rim=smoothstep(.86,1.10,radius)*(1.-smoothstep(1.12,1.55,radius));
 float delta=(-inner*rib+rim*rimRatio)*depth;
 float old=first>.5?0.:(texture2D(previous,uvField).r-bias)*.24*decay;
 gl_FragColor=vec4(clamp((old+delta)/.24+bias,0.,1.),0.,0.,1.);
}`;
// Numerically balance the area of the depression against the displaced berm.
// This is a visual volume-conserving brush, not a granular mechanics solver.
export function stampRimRatio(tire=false){
 let inside=0,rim=0;for(let j=0;j<200;j++)for(let i=0;i<200;i++){
  const x=(i/199*2-1)*1.5,y=(j/199*2-1)*1.5,w=.78+.22*smooth(-.8,.4,y);
  const r=tire?Math.max(Math.abs(x),Math.abs(y)):(Math.abs(x/w)**4+Math.abs(y)**4)**.25;
  inside+=(1-smooth(tire?.82:.80,1,r))*(tire?.48+.52*smooth(.2,.8,Math.abs(Math.sin(y*12+Math.abs(x)*2.7))):.60+.40*smooth(.10,.55,Math.abs(Math.sin(y*15.708))));
  rim+=smooth(.86,1.10,r)*(1-smooth(1.12,1.55,r));
 }return inside/rim;
}

// Sparse overlapping sectors: each touched sector owns a persistent 1024²
// texture, sharing one scratch render target. No giant 112m/2048 coarse
// height texture that would lose the centimetre-scale tread. At seams both
// adjacent sectors receive the same world-space brush.
export function createRegolith(renderer,{root,height,half=60,sector=12,resolution=1024,initialSegments=32,detailSegments=192,outer=null,photoURL=null,alpha=null,exclude=()=>false,kind='moon',atlasURLs=null,sparse=false,baseMeshHeight=null,baseMeshNormal=null,optimizeMoon=false,packedAtlasURL=null,broadMars=false}={}){
 const mars=kind==='mars',optimized=optimizeMoon&&!mars,lod=optimized||mars,marsPacked=mars&&atlasURLs?.length===2;
 let revision=0,stampPixels=0;
 const shared={lMars:{value:mars?1:0},lAlbedo:{value:null},lNormal:{value:null},lProps:{value:null},lTile:{value:mars?.85:.65},lSharp:{value:5.5},lNormalStrength:{value:mars?.85:.98},lOpposition:{value:mars?.07:.48}};
 if(mars&&broadMars){
  const rock=createMarsRockTextures(renderer);shared.mRockAlbedo={value:rock.color};shared.mRockPacked={value:rock.packed};
  const valley=createMarsValleyTextures(renderer);
  for(const [label,key] of [['Plate','plate'],['Sand','sand'],['Gravel','gravel']]){
   shared['mv'+label+'Color']={value:valley[key].color};shared['mv'+label+'Packed']={value:valley[key].packed};
  }
 }
 const blank=new THREE.DataTexture(new Uint8Array([128,0,0,255]),1,1);blank.needsUpdate=true;
 const fullFloat=renderer.extensions.has('EXT_color_buffer_float'),bias=fullFloat?.5:128/255;
 const targetOptions={type:fullFloat?THREE.HalfFloatType:THREE.UnsignedByteType,format:fullFloat?THREE.RedFormat:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false};
 let scratch=new THREE.WebGLRenderTarget(resolution,resolution,targetOptions),disposed=false,atlas=null,photoRequest=0;
 const makeTexture=(c,srgb)=>{const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t;};
 function installAtlases(next){
  if(optimized){
   let packed=next.packed;
   if(!packed){
    // Fallback if a local photo is supplied or the prepared map is missing.
    const n=next.normal.getContext('2d').getImageData(0,0,ATLAS_SIZE,ATLAS_SIZE).data;
    const h=next.properties.getContext('2d').getImageData(0,0,ATLAS_SIZE,ATLAS_SIZE).data;
    packed=canvas(ATLAS_SIZE);const c=packed.getContext('2d'),img=c.createImageData(ATLAS_SIZE,ATLAS_SIZE);
    for(let i=0;i<img.data.length;i+=4){img.data[i]=h[i];img.data[i+1]=n[i];img.data[i+2]=n[i+1];img.data[i+3]=255;}
    c.putImageData(img,0,0);
   }
   atlas={packed};
   const old=shared.lProps.value;shared.lProps.value=makeTexture(packed,false);old?.dispose();
  }else{
   if(marsPacked&&next.albedo.width===ATLAS_SIZE&&next.normal?.getContext){
    const c=next.properties.getContext('2d'),h=c.getImageData(0,0,ATLAS_SIZE,ATLAS_SIZE),n=next.normal.getContext('2d').getImageData(0,0,ATLAS_SIZE,ATLAS_SIZE).data;
    for(let i=0;i<h.data.length;i+=4){h.data[i+1]=n[i];h.data[i+2]=n[i+1];}c.putImageData(h,0,0);
   }
   atlas=next;
   for(const [key,name,srgb] of [['lAlbedo','albedo',true],['lNormal','normal',false],['lProps','properties',false]]){const old=shared[key].value;shared[key].value=makeTexture(next[name],srgb);old?.dispose();}
  }
  revision++;renderer.shadowMap.needsUpdate=true;
 }
 // Precomputed atlas(es) avoid both expensive canvas passes on entry.
 if(optimized&&packedAtlasURL){
  const fallback=canvas(1),c=fallback.getContext('2d');c.fillStyle='#808080';c.fillRect(0,0,1,1);installAtlases({packed:fallback});
  const req=++photoRequest,img=new Image();
  img.onload=()=>{if(!disposed&&photoRequest===req)installAtlases({packed:img});};
  img.onerror=()=>{if(!disposed&&photoRequest===req){console.warn('Vorbereiteter Mondatlas fehlt; Apollo-Foto wird aufbereitet.');setPhoto(photoURL??APOLLO_REGOLITH,true).catch(()=>{if(!disposed)installAtlases(generateAtlas(null,{kind}));});}};
  img.src=packedAtlasURL;
 }else if(atlasURLs){
  const fallback={albedo:canvas(1),normal:canvas(1),properties:canvas(1)};
  for(const [k,col] of Object.entries({albedo:'#c1ab8c',normal:'#8080ff',properties:marsPacked?'#808080':'#80eddd'})){const c=fallback[k].getContext('2d');c.fillStyle=col;c.fillRect(0,0,1,1);}
  installAtlases(fallback);
  const req=++photoRequest;
  const channels=marsPacked?[['lAlbedo','albedo',true],['lProps','properties',false]]:[['lAlbedo','albedo',true],['lNormal','normal',false],['lProps','properties',false]];
  atlasURLs.forEach((src,i)=>{const img=new Image(),[key,name,srgb]=channels[i];img.onload=()=>{if(disposed||photoRequest!==req)return;const old=shared[key].value;shared[key].value=makeTexture(img,srgb);old?.dispose();atlas[name]=img;revision++;renderer.shadowMap.needsUpdate=true;};img.onerror=()=>console.error('Mars-Regolith-Atlas fehlt (Ersatzfarbe bleibt):',src);img.src=src;});
 }else installAtlases(generateAtlas(null,{kind}));
 async function setPhoto(source,apolloCrop=false){
  const request=++photoRequest;const img=typeof source==='string'?await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Mondfoto konnte nicht geladen werden.'));i.src=source;}):source;
  if(disposed||request!==photoRequest)return false;
  installAtlases(generateAtlas(img,{apolloCrop,kind}));return true;
 }
 if(photoURL&&!atlasURLs&&!packedAtlasURL)setPhoto(photoURL,true).catch(e=>console.warn('Prozeduraler Mondboden bleibt aktiv:',e));
 const brushScene=new THREE.Scene(),brushCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 const ratio=[stampRimRatio(false),stampRimRatio(true)];
 const brushMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{previous:{value:blank},first:{value:1},bias:{value:bias},depth:{value:.024},kind:{value:0},rimRatio:{value:ratio[0]},decay:{value:1},texel:{value:new THREE.Vector2(1/resolution,1/resolution)},center:{value:new THREE.Vector2()},direction:{value:new THREE.Vector2()},fieldOrigin:{value:new THREE.Vector2()},fieldSize:{value:new THREE.Vector2()},dimensions:{value:new THREE.Vector2()}},vertexShader:'varying vec2 uvField;void main(){uvField=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:stampFragment});
 const copyMat=lod?new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{source:{value:null}},vertexShader:brushMat.vertexShader,fragmentShader:'uniform sampler2D source;varying vec2 uvField;void main(){gl_FragColor=texture2D(source,uvField);}'}):null;
 const brushQuad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),brushMat);brushQuad.frustumCulled=false;brushScene.add(brushQuad);
 const tiles=[],patchRoot=new THREE.Group();patchRoot.name=mars?'Mars-Regolith · Wind und Fussspuren':'Regolith · dauerhafte Höhenfelder';root.add(patchRoot);
 const extent=Math.ceil(half/sector)*sector,padding=.38,gridSize=Math.round(2*extent/sector);
 const occupied=new Uint8Array(gridSize*gridSize*4),occupancy=new THREE.DataTexture(occupied,gridSize,gridSize);
 occupancy.minFilter=occupancy.magFilter=THREE.NearestFilter;occupancy.needsUpdate=true;
 const grid=new THREE.Vector3(extent,sector,gridSize);
 let windClock=0,windTick=0;
 function markTile(t,active){occupied[4*t.index]=active?255:0;occupied[4*t.index+3]=255;occupancy.needsUpdate=true;}

 function config(mat,uniforms,depth=false,smoothTerrain=true){
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,shared,uniforms);insertVertex(shader);
   if(depth){shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLunarWorld;uniform float lClip,lSparseOuter;uniform sampler2D lActiveTiles;uniform vec3 lTileGrid;bool covered(vec2 p){vec2 q=(p+vec2(lTileGrid.x))/lTileGrid.y,c=floor(q),f=fract(q);return lSparseOuter>.5&&all(greaterThanEqual(c,vec2(0.)))&&all(lessThan(c,vec2(lTileGrid.z)))&&all(greaterThan(f,vec2(.006/lTileGrid.y)))&&all(lessThan(f,vec2(1.-.006/lTileGrid.y)))&&texture2D(lActiveTiles,(c+.5)/lTileGrid.z).r>.5;}').replace('void main() {','void main() {\nif((lClip>0.&&max(abs(vLunarWorld.x),abs(vLunarWorld.z))<lClip)||covered(vLunarWorld.xz))discard;');return;}
   // Avoid evaluating the costly Oren-Nayar response of lights with zero
   // irradiance. The indoor point lights remain intact on other materials.
   if(lod)shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );','if(directLight.visible && any(greaterThan(directLight.color,vec3(0.)))) RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'));
   if(mars&&broadMars){
    shader.fragmentShader=shader.fragmentShader
     .replace('#include <common>','#include <common>\n#define MARS_PACKED\n'+atlasGLSL+MARS_ROCK_GLSL+MARS_VALLEY_GLSL)
     .replace('#include <map_fragment>',valleyFragment(MARS_ROCK_FRAGMENT))
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(soilRough+compact*.02,.85,.98);')
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     vec2 stepM=lBounds.zw/lFieldRes;
     vec2 dg=vec2(lD(lp+vec2(stepM.x,0.))-lD(lp-vec2(stepM.x,0.)),lD(lp+vec2(0.,stepM.y))-lD(lp-vec2(0.,stepM.y)))/(2.*stepM);
     normal=normalize(normal+mat3(viewMatrix)*(grainWorld*.80+vec3(-2.1*dg.x,0.,-2.1*dg.y)));`);
    return;
   }
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+(optimized?'#define LUNAR_PACKED\n':marsPacked?'#define MARS_PACKED\n':'')+atlasGLSL)
   .replace('#include <lights_physical_pars_fragment>',THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor ) * lRoughDiffuse(geometryNormal,geometryViewDir,directLight.direction);
   float bead=step(.9985,lHash(floor(vLunarWorld.xz*1200.)));
   reflectedLight.directSpecular += irradiance * pow(max(dot(normalize(geometryViewDir+directLight.direction),geometryNormal),0.),72.)*bead*.014;`))
   .replace('#include <map_fragment>',`if((lClip>0.&&max(abs(vLunarWorld.x),abs(vLunarWorld.z))<lClip)||lCovered(vLunarWorld.xz))discard;
   vec2 lp=vLunarWorld.xz;vec3 geologicalNormal=normalize(cross(dFdx(vLunarWorld),dFdy(vLunarWorld)));float slope=1.-abs(geologicalNormal.y);float lg=clamp(lNoise(lp*.115)*.62+slope*.30+smoothstep(-1.4,.5,vLunarWorld.y)*.22,0.,.999);
   vec3 lView=normalize(cameraPosition-vLunarWorld);
   ${lod?`// Keep the same full two-scale, height-aware material close to the player.
   // Beyond 46 m the subpixel micro texture is fully replaced by the macro
   // texture; the two blend gradually, with derivatives outside the branch.
   float dist=length(cameraPosition-vLunarWorld);
   vec2 dxp=dFdx(lp),dyp=dFdy(lp);
   LSample macro=lTriGrad(lp,.18/lTile,lg,dxp,dyp),micro=macro;
   if(dist<46.){vec2 p=lParallaxGrad(lp,lView,lg,dxp,dyp);micro=lTriGrad(p,1./lTile,lg,dxp,dyp);}
   float mixMacro=mix(mix(.22,.86,smoothstep(7.,65.,dist)),1.,smoothstep(16.,46.,dist));`:`vec2 p=lParallax(lp,lView,lg);LSample micro=lTri(p,1./lTile,lg),macro=lTri(lp,.18/lTile,lg);
   float dist=length(cameraPosition-vLunarWorld),mixMacro=mix(.22,.86,smoothstep(7.,65.,dist));`}
   vec3 soilColor=mix(micro.c,macro.c,mixMacro);
   ${mars?`// Photo atlas in world-space. Steep Mars scarps get a vertical
   // projection independently blended across the two horizontal axes;
   // this avoids stretched, horizontal ground stripes on cliff walls.
   vec2 cliffX=vec2(lp.y,vLunarWorld.y),cliffZ=vec2(lp.x,vLunarWorld.y);
   vec2 cxdx=dFdx(cliffX),cxdy=dFdy(cliffX),czdx=dFdx(cliffZ),czdy=dFdy(cliffZ);
   if(slope>.43&&dist>9.){
    LSample cx=lTriGrad(cliffX,.48/lTile,.94,cxdx,cxdy),cz=lTriGrad(cliffZ,.48/lTile,.94,czdx,czdy);
    float w=abs(geologicalNormal.x)/max(.001,abs(geologicalNormal.x)+abs(geologicalNormal.z));
    vec3 stone=mix(cz.c,cx.c,w);
    float strata=.09*sin(vLunarWorld.y*9.+lp.x*.12+lp.y*.08)+.055*sin(vLunarWorld.y*22.+lp.y*.24);
    soilColor=mix(soilColor,stone*(1.+strata),smoothstep(.43,.83,slope));
   }`:''}
   float deformation=lD(lp);float compact=${mars?'smoothstep(.0006,.0045,-deformation)':'smoothstep(.002,.022,-deformation)'};
   float soilAO=mix(micro.h.b,macro.h.b,mixMacro);
   // A shallow but distinctly visible loose-dust berm only on Mars.
   float berm=${mars?'smoothstep(.00020,.0019,deformation)':'0.'};
   diffuseColor.rgb*=soilColor*(1.-${mars?'.19':'.135'}*compact+${mars?'.22':'0.'}*berm)*mix(.84,1.,soilAO);
   `)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(lMars>.5)totalEmissiveRadiance*=soilColor;`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(mix(micro.h.g,macro.h.g,mixMacro)+compact*.027,.85,.98);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec2 stepM=lBounds.zw/lFieldRes;
   vec2 deformGrad=vec2(lD(lp+vec2(stepM.x,0.))-lD(lp-vec2(stepM.x,0.)),lD(lp+vec2(0.,stepM.y))-lD(lp-vec2(0.,stepM.y)))/(2.*stepM);
   vec3 grainN=normalize(mix(micro.n,macro.n,mixMacro));
   normal=normalize(normal+mat3(viewMatrix)*vec3(grainN.x*lNormalStrength*(1.-.30*compact)-deformGrad.x*${mars?'2.1':'1.'},0.,grainN.y*lNormalStrength*(1.-.30*compact)-deformGrad.y*${mars?'2.1':'1.'}));`);
  };
  mat.customProgramCacheKey=()=>`regolith-161-${depth?'depth-':''}${optimized?'packed-moon':broadMars?(smoothTerrain?'mars-triplanar243':'mars-triplanar243-roof'):marsPacked?'mars-packed':mars?'mars':'moon'}`;
  return mat;
 }
 function uniforms(x,z,size,clip=0,sparseOuter=false){return {lSparseOuter:{value:sparseOuter?1:0},lActiveTiles:{value:occupancy},lTileGrid:{value:grid},lFade:{value:1},lField:{value:blank},lBounds:{value:new THREE.Vector4(x,z,size,size)},lEnabled:{value:0},lBias:{value:bias},lFieldRes:{value:resolution},lClip:{value:clip},lVertexMicro:{value:1}};}
 function geometry(t,segments){
  const g=new THREE.PlaneGeometry(sector,sector,segments,segments);g.rotateX(-Math.PI/2);g.translate(t.x+sector/2,0,t.z+sector/2);
  const p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i),y=height(x,z);
   // Match the coarser boundary geometry after refining one sector.
   if(!sparse&&segments!==initialSegments&&(Math.abs(x-t.x)<.0001||Math.abs(x-t.x-sector)<.0001||Math.abs(z-t.z)<.0001||Math.abs(z-t.z-sector)<.0001)){
    const onX=Math.abs(x-t.x)<.0001||Math.abs(x-t.x-sector)<.0001,unit=sector/initialSegments,pos=onX?z-t.z:x-t.x,k=Math.min(initialSegments-1,Math.floor(pos/unit+.00001)),f=clamp(pos/unit-k);
    y=onX?THREE.MathUtils.lerp(height(x,t.z+k*unit),height(x,t.z+(k+1)*unit),f):THREE.MathUtils.lerp(height(t.x+k*unit,z),height(t.x+(k+1)*unit,z),f);
   }
   if(sparse&&baseMeshHeight)y=baseMeshHeight(x,z);
   p.setY(i,y);}
  g.computeVertexNormals();
  if(sparse&&broadMars&&baseMeshNormal){
   const n=g.attributes.normal,tmp=new THREE.Vector3();
   for(let i=0;i<p.count;i++){baseMeshNormal(p.getX(i),p.getZ(i),tmp);n.setXYZ(i,tmp.x,tmp.y,tmp.z);}
  }
  g.computeBoundingSphere();g.boundingSphere.radius+=.15;return g;
 }
 function material(u,smoothTerrain=true){return config(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,metalness:0,envMapIntensity:mars?.32:0,shadowSide:mars?THREE.DoubleSide:null}),u,false,smoothTerrain);}
 function depth(u){return config(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}),u,true);}
 function attachTile(t,segments){
  t.mesh=new THREE.Mesh(geometry(t,segments),material(t.u));t.mesh.customDepthMaterial=depth(t.u);
  t.segments=segments;t.u.lVertexMicro.value=broadMars||lod&&segments===initialSegments?0:1;t.mesh.receiveShadow=t.mesh.castShadow=true;t.mesh.raycast=outer?()=>{}:THREE.Mesh.prototype.raycast;patchRoot.add(t.mesh);
  if(sparse)markTile(t,true);
 }
 function refine(t,segments){
  if(t.segments===segments)return false;
  const old=t.mesh.geometry;
  if(lod&&t.segments===initialSegments)t.coarseGeometry=old;else if(old!==t.coarseGeometry)old.dispose();
  t.mesh.geometry=lod&&segments===initialSegments&&t.coarseGeometry?t.coarseGeometry:geometry(t,segments);t.segments=segments;
  t.u.lVertexMicro.value=broadMars||lod&&segments===initialSegments?0:1;revision++;return true;
 }
 function removeTile(t){if(!t.mesh)return;t.mesh.removeFromParent();t.mesh.geometry.dispose();if(t.coarseGeometry&&t.coarseGeometry!==t.mesh.geometry)t.coarseGeometry.dispose();t.coarseGeometry=null;t.mesh.material.dispose();t.mesh.customDepthMaterial.dispose();t.mesh=null;if(sparse)markTile(t,false);}
 for(let z=-extent;z<extent;z+=sector)for(let x=-extent;x<extent;x+=sector){
  const u=uniforms(x-padding,z-padding,sector+2*padding),t={x,z,u,target:null,mesh:null,index:tiles.length,epoch:0,peak:0,segments:0,coarseGeometry:null};
  if(!sparse)attachTile(t,initialSegments);if(lod)t.u.lVertexMicro.value=0;tiles.push(t);
 }
 let outerOld=null;
 if(outer){outerOld=outer.material;const u=uniforms(0,0,1,sparse?0:extent,sparse);if(lod)u.lVertexMicro.value=0;outer.material=material(u);outer.customDepthMaterial=depth(u);outer.castShadow=outer.receiveShadow=true;}
 let count=0;
 // LOD only affects geometric tessellation, never the stored print field.
 // Hysteresis and a single sector per frame avoid oscillation and CPU spikes.
 function updateDetail(x,z,y=0){
  if(!lod||disposed)return false;
  let candidate=null,best=Infinity,target=0;
  const altitude=Math.max(0,y-height(x,z)-3);
  for(const t of tiles){
   if(!t.target)continue;
   const distance=Math.hypot(sectorDistance(t,sector,x,z),altitude);
   const ideal=lunarSectorSegments(distance,t.segments,initialSegments,detailSegments);
   if(ideal===t.segments)continue;
   // Upgrades nearest the player take priority; downgrades release distant geometry.
   const score=ideal>t.segments?distance:1000-distance;
   if(score<best){best=score;candidate=t;target=ideal;}
  }
  return candidate?refine(candidate,target):false;
 }
 function stamp(x,z,dx,dz,{tire=false,depth=.024,width=tire?.24:.185,length=tire?.31:.35}={}){
  if(disposed||exclude(x,z)||!Number.isFinite(x+z+dx+dz))return false;
  const hyp=Math.hypot(dx,dz)||1,reach=Math.max(width,length)*.85;let changed=false;
  const u=brushMat.uniforms,oldTarget=renderer.getRenderTarget(),oldXR=renderer.xr.enabled,oldAuto=renderer.autoClear;
  const viewport=renderer.getViewport(new THREE.Vector4()),scissor=renderer.getScissor(new THREE.Vector4()),scissorTest=renderer.getScissorTest();
  try{
   renderer.xr.enabled=false;renderer.autoClear=true;renderer.setScissorTest(false);
   u.center.value.set(x,z);u.direction.value.set(dx/hyp,dz/hyp);u.depth.value=clamp(depth,.001,.055);u.kind.value=tire?1:0;u.rimRatio.value=ratio[tire?1:0]*(mars&&!tire?1.32:1);u.dimensions.value.set(width/2,length/2);
   for(const t of tiles){
    if(x+reach<t.x-padding||x-reach>t.x+sector+padding||z+reach<t.z-padding||z-reach>t.z+sector+padding)continue;
    if(!t.target){if(sparse)attachTile(t,detailSegments);else refine(t,detailSegments);}else if(lod&&t.segments!==detailSegments)refine(t,detailSegments);
    u.decay.value=t.u.lFade.value;u.first.value=t.target?0:1;u.previous.value=t.target?.texture??blank;u.fieldOrigin.value.set(t.x-padding,t.z-padding);u.fieldSize.value.set(sector+padding*2,sector+padding*2);
    if(lod&&t.target&&t.u.lFade.value>=.9999){
     // Ping-pong only the affected texels, then copy the rectangle back to
     // the persistent texture using a second scissored draw. No GPU readback,
     // no float blending extension, and no writes anywhere else in the field.
     const rect=stampRectangle(x,z,width,length,t.x-padding,t.z-padding,sector+2*padding,resolution);
     if(rect.w&&rect.h){
      scratch.scissor.set(rect.x,rect.y,rect.w,rect.h);scratch.scissorTest=true;
      renderer.setRenderTarget(scratch);renderer.render(brushScene,brushCam);
      t.target.scissor.copy(scratch.scissor);t.target.scissorTest=true;copyMat.uniforms.source.value=scratch.texture;
      brushQuad.material=copyMat;
      try{renderer.setRenderTarget(t.target);renderer.render(brushScene,brushCam);}
      finally{brushQuad.material=brushMat;t.target.scissorTest=false;scratch.scissorTest=false;}
      stampPixels+=2*rect.w*rect.h;
     }
    }else{
     renderer.setRenderTarget(scratch);renderer.render(brushScene,brushCam);
     const old=t.target;t.target=scratch;scratch=old??new THREE.WebGLRenderTarget(resolution,resolution,targetOptions);
     stampPixels+=resolution*resolution;
    }
    t.u.lField.value=t.target.texture;t.u.lEnabled.value=1;t.u.lFade.value=1;t.epoch=windClock;t.peak=1;changed=true;
   }
  }finally{renderer.setRenderTarget(oldTarget);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);renderer.xr.enabled=oldXR;renderer.autoClear=oldAuto;}
  if(changed){count++;revision++;renderer.shadowMap.needsUpdate=true;}return changed;
 }
 // Half-life is deliberately a visible teaching time scale, not a claim
 // about actual aeolian erosion rates. A storm removes tracks much faster.
 function wind(dt,strength=0){
  if(!mars||disposed||!Number.isFinite(dt)||dt<=0)return;
  windClock+=dt*(1+9*clamp(strength));windTick+=dt;
  for(const t of tiles)if(t.target)t.u.lFade.value=Math.pow(.5,(windClock-t.epoch)/85);
  // Only one sector is blurred in a frame; decay is cheap uniform work.
  if(windTick<.25)return;windTick=0;
  let t=null;for(const candidate of tiles)if(candidate.target&&windClock-candidate.epoch>=7&&(!t||candidate.epoch<t.epoch))t=candidate;if(!t)return;
  const factor=t.u.lFade.value;t.peak*=factor;
  if(t.peak<.025){t.target.dispose();t.target=null;t.u.lEnabled.value=0;t.u.lFade.value=1;t.u.lField.value=blank;removeTile(t);renderer.shadowMap.needsUpdate=true;return;}
  const u=brushMat.uniforms,oldTarget=renderer.getRenderTarget(),oldXR=renderer.xr.enabled,oldAuto=renderer.autoClear,viewport=renderer.getViewport(new THREE.Vector4()),scissor=renderer.getScissor(new THREE.Vector4()),scissorTest=renderer.getScissorTest();
  try{
   renderer.xr.enabled=false;renderer.autoClear=true;renderer.setScissorTest(false);
   u.previous.value=t.target.texture;u.kind.value=2;u.decay.value=factor;
   renderer.setRenderTarget(scratch);renderer.render(brushScene,brushCam);
   const old=t.target;t.target=scratch;scratch=old;t.u.lField.value=t.target.texture;t.epoch=windClock;t.u.lFade.value=1;renderer.shadowMap.needsUpdate=true;
  }finally{renderer.setRenderTarget(oldTarget);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);renderer.xr.enabled=oldXR;renderer.autoClear=oldAuto;}
 }
 function reset(){count=0;for(const t of tiles){if(t.target){t.target.dispose();t.target=null;t.u.lEnabled.value=0;t.u.lFade.value=1;t.u.lField.value=blank;t.peak=0;if(sparse)removeTile(t);else refine(t,initialSegments);}}revision++;renderer.shadowMap.needsUpdate=true;}
 return {surfaceMaterial(){const u=uniforms(0,0,1);u.lVertexMicro.value=0;const m=material(u,false);m.side=THREE.DoubleSide;return m;},root:patchRoot,tiles,shared,stamp,reset,setPhoto,wind,updateDetail,get revision(){return revision;},get stampPixels(){return stampPixels;},get atlas(){return atlas;},get stampCount(){return count;},get halfFloat(){return fullFloat;},dispose(){
  if(disposed)return;disposed=true;photoRequest++;for(const t of tiles){t.target?.dispose();removeTile(t);}
  if(outer){outer.material.dispose();outer.customDepthMaterial.dispose();outer.material=outerOld;outer.customDepthMaterial=undefined;}
  for(const key of ['lAlbedo','lNormal','lProps','mRockAlbedo','mRockPacked','mvPlateColor','mvPlatePacked','mvSandColor','mvSandPacked','mvGravelColor','mvGravelPacked'])shared[key]?.value?.dispose();scratch.dispose();blank.dispose();occupancy.dispose();brushMat.dispose();copyMat?.dispose();brushQuad.geometry.dispose();patchRoot.removeFromParent();atlas=null;
 }};
}

// Preview rocks: angular, fractured basalt embedded into the soil.
export function addBasalt(root,height,half,{count=650,exclude=()=>false}={}){
 const rand=rng(17051972),geos=[],meshes=[],m=new THREE.MeshStandardMaterial({color:0x63615e,roughness:.96,metalness:0,flatShading:true,envMapIntensity:0}),dummy=new THREE.Object3D();
 for(let k=0;k<5;k++){
  const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=1+.16*Math.sin(x*13+y*19+z*9+k)+.12*Math.cos(x*29-z*17+k);p.setXYZ(i,x*s,y*s*.66,z*s);}
  g.computeVertexNormals();geos.push(g);const mesh=new THREE.InstancedMesh(g,m,Math.ceil(count/5));mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);meshes.push(mesh);
  let used=0;for(let i=0;i<mesh.count;i++){
   const x=(rand()*2-1)*half,z=(rand()*2-1)*half,coarse=noise(x*.18,z*.18,8);if(exclude(x,z)||rand()>coarse+.4)continue;
   const s=.025+.76*rand()**3;dummy.position.set(x,height(x,z)+s*.23,z);dummy.rotation.set(rand()*.45,rand()*TAU,rand()*.4);dummy.scale.set(s*(.8+rand()*.7),s*(.75+rand()*.3),s*(.8+rand()*.6));dummy.updateMatrix();mesh.setMatrixAt(used,dummy.matrix);mesh.setColorAt(used++,new THREE.Color().setScalar(.7+rand()*.5));
  }mesh.count=used;mesh.userData.maxCount=used;
 }
 return {density(v){for(const mesh of meshes)mesh.count=Math.round(mesh.userData.maxCount*v);},dispose(){for(const mesh of meshes)mesh.removeFromParent();geos.forEach(g=>g.dispose());m.dispose();}};
}
