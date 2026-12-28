import {THREE} from './engine.js?v=5.25';
import {random,smooth,clamp,ballistic,ejectaVelocity,FIELD_SIZE} from './impact-physics.js?v=1.88';
import {makeDensityAtlas} from './procedural-pbr193.js';
const TAU=2*Math.PI,H=FIELD_SIZE/2;
// Dense early excavation cloud. Existing long-lived wildfire and weather
// layers remain unmodified.
export function makeDensePlume(field,camera){
 const r=random(198407),count=640,atlas=makeDensityAtlas(198407);
 const geometry=new THREE.PlaneGeometry(1,1);
 const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{atlas:{value:atlas},uTime:{value:0}},side:THREE.DoubleSide,
 vertexShader:`attribute vec4 data;varying vec2 p;varying vec4 vData;void main(){p=uv;vData=data;vec4 mv=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float c=cos(data.z),s=sin(data.z);mv.xy+=mat2(c,s,-s,c)*position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform sampler2D atlas;uniform float uTime;varying vec2 p;varying vec4 vData;
 void main(){vec2 cell=vec2(mod(vData.x,4.),3.-floor(vData.x/4.));vec4 den=texture2D(atlas,(cell+clamp(p,.009,.991))/4.);float alpha=(1.-pow(1.-den.a,3.7))*vData.y;vec2 xy=p*2.-1.;float zz=sqrt(max(0.,1.-dot(xy,xy)));vec3 n=normalize(vec3(xy,zz+.001));
 float diffuse=max(0.,dot(n,normalize(vec3(-.55,.74,.48))));vec3 base=mix(vec3(.055,.038,.025),vec3(.45,.31,.19),diffuse)*(.55+den.r*.65);float heat=vData.w*max(0.,dot(n,normalize(vec3(0.,-.8,.6))))*den.a;
 vec3 col=base+heat*vec3(5.4,1.65,.28);if(alpha<.01)discard;gl_FragColor=vec4(col,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const mesh=new THREE.InstancedMesh(geometry,mat,count);mesh.name='Dichte Explosionswolke · beleuchtete Staubwalzen';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=5;mesh.raycast=()=>{};field.add(mesh);
 const attr=new THREE.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(THREE.DynamicDrawUsage);geometry.setAttribute('data',attr);
 mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);const dummy=new THREE.Object3D(),eye=new THREE.Vector3();
 const particles=Array.from({length:count},()=>({a:r()*TAU,spread:r(),rise:r(),delay:r()*.31,size:.15+r()*.68,tile:Math.floor(r()*16),roll:r()*TAU}));
 function update(t){
  if(t<0||t>7){mesh.visible=false;return;}mat.uniforms.uTime.value=t;const list=[];eye.copy(camera.position);field.worldToLocal(eye);
  for(const p of particles){const s=t-p.delay;if(s<=0)continue;const rise=1-Math.exp(-s*1.22),rr=(.06+2.3*rise)*p.spread*(.68+.32*smooth(.4,2.2,s));const a=p.a+.21*Math.sin(s*1.6+p.roll);
   const x=Math.cos(a)*rr+s*.055,z=Math.sin(a)*rr-s*.025,y=.12+rise*(.55+2.15*p.rise)+.21*Math.sin(a*3+s)*rise;
   const size=p.size*(.38+1.65*rise)+s*.09,alpha=smooth(0,.12,s)*(1-smooth(3.2,6.8,s))*.96;
   if(alpha>.01)list.push({x,y,z,size,alpha,p,s,d:(x-eye.x)**2+(y-eye.y)**2+(z-eye.z)**2});
  }
  list.sort((a,b)=>b.d-a.d);mesh.count=list.length;mesh.visible=list.length>0;
  for(let i=0;i<list.length;i++){const q=list[i];dummy.position.set(q.x,q.y,q.z);dummy.scale.set(q.size*1.2,q.size,1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);attr.setXYZW(i,q.p.tile,q.alpha,q.p.roll+q.s*.24,(1-smooth(.08,2.2,q.s))*(.25+.75*q.p.rise));}
  attr.needsUpdate=mesh.instanceMatrix.needsUpdate=true;
 }
 return {update,hide(){mesh.visible=false;},dispose(){geometry.dispose();mat.dispose();atlas.dispose();mesh.removeFromParent();}};
}
// Separate rapidly moving incandescent ejecta, independent of the settled
// terrain fragments. Air resistance only on Earth; lunar material cools in vacuum.
export function makeSparks(field,kind,height){
 const earth=kind==='earth',r=random(198718),count=earth?720:950;
 const g=new THREE.IcosahedronGeometry(1,0),mat=new THREE.MeshBasicMaterial({color:new THREE.Color(6.5,2.15,.38),toneMapped:false});
 const mesh=new THREE.InstancedMesh(g,mat,count);mesh.name='Glühender ballistischer Funkenregen';mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.visible=false;field.add(mesh);
 const obj=new THREE.Object3D(),velocity=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
 const sparks=Array.from({length:count},()=>{const a=r()*TAU,angle=.55+r()*.40,range=earth?2+6*r():2.6+11*r(),v=ejectaVelocity(kind,range,angle),rr=.035+.4*r();return {start:{x:rr*Math.cos(a),y:.045,z:rr*Math.sin(a)},vel:{x:v*Math.cos(angle)*Math.cos(a),y:v*Math.sin(angle),z:v*Math.cos(angle)*Math.sin(a)},delay:.035+r()*.22,size:.003+r()*.011,cool:earth?1.1+r()*2.6:2.5+r()*7,rest:false};});
 function reset(){for(const q of sparks)q.rest=false;mesh.visible=false;}
 function update(t){mesh.visible=t>.02;for(let i=0;i<count;i++){const q=sparks[i],s=t-q.delay;let scale=0;
  if(s>0&&!q.rest&&s<q.cool){const p=ballistic(kind,s,q.start,q.vel,{airDrag:earth?.10:0}),old=ballistic(kind,Math.max(0,s-.025),q.start,q.vel,{airDrag:earth?.10:0});
   const inside=Math.abs(p.x)<H&&Math.abs(p.z)<H;const floor=inside?height(p.x,p.z):0;
   if(s>.12&&p.y<=floor)q.rest=true;else{obj.position.set(p.x,p.y,p.z);velocity.set(p.x-old.x,p.y-old.y,p.z-old.z);if(velocity.lengthSq()>1e-9)obj.quaternion.setFromUnitVectors(up,velocity.normalize());scale=q.size*(1-smooth(q.cool*.52,q.cool,s));}
  }obj.scale.set(scale,scale*(earth?5:7),scale);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
 }mesh.instanceMatrix.needsUpdate=true;}
 return {update,reset,hide(){mesh.visible=false;},dispose(){g.dispose();mat.dispose();mesh.removeFromParent();}};
}
