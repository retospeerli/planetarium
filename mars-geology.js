// Same continuous geological field in the terrain shader, footsteps, rock
// distribution and low-amplitude dune relief. Units are metres.
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
function hash(x,z){const n=((x*73+z*151+9973)%997+997)%997;return ((n*n*13+n*31+19)%997)/997;}
function noise(x,z){const i=Math.floor(x),j=Math.floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;}
export function marsGeology(x,z){
 const a=noise(x*.043+7,z*.043-12),b=noise(x*.12-13,z*.12+9);
 const rock=smooth(.39,.65,.82*a+.18*b);
 const dark=smooth(.30,.69,noise(x*.036-23,z*.036+32));
 return {rock,dark};
}
export const marsSoilType=(x,z)=>marsGeology(x,z).rock>.64?'stone':'sand';
export function marsDuneHeight(x,z){
 const {rock,dark}=marsGeology(x,z);
 return (1-rock)*dark*(.14+.13*Math.sin(x*.63+z*.23+.9*Math.sin(z*.13))+.025*Math.sin(x*1.6+z*.7));
}
export const MARS_GEOLOGY_GLSL=`
float mgHash(vec2 p){float n=mod(dot(p,vec2(73.,151.))+9973.,997.);return mod(n*n*13.+n*31.+19.,997.)/997.;}
float mgNoise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(mgHash(i),mgHash(i+vec2(1,0)),u.x),mix(mgHash(i+vec2(0,1)),mgHash(i+1.),u.x),u.y);}
vec2 mgGeology(vec2 p){float a=mgNoise(p*.043+vec2(7,-12)),b=mgNoise(p*.12+vec2(-13,9));return vec2(smoothstep(.39,.65,.82*a+.18*b),smoothstep(.30,.69,mgNoise(p*.036+vec2(-23,32))));}
`;
// Large photographic patches: no triangle-grid texture lookups, no forced
// high-frequency rotations, no parallax ray march. Two colour/normal samples
// with different scales cover all materials. Guttered 2x2 image atlas.
export const MARS_SURFACE_GLSL=`
${MARS_GEOLOGY_GLSL}
vec2 mgUV(vec2 p,float id){return (vec2(mod(id,2.),floor(id/2.))*1024.+32.+fract(p)*960.)/2048.;}
struct MGSample {vec3 c;vec3 n;float h;};
MGSample mgSample(vec2 p,float id,vec2 dx,vec2 dy,bool detailed){
 vec2 a=mgUV(p,id),gx=dx*(960./2048.),gy=dy*(960./2048.);
 gx=clamp(gx,vec2(-.012),vec2(.012));gy=clamp(gy,vec2(-.012),vec2(.012));
 MGSample r;r.c=textureGrad(lAlbedo,a,gx,gy).rgb;r.n=vec3(0,0,1);r.h=.5;
 if(detailed){vec3 v=textureGrad(lProps,a,gx,gy).rgb;r.h=v.r;r.n=vec3(v.gb*2.-1.,1.);}
 return r;
}
`;
// World-space patch material, also used for the continuous roof.
export const MARS_SURFACE_FRAGMENT=`
if((lClip>0.&&max(abs(vLunarWorld.x),abs(vLunarWorld.z))<lClip)||lCovered(vLunarWorld.xz))discard;
vec2 lp=vLunarWorld.xz,geo=mgGeology(lp);
vec3 gn=normalize(cross(dFdx(vLunarWorld),dFdy(vLunarWorld)));
float slope=1.-abs(gn.y),dist=length(cameraPosition-vLunarWorld);
vec2 sp=lp;
if(slope>.40)sp=mix(lp,abs(gn.x)>abs(gn.z)?vec2(lp.y,vLunarWorld.y):vec2(lp.x,vLunarWorld.y),smoothstep(.40,.73,slope));
float stone=max(geo.x,smoothstep(.35,.72,slope));
vec2 warp=vec2(mgNoise(lp*.057+5.),mgNoise(lp*.053-13.))*.65;
vec2 rockUV=sp/7.8+warp,sandUV=lp/7.4+warp*.65;
vec2 rdx=dFdx(rockUV),rdy=dFdy(rockUV),sdx=dFdx(sandUV),sdy=dFdy(sandUV);
bool detail=dist<42.;
MGSample sand=mgSample(sandUV,0.,sdx,sdy,detail);
if(geo.y>.03){MGSample dune=mgSample(sandUV,1.,sdx,sdy,detail);
 sand.c=mix(sand.c,dune.c,geo.y);sand.n=mix(sand.n,dune.n,geo.y);sand.h=mix(sand.h,dune.h,geo.y);}
MGSample rock=mgSample(rockUV,2.,rdx,rdy,detail);
float mixRock=smoothstep(.13,.87,stone+(rock.h-sand.h)*.14);
vec3 soilColor=mix(sand.c*mix(1.10,.67,geo.y),rock.c,mixRock);
// break broad repetitions with wide, subdued mineral colour variation
soilColor*=.89+.20*mgNoise(lp*.073+42.);
float deformation=lD(lp),compact=smoothstep(.0006,.0045,-deformation),berm=smoothstep(.0002,.0019,deformation);
soilColor*=1.-.19*compact+.22*berm;
diffuseColor.rgb*=soilColor;
vec3 grainN=normalize(mix(sand.n,rock.n,mixRock));grainN.xy*=1.-smoothstep(27.,42.,dist);
float soilRough=mix(.96,.87,mixRock);
`;
