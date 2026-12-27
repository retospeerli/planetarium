import {MODEL_CREDITS,MEDIA_CREDITS} from './credits177.js?v=1.86';
export const SOUNDTRACK_FILE='./assets/audio/soundtrackendcredits.mp3';
export const FUTURE_YEARS=4500000000,COUNTER_SECONDS=9;
const duration=COUNTER_SECONDS;
export const DEDICATION_SECONDS=7, CREDITS_START=9, CREDITS_SPEED=32;
export function creditsMotion(t,height,contentHeight){const dedication=t<DEDICATION_SECONDS?Math.min(1,t/1.1):Math.max(0,1-(t-DEDICATION_SECONDS)/(CREDITS_START-DEDICATION_SECONDS));const y=height-Math.max(0,t-CREDITS_START)*CREDITS_SPEED;return {dedication,y,finished:y<=-contentHeight-36};}
export function futureCount(t){
 const u=Math.max(0,Math.min(1,t/duration));return Math.round(FUTURE_YEARS*(u*u*(3-2*u)));
}
export function formatYears(n){return new Intl.NumberFormat('de-CH',{maximumFractionDigits:0}).format(n).replace(/'/g,'’');}
export function finalePresentation(engine){
 const d=typeof document==='undefined'?null:document;
 const music=typeof Audio==='function'?new Audio(SOUNDTRACK_FILE):null;
 let disposed=false,pending=false,missing=false,lastAttempt=-Infinity,shouldPlay=false;
 if(music){music.loop=true;music.preload='auto';music.volume=.65;music.addEventListener('error',()=>{missing=true;console.warn('Finale-Soundtrack fehlt oder nicht lesbar:',SOUNDTRACK_FILE);});}
 function play(force=false){
  if(!music||disposed||missing||pending||!shouldPlay||d?.hidden||!music.paused)return;
  const now=Date.now();if(!force&&now-lastAttempt<3000)return;lastAttempt=now;pending=true;
  try{Promise.resolve(music.play()).catch(()=>{}).finally(()=>{pending=false;if(disposed||!shouldPlay||d?.hidden)music.pause();});}catch{pending=false;}
 }
 function unlock(){play(true);}
 function visibility(){if(d?.hidden)music?.pause();else play(true);}
 d?.addEventListener?.('pointerdown',unlock);d?.addEventListener?.('keydown',unlock);d?.addEventListener?.('visibilitychange',visibility);
 const voices=new Set();let lastTick=-1,mode='none',overlay=null,number=null,scroll=null,dedicationScreen=null,creditsHome=null;
 function element(tag,txt,css){const e=d.createElement(tag);if(txt!=null)e.textContent=txt;if(css)e.style.cssText=css;return e;}
 function clear(){overlay?.remove();overlay=null;number=null;scroll=null;dedicationScreen=null;creditsHome=null;mode='none';}
 function shell(){if(!d?.body)return null;const e=element('section',null,'position:fixed;z-index:35;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,#101620 0%,#020409 65%,#000 100%);color:#eef4ff;text-align:center;font-family:system-ui,sans-serif;overflow:hidden;pointer-events:none');e.setAttribute('aria-label','Finale');d.body.append(e);overlay=e;return e;}
 function pulse(i){
  if(i===lastTick)return;lastTick=i;const c=engine.audio?.ctx;if(!c||c.state!=='running')return;
  try{const osc=c.createOscillator(),gain=c.createGain(),t=c.currentTime;osc.type='sine';osc.frequency.value=1050;gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.068,t+.007);gain.gain.exponentialRampToValueAtTime(.001,t+.052);osc.connect(gain).connect(c.destination);voices.add(osc);osc.onended=()=>{voices.delete(osc);osc.disconnect();gain.disconnect();};osc.start(t);osc.stop(t+.058);}catch{}
 }
 function startCounter(){
  clear();mode='counter';lastTick=-1;const e=shell();if(!e)return;
  e.append(element('div','ZEITSPRUNG','font-size:clamp(13px,1.6vw,22px);letter-spacing:.28em;color:#9cc9e8;margin-bottom:26px;'),element('div','In die Zukunft','font-size:clamp(23px,4vw,55px);font-weight:550;margin:0 0 30px;'));
  number=element('div','0','font:650 clamp(28px,7vw,106px) ui-monospace,monospace;font-variant-numeric:tabular-nums;letter-spacing:-.035em;color:#fff;text-shadow:0 0 30px #8bbdff55;');e.append(number,element('div','Jahre · fiktiver Zeitsprung','font-size:clamp(16px,2.3vw,28px);margin-top:14px;color:#9cb6ce;'));
 }
 function updateCounter(t){if(number)number.textContent=formatYears(futureCount(t));if(t<duration)pulse(Math.floor(t*12));}
 function startCredits(){
  clear();mode='credits';if(music&&!missing){try{music.currentTime=0;}catch{}play(true);}
  const e=shell();if(!e)return;
  e.style.pointerEvents='auto';e.style.background='#000';e.style.justifyContent='flex-start';e.style.color='#fff';e.style.fontFamily='Arial, Helvetica, sans-serif';
  dedicationScreen=element('div',null,'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0;');
  dedicationScreen.append(element('p','Dieses Spiel ist meinen Töchtern Maria, Carmen und Olivia gewidmet.','font-size:clamp(22px,3.5vw,44px);font-weight:400;line-height:1.5;padding:24px;max-width:860px;margin:0;'));e.append(dedicationScreen);
  // Film credits: single uninterrupted roll from below to above the frame.
  const content=element('div',null,'position:absolute;top:0;left:50%;width:min(850px,90vw);box-sizing:border-box;padding:40px 24px 80px;transform:translate(-50%,100vh);will-change:transform;text-align:center;');
  content.append(element('p','Spieldesign und Umsetzung','font-size:clamp(16px,1.8vw,23px);font-weight:400;margin:0 0 12px;'),element('p','Reto Speerli','font-size:clamp(26px,3vw,43px);font-weight:500;margin:0 0 100px;'));
  function list(title,items){
   content.append(element('h2',title,'font-size:clamp(22px,2.6vw,33px);font-weight:500;margin:65px 0 42px;'));
   for(const item of items){
    const block=element('div',null,'margin:0 0 32px;line-height:1.45;');
    block.append(element('p',item.title,'font-size:clamp(16px,1.9vw,24px);margin:0 0 4px;font-weight:500;'),element('p',item.by,'font-size:clamp(14px,1.6vw,19px);color:#ddd;margin:0;'));
    if(item.license)block.append(element('p',item.license,'font-size:13px;color:#ccc;margin:3px 0;overflow-wrap:anywhere;'));
    for(const key of ['changes','modifications','distributor'])if(item[key])block.append(element('p',item[key],'font-size:13px;color:#ccc;margin:3px 0;overflow-wrap:anywhere;'));
    if(item.source)block.append(element('p',item.source,'font-size:12px;color:#bbb;overflow-wrap:anywhere;margin:5px 0 0;'));
    content.append(block);
   }
  }
  list('3D-Modelle und Quellen',MODEL_CREDITS);list('Bilder und Ton',MEDIA_CREDITS);
  content.append(element('p','Danke fürs Mitreisen.','font-size:32px;font-weight:400;margin:100px 0 80px;'));
  e.append(content);scroll=content;
  // Navigation stays out of the picture until the entire roll has left it.
  creditsHome=element('button','Zum Startbildschirm','position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border:1px solid #666;background:#000;color:#fff;border-radius:5px;padding:13px 21px;cursor:pointer;font:400 16px Arial;display:none;');
  creditsHome.onclick=()=>d.getElementById('rewardHome')?.click();e.append(creditsHome);
  updateCredits(0,0);
 }
 function updateCredits(t,dt){
  if(!scroll||!overlay)return;
  const h=overlay.clientHeight||globalThis.innerHeight||720,ch=scroll.scrollHeight||scroll.offsetHeight||0,p=creditsMotion(t,h,ch);
  if(dedicationScreen)dedicationScreen.style.opacity=String(p.dedication);
  scroll.style.transform='translate(-50%,'+p.y+'px)';
  if(creditsHome)creditsHome.style.display=p.finished?'block':'none';
 }
 return {audio:music,startCounter,updateCounter,startCredits,updateCredits,clear,updateAudio(active){shouldPlay=active;if(!active||d?.hidden)music?.pause();else play();},dispose(){disposed=true;shouldPlay=false;music?.pause();if(music){music.removeAttribute('src');music.load();}for(const v of voices){try{v.stop();}catch{}}voices.clear();d?.removeEventListener?.('pointerdown',unlock);d?.removeEventListener?.('keydown',unlock);d?.removeEventListener?.('visibilitychange',visibility);clear();},get mode(){return mode;}};
}
