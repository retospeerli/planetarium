// Level 2 only. Render the supplied Apollo photograph with continuous,
// spherical illumination instead of painting an opaque black half-disk.
import {THREE} from './engine.js?v=5.25';
import {APOLLO_PHOTO,APOLLO_DISK} from './exhibit-controls174.js?v=1.80';
const TAU=2*Math.PI;
export const PHASE_NAMES=Object.freeze(['Neumond','Zunehmende Sichel','Erstes Viertel','Zunehmender Mond','Vollmond','Abnehmender Mond','Letztes Viertel','Abnehmende Sichel']);
export const PHASE_SECONDS=32, LUNATION_DAYS=29.53059;
export const PHASE_DISK_RADIUS=.425;
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function phaseLight(a){return {x:Math.sin(a),z:-Math.cos(a),fraction:(1-Math.cos(a))*.5};}
export function phaseIrradiance(nx,ny,nz,angle){
 const l=phaseLight(angle),mu=Math.max(0,nz),n=nx*l.x+nz*l.z;
 // Lunar regolith reflects more like a particulate surface than Lambertian
 // paint. The full-moon image already contains genuine albedo/relief detail.
 const edge=.012,positive=Math.max(n,0)+Math.pow(Math.max(0,edge-Math.abs(n)),2)/(4*edge);
 const ls=2*positive/Math.max(.03,mu+positive);
 const day=smooth(-edge,edge,n)*Math.min(1.22,.84*ls+.16*positive/Math.max(.13,mu))*(.60+.40*Math.pow(l.fraction,.60));
 const night=(.0014+.016*Math.pow(1-l.fraction,2))*(1-smooth(-.04,.12,n));
 return {day,night};
}
export const PHASE_VERTEX='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const PHASE_FRAGMENT=`
 varying vec2 vUv;
 uniform sampler2D photo;
 uniform vec2 imageSize,photoCenter;
 uniform float photoRadius,phase;
 void main(){
  vec2 q=(vUv-.5)/${PHASE_DISK_RADIUS.toFixed(3)};
  float r=length(q);
  if(r>1.004){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  float z=sqrt(max(0.,1.-dot(q,q)));
  vec3 N=vec3(q,z),L=vec3(sin(phase),0.,-cos(phase));
  vec2 uv=vec2((photoCenter.x+q.x*photoRadius)/imageSize.x,1.-(photoCenter.y-q.y*photoRadius)/imageSize.y);
  vec3 albedo=texture2D(photo,uv).rgb;
  float mu=max(0.,z),n=dot(N,L),fraction=(1.-cos(phase))*.5;
  // Soft solar penumbra, antialiased in screen space. No planar wipe.
  float edge=max(.012,1.15*fwidth(n));
  float p=max(n,0.)+pow(max(0.,edge-abs(n)),2.)/(4.*edge);
  float ls=2.*p/max(.03,mu+p);
  float day=smoothstep(-edge,edge,n)*min(1.22,.84*ls+.16*p/max(.13,mu))*(.60+.40*pow(fraction,.60));
  float night=(.0014+.016*pow(1.-fraction,2.))*(1.-smoothstep(-.04,.12,n));
  float limb=1.-smoothstep(.997,1.002,r);
  gl_FragColor=vec4(albedo*(day+night*vec3(.77,.89,1.09))*limb,1.);
  #include <colorspace_fragment>
 }
`;
let photoPromise=null;
export function loadApolloPhoto(){if(!photoPromise)photoPromise=new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>{photoPromise=null;reject(new Error('Apollo-11-Aufnahme fehlt: '+APOLLO_PHOTO));};im.src=APOLLO_PHOTO;});return photoPromise;}
const linear=Float32Array.from({length:256},(_,i)=>{const x=i/255;return x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4);});
const srgb=Uint8ClampedArray.from({length:4097},(_,i)=>{const x=i/4096;return 255*(x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055);});
const out=x=>srgb[Math.round(4096*clamp(x))];
// Software fallback (also used for the static learning board). Sample the
// real, unmodified photograph, precompute sphere normals just once.
export function preparePhaseCanvas(image,size=800){
 const c=document.createElement('canvas');c.width=c.height=size;
 const ctx=c.getContext('2d',{willReadFrequently:true}),r=size*PHASE_DISK_RADIUS,scale=r/APOLLO_DISK.r;
 ctx.drawImage(image,size/2-APOLLO_DISK.x*scale,size/2-APOLLO_DISK.y*scale,image.width*scale,image.height*scale);
 const source=ctx.getImageData(0,0,size,size).data,frame=ctx.createImageData(size,size),pixels=frame.data,xyz=new Float32Array(size*size*3),ids=[];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const a=(x+.5-size/2)/r,b=(size/2-y-.5)/r,k=y*size+x,rr=a*a+b*b;pixels[k*4+3]=255;
  if(rr>1)continue;
  xyz[k*3]=a;xyz[k*3+1]=b;xyz[k*3+2]=Math.sqrt(1-rr);ids.push(k);
 }
 return {canvas:c,draw(angle){
  const {x:lx,z:lz,fraction}=phaseLight(angle),phaseGain=.60+.40*Math.pow(fraction,.60),earthshine=.0014+.016*(1-fraction)**2;
  for(const k of ids){const j=k*3,i=k*4,mu=xyz[j+2],n=xyz[j]*lx+mu*lz,edge=.012;
   const positive=Math.max(n,0)+Math.max(0,edge-Math.abs(n))**2/(4*edge);
   const day=smooth(-edge,edge,n)*Math.min(1.22,.84*2*positive/Math.max(.03,mu+positive)+.16*positive/Math.max(.13,mu))*phaseGain;
   const night=earthshine*(1-smooth(-.04,.12,n));
   pixels[i]=out(linear[source[i]]*(day+night*.77));pixels[i+1]=out(linear[source[i+1]]*(day+night*.89));pixels[i+2]=out(linear[source[i+2]]*(day+night*1.09));
  }
  ctx.putImageData(frame,0,0);
 }};
}
export function createPhaseMaterial(photo){
 const tex=new THREE.Texture(photo);tex.colorSpace=THREE.SRGBColorSpace;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.anisotropy=4;tex.needsUpdate=true;
 return new THREE.ShaderMaterial({uniforms:{photo:{value:tex},imageSize:{value:new THREE.Vector2(photo.width,photo.height)},photoCenter:{value:new THREE.Vector2(APOLLO_DISK.x,APOLLO_DISK.y)},photoRadius:{value:APOLLO_DISK.r},phase:{value:0}},vertexShader:PHASE_VERTEX,fragmentShader:PHASE_FRAGMENT,depthTest:false,depthWrite:false,toneMapped:false});
}
function gpuViewer(image){
 let renderer;
 try{
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});renderer.setSize(1200,1200,false);renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene(),camera=new THREE.Camera(),mat=createPhaseMaterial(image),geo=new THREE.PlaneGeometry(2,2),mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;scene.add(mesh);
  return {canvas:renderer.domElement,draw(a){mat.uniforms.phase.value=a;renderer.render(scene,camera);},dispose(){mat.uniforms.photo.value.dispose();mat.dispose();geo.dispose();renderer.dispose();renderer.forceContextLoss();}};
 }catch(e){renderer?.dispose();renderer?.forceContextLoss();console.warn('Mondfernrohr: Canvas-Ersatzrenderer',e);return null;}
}
export function openPhaseViewer(engine,{onOpen=()=>{}}={}){
 if(engine.dialogOpen||engine.state!=='playing')return false;
 engine.dialogOpen=true;engine.releaseMouse();engine.keys.clear();engine.syncHUD();
 const dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Mondphasen im Fernrohr');
 dialog.style.cssText='width:min(94vw,860px);max-height:95vh;box-sizing:border-box;overflow:auto;background:#0c151e;color:#eef6fc;padding:20px 24px;border:1px solid #42596a;border-radius:18px;font:16px system-ui;box-shadow:0 22px 90px #000d;color-scheme:dark';
 const el=(tag,text,css)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(css)n.style.cssText=css;return n;};
 const header=el('div','','display:flex;align-items:center;justify-content:space-between;gap:18px');
 const heading=el('h2','Mondphasen','margin:0;font:650 24px system-ui');const closeButton=el('button','Schliessen · Esc','background:#253746;color:white;border:1px solid #536c7f;border-radius:8px;padding:9px 13px;font:550 14px system-ui;cursor:pointer');closeButton.onclick=()=>close();header.append(heading,closeButton);
 const field=el('div','','width:min(100%,63vh,640px);aspect-ratio:1;margin:14px auto;display:grid;place-items:center;background:#000;border-radius:50%;overflow:hidden;box-shadow:0 0 0 1px #4b5d69,0 0 0 8px #17222b,0 0 0 9px #293b48;position:relative');
 const status=el('span','Apollo-Aufnahme wird geladen …','position:absolute;color:#a9bfce;text-align:center;z-index:1');field.append(status);
 const footer=el('div','','display:grid;gap:8px;padding:10px 2px 0');
 const row=el('div','','display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap');const name=el('strong','Neumond','font-size:22px'),pct=el('span','0 % beleuchtet','font-variant-numeric:tabular-nums;color:#b3cedd');row.append(name,pct);
 const meter=el('div','','height:4px;background:#263a49;border-radius:3px;overflow:hidden');const bar=el('div','','width:0%;height:100%;background:#8bc3e8;border-radius:3px');meter.append(bar);
 const note=el('span','29,53 Tage · Zeitraffer in 32 Sekunden · Apollo-11-Aufnahme mit berechneter Beleuchtung','font-size:12px;color:#90a8b9');
 footer.append(row,meter,note);dialog.append(header,field,footer);document.body.append(dialog);
 let closed=false,render=null,raf=0,start=0,last=0;
 function close(resume=true){if(closed)return;closed=true;cancelAnimationFrame(raf);render?.dispose?.();window.removeEventListener('keydown',key,true);if(engine.researchClose===close)engine.researchClose=null;dialog.remove();engine.dialogOpen=false;engine.keys.clear();engine.syncHUD();if(resume&&engine.state==='playing')engine.captureMouse();}
 function key(e){if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return;}if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();}}
 engine.researchClose=close;window.addEventListener('keydown',key,true);dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 try{dialog.showModal();closeButton.focus();}catch{close(false);return false;}
 function draw(now){if(closed)return;if(render&&now-last>=32){last=now;const turn=((now-start)/1000/PHASE_SECONDS)%1,a=turn*TAU;render.draw(a);name.textContent=PHASE_NAMES[Math.floor((a+Math.PI/8)/(Math.PI/4))%8];pct.textContent=Math.round(100*phaseLight(a).fraction)+' % beleuchtet';bar.style.width=(turn*100).toFixed(2)+'%';}raf=requestAnimationFrame(draw);}
 loadApolloPhoto().then(im=>{if(closed)return;render=gpuViewer(im)||preparePhaseCanvas(im,720);render.canvas.style.cssText='width:100%;height:100%;display:block;object-fit:contain';field.append(render.canvas);status.remove();start=performance.now();render.draw(0);onOpen();raf=requestAnimationFrame(draw);}).catch(e=>{if(!closed)status.textContent=e.message;});
 return true;
}
// Pure, local, accurate phase thumbnails for the existing sorting table.
export async function refreshPhaseBoard(slot,active){
 const im=await loadApolloPhoto();if(!active())return;const {ctx:c,canvas}=slot,w=canvas.width,h=canvas.height;
 const tile=preparePhaseCanvas(im,224);
 c.fillStyle='#132330';c.fillRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#e6f1f6';c.font='650 62px system-ui';c.fillText('Mondphasen',w/2,h*.09);
 c.font='400 32px system-ui';c.fillStyle='#b7cbd6';c.fillText('Von der Erde aus gesehen',w/2,h*.16);
 for(let i=0;i<8;i++){tile.draw(i*TAU/8);const x=(i%4+.5)*w/4,y=(i<4?.38:.78)*h,s=h*.31;c.drawImage(tile.canvas,x-s/2,y-s/2,s,s);c.fillStyle='#e5eff5';c.font='550 30px system-ui';c.fillText(PHASE_NAMES[i],x,y+s*.56,w/4-16);}
 slot.texture.needsUpdate=true;
}
