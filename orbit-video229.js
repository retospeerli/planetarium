// Level 7 only: optional learning films opened directly from the GLB models.
// Both ISS parts are one uninterrupted viewing session in one fullscreen
// dialog. No separate menu, no extra interaction between the files.
const assets='./assets/';
export const ORBIT_VIDEOS=Object.freeze({
 ISS:Object.freeze([assets+'iss1.mp4',assets+'iss2.mp4']),
 Hubble:Object.freeze([assets+'hubble.mp4']),
 'James Webb':Object.freeze([assets+'webb.mp4']),
 Satellit:Object.freeze([assets+'astronaut.mp4']),
 'Sputnik 1':Object.freeze([assets+'sputnik.mp4'])
});
export function createOrbitVideoPlayer(engine){
 let current=null,disposed=false;
 function open(title,parts){
  if(disposed||current||!parts?.length||engine.dialogOpen)return false;
  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-label',title);
  dialog.style.cssText='position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;overflow:hidden;background:#000;color:#fff;z-index:10000';
  const stage=document.createElement('div');
  stage.style.cssText='position:relative;width:100%;height:100%;background:#000;overflow:hidden';
  const btn=document.createElement('button');btn.type='button';btn.textContent='✕';btn.setAttribute('aria-label','Video schliessen (Esc)');
  btn.style.cssText='position:absolute;z-index:5;top:16px;right:16px;width:54px;height:54px;border-radius:50%;border:1px solid #b9c6da;background:#192531de;color:white;font:28px system-ui;cursor:pointer';
  const message=document.createElement('p');message.setAttribute('role','status');
  message.style.cssText='position:absolute;z-index:4;left:50%;top:50%;transform:translate(-50%,-50%);max-width:85%;margin:0;padding:14px 22px;background:#14212eea;color:white;border-radius:8px;font:18px/1.45 system-ui;text-align:center;pointer-events:none;display:none';
  const retry=document.createElement('button');retry.textContent='Video starten';retry.type='button';
  retry.style.cssText='position:absolute;z-index:5;left:50%;top:calc(50% + 64px);transform:translateX(-50%);background:#eff6fb;color:#1a3042;border:0;border-radius:6px;padding:12px 25px;font:600 18px system-ui;cursor:pointer;display:none';
  const players=parts.map((src,i)=>{
   const el=document.createElement('video');
   el.preload='auto';el.playsInline=true;el.autoplay=false;el.loop=false;el.controls=i===0;
   el.setAttribute('playsinline','');el.setAttribute('aria-label',title);
   el.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:contain;background:black;opacity:'+(i===0?1:0)+';pointer-events:'+(i===0?'auto':'none');
   el.src=src;stage.append(el);return el;
  });
  stage.append(message,retry,btn);dialog.append(stage);
  let index=0,active=players[0],closed=false,enteredFullscreen=false,attempt=0,swapping=false;
  const session={close};
  function tell(s='',allowRetry=false){message.textContent=s;message.style.display=s?'block':'none';retry.style.display=allowRetry?'block':'none';}
  function visible(el){for(const p of players){p.controls=p===el;p.style.opacity=p===el?'1':'0';p.style.pointerEvents=p===el?'auto':'none';}}
  function close(resume=true){
   if(closed)return;closed=true;attempt++;
   document.removeEventListener('fullscreenchange',fullscreenChanged);
   if(document.fullscreenElement===stage){try{document.exitFullscreen?.().catch(()=>{});}catch{}}
   for(const el of players){el.pause();el.removeAttribute('src');el.load();}
   dialog.remove();if(current===session)current=null;
   engine.keys.clear();engine.dialogOpen=false;engine.syncHUD();
   // A manual click can restore pointer lock; automatic ending leaves the
   // existing 'click to activate mouse' hint (browser user-gesture policy).
   if(resume&&engine.state==='playing'&&globalThis.navigator?.userActivation?.isActive)engine.captureMouse();
  }
  function fullscreenChanged(){
   if(document.fullscreenElement===stage)enteredFullscreen=true;
   else if(enteredFullscreen)close(false);
  }
  function fail(el){if(closed||el!==active)return;tell('Video nicht verfügbar. Datei prüfen: '+parts[index].split('/').pop());}
  function start(el,{automatic=false}={}){
   if(closed)return;
   const id=++attempt;retry.style.display='none';
   const stopped=()=>closed||active!==el||id!==attempt;
   try{Promise.resolve(el.play()).then(()=>{
    if(stopped())return;
    if(!el.paused&&el.readyState>=2){visible(el);tell();swapping=false;}
   }).catch(err=>{
    if(stopped())return;
    // Some browsers only grant autoplay on the element used in the original
    // click. Reuse that already authorised element, still in the same dialog.
    if(automatic&&err?.name==='NotAllowedError'&&el!==players[0]){
     const first=players[0];el.pause();active=first;first.src=parts[index];first.load();
     visible(first);start(first);return;
    }
    if(err?.name==='NotAllowedError')tell('Der Browser hat den automatischen Start blockiert.',true);
    else if(err?.name!=='AbortError')fail(el);
   });}catch(err){if(!stopped())fail(el);}
  }
  for(const el of players){
   el.addEventListener('playing',()=>{if(!closed&&el===active){visible(el);tell();swapping=false;}});
   el.addEventListener('ended',()=>{
    if(closed||el!==active||swapping)return;
    if(index+1>=parts.length){close(false);return;}
    // Keep the old final frame displayed until a decoded frame of the next
    // preloaded file is playing. The user stays in the same fullscreen view.
    index++;active=players[index];swapping=true;start(active,{automatic:true});
   });
   el.addEventListener('error',()=>fail(el));
  }
  retry.onclick=()=>start(active);
  btn.onclick=()=>close(true);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close(false);});
  current=session;engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
  document.body.append(dialog);
  try{dialog.showModal();}catch{close(false);return false;}
  document.addEventListener('fullscreenchange',fullscreenChanged);
  // Start synchronously during the click, before requesting native
  // fullscreen (which may consume transient user activation).
  // Both files buffer at once; no player action at the boundary.
  for(const el of players)el.load();
  start(active);
  try{stage.requestFullscreen?.().catch(()=>{});}catch{}
  return true;
 }
 return {open,get active(){return !!current;},dispose(){disposed=true;current?.close(false);}};
}
