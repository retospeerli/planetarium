// Original 3D-density-rendered smoke sprites. One sorted instanced draw call;
// no hundreds of independent meshes and no expensive real-time volume march.
import {THREE} from './engine.js?v=5.25';
export const IGNITION_SECONDS=8,LIFTOFF_SECONDS=15,LAUNCH_END_SECONDS=32;
export function launchStateAt(t){
 const fire=t>=IGNITION_SECONDS,airborne=t>=LIFTOFF_SECONDS,flight=Math.max(0,t-LIFTOFF_SECONDS);
 return {fire,airborne,height:1.4*flight*flight,finished:t>=LAUNCH_END_SECONDS,
  thrust:fire?Math.min(1,.32+(t-IGNITION_SECONDS)*.10):0};
}
const maxParticles=740,TAU=Math.PI*2;
export function createLaunchPlume(root,rocket,{starship=false,shuttle=false,falcon=false,mountY=2.68}={}){
 const atlas=typeof document!=='undefined'&&typeof document.createElementNS==='function'?new THREE.TextureLoader().load('./assets/kennedy/launch-smoke162.webp'):new THREE.Texture();
 atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;
 const geom=new THREE.InstancedBufferGeometry(),quad=new THREE.PlaneGeometry(1,1);
 geom.index=quad.index.clone();geom.setAttribute('position',quad.attributes.position.clone());geom.setAttribute('uv',quad.attributes.uv.clone());quad.dispose();
 const attrs={};for(const [key,size] of Object.entries({aCenter:3,aSize:2,aAngle:1,aTile:1,aAlpha:1,aHeat:1})){
  const a=new THREE.InstancedBufferAttribute(new Float32Array(maxParticles*size),size);a.setUsage(THREE.DynamicDrawUsage);geom.setAttribute(key,a);attrs[key]=a;
 }
 geom.instanceCount=0;
 const smokeMat=new THREE.ShaderMaterial({uniforms:{uAtlas:{value:atlas},uHaze:{value:new THREE.Color(0xb8cddd)}},transparent:true,depthWrite:false,depthTest:true,
 vertexShader:`
 attribute vec3 aCenter;attribute vec2 aSize;attribute float aAngle,aTile,aAlpha,aHeat;varying vec2 vUV;varying float vTile,vAlpha,vHeat,vDist;
 void main(){vUV=uv;vTile=aTile;vAlpha=aAlpha;vHeat=aHeat;
 vec4 p=viewMatrix*modelMatrix*vec4(aCenter,1.);
 float c=cos(aAngle),s=sin(aAngle);p.xy+=mat2(c,s,-s,c)*((uv-.5)*aSize);
 vDist=-p.z;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`
 uniform sampler2D uAtlas;uniform vec3 uHaze;varying vec2 vUV;varying float vTile,vAlpha,vHeat,vDist;
 void main(){vec2 cell=vec2(mod(vTile,4.),3.-floor(vTile/4.));
 vec4 cloud=texture2D(uAtlas,(cell+clamp(vUV,.006,.994))/4.);
 float alpha=cloud.a*vAlpha;if(alpha<.006)discard;
 vec3 col=cloud.rgb*1.43+vHeat*vec3(.66,.20,.026)*(.25+cloud.r);
 col=mix(col,uHaze,1.-exp(-pow(vDist*.00078,2.)));
 gl_FragColor=vec4(col,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const smoke=new THREE.Mesh(geom,smokeMat);smoke.name='Volumen-Atlas · Wasserdampf und Abgas';smoke.frustumCulled=false;smoke.renderOrder=4;root.add(smoke);
 const fire=new THREE.Group();fire.name='Dynamischer Abgasstrahl';rocket.add(fire);fire.visible=false;
 const flameMaterial=new THREE.ShaderMaterial({uniforms:{uTime:{value:0},uPower:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,
 vertexShader:`varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec2 vUV;uniform float uTime,uPower;
 float hash(float n){return fract(sin(n)*43758.5453);}
 void main(){float y=1.-vUV.y;float x=abs(vUV.x-.5)*2.;
 float t=uTime;float flutter=.06*sin(y*70.-t*42.)+.045*sin(y*131.+t*25.);
 float w=(.49+.32*smoothstep(0.,.38,y))*(1.-.72*pow(y,2.3))+flutter;
 float e=exp(-pow(x/max(w,.05),2.)*4.);
 float gas=(1.-smoothstep(.73,1.,y))*smoothstep(-.04,.045,y);
 float core=exp(-pow(x/max(w*.60,.02),2.)*5.)*(1.-smoothstep(.54,.97,y));
 float alpha=e*gas*(.82+.16*sin(y*85.-t*54.+x*8.))*uPower;
 vec3 col=mix(vec3(1.,.30,.035),vec3(1.,.97,.78),clamp(core*1.7+.23,0.,1.));
 gl_FragColor=vec4(col,alpha);
 #include <colorspace_fragment>
 }`});
 // Crossed feathered jets; no visible triangle/cone edges. Each jet overlaps
 // the others, so the plume has a white central core and a turbulent skirt.
 const addJet=(x,z,width,len)=>{for(let i=0;i<3;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(width,len),flameMaterial);m.rotation.y=i*Math.PI/3;m.position.set(x,-len*.5,z);m.renderOrder=3;fire.add(m);}};
 if(starship){addJet(0,0,11.8,30);for(let i=0;i<7;i++){const a=i*TAU/7;addJet(3.1*Math.cos(a),3.1*Math.sin(a),4.4,22+3*Math.sin(i*2));}}
 else if(falcon){addJet(0,0,4.8,20);for(let i=0;i<8;i++){const a=i*TAU/8;addJet(1.45*Math.cos(a),1.45*Math.sin(a),1.7,13+2*Math.sin(i*2));}}
 else if(shuttle){addJet(-7.1,-7.8,5.0,27);addJet(-7.1,7.8,5.0,27);addJet(5.6,0,4.1,21);}
 else {addJet(-6.1,0,7.2,26);addJet(0,0,8.0,22);addJet(6.1,0,7.2,26);}
 const glow=new THREE.PointLight(0xffa444,0,100,2);root.add(glow);
 let particles=[],seed=0x162beef,budgetGround=0,budgetTrail=0;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 function puff(kind,height,thrust){
  if(particles.length>=maxParticles)return;
  const trail=kind==='trail',a=rand()*TAU,r=rand(),s=rand()<.5?-1:1;
  let x,y,z,vx,vy,vz,size;
  if(trail){
   const nozzle=starship?4.7:shuttle?8.3:falcon?2.1:6.4;
   x=Math.cos(a)*r*nozzle;z=Math.sin(a)*r*(starship?4.7:shuttle?8.2:falcon?2.1:2.8);
   y=Math.max(2.2,mountY+height-(starship?16:13)-rand()*5);
   vx=(rand()-.42)*4;vy=-4-rand()*10;vz=(rand()-.5)*3;size=5.5+rand()*3.5;
  }else{
   // Deluge steam and exhaust run sideways from the flame trench, then rise.
   x=s*(4+rand()*9);z=(rand()-.50)*14;y=2+rand()*2.6;
   vx=s*(6+rand()*10);vz=(rand()-.5)*11;vy=1.5+rand()*5;size=5+rand()*5;
  }
  particles.push({x,y,z,vx,vy,vz,size,grow:trail?.62+rand()*.46:1.45+rand()*.85,
   age:0,life:trail?21+rand()*12:17+rand()*13,angle:(rand()-.5)*1.1,spin:(rand()-.5)*.10,
   tile:Math.floor(rand()*16),ratio:.78+rand()*.42,alpha:(.54+rand()*.34)*(.6+.4*thrust),trail,heat:trail?.82:1});
 }
 function update(t,dt,camera){
  const state=launchStateAt(t),{fire:lit,height,thrust}=state;
  fire.visible=lit;flameMaterial.uniforms.uTime.value=t;flameMaterial.uniforms.uPower.value=thrust;
  fire.scale.y=.80+.20*thrust+.035*Math.sin(t*43);
  glow.position.set(0,mountY+height-3,0);glow.intensity=lit?11000*thrust:0;
  if(lit){
   const step=Math.max(0,Math.min(dt,t-IGNITION_SECONDS,.12));
   const groundRate=42*Math.max(0,1-height/90);
   const trailRate=height>9?36+Math.min(12,height*.045):0;
   budgetGround+=step*groundRate;budgetTrail+=step*trailRate;
   while(budgetGround>=1){puff('ground',height,thrust);budgetGround--;}
   while(budgetTrail>=1){puff('trail',height,thrust);budgetTrail--;}
  }
  const step=Math.min(dt,.12);
  particles=particles.filter(p=>{
   p.age+=step;if(p.age>=p.life)return false;
   p.vx+=(1.1-p.vx)*step*.20;p.vz+=(.55-p.vz)*step*.20;
   p.vy+=((p.trail?.52:3.15)-p.vy)*step*.28;
   p.x+=(p.vx+Math.sin(p.age*1.6+p.tile)*.45)*step;
   p.z+=(p.vz+Math.cos(p.age*1.1+p.tile)*.48)*step;
   p.size+=p.grow*step/(1+p.age*.085);p.y=Math.max(p.size*.30,p.y+p.vy*step);
   p.angle+=p.spin*step;p.heat*=Math.exp(-step*1.5);return true;
  });
  // Correct transparent compositing from the current camera, all sprites in
  // one draw call. Projected depth rather than distance for broad clouds.
  const viewDirection=new THREE.Vector3();camera.getWorldDirection(viewDirection);
  for(const p of particles)p.depth=p.x*viewDirection.x+p.y*viewDirection.y+p.z*viewDirection.z;
  particles.sort((a,b)=>b.depth-a.depth);
  for(let i=0;i<particles.length;i++){
   const p=particles[i],alpha=Math.min(1,p.age*4)*(1-THREE.MathUtils.smoothstep(p.age,p.life*.58,p.life))*p.alpha;
   attrs.aCenter.setXYZ(i,p.x,p.y,p.z);attrs.aSize.setXY(i,p.size,p.size*p.ratio);attrs.aAngle.setX(i,p.angle);
   attrs.aTile.setX(i,p.tile);attrs.aAlpha.setX(i,alpha);attrs.aHeat.setX(i,p.heat);
  }
  geom.instanceCount=particles.length;for(const a of Object.values(attrs))a.needsUpdate=true;
  return state;
 }
 function dispose(){particles=[];geom.instanceCount=0;atlas.dispose();smokeMat.dispose();geom.dispose();flameMaterial.dispose();fire.traverse(o=>o.geometry?.dispose());smoke.removeFromParent();fire.removeFromParent();glow.removeFromParent();}
 return {update,dispose,get count(){return particles.length;},fire,smoke,glow};
}
