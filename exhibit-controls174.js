// Shared small, legible interactive exhibit controls and optical viewing UI.
import {THREE,box} from './engine.js?v=5.25';
import {tableFrame} from './station-furniture226.js';
export const APOLLO_PHOTO='./assets/level1/apollo11-view-of-the-moon.webp';
export const APOLLO_DISK=Object.freeze({x:1014,y:960,r:765});
const clamp=THREE.MathUtils.clamp,TAU=Math.PI*2;
const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.46,metalness:.30,...extra});
function canvasTexture(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
export function exhibitLabel(parent,text,x=0,y=.809,z=.24,w=1.16,h=.19){
 const tex=canvasTexture(640,128,(c,W,H)=>{c.fillStyle='#e4e5de';c.fillRect(0,0,W,H);c.fillStyle='#20303b';c.font='600 54px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,H/2,W-28);});
 const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));o.rotation.x=-Math.PI/2;o.position.set(x,y,z);o.name=text;parent.add(o);return o;
}
export function exhibitTable(engine,x,z,yaw,w=2,d=1){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;const frame=tableFrame(w,d,.80,{topColor:0x88959a,frameColor:0x475760});g.add(frame);g.updateWorldMatrix(true,true);engine.addFurniture(g,new THREE.Box3().setFromObject(frame));return g;
}
export function quizButton(engine,parent,{x=0,y=1.08,z=.32,title,action,radius=.115,bluePulse=false,stem=true}){
 const g=new THREE.Group();g.name='Quiz · '+title;g.position.set(x,y,z);parent.add(g);
 const base=new THREE.Mesh(new THREE.CylinderGeometry(radius*.88,radius*.98,.028,48),M(0x253b45));base.rotation.x=Math.PI/2;g.add(base);
 if(stem&&y>.80+radius+.03){const stemH=y-.80-radius;g.add(box(.033,stemH,.04,M(0x536570),0,-radius-stemH/2,-.008));}
 const faceTex=canvasTexture(256,256,(c,W,H)=>{c.clearRect(0,0,W,H);c.fillStyle='#183842';c.beginPath();c.arc(128,128,119,0,TAU);c.fill();c.lineWidth=11;c.strokeStyle=bluePulse?'#79c6ff':'#8de8e6';c.stroke();c.fillStyle='white';c.font='bold 166px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('?',128,132);});
 const face=new THREE.Mesh(new THREE.CircleGeometry(radius,48),new THREE.MeshBasicMaterial({map:faceTex,transparent:true,toneMapped:false}));face.position.z=.018;face.material.userData.planetariumDisplay=true;g.add(face);
 const glow=new THREE.Mesh(new THREE.RingGeometry(radius*1.08,radius*1.22,48),new THREE.MeshBasicMaterial({color:bluePulse?0x62b5ff:0x90f7f2,transparent:true,opacity:.45,depthWrite:false,toneMapped:false}));glow.position.z=.021;glow.raycast=()=>{};glow.material.userData.planetariumDisplay=true;g.add(glow);
 let done=false;
 engine.register(g,{solid:false,interactive:true,hoverHint:'Quiz: '+title,onClick:()=>action(g,()=>{done=true;if(!bluePulse){glow.material.color.setHex(0x5af49a);face.material.color.setHex(0xc4ffdc);}})});
 return {root:g,update(t){const f=done&&!bluePulse?1:1+.11*(.5+.5*Math.sin(t*3.5));glow.scale.setScalar(f);glow.material.opacity=(done&&!bluePulse)?.75:.24+.58*(.5+.5*Math.sin(t*3.5));}};
}
const choices=options=>options.map((label,i)=>({id:String(i),label}));
export function singleQuiz(engine,source,mark,title,prompt,options,correct,explain,onCorrect=()=>{}){
 const list=choices(options);for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}engine.requestQuiz({title,source,items:[{type:'choice',prompt,options:list}],check:answers=>{const ok=answers?.[0]===String(correct);if(ok){mark();onCorrect();}return {ok,message:ok?'Richtig! '+explain:'Überlege noch einmal und betrachte das Exponat.'};}});
}
// Phase is measured from new Moon; first half brightens on the right.
// The illuminated boundary is the orthographic projection of a sphere's
// terminator: x / r = cos(phase) * sqrt(1-(y/r)^2) during waxing.
export function phaseTerminator(phase,y){const a=((phase%TAU)+TAU)%TAU;return (a<=Math.PI?1:-1)*Math.cos(a)*Math.sqrt(Math.max(0,1-y*y));}
export function phaseFraction(phase){return (1-Math.cos(phase))*.5;}
const PHASES=['Neumond','Zunehmende Sichel','Erstes Viertel','Zunehmender Mond','Vollmond','Abnehmender Mond','Letztes Viertel','Abnehmende Sichel'];
let photoPromise=null;
function getPhoto(){if(!photoPromise)photoPromise=new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>{photoPromise=null;reject(new Error('Apollo-11-Foto fehlt.'));};im.src=APOLLO_PHOTO;});return photoPromise;}
export function openMoonViewer(engine,{phases=false,onOpen=()=>{}}={}){
 if(engine.dialogOpen||engine.state!=='playing')return false;
 engine.dialogOpen=true;engine.releaseMouse();engine.keys.clear();engine.syncHUD();
 const dialog=document.createElement('dialog');dialog.setAttribute('aria-label',phases?'Mondphasen im Fernrohr':'Apollo 11 · Mondbeobachtung');
 dialog.style.cssText='width:min(96vw,980px);max-width:none;max-height:96vh;box-sizing:border-box;overflow:auto;background:#101a22;color:#edf4f5;padding:18px 24px 16px;border:1px solid #607480;border-radius:16px;font:15px system-ui;box-shadow:0 18px 90px #000d;color-scheme:dark';
 const top=document.createElement('div');top.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:16px';
 const heading=document.createElement('div');heading.style.cssText='display:grid;gap:3px';const h=document.createElement('strong');h.textContent=phases?'Mondphasen':'Apollo 11 · View of the Moon';h.style.fontSize='22px';const sub=document.createElement('span');sub.style.color='#9bb1bd';sub.textContent=phases?'Schematische Beleuchtung des Originalfotos im Zeitraffer':'Originalaufnahme · Fernrohr';heading.append(h,sub);
 const makeButton=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='background:#253640;color:#e4f2f6;border:1px solid #526b79;border-radius:7px;padding:8px 13px;font:600 14px system-ui;cursor:pointer';b.onclick=fn;return b;};
 const closeButton=makeButton('Schliessen · Esc',()=>close());top.append(heading,closeButton);dialog.append(top);
 const view=document.createElement('div');view.style.cssText='display:grid;place-items:center;background:#020406;border-radius:12px;margin:13px 0;position:relative;overflow:hidden';
 const canvas=document.createElement('canvas');canvas.style.cssText='width:min(100%,64vh,680px);aspect-ratio:1;display:block;border-radius:50%;box-shadow:0 0 0 1px #4c5b61,0 0 0 8px #111c23,0 0 0 10px #273640;touch-action:none';canvas.width=canvas.height=1360;view.append(canvas);
 const status=document.createElement('div');status.style.cssText='position:absolute;left:0;right:0;bottom:10px;text-align:center;font-size:13px;color:#c3d5dd;text-shadow:0 2px 3px #000';status.textContent='Apollo-Aufnahme wird geladen …';view.append(status);dialog.append(view);
 const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;color:#c8d7df';const zoomText=document.createElement('span'),info=document.createElement('span');
 let zoom=1,cx=APOLLO_DISK.x,cy=APOLLO_DISK.y,im=null,raf=0,last=0,start=0,closed=false,lastDraw=0,lastKey='';const held=new Set();
 const scope=()=>APOLLO_DISK.r*2.18/zoom;
 function bounds(){const half=scope()/2;cx=clamp(cx,half,Math.max(half,(im?.width??1913)-half));cy=clamp(cy,half,Math.max(half,(im?.height??1911)-half));}
 function changeZoom(f){zoom=clamp(zoom*f,1,5);bounds();}
 function pan(dx,dy){cx+=dx;cy+=dy;bounds();}
 if(!phases){
  const controls=document.createElement('div');controls.style.cssText='display:flex;gap:7px;align-items:center;flex-wrap:wrap';controls.append(makeButton('Q  +',()=>changeZoom(1.20)),makeButton('E  −',()=>changeZoom(1/1.20)),makeButton('↑',()=>pan(0,-scope()*.12)),makeButton('←',()=>pan(-scope()*.12,0)),makeButton('↓',()=>pan(0,scope()*.12)),makeButton('→',()=>pan(scope()*.12,0)),makeButton('Zentrieren',()=>{zoom=1;cx=APOLLO_DISK.x;cy=APOLLO_DISK.y;}));row.append(controls,zoomText);info.textContent='WASD · Ausschnitt verschieben  |  Mausrad · Zoom';dialog.append(row,info);
  view.addEventListener('wheel',e=>{e.preventDefault();changeZoom(Math.exp(-e.deltaY*.0016));},{passive:false});
 }else{row.append(zoomText,info);info.textContent='Ein vollständiger Phasenzyklus läuft automatisch.';dialog.append(row);}
 const ctx=canvas.getContext('2d'),keys=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
 function key(e){if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return;}if(keys.has(e.code)){e.preventDefault();e.stopImmediatePropagation();if(!phases)held.add(e.code);}}
 function keyup(e){if(keys.has(e.code)){held.delete(e.code);e.stopImmediatePropagation();}}
 function draw(now){
  if(closed)return;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
  if(!phases){const k=(...c)=>c.some(x=>held.has(x));if(k('KeyQ'))changeZoom(Math.exp(dt*.9));if(k('KeyE'))changeZoom(Math.exp(-dt*.9));const s=scope()*.42*dt;pan((Number(k('KeyD','ArrowRight'))-Number(k('KeyA','ArrowLeft')))*s,(Number(k('KeyS','ArrowDown'))-Number(k('KeyW','ArrowUp')))*s);}
  const drawKey=im?[zoom,cx,cy].join('|'):'loading';
  if((phases&&now-lastDraw<32)||(!phases&&drawKey===lastKey)){raf=requestAnimationFrame(draw);return;}
  lastDraw=now;lastKey=drawKey;
  const S=canvas.width;ctx.fillStyle='#000';ctx.fillRect(0,0,S,S);
  if(im){
   const side=scope(),scale=S/side;ctx.save();ctx.beginPath();ctx.arc(S/2,S/2,S*.498,0,TAU);ctx.clip();ctx.drawImage(im,(S/2-cx*scale),(S/2-cy*scale),im.width*scale,im.height*scale);
   if(phases){
    const a=((now-start)/1000/32*TAU)%TAU,px=S/2+(APOLLO_DISK.x-cx)*scale,py=S/2+(APOLLO_DISK.y-cy)*scale,r=APOLLO_DISK.r*scale,wax=a<=Math.PI;
    ctx.beginPath();
    for(let i=0;i<=180;i++){const yy=-1+2*i/180,xx=(wax?-1:1)*Math.sqrt(Math.max(0,1-yy*yy));const x=px+xx*r,y=py+yy*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
    for(let i=180;i>=0;i--){const yy=-1+2*i/180;ctx.lineTo(px+phaseTerminator(a,yy)*r,py+yy*r);}ctx.closePath();ctx.fillStyle='rgba(0,0,0,.985)';ctx.fill();
    zoomText.textContent=PHASES[Math.floor((a+Math.PI/8)/(Math.PI/4))%8]+' · '+Math.round(phaseFraction(a)*100)+' % beleuchtet';
   }else zoomText.textContent=zoom.toFixed(1).replace('.',',')+'×';
   ctx.restore();const bevel=ctx.createRadialGradient(S/2,S/2,S*.45,S/2,S/2,S*.5);bevel.addColorStop(0,'rgba(0,0,0,0)');bevel.addColorStop(1,'rgba(0,0,0,.85)');ctx.fillStyle=bevel;ctx.fillRect(0,0,S,S);
  }
  raf=requestAnimationFrame(draw);
 }
 function close(resume=true){if(closed)return;closed=true;cancelAnimationFrame(raf);window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',keyup,true);held.clear();if(engine.researchClose===close)engine.researchClose=null;dialog.remove();engine.dialogOpen=false;engine.keys.clear();engine.syncHUD();if(resume&&engine.state==='playing')engine.captureMouse();}
 engine.researchClose=close;window.addEventListener('keydown',key,true);window.addEventListener('keyup',keyup,true);dialog.addEventListener('cancel',e=>{e.preventDefault();close();});document.body.append(dialog);
 try{dialog.showModal();closeButton.focus();}catch{close(false);return false;}
 getPhoto().then(i=>{if(closed)return;im=i;start=performance.now();status.textContent='';lastKey='';onOpen();}).catch(error=>{if(!closed)status.textContent=error.message;});raf=requestAnimationFrame(draw);return true;
}
// Mechanical tabletop refractor: optical tube, dew shield, lens, focus knobs,
// eyepiece and alt-azimuth bearings. Smooth slewing before the eyepiece opens.
export function buildTelescope(engine,{x,z,yaw,phases=false,onOpen=()=>{},viewer=openMoonViewer}){
 const table=exhibitTable(engine,x,z,yaw,2.10,1.05);exhibitLabel(table,phases?'Fernrohr · Mondphasen':'Fernrohr · Apollo 11',0,.81,.40,1.42,.18);
 const root=new THREE.Group();root.position.set(0,.80,-.07);root.name='Optisches Fernrohr';table.add(root);
 const graphite=M(0x25303a),steel=M(0xa9b2b6,{roughness:.29,metalness:.70}),white=M(0xe3e7e5,{metalness:.22,roughness:.35}),rubber=M(0x14191e,{roughness:.8}),glass=new THREE.MeshPhysicalMaterial({color:0x7289a4,metalness:.46,roughness:.13,clearcoat:1});
 const cylinder=(parent,r1,r2,h,material,x=0,y=0,z=0,axis='y')=>{const a=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,48),material);a.position.set(x,y,z);if(axis==='z')a.rotation.x=Math.PI/2;else if(axis==='x')a.rotation.z=Math.PI/2;a.castShadow=true;a.receiveShadow=true;parent.add(a);return a;};
 cylinder(root,.27,.31,.055,graphite,0,.028,0);cylinder(root,.16,.19,.16,steel,0,.13,0);cylinder(root,.12,.12,.21,graphite,0,.30,0);
 const az=new THREE.Group();az.position.y=.38;root.add(az);
 for(const sign of [-1,1]){const p=box(.070,.31,.16,steel,sign*.19,.09,0);az.add(p);cylinder(az,.10,.10,.06,graphite,sign*.21,.23,0,'x');}
 const elev=new THREE.Group();elev.position.y=.23;az.add(elev);
 cylinder(elev,.132,.132,.81,white,0,0,.035,'z');for(const z of [-.25,.25])cylinder(elev,.150,.150,.044,graphite,0,0,z,'z');
 cylinder(elev,.162,.162,.27,graphite,0,0,-.45,'z');cylinder(elev,.134,.134,.018,glass,0,0,-.579,'z');cylinder(elev,.145,.145,.024,steel,0,0,-.588,'z');
 cylinder(elev,.079,.079,.19,steel,0,0,.50,'z');cylinder(elev,.066,.066,.14,rubber,0,0,.64,'z');cylinder(elev,.053,.053,.013,glass,0,0,.716,'z');
 for(const sign of [-1,1]){cylinder(elev,.046,.046,.07,rubber,sign*.105,-.025,.44,'x');}
 let t=0,pending=0,alive=true;
 engine.register(root,{solid:false,interactive:true,hoverHint:phases?'Mondphasen im Fernrohr beobachten':'Durch das Fernrohr schauen',onClick(){if(!pending)pending=.001;}});
 return {root,table,update(dt){if(!alive)return;t+=dt;const target=pending?-.28:-.18+.055*Math.sin(t*.48);elev.rotation.x=THREE.MathUtils.damp(elev.rotation.x,target,6,dt);az.rotation.y=THREE.MathUtils.damp(az.rotation.y,pending?.11:.14*Math.sin(t*.36),5,dt);
  if(pending){pending+=dt;if(pending>=.48){pending=0;if(engine.withinReach(root))viewer(engine,{phases,onOpen});}}
 },dispose(){alive=false;pending=0;}};
}
