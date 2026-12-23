// Local MP4 only. No external requests or misleading replacement video.
export const APOLLO_LAUNCH_VIDEO='./assets/video3d.mp4';
export const DROP_VIDEO='./assets/video4b.mp4';
export function showLocalVideo({src,title,requireWatched=false,onWatched=()=>{},onClose=()=>{},transition=false,admin=false,fullscreen=false}){
 const dialog=document.createElement('dialog');dialog.style.cssText='width:min(960px,92vw);max-width:92vw;max-height:94vh;background:#101c23;color:#eaf3f8;border:1px solid #8395a0;border-radius:8px;padding:18px;font:16px/1.4 system-ui';
 const h=document.createElement('h2');h.textContent=title;h.style.margin='0 0 12px';const v=document.createElement('video');v.controls=true;v.playsInline=true;v.preload='metadata';v.style.cssText='width:100%;max-height:72vh;background:#000';v.src=src;
 const message=document.createElement('p');message.style.cssText='margin:8px 0;color:#ffd49a';const b=document.createElement('button');b.textContent=transition?(admin?'Überspringen (Admin)':'Weiter'):'Schliessen';b.style.cssText='padding:9px 18px;margin:10px 0 0 auto';b.hidden=transition&&!admin;
 let stage=null;
 if(fullscreen){
  dialog.setAttribute('aria-label',title);
  dialog.style.cssText='position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;overflow:hidden;background:#000;color:#fff';
  stage=document.createElement('div');stage.style.cssText='position:relative;width:100%;height:100%;background:#000';
  v.style.cssText='display:block;width:100%;height:100%;max-height:none;object-fit:contain;background:#000';
  v.setAttribute('aria-label',title);
  message.style.cssText='position:absolute;left:4%;right:4%;bottom:65px;color:#ffd49a;background:#14212ee8;padding:10px 14px;border-radius:6px;display:none';
  b.textContent='✕';b.setAttribute('aria-label','Video schliessen');b.style.cssText='position:absolute;right:14px;top:14px;background:#182631c9;color:white;border:1px solid #8996a1;border-radius:50%;width:42px;height:42px;padding:0;font:22px system-ui;cursor:pointer';
  stage.append(v,message,b);dialog.append(stage);
 }else dialog.append(h,v,message,b);
 document.body.append(dialog);let closed=false,watched=false;
 const close=(notify=true)=>{if(closed)return;closed=true;if(stage&&document.fullscreenElement===stage)document.exitFullscreen?.().catch(()=>{});v.pause();v.removeAttribute('src');v.load();dialog.remove();if(notify)onClose(watched);};
 // Enforce completion of the local learning clip, not merely opening it.
 function coverage(){let played=0;for(let i=0;i<v.played.length;i++)played+=v.played.end(i)-v.played.start(i);return Number.isFinite(v.duration)&&v.duration>0&&played>=v.duration*.97;}
 v.addEventListener('ended',()=>{if(closed)return;
  if(requireWatched&&!coverage()){if(fullscreen){close();return;}message.textContent='Bitte schaue das Video vollständig an.';return;}
  watched=true;onWatched();if(transition||fullscreen)close();else message.textContent='Video vollständig angesehen.';
 });
 v.addEventListener('error',()=>{if(closed)return;message.style.display='block';message.textContent='Video nicht verfügbar: '+src.replace('./','')+'. Bitte Datei und MP4-Format prüfen.';if(transition)b.hidden=false;});
 b.onclick=()=>close();dialog.addEventListener('cancel',e=>{e.preventDefault();if(!transition||!b.hidden)close();});
 try{dialog.showModal();}catch{close();return {dispose(){}};}
 if(fullscreen&&stage.requestFullscreen){try{stage.requestFullscreen().catch(()=>{/* viewport fullscreen remains available */});}catch{}}
 v.play().catch(()=>{/* native Play is available if autoplay is blocked */});
 return {dialog,video:v,dispose(){close(false);}};
}
