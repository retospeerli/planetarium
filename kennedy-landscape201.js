// Scenery-only replacement for the existing transfer experience.
// All dimensions and routes remain in metres. The flight logic is unchanged.
import {THREE} from './engine.js?v=5.25';
import {createKennedyMaterials as existingMaterials} from './kennedy-landscape.js?v=1.96';
import {KSC_PAD,KSC_ROADS,KSC_WATER_Y,coastX,field,terrainHeight,padDistance,smooth} from './kennedy-layout.js?v=1.52';
import {surfaceMaps,coastalMaterial,FBM} from './coastal-materials201.js?v=2.01';
import {growCoast} from './coastal-plants201.js?v=2.01';
import {Sky} from 'three/addons/objects/Sky.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {CLOUD_GLSL} from './launch-sky196.js?v=1.96';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),clamp=THREE.MathUtils.clamp;
export function createKennedyMaterials(engine){
 const m=existingMaterials(engine),maps=surfaceMaps();
 // Keep all existing tower/metal materials. Only ground surfaces change.
 for(const name of ['ground','road','concrete']){const old=m[name];old.map?.dispose();old.normalMap?.dispose();old.roughnessMap?.dispose();old.dispose();m[name]=coastalMaterial(name==='ground'?'terrain':name,maps);}
 m.scrub?.dispose();m.coastMaps=maps;return m;
}
function add(root,g,m,name){const o=new THREE.Mesh(g,m);o.name=name;o.receiveShadow=true;o.raycast=()=>{};root.add(o);return o;}
// Smooth Catmull-Rom sections; the first access stretch remains exactly
// collinear with the existing locked buggy path, including the Falcon approach.
function roadNetwork(){
 const routes=[],grid=new Map(),cell=16;
 const segment=(a,b,w)=>({a,b,w});
 const put=s=>{const {a,b,w}=s,e=w+18;
  for(let i=Math.floor((Math.min(a.x,b.x)-e)/cell);i<=Math.floor((Math.max(a.x,b.x)+e)/cell);i++)for(let j=Math.floor((Math.min(a.z,b.z)-e)/cell);j<=Math.floor((Math.max(a.z,b.z)+e)/cell);j++){const k=i+','+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(s);}
 };
 for(let k=0;k<KSC_ROADS.length;k++){
  const r=KSC_ROADS[k],pts=r.points.map(([x,z])=>V(x,0,z)),closed=k===1;let path=[];
  if(k===0){
   // Straight as required by ridePosition(), with a smooth continuation.
   const p=pts[0],q=pts[1];for(let i=0;i<=224;i++)path.push(p.clone().lerp(q,i/224));
   const before=q.clone().add(q.clone().sub(p).multiplyScalar(-.50));
   const curve=new THREE.CatmullRomCurve3([before,...pts.slice(1)],false,'centripetal');for(let i=1;i<=480;i++){let t=(1+i/480*(pts.length-2))/(pts.length-1);path.push(curve.getPoint(t));}
  }else{
   if(closed)pts.pop();const curve=new THREE.CatmullRomCurve3(pts,closed,'centripetal');
   path=curve.getPoints(closed?640:280);
  }
  const width=(p)=>k===0?r.width+2+7*(1-smooth(55,130,p.z)):r.width+1.3;
  for(let i=1;i<path.length;i++)put(segment(path[i-1],path[i],Math.max(width(path[i-1]),width(path[i]))*.5));
  routes.push({path,width,markings:r.markings,k});
 }
 function distance(x,z){let d=60;const ss=grid.get(Math.floor(x/cell)+','+Math.floor(z/cell));if(!ss)return d;
  for(const {a,b,w} of ss){let dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/Math.max(.00001,dx*dx+dz*dz),0,1);d=Math.min(d,Math.hypot(x-a.x-t*dx,z-a.z-t*dz)-w);}
  return d;
 }
 return {routes,distance};
}
function grids(net,root,mat){
 const height=(x,z)=>{const base=terrainHeight(x,z),edge=Math.exp(-Math.pow((base-KSC_WATER_Y)/.8,2)),y=base+edge*(field(x*.62,z*.62)-.5)*.20,d=Math.min(net.distance(x,z),padDistance(x,z));return THREE.MathUtils.lerp(-.10,y,smooth(1.5,11,d));};
 const axis=()=>{let a=[];for(let x=-1730;x<-650;x+=18)a.push(x);for(let x=-650;x<-310;x+=5)a.push(x);for(let x=-310;x<=310;x+=1.40)a.push(x);for(let x=310;x<650;x+=5)a.push(x);for(let x=650;x<=1730;x+=18)a.push(x);return a;};
 const xx=axis(),zz=axis(),n=xx.length,p=[],uv=[],waterP=[],depth=[],idx=[],waterIx=[];
 for(const z of zz)for(const x of xx){const h=height(x,z);p.push(x,h,z);uv.push(x*.01,z*.01);waterP.push(x,-z,0);depth.push(KSC_WATER_Y-h);}
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){let a=j*n+i,b=a+1,c=a+n,d=c+1;idx.push(a,c,b,b,c,d);if(Math.max(depth[a],depth[b],depth[c],depth[d])>-.2)waterIx.push(a,c,b,b,c,d);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();add(root,g,mat,'KSC · stochastisches PBR-Küstengelände');
 const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(waterP,3));wg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));wg.setAttribute('waterDepth',new THREE.Float32BufferAttribute(depth,1));wg.setIndex(waterIx);wg.computeVertexNormals();wg.computeBoundingSphere();
 return {height,waterGeometry:wg};
}
function pave(root,m,net){
 const pad=add(root,new THREE.PlaneGeometry(KSC_PAD.halfX*2,KSC_PAD.halfZ*2),m.concrete,'KSC · Industriebeton mit Dehnfugen');pad.rotation.x=-Math.PI/2;pad.position.y=-.002;
 for(const route of net.routes){const p=[],uv=[],ix=[];let length=0;const {path,width,markings}=route;
  for(let i=0;i<path.length;i++){
   const v=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],d=b.clone().sub(a).normalize(),normal=V(-d.z,0,d.x);
   if(i)length+=v.distanceTo(a);
   for(const k of [-1,-.86,0,.86,1]){const j=v.clone().addScaledVector(normal,width(v)*.5*k);p.push(j.x,-.009,j.z);uv.push(markings?length:-length-1,(k+1)*.5);}
   if(i)for(let k=0;k<4;k++){const a=(i-1)*5+k,b=i*5+k;ix.push(a,b,a+1,a+1,b,b+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){for(let i=0;i<ix.length;i+=3){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t;}g.setIndex(ix);g.computeVertexNormals();}
  add(root,g,m.road,'KSC · Asphalt, Spline '+route.k);
 }
}
function atmosphere(root,sun,scene,mainCamera){
 const dome=new Sky(),u=dome.material.uniforms,sd=sun.position.clone().sub(sun.target.position).normalize();
 dome.name='KSC · Rayleigh/Mie, volumetrische Küstenwolken';dome.scale.setScalar(3900);dome.frustumCulled=false;dome.renderOrder=-100;dome.raycast=()=>{};
 u.turbidity.value=2.3;u.rayleigh.value=2.0;u.mieCoefficient.value=.0028;u.mieDirectionalG.value=.78;u.sunPosition.value.copy(sd).multiplyScalar(450000);
 const horizon=new THREE.Color(0xa5bcca),day=horizon.clone(),night=new THREE.Color(0x04060c);
 u.horizonColor={value:horizon};u.uAscent={value:0};u.uTime={value:0};u.uSkyGrade={value:0};
 // Use the addon for physical clear-air scattering; blend the existing
 // world-space cloud density with directional light and a less uniform cover.
 const clouds=CLOUD_GLSL.slice(0,CLOUD_GLSL.indexOf('vec3 launchSky('))
 .replace('230.)/150.','520.)/340.').replace('vec3(.006,.015,.006)','vec3(.0039,.0052,.0039)').replace('cFbm(q)-mix(.38,.61,broad)','cFbm(q)+.07*(cNoise(q*9.1)-.5)-mix(.51,.72,broad)');
 dome.material.fragmentShader=dome.material.fragmentShader.replace('void main() {',`uniform vec3 horizonColor;uniform float uAscent,uTime,uSkyGrade;\n${clouds}\nvoid main() {`)
 .replace('gl_FragColor = vec4( retColor, 1.0 );',`
   vec3 viewDir=direction;vec3 outCol=retColor*vec3(.33,.52,.77);
   // Grade clear air only, before compositing the original clouds. A rich
   // sky-blue at low elevation transitions continuously into deep blue
   // overhead; preserve the horizon, sun halo and existing ascent to space.
   float altitude=clamp(viewDir.y,0.,1.);
   vec3 lowBlue=vec3(.058,.24,.63);
   vec3 midBlue=vec3(.025,.125,.38);
   vec3 zenithBlue=vec3(.009,.045,.17);
   vec3 blue=mix(lowBlue,midBlue,smoothstep(.14,.62,altitude));
   blue=mix(blue,zenithBlue,smoothstep(.53,1.,altitude));
   float solarHalo=smoothstep(.88,.9995,max(0.,dot(viewDir,vSunDirection)));
   float clearAirGrade=uSkyGrade*smoothstep(.035,.22,altitude)*(1.-solarHalo*.95)*(1.-smoothstep(.12,.56,uAscent));
   outCol=mix(outCol,blue,clearAirGrade);
   if(viewDir.y>.065&&uAscent<.92){
    float n=max(0.,(520.-cameraPosition.y)/viewDir.y),f=min(6500.,max(0.,(860.-cameraPosition.y)/viewDir.y));
    if(f>n){float stepLen=(f-n)/24.;vec4 acc=vec4(0.);float jitter=cHash(floor(viewDir*920.))-.5;
     for(int j=0;j<24;j++){vec3 p=cameraPosition+viewDir*(n+(float(j)+.5+jitter*.85)*stepLen);
      float d=densityAt(p,uTime);if(d>.002){float shadow=densityAt(p+vSunDirection*46.,uTime)+densityAt(p+vSunDirection*98.,uTime)*.45;
       float shade=clamp(.78+(d-shadow)*1.18,0.,1.);
       vec3 cl=mix(vec3(.16,.21,.28),vec3(.86,.89,.90),shade);float alpha=1.-exp(-d*min(stepLen,120.)*.030);
       acc.rgb+=(1.-acc.a)*cl*alpha;acc.a+=(1.-acc.a)*alpha;if(acc.a>.988)break;}}
     outCol=mix(outCol,acc.rgb/max(.001,acc.a),acc.a*smoothstep(.065,.26,viewDir.y)*(1.-smoothstep(.42,.94,uAscent)));
    }
   }
   outCol*=1.-smoothstep(.12,1.,uAscent);
   // Identical linear-light fog and sky colour at the horizon, all azimuths.
   outCol=mix(horizonColor,outCol,smoothstep(.012,.20,viewDir.y));
   gl_FragColor=vec4(outCol,1.);
 `);
 // Restrict the grade to the actual player view: preserve the previous
 // environment map (metal lighting) and water's mirrored scene exactly.
 dome.onBeforeRender=(_renderer,_scene,camera)=>{u.uSkyGrade.value=camera===mainCamera?1:0;};
 root.add(dome);
 function setAscent(a){u.uAscent.value=a;horizon.copy(day).lerp(night,smooth(.02,1,a));if(scene.fog?.isFogExp2){scene.fog.color.copy(horizon);scene.fog.density=THREE.MathUtils.lerp(.00135,.000022,a);}if(scene.background?.isColor)scene.background.copy(horizon);}
 setAscent(0);
 return {dome,u,horizon,setAscent};
}
function coastalWater(root,sun,engine,g,maps,atmos){
 const sunDir=sun.position.clone().sub(sun.target.position).normalize();
 const uniforms={time:{value:0},sunDirection:{value:sunDir},horizonColor:{value:atmos.horizon},fogDensity:{value:.00135},waves:{value:maps.normalMap},tDiffuse:{value:null},textureMatrix:{value:new THREE.Matrix4()},color:{value:new THREE.Color()},reflectionReady:{value:0}};
 const shader={uniforms,vertexShader:`uniform mat4 textureMatrix;attribute float waterDepth;varying vec3 wp;varying vec4 refUV;varying float dep;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;refUV=textureMatrix*vec4(position,1.);dep=waterDepth;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fragmentShader:`
 uniform sampler2D tDiffuse,waves;uniform vec3 sunDirection,horizonColor;uniform float time,fogDensity,reflectionReady;varying vec3 wp;varying vec4 refUV;varying float dep;
 ${FBM}
 vec2 waveN(vec2 q){return textureGrad(waves,fract(q)*.494+vec2(.003,.003),dFdx(q)*.494,dFdy(q)*.494).rg*2.-1.;}
 void main(){
   if(dep<-.005)discard;
   vec2 p=wp.xz;vec2 q=p+2.7*vec2(fbm(p*.024),fbm(p*.027+43.));
   vec2 slope=waveN(q*.43+vec2(time*.042,time*.019))*.085+waveN(mat2(.6,.8,-.8,.6)*q*.91+vec2(-time*.027,time*.038))*.042;
   float a=dot(q,vec2(.79,.31))*1.62+time*.72,b=dot(q,vec2(-.22,.91))*2.9+time*1.18;
   slope+=.032*cos(a)*vec2(.79,.31)*(1.-smoothstep(.2,1.6,fwidth(a)))+.021*cos(b)*vec2(-.22,.91)*(1.-smoothstep(.2,1.6,fwidth(b)));
   vec3 N=normalize(vec3(slope.x,1.,slope.y)),V=normalize(cameraPosition-wp),R=reflect(-V,N),H=normalize(sunDirection+V);
   float ndv=max(.035,dot(N,V)),F=.0204+.9796*pow(1.-ndv,5.);
   vec3 sky=mix(horizonColor,vec3(.065,.21,.39),pow(max(0.,R.y),.5));
   vec2 uv=refUV.xy/max(.00001,refUV.w)+slope*.034;
   float valid=smoothstep(.0,.048,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)))*reflectionReady;
   vec3 refl=mix(sky,texture2D(tDiffuse,clamp(uv,.001,.999)).rgb,valid);
   float offshore=smoothstep(295.,460.,wp.x);
   vec3 deep=mix(vec3(.028,.083,.074),vec3(.02,.067,.101),offshore);
   float transmission=exp(-max(0.,dep)*1.25/ndv);
   vec3 bottom=mix(vec3(.20,.17,.095),vec3(.097,.166,.131),fbm(p*.12));
   vec3 water=mix(deep,bottom,transmission);
   float glint=pow(max(0.,dot(N,H)),190.)*2.0+pow(max(0.,dot(N,H)),40.)*.15;
   vec3 col=mix(water,refl,F)+glint*vec3(1.,.87,.64);
   float shore=smoothstep(.015,.36,max(0.,dep));col=mix(bottom,col,shore);
   float fog=1.-exp(-pow(fogDensity*length(cameraPosition-wp),2.));col=mix(col,horizonColor,fog);
   gl_FragColor=vec4(col,smoothstep(.0,.34,dep));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`};
 // One reflection for the entire sea and lagoon network. The geometries
 // share the exact same terrain triangles/depth, so shorelines register.
 const mirror=new Reflector(g,{shader,textureWidth:768,textureHeight:512,multisample:0,clipBias:.001});
 mirror.name='KSC · Atlantik und Lagunen, planare Echtzeitreflexion';mirror.rotation.x=-Math.PI/2;mirror.position.y=KSC_WATER_Y;mirror.material.transparent=true;mirror.material.depthWrite=false;mirror.raycast=()=>{};mirror.renderOrder=2;root.add(mirror);
 const u=mirror.material.uniforms;u.waves.value=maps.normalMap;u.horizonColor.value=atmos.horizon;let frame=0;const lastP=new THREE.Vector3(1e9,0,0),lastQ=new THREE.Quaternion();
 const before=mirror.onBeforeRender;mirror.onBeforeRender=function(renderer,scene,camera,...rest){if(camera!==engine.camera)return;if(camera.position.y>240){u.reflectionReady.value=0;return;}if(frame++%2===0||lastP.distanceToSquared(camera.position)>.45||lastQ.angleTo(camera.quaternion)>.035){before.call(this,renderer,scene,camera,...rest);lastP.copy(camera.position);lastQ.copy(camera.quaternion);u.reflectionReady.value=1;}};
 return {update(dt){u.time.value+=dt;u.fogDensity.value=engine.scene.fog?.density??.00135;},dispose(){mirror.dispose();mirror.removeFromParent();g.dispose();}};
}
export function buildKennedyLandscape(engine,root,sun,m){
 const net=roadNetwork(),land=grids(net,root,m.ground);pave(root,m,net);
 const at=atmosphere(root,sun,engine.scene,engine.camera),water=coastalWater(root,sun,engine,land.waterGeometry,m.coastMaps,at);
 const plants=growCoast(root,{height:land.height,roadDist:net.distance,padDistance,coastX,field,waterY:KSC_WATER_Y,camera:engine.camera});
 root.userData.coastalPlants201=plants.count;
 const scene=engine.scene,oldEnvironment=scene.environment,oldIntensity=scene.environmentIntensity;
 let gen,target;
 // Generate environment from the same physical sky. Render once, not per frame.
 if(engine.renderer?.isWebGLRenderer){at.u.uSkyGrade.value=0;const env=new THREE.Scene(),dome=at.dome.clone();dome.scale.setScalar(20);env.add(dome);
  try{gen=new THREE.PMREMGenerator(engine.renderer);target=gen.fromScene(env,.03,.1,100,{size:128});scene.environment=target.texture;scene.environmentIntensity=.87;}catch(e){console.warn('KSC: Reflexionsumgebung',e);}
 }
 return {horizon:at.horizon,update(dt,state){at.u.uTime.value+=dt;plants.update(dt,state);water.update(dt);},setAscent:at.setAscent,dispose(){scene.environment=oldEnvironment;scene.environmentIntensity=oldIntensity;water.dispose();target?.dispose();gen?.dispose();plants.dispose();m.coastMaps.dispose();}};
}
