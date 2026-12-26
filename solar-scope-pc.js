// Optional level-3 learning resource; no mission flags or external requests
// until the learner deliberately opens the PC.
export const SOLAR_SCOPE_URL='https://www.solarsystemscope.com/iframe';

export function createSolarScopePC(engine,source){
 let active=null,disposed=false;
 function open(){
  if(disposed||active||engine.dialogOpen||engine.held||engine.ride||engine.airborne||
    !['playing','escaping'].includes(engine.state)||!engine.withinReach(source))return false;
  engine.dialogOpen=true;
  engine.releaseMouse();
  engine.syncHUD();
  const d=document.createElement('dialog');
  d.setAttribute('aria-label','Solar System Scope');
  d.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;background:#080d15;color:#eaf6ff;overflow:hidden';
  const stage=document.createElement('div');
  stage.style.cssText='width:100%;height:100%;min-height:0;display:flex;flex-direction:column;background:#080d15;color:#eaf6ff';
  const bar=document.createElement('header');
  bar.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 12px;background:#14232e;border-bottom:1px solid #304a5b;flex:none';
  const title=document.createElement('strong');title.textContent='Solar System Scope';
  const actions=document.createElement('div');actions.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap';
  const fullscreen=document.createElement('button');fullscreen.type='button';fullscreen.textContent='Vollbild';
  const external=document.createElement('a');external.href=SOLAR_SCOPE_URL;external.target='_blank';external.rel='noopener noreferrer';external.textContent='In neuem Tab öffnen';external.style.cssText='color:#a7d5f0;font-size:.85rem;text-decoration:underline';
  const back=document.createElement('button');back.type='button';back.textContent='Zurück ins Labor';
  for(const b of [fullscreen,back])b.style.cssText='padding:7px 12px;font-size:.9rem;white-space:nowrap';
  const frame=document.createElement('iframe');frame.title='Interaktives Sonnensystem – Solar System Scope';
  frame.allow='fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.style.cssText='display:block;flex:1 1 0;min-width:0;min-height:0;width:100%;border:0;background:#080d15';
  function ownsFullscreen(){const el=document.fullscreenElement;return !!el&&(el===stage||stage.contains(el));}
  function syncFullscreen(){fullscreen.textContent=ownsFullscreen()?'Vollbild beenden':'Vollbild';}
  function enterFullscreen(){
   // The dialog itself always fills the browser. True fullscreen is an
   // additional enhancement and can be denied by browser policy.
   if(!stage.requestFullscreen||ownsFullscreen())return;
   try{Promise.resolve(stage.requestFullscreen()).catch(()=>{});}catch{}
  }
  function leaveFullscreen(){
   if(!ownsFullscreen())return;
   try{Promise.resolve(document.exitFullscreen()).catch(()=>{});}catch{}
  }
  function close(resume=true){
   if(active!==d)return;
   active=null;
   if(engine.researchClose===close)engine.researchClose=null;
   document.removeEventListener('fullscreenchange',syncFullscreen);
   leaveFullscreen();
   // Removing the iframe stops its render loop and releases its WebGL context.
   frame.remove();d.remove();
   engine.dialogOpen=false;engine.syncHUD();
   if(resume&&engine.canMove)engine.captureMouse();
  }
  fullscreen.onclick=()=>ownsFullscreen()?leaveFullscreen():enterFullscreen();
  back.onclick=()=>close();
  d.addEventListener('cancel',e=>{e.preventDefault();close();});
  actions.append(fullscreen,external,back);bar.append(title,actions);stage.append(bar,frame);d.append(stage);
  active=d;engine.researchClose=close;
  document.body.append(d);
  document.addEventListener('fullscreenchange',syncFullscreen);
  try{
   d.showModal();frame.src=SOLAR_SCOPE_URL;back.focus();
   enterFullscreen();
   return true;
  }catch(error){close(false);console.error('Solar System Scope konnte nicht geöffnet werden:',error);return false;}
 }
 return {open,get isOpen(){return !!active;},dispose(){
  disposed=true;
  if(active)engine.researchClose?.(false);
 }};
}
