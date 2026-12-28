import {impactRateLabel} from './impact-motion205.js';
import {THREE,box} from './engine.js?v=5.25';
import {roundedSlab} from './lab-furniture.js?v=1.27';
import {makeProceduralPBR} from './procedural-pbr193.js';
export function createImpactConsole(engine,parent,{x,z,title,kind,actions}){
 const c=new THREE.Group();c.name=title+' · Labor-Terminal';c.position.set(x,0,z);c.rotation.y=Math.PI;parent.add(c);
 const maps=makeProceduralPBR('metal',{seed:1983,size:256,repeat:3});
 const alloy=new THREE.MeshStandardMaterial({color:0x303c44,metalness:.80,roughness:.43,normalMap:maps.normalMap,roughnessMap:maps.roughnessMap});
 const dark=new THREE.MeshStandardMaterial({color:0x101b23,roughness:.52,metalness:.53});
 const trim=new THREE.MeshStandardMaterial({color:0x708997,metalness:.76,roughness:.36});
 const led=new THREE.MeshStandardMaterial({color:0x51d9e8,emissive:0x27a7d0,emissiveIntensity:1.1});
 c.add(roundedSlab(1.48,.105,.60,dark,.05),box(.37,.67,.38,alloy,0,.38,-.11));
 const neck=box(1.98,.12,.46,alloy,0,.72,0);c.add(neck);
 const head=new THREE.Group();head.position.set(0,1.03,0);head.rotation.x=-.77;c.add(head);
 const W=2.74,H=1.02;
 head.add(box(W+.10,H+.10,.12,alloy,0,0,-.045),box(W+.028,H+.028,.035,trim,0,0,.022),box(W,H,.024,dark,0,0,.040));
 head.add(box(.54,.018,.018,led,-1.03,-H/2-.026,.026),box(.12,.018,.018,led,1.18,-H/2-.026,.026));
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=576;const ctx=canvas.getContext('2d');
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map,toneMapped:false}));screen.position.z=.054;head.add(screen);
 let state={phase:'ready',seconds:10,count:0,slow:false,roomDark:false},message='Versuch bereit',last='';
 const zones=[
  {x:40,y:195,w:150,h:100,text:'5 s',fn:()=>actions.delay(5),active:s=>s.seconds===5},
  {x:205,y:195,w:150,h:100,text:'10 s',fn:()=>actions.delay(10),active:s=>s.seconds===10},
  {x:370,y:195,w:150,h:100,text:'15 s',fn:()=>actions.delay(15),active:s=>s.seconds===15},
  {x:550,y:195,w:290,h:100,text:'Zeitlupe 0.15×',fn:()=>actions.slow(),active:s=>s.slow},
  {x:865,y:195,w:630,h:100,text:'Einschlag starten',fn:()=>actions.start(),active:s=>s.phase==='countdown',disabled:s=>['countdown','approach','impact','weather'].includes(s.phase)},
  {x:40,y:335,w:630,h:128,text:'Verwitterung starten',fn:()=>actions.weather(),disabled:s=>!['settled','aged'].includes(s.phase)},
  {x:690,y:335,w:455,h:128,text:'Versuch zurücksetzen',fn:()=>actions.reset()},
  {x:1165,y:335,w:330,h:128,text:'Raumlicht',fn:()=>actions.light?.(),active:s=>s.roomDark}
 ];
 function draw(force=false){
  const k=JSON.stringify(state)+message;if(!force&&k===last)return;last=k;
  const bg=ctx.createLinearGradient(0,0,0,576);bg.addColorStop(0,'#172e3d');bg.addColorStop(1,'#07141e');ctx.fillStyle=bg;ctx.fillRect(0,0,1536,576);
  ctx.strokeStyle='#3b6174';ctx.lineWidth=3;ctx.strokeRect(8,8,1520,560);
  ctx.fillStyle='#83c9dc';ctx.font='500 28px system-ui';ctx.fillText(kind==='earth'?'ERDE · IMPAKTLABOR':'MOND · IMPAKTLABOR',40,49);
  ctx.fillStyle='#f0f6fa';ctx.font='650 51px system-ui';ctx.fillText(title,40,111);
  ctx.font='500 29px system-ui';ctx.fillStyle='#a7c1cd';ctx.fillText(message,40,155,1070);
  ctx.textAlign='right';ctx.fillStyle=state.phase==='countdown'?'#ffc17a':'#83e0d7';ctx.font='600 68px monospace';ctx.fillText(state.phase==='countdown'?String(state.count).padStart(2,'0')+' s':impactRateLabel(state.slow),1494,108);ctx.textAlign='left';
  for(const b of zones){const disabled=b.disabled?.(state),active=b.active?.(state);ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,b.h,17);ctx.fillStyle=disabled?'#17232c':active?'#155467':b.text==='Einschlag starten'?'#1c4650':'#203643';ctx.fill();ctx.strokeStyle=disabled?'#40515c':active?'#57dfee':'#577688';ctx.lineWidth=active?5:2;ctx.stroke();ctx.fillStyle=disabled?'#84939d':active?'#e2fdff':'#e0eff5';ctx.font='600 35px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(b.text,b.x+b.w/2,b.y+b.h/2,b.w-24);ctx.textAlign='left';ctx.textBaseline='alphabetic';}
  ctx.fillStyle='#638897';ctx.font='500 25px system-ui';ctx.fillText('Vorlaufzeit wählen · Zeitlupe wirkt auf die Einschlagsimulation',40,523);map.needsUpdate=true;
 }
 for(const b of zones){const pick=new THREE.Mesh(new THREE.PlaneGeometry(b.w/1536*W,b.h/576*H),new THREE.MeshBasicMaterial({visible:false}));pick.position.set((b.x+b.w/2)/1536*W-W/2,H/2-(b.y+b.h/2)/576*H,.058);head.add(pick);engine.register(pick,{solid:false,interactive:true,interactionReach:4,hoverHint:b.text,onClick:()=>{if(!b.disabled?.(state))b.fn();}});}
 const hud=document.createElement('div');hud.setAttribute('role','status');Object.assign(hud.style,{position:'fixed',left:'50%',top:kind==='earth'?'82px':'157px',transform:'translateX(-50%)',padding:'10px 22px',background:'#0a1e2aee',border:'1px solid #8dc2d0',borderRadius:'9px',color:'#fff',font:'600 18px system-ui',textAlign:'center',zIndex:100,pointerEvents:'none',display:'none'});document.body.append(hud);
 c.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(c));
 const status={mesh:screen,refresh(lines){message=Array.isArray(lines)?String(lines[1]||lines[0]):String(lines);draw();}};
 draw(true);
 return {c,status,update(next){Object.assign(state,next);hud.style.display=state.phase==='countdown'?'block':'none';hud.textContent=state.phase==='countdown'?(kind==='earth'?'Erde':'Mond')+' · Start in '+state.count+' s':'';draw();},beep(final=false){engine.audio?.tone?.(final?1320:880,final?1320:880,final?.22:.10,.09,'sine');},dispose(){hud.remove();map.dispose();maps.dispose();}};
}
