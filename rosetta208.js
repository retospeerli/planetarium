// Only the Rosetta/Philae exhibit: original materials are reversible.
// New surface and tail are generated in the browser, no external resources.
import {THREE,box} from './engine.js?v=5.25';
import {mat,panel} from './astro-room.js?v=1.68';
const noise3=`
float roHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float roN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(roHash(i),roHash(i+vec3(1,0,0)),f.x),mix(roHash(i+vec3(0,1,0)),roHash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(roHash(i+vec3(0,0,1)),roHash(i+vec3(1,0,1)),f.x),mix(roHash(i+vec3(0,1,1)),roHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float roF(vec3 p){return .54*roN(p)+.28*roN(p*2.03+12.8)+.125*roN(p*4.13-9.6)+.055*roN(p*8.22+7.);}
float roPebble(vec3 p){float n=roN(p*49.);return pow(smoothstep(.43,.87,n),2.3);}
float roHeight(vec3 p){return .0032*roF(p*34.)+.0045*roPebble(p)+.00075*roN(p*287.);}
`;
function gravel(transform){
 const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.96,metalness:0,envMapIntensity:.14,side:THREE.DoubleSide});
 m.name='Rosetta · grauer Sand, Staub und Kies';m.customProgramCacheKey=()=> 'rosetta-gravel208';
 m.onBeforeCompile=s=>{
  s.uniforms.roTransform={value:transform};
  s.vertexShader='uniform mat4 roTransform; varying vec3 roP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroP=(roTransform*vec4(position,1.)).xyz;');
  s.fragmentShader='varying vec3 roP;\n'+noise3+'\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float coarse=roF(roP*5.1),sand=roF(roP*65.),grain=roN(roP*270.),pebble=roPebble(roP);
   float v=.085+.075*coarse+.05*sand+.035*grain+.075*pebble;
   diffuseColor.rgb*=vec3(v*1.035,v,v*.97);
  `);
  // Continuous 3D granular height field, so meshes without UVs still work
  // and the texture rotates with the nucleus, never sliding through it.
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   float h=roHeight(roP);
   vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
   vec3 rx=cross(sy,normal),ry=cross(normal,sx);
   float det=dot(sx,rx);
   normal=normalize(abs(det)*normal-sign(det)*(dFdx(h)*rx+dFdy(h)*ry));
  `);
 };
 return m;
}
const tailShader=`
varying vec2 vUv;uniform float uTime,uKind,uLayer;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float f(vec2 p){return .55*n(p)+.27*n(p*2.03+11.)+.12*n(p*4.11-7.)+.06*n(p*8.24);}
void main(){
 float y=vUv.y,x=(vUv.x-.5)*2.;
 float ion=uKind,travel=y-uTime*.027;
 float center=(.055*sin(y*7.+uLayer)+.075*(f(vec2(y*9.,uLayer+3.))-0.5))*y;
 float width=mix(.28+.61*pow(y,.78),.18+.23*y,ion);
 float d=abs(x-center)/max(.04,width);
 // Diffuse edges, wavering filaments and anisotropic longitudinal flow.
 float edge=exp(-d*d*4.2)*(1.-smoothstep(.78,1.,d));
 float bands=f(vec2((x-center)*19.+f(vec2(y*4.,uLayer))*.9,travel*3.5+uLayer));
 float striae=f(vec2((x-center)*34.,travel*11.+uLayer*3.));
 float str=mix(.58+bands*.42,.21+pow(bands,2.)*.72,ion);
 float fade=smoothstep(0.,.08,y)*(1.-smoothstep(.50,1.,y));
 float density=edge*fade*str*(.47+.53*striae);
 float alpha=density*mix(.68,.47,ion);
 if(alpha<.003)discard;
 // Neutral warm dust with a cool, narrow ion tail. Darker fine structure
 // remains visible in the bright museum; no opaque plane or giant glow.
 vec3 dust=mix(vec3(.40,.37,.32),vec3(.92,.88,.79),.23+.77*bands);
 vec3 gas=mix(vec3(.12,.32,.50),vec3(.61,.85,1.),bands);
 gl_FragColor=vec4(mix(dust,gas,ion),alpha);
 #include <colorspace_fragment>
}`;
function makeTail(group,cx,cy,cz){
 const tail=new THREE.Group();tail.name='Rosetta · Staub- und Ionenschweif entlang der Wand';
 tail.position.set(cx,cy,cz);group.add(tail);tail.visible=false;
 const length=Math.max(2.2,7.35-cy),materials=[];
 for(const [k,layer,angle,w] of [[0,0,0,2.55],[0,1,Math.PI*.44,1.2],[0,2,-Math.PI*.35,1.25],[1,4,0,1.05],[1,5,Math.PI*.5,.65]]){
  const mat=new THREE.ShaderMaterial({uniforms:{uTime:{value:0},uKind:{value:k},uLayer:{value:layer}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.NormalBlending,toneMapped:false,
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:tailShader});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,length),mat);mesh.position.y=length/2;mesh.rotation.y=angle;mesh.raycast=()=>{};mesh.renderOrder=3+layer*.01;tail.add(mesh);materials.push(mat);
 }
 // Sparse soft fine dust grains in the tail (no rectangular sprites).
 const count=1000,geo=new THREE.BufferGeometry(),positions=new Float32Array(count*3),seeds=new Float32Array(count);
 let state=67208;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<count;i++){const y=.05+.95*rnd(),r=(.09+.31*y)*Math.sqrt(rnd()),a=rnd()*Math.PI*2;positions.set([Math.cos(a)*r,y,Math.sin(a)*r*.42],i*3);seeds[i]=rnd();}
 geo.setAttribute('position',new THREE.BufferAttribute(positions,3));geo.setAttribute('seed',new THREE.BufferAttribute(seeds,1));
 const pm=new THREE.ShaderMaterial({uniforms:{time:{value:0},length:{value:length}},transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`attribute float seed;uniform float time,length;varying float a;void main(){float y=fract(position.y+time*(.014+.01*seed));vec3 p=vec3(position.x*(.5+y),y*length,position.z);a=sin(y*3.14159265)*(.08+.16*seed);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(12./max(1.,-mv.z),1.,3.5);}`,
  fragmentShader:`varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>=1.)discard;gl_FragColor=vec4(.72,.69,.62,a*exp(-r*r*5.));}`});
 const motes=new THREE.Points(geo,pm);motes.frustumCulled=false;motes.raycast=()=>{};tail.add(motes);
 let t=0;return {tail,update(dt){if(!tail.visible)return;t+=dt;materials.forEach(m=>m.uniforms.uTime.value=t);pm.uniforms.time.value=t;},dispose(){tail.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});tail.removeFromParent();}};
}
export function createRosettaSwitch(engine,group,pivot,w,d,h){
 const control=new THREE.Group();control.name='Rosetta · Kern / Sonnennähe';control.position.set(.59,h+.025,d/2-.49);group.add(control);
 control.add(box(.98,.045,.24,mat(0x263238,{metalness:.45,roughness:.42}),0,.018,0));
 const display=panel(.87,.194,'');display.mesh.rotation.x=-Math.PI/2;display.mesh.position.y=.043;control.add(display.mesh);
 const indicator=new THREE.Mesh(new THREE.CylinderGeometry(.041,.041,.022,24),mat(0x345b73,{emissive:0x4089b3,emissiveIntensity:.65}));indicator.position.set(.45,.048,0);control.add(indicator);
 let sun=false,ready=false,records=[],tail=null;
 function refresh(){display.refresh(sun?['SONNENNÄHE','Kern zeigen ↔']:['RAUER KERN','Sonnennähe ↔'],sun?'#3b3930':'#20343d',sun?'#fff0bd':'#e4eff5');indicator.material.emissive.setHex(sun?0xffcb64:0x4089b3);}
 function apply(){records.forEach(r=>r.mesh.material=sun?r.original:r.grey);if(tail)tail.tail.visible=sun;refresh();}
 function toggle(){if(!ready){engine.showInteractionNotice('Das Rosetta-Modell wird noch geladen.');return;}sun=!sun;apply();}
 engine.register(control,{solid:false,interactive:true,hoverHint:'Rosetta: zwischen rauem Kern und Sonnennähe umschalten',onClick:toggle,interactionReach:3.2});
 refresh();
 return {control,toggle,get sun(){return sun;},get ready(){return ready;},attach(scene){
  if(ready)return;
  pivot.updateWorldMatrix(true,true);const inv=pivot.matrixWorld.clone().invert();
  scene.traverse(mesh=>{if(mesh.isMesh){const transform=inv.clone().multiply(mesh.matrixWorld),original=mesh.material,m=gravel(transform);records.push({mesh,original,grey:Array.isArray(original)?original.map(()=>m):m,mat:m});}});
  group.updateWorldMatrix(true,true);const bound=new THREE.Box3().setFromObject(scene),center=group.worldToLocal(bound.getCenter(new THREE.Vector3()));
  // Fixed vertical axis, independent of the rotating nucleus. Start near
  // the upper part of the body and end just below the real laboratory roof.
  tail=makeTail(group,center.x,center.y+.12,center.z);ready=true;apply();
 },update(dt){tail?.update(dt);},dispose(){tail?.dispose();for(const r of records){r.mesh.material=r.original;r.mat.dispose();}display.mesh.material.map?.dispose();display.mesh.material.dispose();display.mesh.geometry.dispose();records=[];}};
}
