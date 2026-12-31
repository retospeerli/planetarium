// Seamlessly repeating procedural aggregate at 1.6 m per tile. The height
// field is baked once, never generated per frame. RG = slope, B = roughness,
// A = local cavity visibility. No new geometry, passes or external assets.
import {THREE} from './engine.js?v=5.25';

export function createMarsRockTextures(renderer){
 const n=1024,mask=n-1,N=n*n,heights=new Float32Array(N),rgb=new Uint8Array(N*4),packed=new Uint8Array(N*4);
 let seed=239204;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const clamp=(x,min,max)=>Math.max(min,Math.min(max,x)),idx=(x,y)=>(y&mask)*n+(x&mask);
 const tau=Math.PI*2;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,k=i*4,u=x/n*tau,v=y/n*tau;
  const ripple=Math.sin(36*v+8*u+.65*Math.sin(3*u)+.32*Math.sin(5*v));
  const broad=.50+.24*Math.sin(3*u+2*v)+.18*Math.cos(5*u-3*v);
  const noise=rand()-.5;
  heights[i]=.26*ripple+.095*noise;
  rgb[k]=clamp(143+30*broad+5*ripple+12*noise,0,255);
  rgb[k+1]=clamp(75+31*broad+4*ripple+9*noise,0,255);
  rgb[k+2]=clamp(45+23*broad+3*ripple+6*noise,0,255);rgb[k+3]=255;
 }
 const colors=[[59,43,35],[83,61,48],[109,79,62],[158,84,50],[196,124,84],[139,102,78]];
 // Small embedded chips and larger broken gravel. Wrapped raster writes
 // make both colour and baked relief seamless on all three projections.
 for(let j=0;j<19000;j++){
  const cx=Math.floor(rand()*n),cy=Math.floor(rand()*n);
  const radius=1.2+22*rand()**4.8,aspect=.55+.45*rand(),a=rand()*tau,co=Math.cos(a),si=Math.sin(a);
  const extent=Math.ceil(radius*1.2),phase=rand()*tau,sides=5+Math.floor(rand()*3),col=colors[Math.floor(rand()*colors.length)],value=.80+.35*rand();
  const elevation=radius*(.24+.24*rand());
  for(let y=-extent;y<=extent;y++)for(let x=-extent;x<=extent;x++){
   const u=(x*co+y*si)/radius,v=(-x*si+y*co)/(radius*aspect);
   const theta=Math.atan2(v,u),outline=.86+.12*Math.cos(sides*theta+phase)+.06*Math.sin((sides-2)*theta-phase);
   const d=Math.hypot(u,v)/outline;if(d>=1.04)continue;
   const i=idx(cx+x,cy+y),k=i*4,edge=clamp((1.025-d)*7,0,1);
   const h=elevation*(.27+.73*Math.min(1,(1-d)*2.1))*edge;
   if(heights[i]>h)continue;
   heights[i]=h;
   const facet=.92+.10*Math.cos(Math.floor((theta+Math.PI)*sides/tau)*tau/sides+phase)+.04*(rand()-.5);
   for(let c=0;c<3;c++)rgb[k+c]=clamp(rgb[k+c]*(1-edge)+col[c]*value*facet*edge,0,255);
  }
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=idx(x,y),k=i*4,h=heights[i],dx=(heights[idx(x+1,y)]-heights[idx(x-1,y)])*.30,dy=(heights[idx(x,y+1)]-heights[idx(x,y-1)])*.30;
  const cavity=Math.max(0,(heights[idx(x-2,y)]+heights[idx(x+2,y)]+heights[idx(x,y-2)]+heights[idx(x,y+2)])*.25-h);
  packed[k]=Math.round(127.5*(1-clamp(dx,-1,1)));packed[k+1]=Math.round(127.5*(1-clamp(dy,-1,1)));
  packed[k+2]=Math.round(255*clamp(.96-Math.max(0,h)*.008,.88,.98));packed[k+3]=Math.round(255*Math.max(.48,1-cavity*.28));
 }
 function tex(data,srgb){
  const t=new THREE.DataTexture(data,n,n);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;
  t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t;
 }
 return {color:tex(rgb,true),packed:tex(packed,false)};
}

