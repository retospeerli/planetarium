import {THREE,EYE,WALK_SPEED} from './engine.js?v=5.25';
export const LEM_INTERIOR='https://apollo15hub.org/lunarmodule';

function openInterior(engine){
 // Direct user click: a new tab opened with no opener access.
 let tab=null;try{tab=window.open('about:blank','_blank');if(tab){tab.opener=null;tab.location.replace(LEM_INTERIOR);return;}}catch{}
 // If the browser blocked the popup, give the user a real link.
 engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();const d=document.createElement('dialog');d.style.cssText='background:#162833;color:#eef6f8;padding:20px;border:1px solid #809aa9;border-radius:8px';
 const p=document.createElement('p');p.textContent='Öffne die Innenansicht der Mondlandefähre.';const a=document.createElement('a');a.href=LEM_INTERIOR;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Apollo 15 · Innenansicht öffnen';a.style.color='#a0d9ff';const b=document.createElement('button');b.textContent='Schliessen';b.style.display='block';b.style.marginTop='16px';
 const close=(resume=true)=>{d.remove();engine.dialogOpen=false;engine.syncHUD();if(resume&&engine.canMove)engine.captureMouse();};b.onclick=()=>close();d.addEventListener('cancel',e=>{e.preventDefault();close();});document.body.append(d);d.showModal();b.focus();return ()=>close(false);
}
// Use the actual ladder (mesh 119), porch (107) and hatch (104) of the supplied
// lunar module, verified against the GLB geometry and local fitted bounds.
export function createLemAccess(engine,world,{wearingSuit,canClimb,notice,contact}){
 let mode='ground',ladder=null,hatch=null,porch=null,basePoint=null,topPoint=null,from=null,to=null,t=0,lastStep=-1,duration=4.8,cleanupPopup=null,returnPoint=null;
 const standardMovement=engine.surfaceMovement,standardJump=engine.surfaceJump;
 const box=o=>new THREE.Box3().setFromObject(o);
 const hint=document.createElement('aside');hint.style.cssText='position:fixed;left:18px;bottom:22px;z-index:12;display:none;background:rgba(12,25,34,.90);color:#e8f2f4;border:1px solid #698594;border-radius:8px;padding:9px 12px;font:14px system-ui;pointer-events:none';document.body.append(hint);
 function start(up){
  if(up){
   if(mode!=='ground'||!wearingSuit()||!canClimb()){notice('Mondlandefähre','Die Leiter kann mit Raumanzug und freien Händen bestiegen werden.');return;}
   const p=engine.camera.position;if(p.z<basePoint.z-.3||Math.abs(p.x-basePoint.x)>.95){notice('Mondlandefähre','Gehe vor die Leiter.');return;}
   returnPoint=basePoint.clone();from=p.clone();to=topPoint.clone();mode='ascending';engine.yaw=0;engine.pitch=-.06;
  }else if(mode==='porch'){from=engine.camera.position.clone();to=returnPoint.clone();mode='descending';engine.yaw=0;engine.pitch=-.46;}else return;
  t=0;lastStep=-1;engine.keys.clear();engine.applyView();hint.style.display='block';hint.textContent=up?'Leiter hinauf':'Leiter hinunter';
 }
 function install(ex,gltf){
  ex.pivot.updateWorldMatrix(true,true);
  ex.pivot.getObjectByName('Unsichtbare Modell-Trefffläche')?.removeFromParent();
  // This compact GLB has only 134 meshes. Enable its actual surface raycasts
  // so the ladder/hatch are distinguishable from general vehicle interaction.
  gltf.scene.traverse(o=>{if(o.isMesh){o.raycast=THREE.Mesh.prototype.raycast;const i=gltf.parser.associations.get(o)?.nodes;if(i===119||o.name==='polySurfa1')ladder=o;if(i===104||o.name==='pCube27')hatch=o;if(i===107||o.name==='pCube3')porch=o;}});
  if(!ladder||!hatch||!porch){console.error('LEM: Leiter, Ausstiegsluke oder Plattform nicht gefunden.');return;}
  const lb=box(ladder),pb=box(porch),hc=box(hatch).getCenter(new THREE.Vector3());
  const x=(lb.min.x+lb.max.x)/2,z=lb.max.z+.50;
  basePoint=new THREE.Vector3(x,world.height(x,z)+EYE,z);
  topPoint=new THREE.Vector3(hc.x,pb.max.y+EYE-.015,pb.max.z-.17);
  // A dedicated mesh with the ladder's real geometry and the hatch surface.
  engine.register(ladder,{interactive:true,solid:false,allowAfterComplete:true,hoverHint:'Leiter besteigen',onClick(){start(mode!=='porch');}});
  engine.register(hatch,{interactive:true,solid:false,allowAfterComplete:true,hoverHint:'LEM · Ausstiegsluke',onClick(){
   if(mode!=='porch'){notice('Mondlandefähre','Steige zuerst die Leiter hinauf.');return;}
   cleanupPopup=openInterior(engine)||null;
  }});
 }
 engine.surfaceMovement=dt=>{
  if(mode==='ground'){standardMovement?.(dt);return;}
  if(mode==='porch'){
   if(engine.keys.has('KeyS')||engine.keys.has('ArrowDown')){start(false);return;}
   const s=Number(engine.keys.has('KeyD'))-Number(engine.keys.has('KeyA'));
   engine.camera.position.x=THREE.MathUtils.clamp(engine.camera.position.x+s*WALK_SPEED*.24*dt,topPoint.x-.18,topPoint.x+.18);engine.applyView();return;
  }
  t=Math.min(duration,t+dt);const f=t/duration,rungs=9,k=f*rungs,step=Math.floor(k);
  const blend=(step+THREE.MathUtils.smoothstep(k-step,.13,.87))/rungs;
  engine.camera.position.copy(from).lerp(to,Math.min(1,blend));
  const envelope=Math.sin(Math.PI*f);engine.camera.position.x+=.045*Math.sin(k*Math.PI)*envelope;engine.camera.position.y+=.043*Math.sin(k*2*Math.PI)*envelope;
  if(step!==lastStep&&f<1){lastStep=step;contact('step',true);}
  engine.applyView();
  if(t>=duration){const up=mode==='ascending';mode=up?'porch':'ground';engine.camera.position.copy(to);engine.pitch=up?-.68:-.18;engine.yaw=0;engine.keys.clear();engine.applyView();hint.textContent='Ausstiegsluke anklicken · S: Leiter hinunter';hint.style.display=up?'block':'none';}
 };
 engine.surfaceJump=()=>{if(mode==='ground')standardJump?.();};
 return {install,get mode(){return mode;},get ladder(){return ladder;},get hatch(){return hatch;},get top(){return topPoint;},get bottom(){return basePoint;},dispose(){hint.remove();cleanupPopup?.();engine.surfaceMovement=standardMovement;engine.surfaceJump=standardJump;}};
}
