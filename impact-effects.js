// Scaled tabletop impact visualization: a textured three-dimensional dust
// curtain, ballistic ejecta and weather; no solid expanding cartoon spheres.
import {THREE} from './engine.js?v=5.25';
import {makeDensityAtlas} from './procedural-pbr193.js';
import {WORLDS,FIELD_SIZE,random,smooth,clamp,shockRadius,shockArrival,WEATHER_END} from './impact-physics.js?v=1.70';
import {frontRadius,waveExtent,withinRoom} from './impact-wave203.js';
const TAU=2*Math.PI,H=FIELD_SIZE/2;
export function makeCloudField(root,camera,max=280){
 const atlas=makeDensityAtlas(193164);
 const quad=new THREE.PlaneGeometry(1,1),g=new THREE.InstancedBufferGeometry();g.index=quad.index.clone();g.setAttribute('position',quad.attributes.position.clone());g.setAttribute('uv',quad.attributes.uv.clone());quad.dispose();
 const attrs={};for(const [k,n] of Object.entries({aCenter:3,aSize:2,aRotate:1,aTile:1,aAlpha:1,aHeat:1,aTint:1})){
  const a=new THREE.InstancedBufferAttribute(new Float32Array(max*n),n).setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);attrs[k]=a;
 }
 g.instanceCount=0;
 const m=new THREE.ShaderMaterial({uniforms:{atlas:{value:atlas}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
  vertexShader:`attribute vec3 aCenter;attribute vec2 aSize;attribute float aRotate,aTile,aAlpha,aHeat,aTint;
   varying vec2 vUV;varying float vTile,vAlpha,vHeat,vTint;
   void main(){vUV=uv;vTile=aTile;vAlpha=aAlpha;vHeat=aHeat;vTint=aTint;vec4 p=modelViewMatrix*vec4(aCenter,1.);
   float c=cos(aRotate),s=sin(aRotate);p.xy+=mat2(c,s,-s,c)*((uv-.5)*aSize);gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform sampler2D atlas;varying vec2 vUV;varying float vTile,vAlpha,vHeat,vTint;
  void main(){vec2 cell=vec2(mod(vTile,4.),3.-floor(vTile/4.));vec4 c=texture2D(atlas,(cell+clamp(vUV,.008,.992))/4.);
  float a=c.a*vAlpha;if(a<.006)discard;
  vec3 dusty=c.rgb*vec3(.72,.55,.38)*1.45;vec3 rainCloud=c.rgb*vec3(.72,.79,.84);
  vec3 soot=c.rgb*vec3(.18,.15,.12);
  vec3 col=mix(mix(dusty,rainCloud,clamp(vTint,0.,1.)),soot,clamp(vTint-1.,0.,1.))+vHeat*vec3(2.5,.55,.09)*(.2+c.r);
  gl_FragColor=vec4(col,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
 const o=new THREE.Mesh(g,m);o.name='Texturierte Wolken · Staubfront, Auswurf und Wetter';o.frustumCulled=false;o.renderOrder=5;o.visible=false;o.raycast=()=>{};root.add(o);
 const eye=new THREE.Vector3();
 function set(particles){
  eye.copy(camera.position);root.worldToLocal(eye);particles.sort((a,b)=>((b.x-eye.x)**2+(b.y-eye.y)**2+(b.z-eye.z)**2)-((a.x-eye.x)**2+(a.y-eye.y)**2+(a.z-eye.z)**2));
  g.instanceCount=Math.min(max,particles.length);o.visible=g.instanceCount>0;
  for(let i=0;i<g.instanceCount;i++){const p=particles[i];attrs.aCenter.setXYZ(i,p.x,p.y,p.z);attrs.aSize.setXY(i,p.w,p.h);attrs.aRotate.setX(i,p.rot);attrs.aTile.setX(i,p.tile);attrs.aAlpha.setX(i,p.alpha);attrs.aHeat.setX(i,p.heat||0);attrs.aTint.setX(i,p.tint||0);}
  for(const a of Object.values(attrs))a.needsUpdate=true;
 }
 return {o,set,hide(){set([]);},dispose(){atlas.dispose();g.dispose();m.dispose();}};
}
export function makeEarthAtmosphere(field,camera,height,bounds={minX:-H,maxX:H,minZ:-H,maxZ:H}){
 const extent=waveExtent(bounds);
 const cloud=makeCloudField(field,camera,920),rnd=random(164049);
 const front=Array.from({length:190},(_,i)=>({a:(i+rnd()*.7)*TAU/190,offset:(rnd()-.5)*.14,tile:Math.floor(rnd()*16),rot:(rnd()-.5)*.8,s:.65+rnd()*.55}));
 const plume=Array.from({length:580},(_,i)=>({a:rnd()*TAU,r:rnd(),delay:rnd()*.78,tile:Math.floor(rnd()*16),rot:(rnd()-.5)*1.7,s:rnd(),fast:rnd()}));
 const mist=Array.from({length:72},(_,i)=>({x:(rnd()-.5)*9,z:(rnd()-.5)*9,s:.7+rnd()*1.3,tile:Math.floor(rnd()*16),rot:(rnd()-.5)*.6,offset:rnd()*TAU}));
 const MAX=1450,rainPos=new Float32Array(MAX*6),rainG=new THREE.BufferGeometry();
 rainG.setAttribute('position',new THREE.BufferAttribute(rainPos,3).setUsage(THREE.DynamicDrawUsage));
 const rainM=new THREE.LineBasicMaterial({color:0xb7c9d2,transparent:true,opacity:0,depthWrite:false});
 const rain=new THREE.LineSegments(rainG,rainM);rain.frustumCulled=false;rain.renderOrder=6;rain.visible=false;rain.raycast=()=>{};rain.name='Feine Regenfäden';field.add(rain);
 const rainItems=Array.from({length:MAX},()=>({x:(rnd()-.5)*9.4,z:(rnd()-.5)*9.4,offset:rnd(),speed:1.8+rnd()*2.7,scale:rnd()}));
 function impact(t){
  rain.visible=false;const list=[],r=frontRadius(t);
  // The same front continues over the lab floor, all the way to the walls.
  for(const q of front){
   const rr=r+q.offset,fade=(1-smooth(extent,extent+1.4,rr))*smooth(0,.035,t);
   const x=rr*Math.cos(q.a),z=rr*Math.sin(q.a);
   if(!withinRoom(x,z,bounds,.65)||fade<.01)continue;
   const s=(.34+Math.min(rr,16)*.12)*q.s,base=Math.abs(x)<=H&&Math.abs(z)<=H?height(x,z):-field.position.y;
   list.push({x,y:base+s*.28,z,w:s*1.6,h:s*.64,rot:q.rot,tile:q.tile,alpha:fade*.80,heat:(1-smooth(0,.36,t))*.6});
  }
  // Rapid excavation plume: luminous inner gas and thick, cool billows
  // that grow, separate, drift and settle rather than following rocks.
  for(const q of plume){
   const s=t-q.delay;if(s<0||s>20)continue;
   const rise=1-Math.exp(-s*.82), cap=smooth(.6,3.6,s);
   const spread=(.16+2.8*rise)*q.r*(q.fast>.24?.40+.60*cap:.22);
   const x=Math.cos(q.a)*spread+.13*s,z=Math.sin(q.a)*spread-.06*s;
   if(Math.abs(x)>H-.3||Math.abs(z)>H-.3)continue;
   const y=height(x,z)+.14+rise*(q.fast>.24?2.1+cap*(.9-q.r*.65):.3+q.s*2.15)*Math.exp(-s*.045);
   const size=(.23+.47*q.s)+Math.min(2.0,s*.11);
   const a=smooth(0,.13,s)*(1-smooth(3.5,19,s))*(.30+.36*q.s);
   list.push({x,y,z,w:size*1.35,h:size,rot:q.rot+s*.07,tile:q.tile,alpha:a,heat:(1-smooth(.04,3.8,s))*(.35+.8*q.fast),tint:q.fast>.72?1.75:0});
  }
  cloud.set(list);
 }
 function weather(t){
  const fade=smooth(.1,1.6,t)*(1-smooth(WEATHER_END-3,WEATHER_END-.2,t));
  const pulse=.56+.44*Math.sin(t*1.18+.8)**2,wet=fade*pulse,list=[];
  for(const q of mist){
   const x=((q.x+t*.36+H*3)%(H*2))-H,z=q.z;
   const low=q.s<1.2;
   const y=height(x,z)+(low?.08+.16*q.s:1.05+.24*Math.sin(q.offset+t*.24));
   list.push({x,y,z,w:q.s*1.55,h:low?q.s*.20:q.s*.52,rot:q.rot,tile:q.tile,alpha:wet*(low?.15:.55),tint:1});
  }
  cloud.set(list);rain.visible=wet>.02;rainM.opacity=.22*wet;
  for(let i=0;i<MAX;i++){
   const q=rainItems[i],y=1.6*(1-((q.offset+t*q.speed/1.6)%1)),x=((q.x+.22*t+H*3)%(H*2))-H,z=q.z,base=height(x,z),len=.022+.050*q.scale;
   rainPos.set([x,base+y,z,x+.018,base+y+len,z-.006],i*6);
  }
  rainG.attributes.position.needsUpdate=true;return wet;
 }
 return {impact,weather,hide(){cloud.hide();rain.visible=false;},dispose(){cloud.dispose();rainG.dispose();rainM.dispose();}};
}
// Dry bunchgrass and desert scrub: finely tapered stems and needles, not
// blocks or palms. Model vegetation is slightly exaggerated so the pressure
// front can be observed from the gallery (the true plants would be subpixel).
export function makeImpactVegetation(field,height){
 const g=new THREE.BufferGeometry(),pos=[],colors=[],ix=[],r=random(164642);
 for(let j=0;j<18;j++){
  const a=r()*TAU,y=.42+.58*r(),base=.18*r(),lean=.16+.33*r(),w=.008+.015*r(),vx=Math.cos(a),vz=Math.sin(a),cx=vx*base,cz=vz*base,n=pos.length/3;
  const cr=.34+.29*r(),cg=.34+.31*r(),cb=.14+.13*r();
  pos.push(cx-vz*w,0,cz+vx*w,cx+vz*w,0,cz-vx*w,cx+vx*lean*.55+vz*w*.6,y*.55,cz+vz*lean*.55-vx*w*.6,cx+vx*lean*.55-vz*w*.6,y*.55,cz+vz*lean*.55+vx*w*.6,cx+vx*lean,y,cz+vz*lean);
  for(let k=0;k<5;k++)colors.push(cr*(.65+k*.085),cg*(.65+k*.085),cb*(.65+k*.085));
  ix.push(n,n+1,n+2,n,n+2,n+3,n+3,n+2,n+4);
 }
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(ix);g.computeVertexNormals();
 const m=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.97});
 const count=1800,plants=new THREE.InstancedMesh(g,m,count),items=[],dummy=new THREE.Object3D();
 plants.name='Trockengras und niedriges Buschwerk · Druckwellenbewegung';plants.frustumCulled=false;plants.castShadow=false;plants.receiveShadow=true;plants.raycast=()=>{};field.add(plants);
 for(let i=0;i<count;i++){
  let x,z;do{x=(r()-.5)*9.4;z=(r()-.5)*9.4;}while(r()>.32+.60*Math.abs(Math.sin(x*4.9+z*2.1)*Math.cos(z*3.1-x*2.8)));
  const s=.012+.032*r()**2;items.push({x,z,s,a:r()*TAU,r:Math.hypot(x,z),regrow:r(),tint:.7+.5*r()});
  plants.setColorAt(i,new THREE.Color(items[i].tint,items[i].tint,items[i].tint));
 }
 let lastT=-99,lastAge=-1;
 function set(t,age=0){
  if(t>=2&&lastT>=2&&Math.abs(age-lastAge)<.013&&age!==1)return;
  lastT=t;lastAge=age;
  for(let i=0;i<count;i++){
   const p=items[i],elapsed=t-shockArrival(p.r),swept=t>=0&&elapsed>0;
   let s=p.s,x=p.x,z=p.z,y=height(x,z),tilt=0;
   if(swept){const q=clamp(elapsed/.54);tilt=-q*1.55;x+=p.x/Math.max(.05,p.r)*q*.85;z+=p.z/Math.max(.05,p.r)*q*.85;y=height(x,z)+Math.sin(q*Math.PI)*.17;s*=1-smooth(.42,1,q);}
   if(age>0){const regrow=smooth(.57,.99,age)*(p.r>2.3?.66:.15)*+(p.regrow>.67);s=p.s*regrow;x=p.x;z=p.z;y=height(x,z);tilt=0;}
   if(Math.abs(x)>H-.04||Math.abs(z)>H-.04)s=0;
   dummy.position.set(x,y+.001,z);dummy.rotation.set(0,Math.atan2(p.x,p.z)+Math.PI/2,tilt);dummy.scale.setScalar(s);dummy.updateMatrix();plants.setMatrixAt(i,dummy.matrix);
  }plants.instanceMatrix.needsUpdate=true;
 }
 set(-1);return {plants,set,dispose(){g.dispose();m.dispose();}};
}
// Sound effects via the existing game AudioContext. Only the Earth model
// carries audible pressure, wind and rain.
export function createImpactAudio(engine){
 let loop=null,gain=null,filter=null,ctx=null,buffer=null,active=[];
 function setup(){
  const c=engine.audio?.ctx;if(!c||c.state!=='running')return false;if(buffer)return true;
  ctx=c;const dur=6,n=Math.floor(c.sampleRate*dur);buffer=c.createBuffer(1,n,c.sampleRate);const a=buffer.getChannelData(0),r=random(164113);let low=0,slow=0;
  for(let i=0;i<n;i++){const w=r()*2-1;low=.94*low+.06*w;slow=.995*slow+.005*w;a[i]=.37*w+.8*low+1.9*slow;}
  return true;
 }
 function blast(){
  if(!setup())return;const c=ctx,t=c.currentTime;
  const src=c.createBufferSource(),lp=c.createBiquadFilter(),g=c.createGain();src.buffer=buffer;lp.type='lowpass';lp.frequency.setValueAtTime(1800,t);lp.frequency.exponentialRampToValueAtTime(96,t+3.6);
  g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.9,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+4.6);src.connect(lp);lp.connect(g);g.connect(c.destination);src.start(t);src.stop(t+4.8);active.push([src,lp,g]);src.onended=()=>{for(const v of [src,lp,g])v.disconnect();active=active.filter(q=>q[0]!==src);};
 }
 function weather(wet,playing=true){
  if(!playing||wet<.005){if(gain&&ctx)gain.gain.setTargetAtTime(0,ctx.currentTime,.08);return;}
  if(!setup())return;
  if(!loop){loop=ctx.createBufferSource();loop.buffer=buffer;loop.loop=true;gain=ctx.createGain();gain.gain.value=0;filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=550;filter.Q.value=.45;loop.connect(filter);filter.connect(gain);gain.connect(ctx.destination);loop.start();}
  gain.gain.setTargetAtTime(.17*wet,ctx.currentTime,.12);filter.frequency.setTargetAtTime(300+wet*780,ctx.currentTime,.3);
 }
 function stop(){if(loop){try{loop.stop();}catch{}[loop,filter,gain].forEach(v=>v.disconnect());loop=gain=filter=null;}}
 return {blast,weather,stop,dispose(){stop();for(const a of active){try{a[0].stop();}catch{}a.forEach(v=>v.disconnect());}active=[];}};
}
