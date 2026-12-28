import {THREE} from './engine.js?v=5.25';
import {FIELD_SIZE,random,shockArrival,smooth,clamp} from './impact-physics.js?v=1.88';
const H=FIELD_SIZE/2,TAU=2*Math.PI;
export function makeShockDome(field){
 const uniform={alpha:{value:0},time:{value:0}};
 const material=new THREE.ShaderMaterial({uniforms:uniform,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.NormalBlending,
  vertexShader:`varying vec3 n,v,p;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);p=position;n=normalize(normalMatrix*normal);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float alpha,time;varying vec3 n,v,p;void main(){float fres=pow(1.-abs(dot(normalize(n),normalize(v))),3.1);float foot=exp(-p.y*5.);float broken=.70+.30*sin(atan(p.z,p.x)*28.+sin(p.y*35.+time*16.));float a=alpha*(.14*fres+.46*foot*fres)*broken;gl_FragColor=vec4(vec3(.88,.87,.80),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
 const dome=new THREE.Mesh(new THREE.SphereGeometry(1,80,28,0,TAU,0,Math.PI*.5),material);dome.name='Kompressionsfront · Fresnel-Druckwelle';dome.position.y=.012;dome.visible=false;dome.raycast=()=>{};dome.renderOrder=4;field.add(dome);
 return {dome,update(t,r){const a=smooth(0,.025,t)*(1-smooth(3.7,5.1,r));dome.visible=a>.002;dome.scale.set(r,Math.max(.08,r*.25),r);uniform.alpha.value=a;uniform.time.value=t;},hide(){dome.visible=false;},dispose(){dome.geometry.dispose();material.dispose();dome.removeFromParent();}};
}
// Irregular juniper-like small trees: single instanced draw per trunk and
// crown. Existing fine ground scrub remains. Trees respond to the same
// pressure-front arrival as the established impact simulation.
export function makeImpactForest(field,height){
 const rng=random(193517),count=215,treeG=new THREE.CylinderGeometry(.055,.105,1,6),crownG=new THREE.IcosahedronGeometry(1,1);
 const pp=crownG.attributes.position;for(let i=0;i<pp.count;i++){const x=pp.getX(i),y=pp.getY(i),z=pp.getZ(i),s=.88+.14*Math.sin(x*13+y*17+z*9);pp.setXYZ(i,x*s,y*s,z*s);}crownG.computeVertexNormals();
 const bark=new THREE.MeshStandardMaterial({color:0x594637,roughness:.94}),leaves=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.96});
 const trunks=new THREE.InstancedMesh(treeG,bark,count),crowns=new THREE.InstancedMesh(crownG,leaves,count*3);
 trunks.name='Mini-Wald · Stämme';crowns.name='Mini-Wald · Kronen';for(const m of [trunks,crowns]){m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.receiveShadow=true;m.raycast=()=>{};field.add(m);}
 const flameG=new THREE.PlaneGeometry(1,1),flameMat=new THREE.ShaderMaterial({uniforms:{time:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
 vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float time;varying vec2 p;void main(){float y=p.y;float x=abs(p.x-.5+.10*sin(y*18.+time*22.));float shape=exp(-x*x/(.016*(1.-y)+.0008))*smoothstep(0.,.13,y)*(1.-smoothstep(.48,1.,y));gl_FragColor=vec4(vec3(5.2,1.05,.12)*(.68+.32*sin(y*11.+time*31.)),shape*.47);
 #include <colorspace_fragment>
 }`});
 const flames=new THREE.InstancedMesh(flameG,flameMat,count*2);flames.name='Kurz aufflammende Vegetation';flames.frustumCulled=false;flames.raycast=()=>{};flames.renderOrder=6;field.add(flames);
 const items=[];for(let i=0;i<count;i++){let x,z;do{x=(rng()-.5)*9.15;z=(rng()-.5)*9.15;}while(rng()>.30+.65*Math.abs(Math.sin(x*1.85+z*.7)*Math.cos(z*1.91-x*.81)));items.push({x,z,r:Math.hypot(x,z),s:.038+.058*rng()**1.6,variation:rng(),burn:rng()>.52,angle:rng()*TAU});}
 const pivot=new THREE.Object3D(),dummy=new THREE.Object3D(),matrix=new THREE.Matrix4(),green=new THREE.Color(),burnt=new THREE.Color(0x3c3329);
 function set(t,age=0){
  flameMat.uniforms.time.value=Math.max(0,t);flames.visible=t>=0&&t<5&&age===0;
  for(let i=0;i<count;i++){
   const p=items[i],elapsed=t-shockArrival(p.r),q=t<0?0:clamp(elapsed/.36),inside=p.r<2.05;
   const vanish=inside?smooth(.35,1,q):smooth(.75,1,q)*.14;const s=p.s*(1-vanish)*(age>0?(p.r>2.7&&p.variation>.72?smooth(.62,.99,age)*.56:0):1);
   const a=Math.atan2(p.x,p.z),slide=q*.07;
   pivot.position.set(p.x+Math.sin(a)*slide,height(p.x,p.z),p.z+Math.cos(a)*slide);pivot.rotation.set(q*Math.cos(a)*1.46,0,-q*Math.sin(a)*1.46);pivot.scale.setScalar(s);pivot.updateMatrix();
   dummy.position.set(0,.5,0);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();matrix.multiplyMatrices(pivot.matrix,dummy.matrix);trunks.setMatrixAt(i,matrix);
   green.setRGB(.25+.15*p.variation,.34+.17*p.variation,.14+.10*p.variation).lerp(burnt,smooth(.22,1,q)*.92);
   for(let j=0;j<3;j++){const a=p.angle+j*TAU/3;dummy.position.set(.19*Math.cos(a),.62+j*.13,.19*Math.sin(a));dummy.rotation.set(0,a,0);dummy.scale.set(.37,.28,.35);dummy.updateMatrix();matrix.multiplyMatrices(pivot.matrix,dummy.matrix);crowns.setMatrixAt(i*3+j,matrix);crowns.setColorAt(i*3+j,green);}
   const burn=flames.visible&&p.burn&&elapsed>.06&&elapsed<2.4&&!inside?(1-smooth(.60,2.4,elapsed))*s:0;
   for(let j=0;j<2;j++){dummy.position.set(pivot.position.x,pivot.position.y+.023,pivot.position.z);dummy.rotation.set(0,p.angle+j*Math.PI/2,0);dummy.scale.set(burn*.65,burn*1.15,burn);dummy.updateMatrix();flames.setMatrixAt(i*2+j,dummy.matrix);}
  }
  for(const m of [trunks,crowns,flames])m.instanceMatrix.needsUpdate=true;crowns.instanceColor.needsUpdate=true;
 }
 set(-1);return {set,dispose(){for(const m of [trunks,crowns,flames]){m.removeFromParent();m.geometry.dispose();m.material.dispose();}}};
}
export function makeMoonHorizon(world,soil,renderer){
 // Extend the miniature visually only. No collider and no change to the
 // walkable field or surveyed crater geometry.
 const group=new THREE.Group();group.name='Mondhorizont · Miniaturansicht';world.root.add(group);group.visible=false;
 const maps=[soil.map.clone(),soil.normalMap.clone(),soil.roughnessMap.clone()];for(const t of maps){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,1);t.needsUpdate=true;}
 const [map,normalMap,roughnessMap]=maps;
 const mat=new THREE.MeshStandardMaterial({map,normalMap,roughnessMap,color:0x6d6c69,roughness:1,envMapIntensity:0});
 const geos=[];for(const [x0,x1,z0,z1] of [[-75,75,-75,-4.8],[-75,75,4.8,75],[-75,-4.8,-4.8,4.8],[4.8,75,-4.8,4.8]]){
  const g=new THREE.PlaneGeometry(x1-x0,z1-z0,Math.ceil((x1-x0)/2),Math.ceil((z1-z0)/2));g.rotateX(-Math.PI/2);g.translate((x1+x0)/2,0,(z1+z0)/2);const p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.max(Math.abs(x),Math.abs(z));p.setY(i,-.035+Math.min(1,Math.max(0,(r-5.2)/20))*(Math.sin(x*.19+z*.13)*.58+Math.cos(z*.17-x*.13)*.46));uv.setXY(i,x/9.6,z/9.6);}g.computeVertexNormals();
  const o=new THREE.Mesh(g,mat);o.receiveShadow=true;o.raycast=()=>{};group.add(o);geos.push(g);
 }
 return {group,dispose(){geos.forEach(g=>g.dispose());mat.dispose();maps.forEach(t=>t.dispose());group.removeFromParent();}};
}
export function installImpactModes(engine,root,worlds,mini){
 const scene=engine.scene,baseFog=scene.fog,baseBG=scene.background;
 const fog=new THREE.FogExp2(0xb6a38b,.036);
 const sun=new THREE.DirectionalLight(0xfff8e9,3.6);sun.name='Mond · hartes Sonnenlicht';sun.position.set(9,5,-6);sun.target.position.copy(worlds[1].root.position);root.add(sun,sun.target);sun.visible=false;sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:50});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.004;sun.shadow.bias=-.00014;sun.shadow.radius=1;
 const bounce=new THREE.HemisphereLight(0xe8e6dd,0x77736c,.42);bounce.visible=false;root.add(bounce);
 let mode=null,saved=null;
 function restore(){if(saved){for(const [o,visible] of saved.visibility)o.visible=visible;for(const [o,intensity] of saved.lights)o.intensity=intensity;saved=null;}sun.visible=false;bounce.visible=false;worlds[1].horizon.group.visible=false;scene.background=baseBG;scene.fog=baseFog;}
 function update(){
  const active=mini.active,next=active===worlds[1]?'moon':active===worlds[0]?'earth':null;
  if(next!==mode){restore();mode=next;
   if(mode==='moon'){
    saved={visibility:[],lights:[]};for(const child of root.children){if(child===worlds[1].root||child===sun||child===sun.target||child===bounce)continue;saved.visibility.push([child,child.visible]);child.visible=false;}
    for(const l of [engine.ambientLight,engine.mainLight,engine.fillLight]){saved.lights.push([l,l.intensity]);l.intensity=0;}
    sun.visible=bounce.visible=worlds[1].horizon.group.visible=true;scene.background=new THREE.Color(0x000000);scene.fog=null;
   }
  }
  if(mode==='earth'){scene.fog=fog;fog.density=.018+worlds[0].dustDensity*.27;fog.color.set(worlds[0].phase==='weather'?0xb8c0c0:0xb5a08b);}
 }
 return {update,dispose(){restore();sun.shadow.map?.dispose();sun.removeFromParent();sun.target.removeFromParent();bounce.removeFromParent();}};
}
