import {LUNAR_CRATERS,BONUS_CHEST,SOLAR_SITES,LAUNCH} from './lunar-expedition.js?v=1.26';

export function createSampleMap(engine,science,progress,bag,{bonusCase,solar,flag}={}){
 const wrap=document.createElement('div'),c=document.createElement('canvas'),caption=document.createElement('div'),label=document.createElement('div');
 wrap.setAttribute('aria-label','Mondkarte und Probenstatus');
 wrap.style.cssText='position:fixed;z-index:9;top:86px;left:15px;width:152px;pointer-events:none;display:none';
 c.width=c.height=720;c.setAttribute('aria-label','Mondkarte mit Kratern, Gesteinsproben und Spielerposition');
 c.style.cssText='width:100%;height:auto;display:block;border:1px solid #9f9687;border-radius:7px;background:#263034';
 caption.style.cssText='text-align:center;color:#e9e8e1;background:#111c23d9;font:12px system-ui;padding:4px;border-radius:5px';
 label.style.cssText='color:#e9e8e1;background:#111c23d9;font:11px/1.35 system-ui;padding:4px 6px;border-radius:5px;white-space:pre-line';
 wrap.append(c,caption,label);document.body.append(wrap);
 const ctx=c.getContext('2d'),s=2.35,X=x=>150+x*s,Z=z=>150-z*s;
 // Render the original map into a larger high-DPI canvas. Coordinates and
 // orientation are unchanged: the map, markers and heading remain familiar.
 ctx.setTransform(720/300,0,0,720/300,0,0);
 let last='',large=false,active=false,swc=null;
 function layout(){
  wrap.style.top=large?'50%':'86px';
  wrap.style.left=large?'50%':'15px';
  wrap.style.transform=large?'translate(-50%,-50%)':'none';
  wrap.style.width=large?'min(88vw,82vh)':'152px';
  wrap.style.zIndex=large?'20':'9';
  caption.style.fontSize=large?'15px':'12px';
  caption.textContent=large?'M · Karte schliessen   |   Gelb: Gesteinsproben · Grün: erledigt · Violett: Bonus':'M · Karte vergrössern';
  label.style.fontSize=large?'13px':'11px';label.style.textAlign=large?'center':'left';
  label.style.whiteSpace=large?'normal':'pre-line';
 }
 function toggle(e){
  if(e.code!=='KeyM'||e.repeat||!active||!['playing','escaping'].includes(engine.state)||engine.dialogOpen||engine.labWork||engine.airborne)return;
  e.preventDefault();large=!large;last='';layout();update(active);
 }
 layout();window.addEventListener('keydown',toggle);
 function update(show){
  active=show;wrap.style.display=show?'block':'none';if(!show)return;
  const p=engine.camera.position,key=[large,p.x.toFixed(1),p.z.toFixed(1),engine.yaw.toFixed(2),...science.map(ex=>ex.state),...Array.from(bag,ex=>ex.meta.name),progress.reserved,progress.delivered,...[0,1,2].map(i=>progress.count(i)),solar?.repaired,...(solar?.units??[]).map(u=>u.phase),bonusCase?.complete,flag?.complete,swc?.phase].join();
  if(key===last)return;last=key;
  ctx.fillStyle='#111e2a';ctx.fillRect(0,0,300,300);ctx.strokeStyle='#314252';ctx.lineWidth=1;
  for(let i=-50;i<=50;i+=10){ctx.beginPath();ctx.moveTo(X(i),Z(-55));ctx.lineTo(X(i),Z(55));ctx.moveTo(X(-55),Z(i));ctx.lineTo(X(55),Z(i));ctx.stroke();}
  ctx.beginPath();ctx.arc(150,150,56*s,0,Math.PI*2);ctx.strokeStyle='#83919d';ctx.stroke();
  ctx.fillStyle='#718395';ctx.fillRect(X(-9.45),Z(34),18.9*s,14*s);ctx.fillRect(X(-1.31),Z(20),2.62*s,4*s);ctx.fillStyle='#fff';ctx.font='14px system-ui';ctx.textAlign='center';ctx.fillText('BASIS',X(0),Z(38));
  ctx.fillStyle='#b5c4cb';ctx.fillRect(X(-3),Z(3),6*s,6*s);ctx.font='12px system-ui';ctx.fillText('LM',X(0),Z(-5));
  for(let i=0;i<3;i++){ctx.fillStyle=progress.count(i)?'#8ee0ac':'#ffc36f';ctx.fillRect(X(-8.60+i*1.90)-2,Z(34.3)-3,5,5);}
  for(const q of LUNAR_CRATERS){ctx.beginPath();ctx.arc(X(q.x),Z(q.z),q.r*s,0,Math.PI*2);ctx.strokeStyle='#8795a3';ctx.lineWidth=1.6;ctx.stroke();}
  for(const [i,q] of SOLAR_SITES.entries()){ctx.fillStyle=solar?.units[i]?.phase==='done'?'#81d8a3':'#8abbff';ctx.fillRect(X(q.x)-5,Z(q.z)-5,10,10);}
  ctx.fillStyle='#e3b9ff';ctx.fillRect(X(BONUS_CHEST.x)-4,Z(BONUS_CHEST.z)-4,8,8);ctx.font='10px system-ui';ctx.fillText('Kiste',X(BONUS_CHEST.x)+14,Z(BONUS_CHEST.z)+12);
  if(flag){const fx=X(flag.site.x),fy=Z(flag.site.z);ctx.strokeStyle=flag.complete?'#81d8a3':'#ef5260';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(fx,fy+7);ctx.lineTo(fx,fy-8);ctx.stroke();ctx.fillStyle=flag.complete?'#81d8a3':'#e33142';ctx.fillRect(fx,fy-8,9,8);ctx.fillStyle='#fff';ctx.fillRect(fx+3.5,fy-7,2,6);ctx.fillRect(fx+1.5,fy-5,6,2);}
  if(swc?.site){const x=X(swc.site.x),y=Z(swc.site.z);ctx.fillStyle=swc.complete?'#81d8a3':'#ffd277';ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill();ctx.font='bold 9px system-ui';ctx.fillStyle='#e8eff4';ctx.fillText('SWC',x-12,y-10);}
  ctx.strokeStyle='#718395';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(X(0),Z(34));ctx.lineTo(X(0),Z(LAUNCH.centerZ));ctx.lineTo(X(LAUNCH.boardingEnd),Z(LAUNCH.centerZ));ctx.stroke();
  for(const [i,ex] of science.entries()){
   const m=ex.meta,x=X(m.x),y=Z(m.z),collected=ex.state!=='ground';
   if(m.preserveRelief){ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.strokeStyle='#88939d';ctx.stroke();}
   ctx.fillStyle=collected?'#81d8a3':m.bonus?'#e3b9ff':'#ffd277';ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fill();ctx.fillStyle='#101e28';ctx.font='bold 14px system-ui';ctx.fillText(collected?'✓':String.fromCharCode(65+i),x,y+4.5);
  }
  // Forward is (-sin(yaw),-cos(yaw)) on the world X/Z plane.
  ctx.save();ctx.translate(X(p.x),Z(p.z));ctx.rotate(Math.PI+engine.yaw);ctx.fillStyle='#76dbff';ctx.strokeStyle='#09141e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,8);ctx.lineTo(0,4);ctx.lineTo(-7,8);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  const collected=[...bag].filter(ex=>!ex.meta.bonus).length+progress.reserved;
  const lines=['Gesammelt: '+collected+'/3','Abgegeben: '+progress.delivered+'/3','Solarpanele: '+(solar?.repaired??0)+'/3','Bonus: '+(bonusCase?.complete?'verstaut':science.find(e=>e.meta.bonus)?.state==='bag'?'in Tasche':'D → LEM-Kiste')];
  if(swc)lines.push('Sonnenwind: '+(swc.complete?'erledigt ✓':'offen'));
  if(flag)lines.push('Flagge (Bonus): '+(flag.complete?'aufgestellt ✓':'beim LEM'));
  label.textContent=lines.join(large?'   ·   ':'\n');
 }
 return {update,setSolarWind(value){swc=value;last='';},dispose(){window.removeEventListener('keydown',toggle);wrap.remove();}};
}

