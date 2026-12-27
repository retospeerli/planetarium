import {MODEL_CREDITS,MEDIA_CREDITS} from './credits177.js?v=1.79';
export const SOUNDTRACK_FILE='./assets/audio/soundtrackendcredits.mp3';
export const FUTURE_YEARS=4500000000,COUNTER_SECONDS=9;
const duration=COUNTER_SECONDS;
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
 const voices=new Set();let lastTick=-1,mode='none',overlay=null,number=null,scroll=null;
 function element(tag,txt,css){const e=d.createElement(tag);if(txt!=null)e.textContent=txt;if(css)e.style.cssText=css;return e;}
 function clear(){overlay?.remove();overlay=null;number=null;scroll=null;mode='none';}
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
  const e=shell();if(!e)return;e.style.pointerEvents='auto';e.style.background='linear-gradient(#02040aef,#02040af5)';e.style.justifyContent='flex-start';
  const close=element('button','Zum Startbildschirm','position:absolute;right:18px;top:18px;z-index:2;border:1px solid #70859b;background:#101924;color:#eef4ff;border-radius:7px;padding:10px 16px;cursor:pointer;font:600 14px system-ui');close.onclick=()=>d.getElementById('rewardHome')?.click();e.append(close);
  const windowEl=element('div',null,'width:min(890px,92vw);height:100%;overflow:auto;scrollbar-width:thin;overscroll-behavior:contain;');e.append(windowEl);scroll=windowEl;
  const content=element('div',null,'max-width:820px;margin:auto;padding:0 24px 35vh;');
  const dedication=element('section',null,'min-height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:center;box-sizing:border-box;');
  dedication.append(element('p','Dieses Spiel ist meinen Töchtern Maria, Carmen und Olivia gewidmet.','font-size:clamp(24px,4.7vw,58px);font-weight:400;line-height:1.35;margin:0 0 48px;max-width:790px;'),element('p','Spieldesign und Umsetzung','font-size:clamp(14px,1.8vw,20px);letter-spacing:.13em;color:#a2bbd5;margin:0 0 10px;'),element('p','Reto Speerli','font-size:clamp(26px,4vw,47px);font-weight:650;margin:0;'));content.append(dedication);
  function list(title,items){
   content.append(element('h2',title,'font-size:clamp(24px,3vw,40px);font-weight:550;margin:55px 0 36px;color:#e9f3ff;'));
   for(const item of items){const block=element('article',null,'margin:0 auto 30px;max-width:760px;line-height:1.45;');block.append(element('h3',item.title,'font-size:clamp(16px,2.1vw,25px);margin:0 0 6px;color:#e9f0fc;font-weight:650;'),element('p',item.by,'font-size:clamp(14px,1.6vw,19px);color:#c9d9e8;margin:0;'));
    if(item.license)block.append(element('p',item.license,'font-size:13px;color:#a4bdd0;margin:4px 0;overflow-wrap:anywhere'));
    for(const key of ['changes','modifications','distributor'])if(item[key])block.append(element('p',item[key],'font-size:13px;color:#a4bdd0;margin:4px 0;overflow-wrap:anywhere'));
    if(item.source){const a=element('a',item.source,'font-size:13px;color:#9ec9f7;overflow-wrap:anywhere;display:block;margin-top:5px;');a.href=item.source;a.target='_blank';a.rel='noopener noreferrer';block.append(a);}content.append(block);}
  }
  list('3D-Modelle und Quellen',MODEL_CREDITS);list('Bilder und Ton',MEDIA_CREDITS);content.append(element('p','Danke fürs Mitreisen.','font-size:36px;color:#e9f3ff;padding:60px 0;'));scroll.append(content);
 }
 function updateCredits(t,dt){if(scroll&&t>7)scroll.scrollTop=Math.min(scroll.scrollHeight-scroll.clientHeight,scroll.scrollTop+Math.max(0,dt)*36);}
 return {audio:music,startCounter,updateCounter,startCredits,updateCredits,clear,updateAudio(active){shouldPlay=active;if(!active||d?.hidden)music?.pause();else play();},dispose(){disposed=true;shouldPlay=false;music?.pause();if(music){music.removeAttribute('src');music.load();}for(const v of voices){try{v.stop();}catch{}}voices.clear();d?.removeEventListener?.('pointerdown',unlock);d?.removeEventListener?.('keydown',unlock);d?.removeEventListener?.('visibilitychange',visibility);clear();},get mode(){return mode;}};
}
