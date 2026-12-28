// Procedural metre-space surface shading. No network images or baked lighting.
import {THREE} from './engine.js?v=5.25';
export const FBM=`
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float f=0.,a=.53;mat2 m=mat2(.80,.60,-.60,.80);for(int i=0;i<5;i++){f+=a*n21(p);p=m*p*2.04+17.41;a*=.49;}return f;}
float grain(vec2 p){float fade=1.-smoothstep(.35,1.7,length(fwidth(p)));return mix(.5,n21(p),fade);}
float cells(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 g=vec2(float(x),float(y));vec2 r=g+vec2(h21(i+g),h21(i+g+71.13))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else b=min(b,d);}return sqrt(b)-sqrt(a);}
`;
export function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function tex(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;}
// Four separate 512x512 tiles per map, stored in 1024x1024 atlases.
// Portable texture-unit budget; procedural periodic multi-octave height fields.
export function surfaceMaps(){
 const n=512,normal=canvas(n*2,n*2),rough=canvas(n*2,n*2),nc=normal.getContext('2d'),rc=rough.getContext('2d');
 const makenoise=(seed,grid)=>{const rand=rng(seed),x=Float32Array.from({length:grid*grid},rand);return(a,b)=>{a=a*grid;b=b*grid;let i=Math.floor(a),j=Math.floor(b),f=a-i,g=b-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const at=(i,j)=>x[((j%grid+grid)%grid)*grid+(i%grid+grid)%grid];return (at(i,j)*(1-f)+at(i+1,j)*f)*(1-g)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*g;};};
 for(let k=0;k<4;k++){
  const rnd=rng(32873+k*831),low=makenoise(89+k*7,17),mid=makenoise(122+k*13,59),hi=makenoise(161+k*17,127),h=new Float32Array(n*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let u=x/n,v=y/n;let a=low(u,v),b=mid(u,v),c=hi(u,v),r=rnd();h[y*n+x]=k===0?.33*a+.31*b+.24*c+.12*r:k===1?.45*a+.2*b+.23*c+.12*r:k===2?.21*a+.21*b+.33*c+.25*r:.32*a+.25*b+.24*c+.19*r;}
  const ni=nc.createImageData(n,n),ri=rc.createImageData(n,n),scale=[2.8,2.0,3.8,3.4][k];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let i=y*n+x,dx=(h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n])*scale,dy=(h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x])*scale,l=Math.hypot(dx,dy,1),j=i*4;ni.data[j]=128-dx/l*127;ni.data[j+1]=128+dy/l*127;ni.data[j+2]=128+127/l;ni.data[j+3]=255;let v=255*THREE.MathUtils.clamp([.69,.78,.87,.83][k]+(h[i]-.5)*.34,.3,1);ri.data[j]=ri.data[j+1]=ri.data[j+2]=v;ri.data[j+3]=255;}
  nc.putImageData(ni,(k%2)*n,Math.floor(k/2)*n);rc.putImageData(ri,(k%2)*n,Math.floor(k/2)*n);
 }
 const normalMap=tex(normal),roughnessMap=tex(rough);return {normalMap,roughnessMap,dispose(){normalMap.dispose();roughnessMap.dispose();}};
}
const SURFACE=`
uniform sampler2D kNormals,kRoughness;
vec2 atlasUV(vec2 uv,float l){return (vec2(mod(l,2.),floor(l*.5))+mix(vec2(.006),vec2(.994),fract(uv)))*.5;}
vec3 atlasN(vec2 uv,float l){return textureGrad(kNormals,atlasUV(uv,l),dFdx(uv)*.494,dFdy(uv)*.494).rgb*2.-1.;}
float atlasR(vec2 uv,float l){return textureGrad(kRoughness,atlasUV(uv,l),dFdx(uv)*.494,dFdy(uv)*.494).g;}
float coastX(float z){return 272.+26.*sin(z*.0032+1.)+12.*sin(z*.0091)-.075*z;}
vec4 terrainWeights(vec3 p,vec3 norm){
 vec2 q=p.xz;float shore=coastX(q.y)-q.x;
 float macro=fbm(q*.018),patchValue=fbm(q*.071+43.),salt=fbm(q*.031+7.);
 float wet=1.-smoothstep(-2.14,-.65,p.y+(patchValue-.5)*1.05);
 float beach=1.-smoothstep(4.,37.,shore+(macro-.5)*29.);
 float slope=1.-abs(norm.y);
 float cover=smoothstep(.32,.67,macro*.57+patchValue*.43);
 float sand=max(beach,wet*.26*(1.-salt));
 float marsh=wet*(1.-beach)*smoothstep(.24,.65,salt);
 float grass=(1.-beach)*(1.-wet*.72)*cover*(1.-smoothstep(.07,.38,slope));
 float soil=(1.-beach*.9)*(1.-cover*.88)*(1.-marsh*.55)+slope*.55;
 vec4 w=vec4(sand,marsh,grass,soil);w=pow(w,vec4(1.75));return w/max(.0001,dot(w,vec4(1.)));
}
vec3 landColor(vec3 p,vec4 w){
 vec2 q=p.xz;
 float macro=fbm(q*.009+6.),m=fbm(q*.19+17.),scrub=fbm(q*.78+61.);
 float blades=grain(q*vec2(5.,12.)),micro=grain(q*31.),speck=grain(q*3.1+vec2(m*3.1,scrub*2.7));
 float turf=smoothstep(.28,.65,scrub*.56+m*.44);
 vec3 sand=mix(vec3(.19,.139,.082),vec3(.47,.339,.178),m*.72+scrub*.28);
 vec3 marsh=mix(vec3(.022,.044,.019),vec3(.119,.133,.052),turf);
 vec3 grass=mix(vec3(.028,.062,.017),vec3(.223,.236,.075),turf);
 grass*=.81+.38*blades;marsh*=.80+.40*blades;
 vec3 soil=mix(vec3(.049,.031,.019),vec3(.24,.172,.084),m*.78+scrub*.22);
 float variation=.68+.55*macro;
 return (w.x*sand+w.y*marsh+w.z*grass+w.w*soil)*variation*(.78+.29*micro+.15*speck);
}
`;
export function coastalMaterial(kind,maps){
 const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,metalness:0,side:THREE.FrontSide});
 if(kind==='road'){mat.transparent=true;mat.depthWrite=true;mat.alphaTest=.013;}
 mat.customProgramCacheKey=()=> 'coastal201-'+kind;
 mat.onBeforeCompile=s=>{
  s.uniforms.kNormals={value:maps.normalMap};s.uniforms.kRoughness={value:maps.roughnessMap};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 kP,kN;varying vec2 kUv;').replace('#include <project_vertex>',`kP=(modelMatrix*vec4(transformed,1.)).xyz;kN=normalize(mat3(modelMatrix)*normal);kUv=uv;\n#include <project_vertex>`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 kP,kN;varying vec2 kUv;\n${FBM}\n${SURFACE}`);
  let body='';
  if(kind==='terrain')body=`
   vec4 w=terrainWeights(kP,normalize(kN));vec2 p=kP.xz;vec2 uv=p*.54+vec2(fbm(p*.063),fbm(p*.043+67.))*1.7;
   vec3 micro=w.x*atlasN(uv*1.4,0.)+w.y*atlasN(uv*.89,1.)+w.z*atlasN(uv*1.17,2.)+w.w*atlasN(uv*.76,3.);
   float rough=w.x*atlasR(uv*1.4,0.)+w.y*atlasR(uv*.89,1.)+w.z*atlasR(uv*1.17,2.)+w.w*atlasR(uv*.76,3.);
   vec3 col=landColor(kP,w);
  `;
  if(kind==='road')body=`
   vec2 p=kP.xz;float across=kUv.y*2.-1.,edge=abs(across);float dist=kUv.x;
   float macro=fbm(p*.061),fine=grain(p*34.),aggregate=grain(p*13.);
   vec3 col=mix(vec3(.034,.037,.038),vec3(.076,.079,.078),macro*.72+aggregate*.28);
   col*=.74+.35*fine+.16*grain(p*7.9);
   float crack=(1.-smoothstep(.004,.016,cells(p*.71+vec2(fbm(p*.23),fbm(p*.25+8.))*1.3)))*smoothstep(.48,.69,fbm(p*.17+26.));col*=1.-crack*.25*(1.-smoothstep(.04,.43,length(fwidth(p))));
   float tire=exp(-pow((abs(across)-.31)*10.,2.))+exp(-pow((abs(across)-.62)*13.,2.));col*=1.-.13*tire;
   float sand=smoothstep(.76,1.,edge+(fbm(p*.35)-.5)*.19);col=mix(col,landColor(kP,terrainWeights(kP,vec3(0.,1.,0.))),sand*.91);
   float lines=0.;
   if(dist>=0.){float dash=1.-smoothstep(.33,.39,fract(dist/11.));float center=(1.-smoothstep(.009,.024,edge))*dash;float sides=1.-smoothstep(.009,.022,abs(edge-.81));lines=max(center,sides*.85);}
   lines*=smoothstep(.20,.52,grain(p*26.))*(.53+.47*fbm(p*.8));
   col=mix(col,vec3(.60,.56,.41),lines*.88);
   diffuseColor.a*=1.-smoothstep(.87,1.,edge+(fbm(p*.7)-.5)*.065);
   vec3 micro=atlasN(p*1.31,3.);float rough=.86-crack*.06;
  `;
  if(kind==='concrete')body=`
   vec2 p=abs(normalize(kN).y)>.6?kP.xz:(abs(kN.x)>abs(kN.z)?kP.zy:kP.xy);
   vec2 cell=abs(fract(p/vec2(6.25,5.8)+.5)-.5)*vec2(6.25,5.8);
   float joint=1.-smoothstep(.008,.028,min(cell.x,cell.y));float pore=grain(p*47.);
   float macro=fbm(p*.13),fine=grain(p*12.);
   vec3 col=mix(vec3(.22,.232,.224),vec3(.34,.345,.316),macro*.65+fine*.35);
   col*=.89+.20*pore;float oil=smoothstep(.72,.84,fbm(p*.28+42.))*smoothstep(.21,.63,fbm(p*.7));
   col*=1.-.34*oil;col=mix(col,vec3(.085,.082,.073),joint*.79);
   vec3 micro=atlasN(p*1.6,0.);float rough=mix(.82,.54,oil);
  `;
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',body+'\ndiffuseColor.rgb*=col;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(rough,.25,1.);').replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 tangent=normalize(mat3(viewMatrix)*vec3(1.,0.,0.));tangent=normalize(tangent-normal*dot(tangent,normal)+vec3(.00001));
   vec3 bitan=normalize(cross(normal,tangent));
   float detail=1.-smoothstep(.2,1.2,length(fwidth(kP.xz)));
   normal=normalize(normal+detail*.35*(micro.x*tangent+micro.y*bitan));
   ${kind==='concrete'?'vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);normal=normalize(max(abs(det),1e-7)*normal+sign(det)*.005*(dFdx(joint)*r1+dFdy(joint)*r2));':''}
  `);
 };
 return mat;
}
