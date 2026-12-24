import {THREE} from './engine.js?v=5.25';
import {ballisticHeight} from './lunar-motion.js?v=1.33';

// Soft subpixel dust sprites. grainSize describes the rendered diameter
// (metres), not a literal measurement of the regolith particle distribution.
export function createFineDustMaterial(){
 return new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{viewport:{value:1}},
  vertexShader:`attribute float grainSize,grainAlpha,grainShade;varying float vAlpha,vShade;uniform float viewport;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
   float px=grainSize*viewport*projectionMatrix[1][1]*.5/max(.08,-p.z);
   gl_PointSize=clamp(px,1.85,8.);
   vAlpha=grainAlpha*clamp(px/1.25,.43,1.);vShade=grainShade;}`,
  fragmentShader:`varying float vAlpha,vShade;
   void main(){vec2 uv=gl_PointCoord-.5;float r=length(uv);float a=(1.-smoothstep(.14,.5,r))*vAlpha;if(a<.007)discard;
   gl_FragColor=vec4(vec3(.69,.65,.59)*vShade,a);
   #include <colorspace_fragment>
   }`});
}

// Small, local sprays of regolith grains. They follow ballistic trajectories
// in vacuum and disappear on landing, never drift as an atmospheric cloud.
export function createImpactDust(engine,world){
 const bursts=[],group=new THREE.Group();group.name='Ballistischer Mondstaub';world.root.add(group);
 const size=new THREE.Vector2();
 const material=createFineDustMaterial();
 function draw(b){
  const {p,a,grains,age,origin}=b;let alive=false;
  for(let i=0;i<grains.length;i++){
   const g=grains[i],x=origin.x+g.x+g.vx*age,z=origin.z+g.z+g.vz*age;
   const start=world.height(origin.x+g.x,origin.z+g.z)+.0015,ground=world.height(x,z),y=start+ballisticHeight(age,g.vy);
   const visible=age<=2*g.vy/1.62&&y>=ground-.002;
   p[i*3]=x;p[i*3+1]=Math.max(ground+.001,y);p[i*3+2]=z;
   a[i]=visible?g.alpha*Math.min(1,Math.max(0,(2*g.vy/1.62-age)/.075)):0;
   alive ||= a[i]>.005;
  }
  b.geometry.attributes.position.needsUpdate=true;b.geometry.attributes.grainAlpha.needsUpdate=true;
  return alive;
 }
 function emit(point,kind,age=0){
  material.uniforms.viewport.value=engine.renderer.getDrawingBufferSize(size).y;
  const count=kind==='hammer'?1650:kind==='feather'?1150:1350;
  const velocity=kind==='hammer'?.60:kind==='feather'?.46:.53;
  const p=new Float32Array(count*3),a=new Float32Array(count),s=new Float32Array(count),shade=new Float32Array(count),grains=[];
  for(let i=0;i<count;i++){
   const angle=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*(kind==='feather'?.037:.034),speed=velocity*(.17+Math.random()*.83);
   grains.push({x:Math.cos(angle)*r,z:Math.sin(angle)*r,vx:Math.cos(angle)*speed,vz:Math.sin(angle)*speed,vy:velocity*(.35+Math.random()*.95),alpha:.45+Math.random()*.40});
   s[i]=.0013+Math.random()*.0032;shade[i]=.76+Math.random()*.35;
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(p,3));geometry.setAttribute('grainAlpha',new THREE.BufferAttribute(a,1));geometry.setAttribute('grainSize',new THREE.BufferAttribute(s,1));geometry.setAttribute('grainShade',new THREE.BufferAttribute(shade,1));
  const mesh=new THREE.Points(geometry,material);mesh.name='Regolith · '+kind;mesh.frustumCulled=false;mesh.raycast=()=>{};group.add(mesh);
  const b={p,a,grains,age,origin:point.clone(),kind,geometry,mesh};bursts.push(b);draw(b);
 }
 function update(dt){
  material.uniforms.viewport.value=engine.renderer.getDrawingBufferSize(size).y;
  for(let i=bursts.length-1;i>=0;i--){const b=bursts[i];b.age+=dt;if(!draw(b)){group.remove(b.mesh);b.geometry.dispose();bursts.splice(i,1);}}
 }
 return {group,emit,update,get active(){return bursts.map(b=>({kind:b.kind,age:b.age,origin:b.origin.clone()}));},dispose(){for(const b of bursts)b.geometry.dispose();bursts.length=0;group.removeFromParent();material.dispose();}};
}
