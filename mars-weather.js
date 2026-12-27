import {THREE} from './engine.js?v=5.25';
import {STAGE} from './mars-mission.js?v=1.62';
import {indoors,DOMES} from './mars-layout.js?v=1.62';
import {random} from './surface-world.js?v=1.68';
import {createMarsHeightCache} from './mars-performance.js?v=1.67';
// The dust is atmospheric, not a screen-wide opaque wall. Fog, sunlight,
// ground-level blowing grains and three separate moving vortices respond to
// the same mission-state intensity. Audio is from the supplied generated clips.
export function createMarsWeather(engine,world,mission,base){
 const el=document.createElement('div');el.setAttribute('role','alert');el.style.cssText='position:fixed;z-index:21;left:50%;top:92px;transform:translateX(-50%);width:max-content;max-width:90vw;text-align:center;pointer-events:none;color:#fff3dc;background:#3e211bee;border:1px solid #f8a848;border-radius:7px;box-shadow:0 0 18px #cf7b372e;padding:10px 17px;font:700 15px/1.4 system-ui;display:none';document.body.append(el);
 const alarm=new Audio('./assets/audio/mars-stormalarm.mp3'),wind=new Audio('./assets/audio/mars-stormwind.mp3');alarm.preload=wind.preload='auto';wind.loop=true;
 let last='',playing=false,disposed=false,alarmPending=false;const play=a=>a.play().catch(()=>{});
 const trySound=()=>{if(disposed)return;if(alarmPending&&alarm.paused){alarmPending=false;play(alarm);}if(playing&&wind.paused)play(wind);};
 window.addEventListener('pointerdown',trySound);
 const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d'),grad=c.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'rgba(255,239,213,.80)');grad.addColorStop(.25,'rgba(255,239,213,.5)');grad.addColorStop(1,'rgba(255,239,213,0)');c.fillStyle=grad;c.fillRect(0,0,64,64);const tex=new THREE.CanvasTexture(cv);
 const count=2400,positions=new Float32Array(count*3),rng=random(5143),seed=Array.from({length:count},()=>[rng(),rng(),rng()]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(positions,3));
 const material=new THREE.PointsMaterial({map:tex,color:0xc49972,size:.36,transparent:true,opacity:0,depthWrite:false,fog:true});const particles=new THREE.Points(g,material);particles.raycast=()=>{};particles.frustumCulled=false;particles.visible=false;world.root.add(particles);
 const fog=engine.scene.fog,originalColor=fog.color.clone(),originalDensity=fog.density,sun=world.sun,solar=sun.intensity;
 const sky=world.root.getObjectByName('Planetarischer Himmel');
 // Augment this Mars instance's shader only; level 4 remains unchanged.
 if(sky?.material?.uniforms){sky.material.uniforms.uStorm={value:0};sky.material.fragmentShader=sky.material.fragmentShader.replace('uniform int uMoon;','uniform int uMoon;uniform float uStorm;').replace('gl_FragColor=vec4(c,1.);','c=mix(c,vec3(.47,.36,.25),uStorm*.90);gl_FragColor=vec4(c,1.);');sky.material.needsUpdate=true;}
 const dustHeight=createMarsHeightCache(world.height);
 let t=0;const dustColor=new THREE.Color(0xc0a582);
 function update(dt){
  if(disposed)return;const active=engine.state==='playing'||engine.state==='escaping';if(!active){el.style.display='none';wind.pause();alarm.pause();return;}
  const p=engine.camera.position,phase=mission.phase,outside=!indoors(p.x,p.z),inStorm=[STAGE.WARNING,STAGE.STORM,STAGE.CLEAR].includes(phase),s=mission.stormStrength;
  if(phase!==last){
   if(phase===STAGE.WARNING){alarm.currentTime=0;alarmPending=true;alarm.volume=.85;alarm.play().then(()=>{alarmPending=false;}).catch(()=>{});}
   if(phase===STAGE.STORM){playing=true;wind.volume=.3;play(wind);}
   if(phase===STAGE.RETURN){playing=false;wind.pause();alarm.pause();alarmPending=false;}
   last=phase;
  }
  const warning=phase===STAGE.WARNING,storm=phase===STAGE.STORM,clear=phase===STAGE.CLEAR;
  el.style.display=(warning||storm||clear)&&((base.worn&&outside)||base.inCabin()||base.worn)?'block':'none';
  el.style.borderColor=warning||storm?'#ffad50':'#a9dfb6';el.style.background=warning||storm?'#4c2119ed':'#1c3932e8';
  el.textContent=warning?'ACHTUNG · SANDSTURM IM ANMARSCH! Zur Basis zurück.':storm?(base.inCabin()?'SANDSTURM · Schutzraum erreicht. Warte auf Entwarnung.':'SANDSTURM · Sicht eingeschränkt! Zur Basis zurück.'):'ENTWARNUNG · Der Staubsturm klingt ab.';
  fog.density=THREE.MathUtils.lerp(originalDensity, .125,s);fog.color.copy(originalColor).lerp(dustColor,s*.88);sun.intensity=solar*(1-.85*s);
  if(sky?.material?.uniforms?.uStorm)sky.material.uniforms.uStorm.value=s;
  if(playing)wind.volume=THREE.MathUtils.clamp((outside?.85:.19)*s,0,1);
  particles.visible=inStorm&&s>.02;material.opacity=.47*s;material.size=.075+.26*s;t+=dt;
  if(!particles.visible)return;
  for(let i=0;i<count;i++){
   const [a,b,r]=seed[i];let x,z,y;
   if(i<count*.69){x=p.x+((a*42+t*(7+4*r))%42)-21;z=p.z+((b*42+t*(2+r))%42)-21;y=dustHeight(x,z)+.07+r*r*3.4;}
   else{const n=i%3,centers=[[11,-11],[28,8],[-30,-9]],cx=centers[n][0]+8*Math.sin(t*.11+n),cz=centers[n][1]+6*Math.cos(t*.14+n);const h=r*8,rad=.42+h*.27,a1=a*6.283+t*(4.4-h*.23);x=cx+Math.cos(a1)*rad;z=cz+Math.sin(a1)*rad;y=dustHeight(x,z)+h;}
   if(indoors(x,z)||DOMES.some(d=>Math.hypot(x-d.x,z-d.z)<d.r))y=-70;
   positions[i*3]=x;positions[i*3+1]=y;positions[i*3+2]=z;
  }
  g.attributes.position.needsUpdate=true;
 }
 return {update,dispose(){disposed=true;window.removeEventListener('pointerdown',trySound);alarm.pause();wind.pause();alarm.src=wind.src='';el.remove();particles.removeFromParent();g.dispose();material.dispose();tex.dispose();}};
}
