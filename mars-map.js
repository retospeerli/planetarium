import {MARS_HALF,ROOMS,DOMES,SOLAR_SITES,ROVER_LAYOUT,RADIO_SITE,LANDER,LAUNCH,SOJOURNER_RETURN,indoors} from './mars-layout.js?v=1.46';
const PI=Math.PI, S=720, C=S/2,scale=3.44;
export function cartography(engine,world,mission,base){
 const wrapper=document.createElement('div'),cv=document.createElement('canvas'),caption=document.createElement('div');
 cv.width=cv.height=S;cv.setAttribute('aria-label','Mars-Geländekarte mit Suchgebieten');
 wrapper.style.cssText='position:fixed;z-index:9;top:86px;left:15px;width:152px;pointer-events:none;display:none';
 cv.style.cssText='width:100%;height:auto;display:block;border:1px solid #9f9687;border-radius:7px;background:#263034';
 caption.style.cssText='text-align:center;color:#e9e8e1;background:#111c23d9;font:12px system-ui;padding:4px;border-radius:5px';
 caption.textContent='M · Karte vergrössern';wrapper.append(cv,caption);document.body.append(wrapper);
 const c=cv.getContext('2d'),terrain=document.createElement('canvas');terrain.width=terrain.height=S;const ctx=terrain.getContext('2d');
 const to=(x,z)=>[C+x*scale,C+z*scale];const N=132,step=S/N;
 // Real terrain height and contour bands, cached once. North = -z.
 ctx.fillStyle='#1c292e';ctx.fillRect(0,0,S,S);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i*step-C)/scale,z=(j*step-C)/scale;if(Math.hypot(x,z)>MARS_HALF)continue;const h=world.height(x,z),s=world.height(x+.6,z)-world.height(x,z-.6),contour=Math.floor(h*1.15)!==Math.floor(world.height(x+.9,z)*1.15);const k=Math.max(0,Math.min(1,(h+1)/12));let q=contour?-.14:Math.max(-.08,Math.min(.08,s*.16));ctx.fillStyle='rgb('+[105+58*k+q*110,80+54*k+q*110,58+46*k+q*110].map(Math.round).join(',')+')';ctx.fillRect(i*step,j*step,step+.5,step+.5);}
 ctx.strokeStyle='#d7c4a46b';ctx.lineWidth=1.5;for(let v=-80;v<=80;v+=20){const x=to(v,0)[0],y=to(0,v)[1];ctx.beginPath();ctx.moveTo(x,25);ctx.lineTo(x,S-25);ctx.moveTo(25,y);ctx.lineTo(S-25,y);ctx.stroke();}
 let large=false,tick=.2;
 function key(e){if(e.code!=='KeyM'||e.repeat||!['playing','escaping'].includes(engine.state)||engine.dialogOpen||engine.airborne)return;e.preventDefault();large=!large;tick=.2;layout();}
 window.addEventListener('keydown',key);
 function layout(){wrapper.style.top=large?'50%':'86px';wrapper.style.left=large?'50%':'15px';wrapper.style.transform=large?'translate(-50%,-50%)':'none';wrapper.style.width=large?'min(88vw,82vh)':'152px';wrapper.style.zIndex=large?'20':'9';caption.style.fontSize=large?'15px':'12px';caption.textContent=large?'M · Karte schliessen   |   Blau: Rover-Suchgebiet / Ablageort · Grün: gefunden/erledigt · Orange: Solar':'M · Karte vergrössern';}
 function dot(x,z,color,r=7,label=''){const [u,v]=to(x,z);c.fillStyle=color;c.beginPath();c.arc(u,v,r,0,PI*2);c.fill();if(label&&large){c.font='bold 15px system-ui';c.strokeStyle='#282721';c.lineWidth=4;c.strokeText(label,u+12,v-7);c.fillText(label,u+12,v-7);}}
 return {update(dt){
  const active=['playing','escaping'].includes(engine.state),p=engine.camera.position;
  wrapper.style.display=active&&(large||base.worn&&!indoors(p.x,p.z))?'block':'none';if(!active||(!large&&(!base.worn||indoors(p.x,p.z))))return;tick+=dt;if(tick<.13)return;tick=0;
  c.drawImage(terrain,0,0);c.fillStyle='#e1ece8';for(const r of ROOMS){const a=to(r.x0,r.z0),b=to(r.x1,r.z1);c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);}
  dot(0,20,'#e1ece8',7,'Basis');DOMES.forEach((d,i)=>dot(d.x,d.z,mission.irrigation[i]?'#72e6a0':'#83c9ab',d.r*scale,large&&i===1?'Treibhäuser':''));
  SOLAR_SITES.forEach((q,i)=>dot(q.x,q.z,mission.solar[i]?'#6fe7a0':'#f8bb67',9,large?'Solar '+(i+1):''));
  ROVER_LAYOUT.forEach((r,i)=>{if(r.name==='Sojourner'&&mission.sojourner!=='ground')return;if(mission.seen.has(r.name)){dot(r.name==='Sojourner'?(mission.roverPosition?.x??r.x):r.x,r.name==='Sojourner'?(mission.roverPosition?.z??r.z):r.z,'#72e6a0',8,r.name);return;}
   // Approximate search circle deliberately off centre, not GPS pinpoint.
   const x=r.x+5*Math.cos(i*2.4+.6),z=r.z+5*Math.sin(i*2.4+.6),[u,v]=to(x,z);c.fillStyle='#64bbef26';c.strokeStyle='#9bdcff';c.lineWidth=2.5;c.setLineDash([7,7]);c.beginPath();c.arc(u,v,11*scale,0,PI*2);c.fill();c.stroke();c.setLineDash([]);if(large){c.font='bold 17px system-ui';c.fillStyle='#def0ff';c.textAlign='center';c.fillText('?',u,v+5);c.textAlign='left';}
  });
  if(mission.repaired){const q=SOJOURNER_RETURN;dot(q.x,q.z,mission.sojourner==="returned"?"#72e6a0":"#42aaff",10,"Sojourner · Ablageort");}
  dot(RADIO_SITE.x,RADIO_SITE.z,mission.radioReady?'#72e6a0':'#dce2e5',11,'Funkstation');dot(LANDER.x,LANDER.z,'#ddd0ba',8,'Landemodul');dot(LAUNCH.x,LAUNCH.z,mission.complete?'#72e6a0':'#dfaaa0',10,'Startrampe');
  const [x,z]=to(p.x,p.z);c.save();c.translate(x,z);c.rotate(-engine.yaw);c.strokeStyle='#141a1c';c.lineWidth=3;c.fillStyle='#fff';c.beginPath();c.moveTo(0,-15);c.lineTo(10,11);c.lineTo(0,6);c.lineTo(-10,11);c.closePath();c.stroke();c.fill();c.restore();
  c.fillStyle='#f5eee1';c.font='bold 23px sans-serif';c.fillText('N',C-8,28);c.fillStyle='#f5eee1';c.font='16px system-ui';c.fillText('20 m',28,S-22);c.fillRect(28,S-44,20*scale,3);
 },dispose(){window.removeEventListener('keydown',key);wrapper.remove();}};
}
