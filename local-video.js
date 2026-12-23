// Local MP4 only. No external requests or misleading replacement video.
export const APOLLO_LAUNCH_VIDEO='./assets/video3d.mp4';
export const DROP_VIDEO='./assets/video4b.mp4';
export function showLocalVideo({src,title,requireWatched=false,onWatched=()=>{},onClose=()=>{},transition=false,admin=false}){
 const dialog=document.createElement('dialog');dialog.style.cssText='width:min(960px,92vw);max-width:92vw;max-height:94vh;background:#101c23;color:#eaf3f8;border:1px solid #8395a0;border-radius:8px;padding:18px;font:16px/1.4 system-ui';
 const h=document.createElement('h2');h.textContent=title;h.style.margin='0 0 12px';const v=document.createElement('video');v.controls=true;v.playsInline=true;v.preload='metadata';v.style.cssText='width:100%;max-height:72vh;background:#000';v.src=src;
 const message=document.createElement('p');message.style.cssText='margin:8px 0;color:#ffd49a';const b=document.createElement('button');b.textContent=transition?(admin?'Überspringen (Admin)':'Weiter'):'Schliessen';b.style.cssText='padding:9px 18px;margin:10px 0 0 auto';b.hidden=transition&&!admin;
 dialog.append(h,v,message,b);document.body.append(dialog);let closed=false,watched=false;
 const close=(notify=true)=>{if(closed)return;closed=true;v.pause();v.removeAttribute('src');v.load();dialog.remove();if(notify)onClose(watched);};
 // Enforce completion of the local learning clip, not merely opening it.
 function coverage(){let played=0;for(let i=0;i<v.played.length;i++)played+=v.played.end(i)-v.played.start(i);return Number.isFinite(v.duration)&&v.duration>0&&played>=v.duration*.97;}
 v.addEventListener('ended',()=>{if(closed)return;
  if(requireWatched&&!coverage()){message.textContent='Bitte schaue das Video vollständig an.';return;}
  watched=true;onWatched();if(transition)close();else message.textContent='Video vollständig angesehen.';
 });
 v.addEventListener('error',()=>{if(closed)return;message.textContent='Video nicht verfügbar: '+src.replace('./','')+'. Bitte Datei und MP4-Format prüfen.';if(transition)b.hidden=false;});
 b.onclick=()=>close();dialog.addEventListener('cancel',e=>{e.preventDefault();if(!transition||!b.hidden)close();});
 try{dialog.showModal();}catch{close();return {dispose(){}};}
 v.play().catch(()=>{/* native Play is available if autoplay is blocked */});
 return {dialog,video:v,dispose(){close(false);}};
}
