import {createEarthTextures,EARTH_WATER_GLSL} from './earth-textures.js?v=1.63';
import {THREE} from './engine.js?v=5.25';
import {EARTH_RADIUS,orbitFrame} from './orbit-physics.js?v=1.60';

// Ray-traced Earth in Earth radii, independent of the metre-scale spacecraft.
// True apparent angular size and moving LVLH orbit frame, without depth precision loss.
export function createOrbitSky(root){
 const startDate=new Date(),earthTextures=createEarthTextures({initialDate:startDate});
 const make=(r,g,b)=>{const t=new THREE.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.needsUpdate=true;return t;};
 const day=earthTextures.get(startDate),night=make(0,0,0),cloud=make(0,0,0);
 const u={dayMap:{value:day},nightMap:{value:night},cloudMap:{value:cloud},originEarth:{value:new THREE.Vector3(0,1.066,0)},basis:{value:new THREE.Matrix3()},sunDir:{value:new THREE.Vector3(1,0,0)},spin:{value:0},sunRadius:{value:.00465}};
 const texs=[night,cloud];let alive=true;
 function loadMap(key,paths,srgb){
  if(!paths.length||!alive)return;
  const [path,...fallback]=paths;
  new THREE.TextureLoader().load(path,t=>{
   if(!alive){t.dispose();return;}
   if(srgb)t.colorSpace=THREE.SRGBColorSpace;
   t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;texs.push(t);u[key].value=t;
  },undefined,e=>{if(fallback.length)loadMap(key,fallback,srgb);else console.warn('Orbit-Textur nicht verfügbar:',path,e);});
 }
 loadMap('nightMap',['./assets/earth_night.webp'],true);
 // Reuse the existing photographic cloud mask; the level-1 JPEG is a
 // compatible fallback if the original orbital mask is not on the server.
 loadMap('cloudMap',['./assets/earth_clouds_bw.webp','./assets/level3-clouds.jpg'],false);
 const material=new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,depthTest:false,toneMapped:false,
 vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`
 precision highp float;
 varying vec3 ray;
 uniform sampler2D dayMap,nightMap,cloudMap;
 uniform vec3 originEarth,sunDir;
 uniform mat3 basis;
 uniform float spin,sunRadius;
 const float PI=3.141592653589793;
 ${EARTH_WATER_GLSL}
 float hit(vec3 o,vec3 d,float r){
   float b=dot(o,d);vec3 perp=cross(o,d);float h=r*r-dot(perp,perp);
   return h>=0.0&&b<0.0?-b-sqrt(max(0.0,h)):-1.0;
 }
 vec2 uvEarth(vec3 n){
   n=basis*n;float c=cos(spin),s=sin(spin);
   n=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z);
   return vec2(fract(atan(n.z,-n.x)/(2.0*PI)+1.0),.5+asin(clamp(n.y,-1.,1.))/PI);
 }
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
 vec3 stars(vec3 dir){
   vec3 n=basis*dir;vec2 p=vec2(atan(n.z,n.x)/(2.*PI)+.5,asin(n.y)/PI+.5)*vec2(2100.,1050.);
   vec2 id=floor(p),f=fract(p)-.5;float h=hash(id);
   float st=(1.-smoothstep(.025,.28,length(f)))*step(.992,h);
   return vec3(.0014,.002,.004)+st*mix(vec3(.35,.55,.9),vec3(1.,.92,.75),hash(id+12.));
 }
 void main(){
   vec3 d=normalize(ray);vec3 sun=normalize(sunDir);vec3 col=stars(d);
   float sd=length(cross(d,sun));
   // The Sun subtends about 0.53 degrees from Earth. Optical bloom and faint
   // diffraction only on the visible side of the sky (no glow through Earth).
   if(dot(d,sun)>0.0&&hit(originEarth,sun,1.0)<0.0){
    float disk=1.-smoothstep(sunRadius*.94,sunRadius+max(fwidth(sd),sunRadius*.05),sd);
    float halo=.75*exp(-sd/sunRadius*.8)+.085*exp(-sd*22.);
    vec3 side=normalize(cross(sun,abs(sun.y)>.98?vec3(1.,0.,0.):vec3(0.,1.,0.)));
    vec3 up=cross(side,sun);float angle=atan(dot(d,up),dot(d,side));
    float spikes=pow(abs(cos(angle*4.)),36.)*.12*exp(-sd*42.);
    col+=vec3(1.,.98,.92)*disk*5. + vec3(.72,.83,1.)*(halo+spikes);
   }
   float t=hit(originEarth,d,1.0);float ta=hit(originEarth,d,1.0125);
   if(t>=0.0){
    vec3 n=normalize(originEarth+d*t);vec2 uv=uvEarth(n);
    float light=dot(n,sun),lit=smoothstep(-.015,.036,light);
    vec3 raw=texture2D(dayMap,uv).rgb,surface=earthSurface(raw);
    vec3 night=texture2D(nightMap,uv).rgb;
    float tc=hit(originEarth,d,1.0015);vec3 nc=normalize(originEarth+d*(tc>=0.0?tc:t));
    float clouds=smoothstep(.12,.88,texture2D(cloudMap,uvEarth(nc)).r)*.93;
    vec3 day=mix(surface,vec3(.88,.93,.98),clouds);
    float illumination=.16+.84*sqrt(max(0.0,light));
    float waterGlint=earthWater(raw)*earthGlint(n,-d,sun)*(1.-clouds);
    day=day*illumination+vec3(.66,.78,.89)*waterGlint*.65;
    col=mix(night*.60+surface*.006,day,lit);
    // Rayleigh haze along oblique rays grows naturally towards the limb;
    // near nadir stays transparent so the continental detail is preserved.
    float mu=max(0.,dot(-d,n));
    float haze=1.-exp(-.075/max(.035,mu));
    col=mix(col,vec3(.12,.30,.57)*(.46+.54*max(0.,light)),haze*.77*lit);
   }else if(ta>=0.0){
    // Outside the solid limb: exponentially decreasing air density, ~8 km
    // scale height. The visible blue layer is thin, not a thick neon ring.
    float h=max(0.,length(cross(originEarth,d))-1.);
    vec3 tangent=normalize(originEarth-d*dot(originEarth,d));
    float lit=smoothstep(-.15,.08,dot(tangent,sun));
    float glow=1.-exp(-2.1*exp(-h*795.));
    col=mix(col,vec3(.095,.32,.72),glow*lit);
   }
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }`});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(1400,48,32),material);sky.frustumCulled=false;sky.renderOrder=-10000;root.add(sky);
 return {update(site,t,camera){
  const f=orbitFrame(site,t);sky.position.copy(camera.position);
  u.originEarth.value.copy(camera.position).divideScalar(EARTH_RADIUS).y+=f.distance/EARTH_RADIUS;
  u.basis.value.set(f.x[0],f.y[0],f.z[0],f.x[1],f.y[1],f.z[1],f.x[2],f.y[2],f.z[2]);
  u.dayMap.value=earthTextures.get(new Date(+startDate+t*1000));
  u.sunDir.value.fromArray(f.sun);u.spin.value=f.rotation;u.sunRadius.value=f.sunRadius??.00465;return f;
 },dispose(){alive=false;earthTextures.dispose();texs.forEach(t=>t.dispose());}};
}
