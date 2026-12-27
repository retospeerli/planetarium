import * as THREE from 'three';

// Echtzeit-Anschauungsmodell, keine vollständige GR-Strahlentransportrechnung.
// Alle Längen in der Integration sind auf den Proxy-Radius normiert.
const common = `
const float PI=3.141592653589793;
uniform sampler2D uSky;
vec3 starColor(vec3 d){
  d=normalize(d);
  vec2 uv=vec2(fract(atan(d.z,-d.x)/(2.0*PI)+1.0),1.0-acos(clamp(d.y,-1.0,1.0))/PI);
  return texture2D(uSky,uv).rgb;
}
`;
const vertexShader=`varying vec3 vWorldPosition;
void main(){vec4 world=modelMatrix*vec4(position,1.0);vWorldPosition=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`;
export const fragmentShader=`
uniform float uTime;
uniform vec3 uCenter;
uniform float uRadius;
uniform bool uEmbedded;
varying vec3 vWorldPosition;
${common}
const float RS=.105;
const float INNER=3.0*RS;
const float OUTER=.83;
const vec3 AXIS=vec3(0.0,.93969262,-.34202014);
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
// Räumliche Schwarzschild-Nullgeodäte in affiner Parametrisierung:
// d²x/dlambda² = -3/2 * Rs * |x cross v|² * x / |x|^5.
// Näherung: gerader Strahl bis zur Proxy-Grenze, endliche Schrittweite.
vec3 accel(vec3 p,float l2){float r=max(length(p),RS*.8);return -1.5*RS*l2*p/(r*r*r*r*r);}
void main(){
  vec3 ray=normalize(vWorldPosition-cameraPosition);
  vec3 origin=(cameraPosition-uCenter)/uRadius;
  float b=dot(origin,ray), c=dot(origin,origin)-1.0;
  float disc=b*b-c;
  if(disc<0.0)discard;
  float farT=-b+sqrt(max(disc,0.0));
  if(farT<=0.0)discard;
  float nearT=max(0.0,-b-sqrt(max(disc,0.0)));
  vec3 p=origin+ray*(nearT+.0001),vel=ray;
  vec3 L=cross(p,vel);float l2=dot(L,L);
  vec3 emission=vec3(0.0);float trans=1.0;bool captured=false;bool escaped=false;
  for(int i=0;i<128;i++){
    float r=length(p);
    if(r<=RS){captured=true;break;}
    if(r>1.001&&dot(p,vel)>0.0){escaped=true;break;}
    float ds=clamp(r*.055,.004,.035);
    // Leapfrog-Verfahren; keine Normalisierung der affinen Geschwindigkeit.
    vec3 midV=vel+.5*ds*accel(p,l2);
    vec3 q=p+ds*midV;
    vec3 endV=midV+.5*ds*accel(q,l2);
    float h0=dot(p,AXIS),h1=dot(q,AXIS);
    if(h0*h1<=0.0&&abs(h0-h1)>1e-7){
      vec3 hit=mix(p,q,clamp(h0/(h0-h1),0.,1.));
      float R=length(hit);
      if(R>INNER&&R<OUTER){
        float a=atan(dot(hit,vec3(0.,.34202014,.93969262)),hit.x);
        float phase=a-uTime*.36*pow(R/INNER,-1.5);
        float n=noise3(vec3(cos(phase)*5.0,R*24.0,sin(phase)*5.0));
        float fil=.55+.45*noise3(vec3(cos(phase)*13.,R*68.,sin(phase)*13.));
        float edge=smoothstep(INNER,INNER+.038,R)*(1.-smoothstep(OUTER-.10,OUTER,R));
        float temp=pow(INNER/R,.75);
        vec3 tangent=normalize(cross(AXIS,hit));
        float beta=sqrt(RS/(2.0*(R-RS)));
        float doppler=sqrt(1.-beta*beta)/(1.-beta*dot(tangent,-normalize(midV)));
        float shift=doppler*sqrt(max(0.,1.-RS/R));
        vec3 hot=mix(vec3(1.0,.13,.012),vec3(1.0,.82,.44),clamp(temp*shift,0.,1.));
        float intensity=2.7*pow(max(shift,.1),3.)*temp*(.48+.72*n)*fil;
        float opacity=edge*.92;
        emission+=trans*opacity*hot*intensity;
        trans*=1.-opacity;
        if(trans<.008)break;
      }
    }
    p=q;vel=endV;
  }
  // Strahlen, die den Horizont erreichen, erhalten keinen Hintergrund.
  // Unaufgelöste, fast gefangene Bahnen werden ebenfalls dunkel dargestellt.
  vec3 background=(!captured&&escaped)?starColor(normalize(vel)):vec3(0.0);
  vec3 color=emission/(1.0+emission*.6)+trans*background;
  // Weicher Übergang zum unveränderten Sternfeld am Rand des Rechenvolumens.
  float impact=length(cross(origin,ray));
  float blend=1.-smoothstep(.88,.999,impact);
  if(c<0.0)blend=1.;
  if(uEmbedded){
    // Composite onto the actual galaxy instead of replacing its whole
    // central region with a circular patch of the background sky.
    float lens=(1.-smoothstep(.16,.95,impact))*.80;
    if(c<0.0&&b>0.0)lens*=1.-smoothstep(0.,.8,b);
    float alpha=captured||!escaped?1.:max(1.-trans,lens);
    gl_FragColor=vec4(color,clamp(alpha,0.,1.));
  }else gl_FragColor=vec4(mix(starColor(ray),color,blend),1.0);
  #include <colorspace_fragment>
}`;

export function createBlackHoleReward({radius=3.2,position=new THREE.Vector3(0,4.5,0),skyTexture,embedded=false}={}){
  if(!skyTexture)throw new Error('Black Hole Reward: Sterntextur fehlt');
  const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:{uTime:{value:0},uCenter:{value:position.clone()},uRadius:{value:radius},uSky:{value:skyTexture},uEmbedded:{value:embedded}},side:THREE.BackSide,transparent:embedded,depthWrite:!embedded,toneMapped:false});
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(radius,64,48),material);
  if(embedded)mesh.renderOrder=2;
  mesh.name='Schwarzes Loch · animiertes Anschauungsmodell';mesh.position.copy(position);mesh.visible=false;mesh.raycast=()=>{};
  return {mesh,reveal(){mesh.visible=true;},update(elapsed){if(mesh.visible){material.uniforms.uTime.value=elapsed;mesh.getWorldPosition(material.uniforms.uCenter.value);}}};
}
// Identische Richtung-zu-Textur-Abbildung für das unverzerrte Sternfeld.
export function rewardSkyMaterial(texture){return new THREE.ShaderMaterial({vertexShader,fragmentShader:`varying vec3 vWorldPosition;${common}\nvoid main(){gl_FragColor=vec4(starColor(vWorldPosition-cameraPosition),1.);\n#include <colorspace_fragment>\n}`,uniforms:{uSky:{value:texture}},side:THREE.BackSide,depthWrite:false,toneMapped:false});}