export const MARS_ROCK_GLSL=`
uniform sampler2D mRockAlbedo,mRockPacked;
struct MRPart{vec3 c;vec4 p;};
MRPart mrSample(vec2 uv,vec2 dx,vec2 dy){
 MRPart s;s.c=textureGrad(mRockAlbedo,uv,dx,dy).rgb;
 s.p=textureGrad(mRockPacked,uv,dx,dy);return s;
}
float mrHash(float p){return fract(sin(p*127.1+19.17)*43758.5453);}
float mrLayer(float y){
 float i=floor(y),f=fract(y);return mix(mrHash(i),mrHash(i+1.),f*f*(3.-2.*f));
}
float mrSeam(float x,float width){
 float d=abs(fract(x+.5)-.5),aa=max(width,.012);
 return (1.-smoothstep(.045,.085+aa,d))*(1.-smoothstep(.12,.50,aa));
}
`;
export const MARS_ROCK_FRAGMENT=`
if((lClip>0.&&max(abs(vLunarWorld.x),abs(vLunarWorld.z))<lClip)||lCovered(vLunarWorld.xz))discard;
vec3 wp=vLunarWorld;
vec2 lp=wp.xz;
vec3 gn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);
vec3 w=pow(abs(gn),vec3(6.));w/=max(dot(w,vec3(1.)),.0001);
vec3 tp=wp/1.6,tx=dFdx(tp),ty=dFdy(tp);
vec3 soilColor=vec3(0.),grainWorld=vec3(0.);float soilRough=0.,ao=0.;
if(w.y>.002){
 MRPart sy=mrSample(tp.xz,tx.xz,ty.xz);soilColor=sy.c*w.y;
 grainWorld=vec3(sy.p.r*2.-1.,0.,sy.p.g*2.-1.)*w.y;soilRough=sy.p.b*w.y;ao=sy.p.a*w.y;
}
if(w.x>.002){
 MRPart sx=mrSample(tp.zy,tx.zy,ty.zy);soilColor+=sx.c*w.x;
 grainWorld+=vec3(0.,sx.p.g*2.-1.,sx.p.r*2.-1.)*w.x;soilRough+=sx.p.b*w.x;ao+=sx.p.a*w.x;
}
if(w.z>.002){
 MRPart sz=mrSample(tp.xy,tx.xy,ty.xy);soilColor+=sz.c*w.z;
 grainWorld+=vec3(sz.p.r*2.-1.,sz.p.g*2.-1.,0.)*w.z;soilRough+=sz.p.b*w.z;ao+=sz.p.a*w.z;
}
// Constant world-height bedding, independent of UVs and mesh tessellation.
// A few centimetres of relief variation, not metre-long diagonal marbling.
float cliff=smoothstep(.37,.78,1.-abs(gn.y));
float wy=fwidth(wp.y),wv=fwidth(wp.x+wp.z*.39)*.83;
float fine=.5,seam=0.;
if(cliff>.001){
 float y=wp.y+.018*sin(wp.x*1.8+wp.z*.9);
 fine=mrLayer(y*19.);float coarse=mrLayer(y*3.7);
 seam=mrSeam(y*12.5,wy*12.5)+.65*mrSeam(y*27.,wy*27.);
 float vertical=mrSeam((wp.x+wp.z*.39)*.83+mrLayer(wp.y*.48)*.16,wv);
 float bedding=clamp(.72+.53*coarse+.19*fine-.27*seam-.16*vertical,.38,1.35);
 soilColor*=mix(1.,bedding,cliff);
 ao*=1.-cliff*clamp(.19*seam+.16*vertical,0.,.53);
}
float macro=.88+.12*sin(wp.x*.20+wp.z*.11)+.09*cos(wp.z*.27-wp.x*.17);
soilColor*=macro;
float deformation=lD(lp),compact=smoothstep(.0006,.0045,-deformation),berm=smoothstep(.0002,.0019,deformation);
diffuseColor.rgb*=soilColor*(1.-.19*compact+.22*berm)*mix(.62,1.,ao);
float detail=1.-smoothstep(24.,50.,length(cameraPosition-wp));
grainWorld=(grainWorld-gn*dot(grainWorld,gn))*detail;
grainWorld+=cliff*.10*vec3(0.,(fine-.5)-seam*.35,0.);
`;
