// Procedural PBR material textures and an independently modelled coastal
// landscape shared by the three transfer experiences.
import {THREE} from './engine.js?v=5.25';
import {KSC_PAD,KSC_ROADS,KSC_WATER_Y,coastX,field,terrainHeight,plantAllowed,roadDistance,padDistance,smooth} from './kennedy-layout.js?v=1.52';
import {CLOUD_GLSL} from './launch-sky196.js?v=1.96';
import {makeProceduralPBR,makeScrubTexture} from './procedural-pbr193.js';
const TAU=2*Math.PI;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const color=n=>new THREE.Color(n);
export const KSC_TEXTURES=['grass','asphalt','concrete','red-steel','coastal-scrub','galvanized-steel'].map(n=>'./assets/kennedy/'+n+'.webp');
function random(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
const NOISE=`
 float kHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float kNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(kHash(i),kHash(i+vec2(1,0)),f.x),mix(kHash(i+vec2(0,1)),kHash(i+vec2(1,1)),f.x),f.y);}
`;
// Blend randomly offset/rotated samples on a continuous grid. Each cell is
// unique, all edges blend, and low-frequency world variation breaks up tiling.
// Retains local synthetic microstructure without tiled patterns.
function photoMaterial(maps,{scale=3,roughness=.9,metalness=0,base=0xffffff,vertexColors=false,vertical=false,bump=0}={}){
 const {map,normalMap,roughnessMap}=maps;const mat=new THREE.MeshStandardMaterial({color:base,map,normalMap,roughnessMap,roughness,metalness,vertexColors,normalScale:new THREE.Vector2(.35,.35)});
 mat.customProgramCacheKey=()=>`KSC-photo-v3-${scale}-${vertical}-${bump}`;
 mat.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 kWorld; varying vec3 kNormal;')
    .replace('#include <project_vertex>','vec4 kP=vec4(transformed,1.0); vec3 kN=normal;\n#ifdef USE_INSTANCING\nkP=instanceMatrix*kP; kN=mat3(instanceMatrix)*kN;\n#endif\nkWorld=(modelMatrix*kP).xyz; kNormal=normalize(mat3(modelMatrix)*kN);\n#include <project_vertex>');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 kWorld; varying vec3 kNormal;
    ${NOISE}
    vec2 kOffset(vec2 cell){return vec2(kHash(cell+vec2(37.4,13.7)),kHash(cell+vec2(-51.8,21.9)));}
    vec3 kSample(sampler2D tex, vec2 uv, vec2 cell){
      float a=6.2831853*kHash(cell);mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a));
      // Explicit gradients prevent mip seams where cell indices change.
      vec2 q=rot*uv+kOffset(cell);
      return textureGrad(tex,q,rot*dFdx(uv),rot*dFdy(uv)).rgb;
    }
    vec3 kNoTile(sampler2D tex,vec2 p){
      vec2 cell=floor(p/1.75),f=fract(p/1.75);f=smoothstep(vec2(0.17),vec2(0.83),f);
      vec3 a=kSample(tex,p,cell),b=kSample(tex,p,cell+vec2(1,0));
      vec3 c=kSample(tex,p,cell+vec2(0,1)),d=kSample(tex,p,cell+vec2(1,1));
      return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
    }`).replace('#include <map_fragment>',`
    vec2 kUV=kWorld.xz;
    ${vertical?'vec3 kn=abs(normalize(kNormal)); if(kn.x>kn.y&&kn.x>kn.z)kUV=kWorld.zy; else if(kn.z>kn.y)kUV=kWorld.xy;':''}
    kUV/=${scale.toFixed(4)};
    vec3 kPhoto=kNoTile(map,kUV);
    ${vertexColors?`float kShore=272.+26.*sin(kWorld.z*.0032+1.)+12.*sin(kWorld.z*.0091)-.075*kWorld.z-kWorld.x;
      float kBeach=1.-smoothstep(9.,24.,kShore);
      vec3 kSand=vec3(.58,.48,.34)*(.91+.13*kNoise(kUV*19.))+.17*kPhoto;
      kPhoto=mix(kPhoto,kSand,kBeach*.94);
      float marsh=(1.-smoothstep(15.,67.,abs(kShore)))*smoothstep(.43,.69,kNoise(kWorld.xz*.043));
      kPhoto=mix(kPhoto,vec3(.22,.23,.15)*(.8+.3*kNoise(kUV*13.)),marsh*.63);`:''}
    float kMacro=kNoise(kWorld.xz*.029+kWorld.y*.021);
    kPhoto*=mix(.76,1.15,kMacro);
    diffuseColor.rgb*=kPhoto;
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughness*kNoTile(roughnessMap,kUV).g*(.91+.15*kNoise(kUV*7.0)),.12,1.0);`);
  // Photo luminance adds a restrained micro-normal perturbation, not giant
  // relief or baked lighting. Forward shadow and light calculations stay PBR.
  if(bump>0)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    float kHeight=dot(kPhoto,vec3(.2126,.7152,.0722));
    vec3 kDx=dFdx(-vViewPosition),kDy=dFdy(-vViewPosition);
    vec3 kR1=cross(kDy,normal),kR2=cross(normal,kDx);
    float kDet=dot(kDx,kR1);
    vec3 kGrad=sign(kDet)*(dFdx(kHeight)*kR1+dFdy(kHeight)*kR2);
    normal=normalize(max(abs(kDet),1e-8)*normal-${bump.toFixed(4)}*kGrad);
    `);
 };
 return mat;
}
export function createKennedyMaterials(engine){
 const make=(kind,seed)=>{const p=makeProceduralPBR(kind,{seed,size:512,repeat:2});for(const t of [p.map,p.normalMap,p.roughnessMap])t.repeat.set(1,1);return p;};
 const grass=make('earth',19361),asphalt=make('concrete',19362),concrete=make('concrete',19363),red=make('metal',19364),galv=make('metal',19365),scrub=makeScrubTexture(19366);
 const ground=photoMaterial(grass,{scale:3.5,vertexColors:true,bump:.035});
 const road=photoMaterial(asphalt,{scale:1.5,roughness:.88,bump:.009,base:0x46494d});
 const slab=photoMaterial(concrete,{scale:3.4,roughness:.87,bump:.018});
 const paint=photoMaterial(red,{scale:2.3,roughness:.53,metalness:.25,vertical:true,bump:.006,base:0xa94a36});
 const shade=photoMaterial(red,{scale:2.3,roughness:.61,metalness:.30,vertical:true,bump:.008,base:0x723529});
 const galvanized=photoMaterial(galv,{scale:1.7,roughness:.43,metalness:.72,vertical:true,bump:.004,base:0xc9cacf});
 const steel=new THREE.MeshStandardMaterial({color:0x465055,normalMap:galv.normalMap,roughnessMap:galv.roughnessMap,roughness:.60,metalness:.65});
 return {ground,road,concrete:slab,red:paint,redDark:shade,galv:galvanized,dark:steel,scrub};
}
function add(root,g,m,name){const o=new THREE.Mesh(g,m);o.name=name;root.add(o);o.receiveShadow=true;return o;}
function terrain(root,mat){
 const g=new THREE.PlaneGeometry(2300,2300,420,420);g.rotateX(-Math.PI/2);
 const p=g.attributes.position,colors=new Float32Array(p.count*3);
 const lush=color(0x92ad73),dry=color(0xd7cfab),sand=color(0xece1bf),dark=color(0x607953);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i);p.setY(i,terrainHeight(x,z));
  const n=field(x*.041,z*.041);const c=lush.clone().lerp(dry,smooth(.30,.86,n));
  c.lerp(dark,.62*smooth(.42,.89,field(x*.08+43,z*.08)));
  if(Math.abs(x)>220||Math.abs(z)>245)c.lerp(dark,.75*smooth(.43,.78,field(x*.026+77,z*.026-32)));
  c.lerp(sand,1-smooth(12,37,coastX(z)-x));
  // Colour maintains real sandy/green gradients at aircraft-view scale.
  c.toArray(colors,i*3);
 }
 g.setAttribute('color',new THREE.BufferAttribute(colors,3));g.computeVertexNormals();
 return add(root,g,mat,'KSC · plastische Küstenlandschaft');
}
// Continuous, mitered road strip instead of repeating cubes. The texture is
// evaluated in metres by the shader, so the long straight stays detailed.
function ribbon(root,points,width,y,mat,name){
 const xyz=[],idx=[];
 for(let i=0;i<points.length;i++){
  const closed=points[0][0]===points.at(-1)[0]&&points[0][1]===points.at(-1)[1];
  const a=points[i===0&&closed?points.length-2:Math.max(0,i-1)],b=points[i],c=points[i===points.length-1&&closed?1:Math.min(points.length-1,i+1)];
  let ax=b[0]-a[0],az=b[1]-a[1],bx=c[0]-b[0],bz=c[1]-b[1];
  if(i===0&&!closed){ax=bx;az=bz;}if(i===points.length-1&&!closed){bx=ax;bz=az;}
  const al=Math.hypot(ax,az),bl=Math.hypot(bx,bz);
  ax/=al;az/=al;bx/=bl;bz/=bl;
  let nx=-(az+bz),nz=ax+bx,len=Math.hypot(nx,nz);nx/=len;nz/=len;
  const w=(width/2)/Math.max(.50,nx*(-bz)+nz*bx);
  xyz.push(b[0]-nx*w,y,b[1]-nz*w,b[0]+nx*w,y,b[1]+nz*w);
  if(i>0){let f=i*2;idx.push(f-2,f,f-1,f-1,f,f+1);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals();
 const n=g.attributes.normal;if(n.getY(0)<0){g.setIndex(idx.map((_,i)=>idx[Math.floor(i/3)*3+(i%3===1?2:i%3===2?1:0)]));g.computeVertexNormals();}
 // MeshStandard with map requires a UV attribute even if world texture is used.
 g.setAttribute('uv',new THREE.Float32BufferAttribute(xyz.flatMap((v,i)=>i%3===0?[v/2,xyz[i+2]/2]:[]),2));
 return add(root,g,mat,name);
}
function paved(root,m){
 const pad=add(root,new THREE.PlaneGeometry(KSC_PAD.halfX*2,KSC_PAD.halfZ*2),m.concrete,'KSC · Beton-Startfeld');pad.rotation.x=-Math.PI/2;pad.position.y=-.002;
 const paint=new THREE.MeshStandardMaterial({color:0xe2e0cf,roughness:.9});
 const join=new THREE.MeshStandardMaterial({color:0x666460,roughness:.96});
 for(const r of KSC_ROADS){
  ribbon(root,r.points,r.width,-.009,m.road,'KSC · Asphaltzufahrt');
  if(!r.markings)continue;
  for(let i=1;i<r.points.length;i++){
   const a=r.points[i-1],b=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
   for(let from=4;from<len-4;from+=9){
    const t0=from/len,t1=Math.min((from+3.2)/len,1);
    const p=[a[0]+dx*t0,a[1]+dz*t0],q=[a[0]+dx*t1,a[1]+dz*t1];
    if(padDistance(...p)>1)ribbon(root,[p,q],.095,.003,paint,'Fahrbahnmarkierung');
   }
  }
 }
 // Narrow realistic concrete expansion joints; varied spacing, not a black grid.
 const rnd=random(351);let x=-41;
 while(x<42){ribbon(root,[[x,-45.8],[x,45.8]],.014,.001,join,'Betonfuge');x+=5.5+2*rnd();}
 let z=-44;
 while(z<45){ribbon(root,[[-42.8,z],[42.8,z]],.014,.001,join,'Betonfuge');z+=6+2*rnd();}
}
function sky(root,sun){
 const material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{sunDirection:{value:sun.position.clone().sub(sun.target.position).normalize()},uAscent:{value:0},uTime:{value:0}},
  vertexShader:`varying vec3 dir;void main(){dir=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 sunDirection;uniform float uAscent,uTime;varying vec3 dir;${CLOUD_GLSL}
  void main(){gl_FragColor=vec4(launchSky(normalize(dir),cameraPosition,sunDirection,uTime,uAscent),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
 const sphere=add(root,new THREE.SphereGeometry(1450,40,24),material,'KSC · volumetrische Atmosphäre');sphere.receiveShadow=false;sphere.frustumCulled=false;sphere.renderOrder=-10;
 return material;
}
function water(root,sun,engine){
 const m=new THREE.ShaderMaterial({uniforms:{time:{value:0},sunDirection:{value:sun.position.clone().sub(sun.target.position).normalize()}},
  vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:`varying vec3 wp;uniform float time;uniform vec3 sunDirection;${NOISE}
  void main(){
    vec2 p=wp.xz;float t=time;
    vec2 d1=normalize(vec2(.7,.31)),d2=normalize(vec2(-.29,.9)),d3=normalize(vec2(.46,-.8));
    // Wave phase is distorted spatially; distant unresolved ripples are
    // analytically filtered to prevent the zebra/moire bands of simple sinusoids.
    vec2 q=p+3.8*vec2(kNoise(p*.075+vec2(t*.037,0.)),kNoise(p*.07+vec2(1.,t*.026)));
    float a=dot(q,d1)*2.8+t*1.05,b=dot(q,d2)*5.4+t*1.7,c=dot(q,d3)*.83+t*.43;
    float aa=1.-smoothstep(.22,1.65,fwidth(a)),ab=1.-smoothstep(.22,1.65,fwidth(b)),ac=1.-smoothstep(.22,1.65,fwidth(c));
    vec2 slope=.032*aa*cos(a)*d1+.021*ab*cos(b)*d2+.035*ac*cos(c)*d3;
    slope+=.042*(vec2(kNoise(q*.28+vec2(t*.14,0.)),kNoise(q*.31+vec2(7.,t*.12)))-.5);
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y)),V=normalize(cameraPosition-wp),H=normalize(sunDirection+V);
    float F=.022+.978*pow(1.-max(0.,dot(N,V)),5.);
    vec3 reflected=reflect(-V,N);
    vec3 refl=mix(vec3(.36,.50,.64),vec3(.045,.145,.34),pow(max(0.,reflected.y),.55));
    vec2 cp=reflected.xz/(.22+max(reflected.y,0.))*3.1;
    float cloud=kNoise(cp*.8)*.53+kNoise(cp*1.8)*.25+kNoise(cp*4.1)*.13+kNoise(cp*8.3)*.09;
    refl=mix(refl,vec3(.79,.82,.84),smoothstep(.55,.73,cloud)*smoothstep(.01,.17,reflected.y)*.88);
    float ndh=max(0.,dot(N,H)),sparkle=pow(ndh,120.)*.9+pow(ndh,38.)*.23;
    float offshore=smoothstep(275.,420.,wp.x);
    vec3 deep=mix(vec3(.018,.063,.053),vec3(.042,.113,.09),kNoise(p*.075));
    deep=mix(deep,vec3(.016,.071,.105),offshore);
    float coast=272.+26.*sin(wp.z*.0032+1.)+12.*sin(wp.z*.0091)-.075*wp.z;
    float shore=exp(-abs(wp.x-coast)*.125);
    deep=mix(deep,vec3(.19,.22,.13),shore*.65);
    vec3 col=mix(deep,refl,F)+sparkle*vec3(1.,.86,.65)+shore*.04*kNoise(p*3.);
    float haze=1.-exp(-pow(length(cameraPosition-wp)*.00078,2.));
    col=mix(col,vec3(.36,.50,.64),haze);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
 const o=add(root,new THREE.PlaneGeometry(3500,3500),m,'KSC · wassergefüllte Senken und Atlantik');o.rotation.x=-Math.PI/2;o.position.y=KSC_WATER_Y;o.receiveShadow=false;
 let mirror=null,disposed=false,frame=0;
 if(engine.renderer?.isWebGLRenderer)import('three/addons/objects/Reflector.js').then(({Reflector})=>{
  if(disposed)return;
  const shader={uniforms:{...m.uniforms,tDiffuse:{value:null},color:{value:new THREE.Color()},textureMatrix:{value:new THREE.Matrix4()}},
  vertexShader:m.vertexShader.replace('varying vec3 wp;','uniform mat4 textureMatrix;varying vec4 refUV;varying vec3 wp;').replace('wp=(modelMatrix','refUV=textureMatrix*vec4(position,1.);wp=(modelMatrix'),
  fragmentShader:m.fragmentShader.replace('varying vec3 wp;','uniform sampler2D tDiffuse;varying vec4 refUV;varying vec3 wp;')
   .replace('float ndh=max','vec2 ruv=refUV.xy/refUV.w+slope*.045;float edge=smoothstep(0.,.035,min(min(ruv.x,ruv.y),min(1.-ruv.x,1.-ruv.y)));refl=mix(refl,texture2D(tDiffuse,clamp(ruv,.002,.998)).rgb,edge*.90);float ndh=max')};
  mirror=new Reflector(o.geometry.clone(),{shader,textureWidth:512,textureHeight:384,multisample:0,clipBias:.002});
  mirror.name='KSC · Wasser mit Echtzeitreflexion und Wellen';mirror.rotation.copy(o.rotation);mirror.position.copy(o.position);mirror.raycast=()=>{};root.add(mirror);o.visible=false;
  const before=mirror.onBeforeRender;mirror.onBeforeRender=function(renderer,scene,camera,...rest){if(camera!==engine.camera||camera.position.y>180)return;if(frame++%2===0)before.call(this,renderer,scene,camera,...rest);};
 }).catch(e=>console.warn('Küstenwasser: prozedurale Reflexion aktiv',e));
 return {uniforms:m.uniforms,update(dt){m.uniforms.time.value+=dt;if(mirror)mirror.material.uniforms.time.value=m.uniforms.time.value;},dispose(){disposed=true;mirror?.dispose();mirror?.geometry.dispose();mirror?.removeFromParent();}};
}
// Alpha-cutout photographic cards are crossed in 3D and packed into batches,
// with random height, tint and orientation. Actual leaf silhouettes, not boxes.
function vegetation(root,m){
 const wind={value:0},thrust={value:0};
 function bend(mat,instanced){mat.customProgramCacheKey=()=>instanced?"coastal-wind-i196":"coastal-wind-g196";mat.onBeforeCompile=sh=>{sh.uniforms.uWind=wind;sh.uniforms.uThrust=thrust;sh.vertexShader=sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uWind,uThrust;"+(instanced?"":"\nattribute float windWeight;")).replace("#include <begin_vertex>","#include <begin_vertex>\n"+(instanced?"vec3 wpos=instanceMatrix[3].xyz;float w=pow(max(position.y,0.),1.7);":"vec3 wpos=position;float w=windWeight;")+"\nfloat pressure=uThrust*exp(-length(wpos.xz)*.014);vec2 drift=vec2(sin(uWind*1.7+wpos.x*.13+wpos.z*.08),cos(uWind*1.4+wpos.z*.11));vec2 radial=normalize(wpos.xz+vec2(.01));transformed.xz+=w*(drift*.07+radial*pressure*.65);");};}
 const rnd=random(842031),geo=new THREE.BufferGeometry();
 const p=[],uv=[],indices=[];
 for(let i=0;i<3;i++){const a=i*Math.PI/3,x=Math.cos(a)*.8,z=Math.sin(a)*.8,n=i*4;
  p.push(-x,0,-z,x,0,z,x,1,z,-x,1,-z);uv.push(0,0,1,0,1,1,0,1);indices.push(n,n+1,n+2,n,n+2,n+3);
 }
 geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 const mat=new THREE.MeshStandardMaterial({map:m.scrub,color:0xffffff,side:THREE.DoubleSide,alphaTest:.48,roughness:.86});
 bend(mat,true);
 const near=[],far=[];
 for(let i=0;i<16000;i++){
  const x=(rnd()-.5)*1780,z=(rnd()-.5)*1780;
  const h=terrainHeight(x,z),r=Math.hypot(x,z);
  if(!plantAllowed(x,z,1.6))continue;
  const dense=smooth(.3,.7,field(x*.037+12,z*.037+4));
  const site=r<255;
  // The maintained clearing around the pad is largely short grass; dense
  // irregular palmetto scrub begins beyond it and along lagoon banks.
  if(rnd()>(site?.07:.28+.64*dense))continue;
  const scale=(site?.78:1.15)+rnd()*(site?1.45:3.5);
  const entry={x,z,h,s:scale,angle:rnd()*TAU,tint:.66+.34*rnd(),width:.78+.62*rnd()};
  (r<160?near:far).push(entry);
 }
 // Coastal scrub occurs in contiguous thickets, not evenly separated
 // single shrubs. Sample dense, irregular groves around the actual clearing,
 // with a few sheltered clumps around the detention ponds.
 for(let i=0;i<26000;i++){
  const x=(rnd()-.5)*1120,z=(rnd()-.5)*1000,h=terrainHeight(x,z);
  if(!plantAllowed(x,z,1.5))continue;
  const beyond=Math.abs(x)>220||Math.abs(z)>245;
  const dense=field(x*.026+77,z*.026-32);
  if(!beyond||dense<.45||rnd()>smooth(.43,.78,dense))continue;
  const s=1.2+Math.pow(rnd(),1.25)*3.9;
  far.push({x,z,h,s,angle:rnd()*TAU,tint:.58+.40*rnd(),width:.7+.72*rnd()});
 }
 // Small natural patches of coastal scrub beside the maintained road:
 // the driver can recognise individual palmetto leaves at normal eye height.
 const roadside=[[-8,66],[49,79],[9,107],[76,117],[36,158],[101,169],[46,207],[119,206],[-43,117],[-39,168]];
 for(const [cx,cz] of roadside){
  const h0=terrainHeight(cx,cz);
  if(h0<KSC_WATER_Y+.1)continue;
  for(let i=0;i<11;i++){
   const a=rnd()*TAU,r=Math.sqrt(rnd())*7,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
   if(!plantAllowed(x,z,1.8)||roadDistance(x,z)<5)continue;
   near.push({x,z,h:terrainHeight(x,z),s:.66+rnd()*1.45,angle:rnd()*TAU,tint:.75+.24*rnd(),width:.68+.54*rnd()});
  }
 }
 const obj=new THREE.Object3D();
 function pack(data,casts){
  const batch=new THREE.InstancedMesh(geo,mat,data.length);batch.name=casts?'KSC · Nahvegetation':'KSC · Küstengebüsch';batch.castShadow=casts;batch.receiveShadow=true;
  data.forEach((d,i)=>{obj.position.set(d.x,d.h-.045,d.z);obj.rotation.y=d.angle;obj.scale.set(d.s*d.width,d.s,d.s*d.width);obj.updateMatrix();batch.setMatrixAt(i,obj.matrix);batch.setColorAt(i,color(0xffffff).multiplyScalar(d.tint));});
  batch.computeBoundingSphere();root.add(batch);
 }
 pack(near,true);pack(far,false);
 // 3D grass blades in irregular strips along the ride and on the pad edge.
 // Each clump is batched geometry: variable curves, taper, and shade.
 const gp=[],gc=[],gi=[],gw=[];
 function clump(x,z,h){
  for(let j=0;j<5;j++){
   const a=rnd()*TAU,bx=x+(rnd()-.5)*.16,bz=z+(rnd()-.5)*.16,dx=Math.cos(a),dz=Math.sin(a),ht=.10+rnd()*.24,w=.011+rnd()*.019,lean=.055+rnd()*.11,y=h-.025,n=gp.length/3;
   gp.push(bx-dz*w,y,bz+dx*w,bx+dz*w,y,bz-dx*w,bx+dx*lean*.37+dz*w*.55,y+ht*.60,bz+dz*lean*.37-dx*w*.55,bx+dx*lean*.37-dz*w*.55,y+ht*.60,bz+dz*lean*.37+dx*w*.55,bx+dx*lean,y+ht,bz+dz*lean);
   const c=color(0x59713c).lerp(color(0xa79b59),rnd()*.77);
   for(let k=0;k<5;k++)c.clone().multiplyScalar(k<2?.66:k===4?1.18:1).toArray(gc,gc.length);
   gw.push(0,0,.045,.045,.13);gi.push(n,n+1,n+2,n,n+2,n+3,n+3,n+2,n+4);
  }
 }
 for(let i=0;i<21000;i++){
  const x=-72+rnd()*215,z=-80+rnd()*310,d=roadDistance(x,z),pd=padDistance(x,z);
  if(!plantAllowed(x,z)||!(d<17||pd<17)||rnd()>.44+.48*field(x*.26,z*.26))continue;
  clump(x,z,terrainHeight(x,z));
 }
 for(let i=0;i<1800;i++){
  const f=rnd(),cx=10+72*f,cz=23+165*f,k=(rnd()<.5?-1:1)*(8.5+rnd()*6);
  const x=cx+.917*k,z=cz-.400*k;
  if(plantAllowed(x,z)&&rnd()<.4+.5*field(x*.31,z*.31))clump(x,z,terrainHeight(x,z));
 }
 const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(gp,3));gg.setAttribute('color',new THREE.Float32BufferAttribute(gc,3));gg.setIndex(gi);gg.computeVertexNormals();
 gg.setAttribute('windWeight',new THREE.Float32BufferAttribute(gw,1));
 const grassMat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.98});bend(grassMat,false);
 add(root,gg,grassMat,'KSC · einzelne Grashalme');
 const rocks=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:0x9f9a82,roughness:.91}),2200);rocks.count=0;
 for(let i=0;i<12000&&rocks.count<2200;i++){const x=(rnd()-.5)*500,z=(rnd()-.5)*540;if(!plantAllowed(x,z,.8)||roadDistance(x,z)>24&&Math.abs(coastX(z)-x)>36)continue;
 const size=.045+rnd()**2*.34;obj.position.set(x,terrainHeight(x,z)+size*.13,z);obj.rotation.set(rnd()*TAU,rnd()*TAU,rnd()*TAU);obj.scale.set(size,size*.5,size*(.5+rnd()));obj.updateMatrix();rocks.setMatrixAt(rocks.count,obj.matrix);rocks.setColorAt(rocks.count,color(0xffffff).multiplyScalar(.59+rnd()*.41));rocks.count++;}
 rocks.name='KSC · Küstengeröll';rocks.receiveShadow=true;rocks.computeBoundingSphere();root.add(rocks);
 return {update(dt,state){wind.value+=dt;thrust.value=state?.fire?state.thrust*(1-smooth(25,110,state.height)):0;}};

}
export function buildKennedyLandscape(engine,root,sun,m){
 terrain(root,m.ground);paved(root,m);const skyMat=sky(root,sun),waterMat=water(root,sun,engine);const plants=vegetation(root,m);
 // Soft environmental reflections for metal, generated locally from the same
 // lighting rather than a remote HDRI. A headless test has no WebGL renderer.
 const oldEnvironment=engine.scene.environment,oldIntensity=engine.scene.environmentIntensity;
 let generator,target;
 if(engine.renderer?.isWebGLRenderer){
  const env=new THREE.Scene(),dome=new THREE.Mesh(new THREE.SphereGeometry(10,24,12),skyMat);env.add(dome);
  try{generator=new THREE.PMREMGenerator(engine.renderer);target=generator.fromScene(env,.03,.1,100);engine.scene.environment=target.texture;engine.scene.environmentIntensity=.87;}
  catch(e){console.warn('KSC: Reflexionsumgebung nicht verfügbar',e);}
  dome.geometry.dispose();
 }
 return {update(dt,state){waterMat.update(dt);skyMat.uniforms.uTime.value+=dt;plants.update(dt,state);},setAscent(v){skyMat.uniforms.uAscent.value=v;},dispose(){engine.scene.environment=oldEnvironment;engine.scene.environmentIntensity=oldIntensity;waterMat.dispose();target?.dispose();generator?.dispose();}};
}
