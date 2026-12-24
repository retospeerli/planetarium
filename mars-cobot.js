import {THREE} from './engine.js?v=5.25';
import {V,PI,ease} from './mars-render.js?v=1.42';
import {COMMANDS,validateProgram,executionSteps,snapCandidate} from './mars-program.js?v=1.46';
// Original Mars console: free pointer dragging, stack splitting and magnetic
// connectors. No predetermined slots; position and order are independent.
export function openProgram(engine,initial,onRun,onSave=()=>{}){
 const program={stacks:(initial?.stacks||[]).map(s=>({x:s.x,y:s.y,ids:[...s.ids]}))};
 engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
 const overlay=document.createElement('div');overlay.style.cssText='position:fixed;inset:0;z-index:9999;background:#101d26e8;display:grid;place-items:center;font:15px system-ui;color:#172b36';
 const css=document.createElement('style');css.textContent=`
 .mp-shell{width:min(1180px,97vw);height:min(850px,95vh);display:flex;flex-direction:column;background:#edf2f4;border-radius:13px;overflow:hidden;box-shadow:0 18px 70px #0009}
 .mp-head,.mp-footer{display:flex;align-items:center;gap:12px;padding:14px 20px;background:#213e4b;color:#edf9fb}.mp-head h2,.mp-footer p{flex:1;margin:0;font-size:16px}.mp-head h2{font-size:20px}
 .mp-body{display:grid;grid-template-columns:320px 1fr;flex:1;min-height:0}.mp-palette{padding:16px;overflow:auto;background:#e2eaee;border-right:1px solid #b9cad0}
 .mp-work{position:relative;background:white;overflow:auto;touch-action:none}.mp-grid{position:relative;min-width:780px;min-height:730px;background-image:radial-gradient(#b8c9d24f 1px,transparent 1px);background-size:20px 20px}
 .mp-stack{position:absolute;width:max-content;min-width:160px;pointer-events:auto}.mp-stack.moving{z-index:30;filter:drop-shadow(0 6px 6px #0005);pointer-events:none}
 .mp-block{position:relative;display:block;box-sizing:border-box;width:max-content;max-width:none;white-space:nowrap;height:42px;padding:0 14px 0 16px;border:0;border-radius:5px 7px 7px 5px;color:#fff;font:600 13px system-ui;cursor:grab;touch-action:none;text-align:left;box-shadow:inset 0 -3px #0002}
 .mp-block:after{content:'';position:absolute;left:19px;bottom:-5px;width:26px;height:8px;background:inherit;border-radius:0 0 4px 4px;z-index:2}.mp-block.end:after{display:none}
 .mp-block.motion{background:#326a99}.mp-block.sensor{background:#217e76}.mp-block.control{background:#895b9c}.mp-block.branch{margin-left:22px;border-left:4px solid #56346b}.mp-palette .mp-block{margin:6px 0 11px;max-width:100%;font-size:12px}
 .mp-palette .mp-block:after{display:none}.mp-footer button,.mp-head button{border:0;background:#35758a;color:white;padding:10px 16px;border-radius:6px;font:600 14px system-ui;cursor:pointer}.mp-footer{background:#dce9ed;color:#1f3744}
 .mp-snap{position:absolute;height:5px;width:135px;background:#31ad92;border-radius:4px;pointer-events:none;z-index:50;box-shadow:0 0 7px #31ad92}.mp-help{margin:0 0 14px;color:#4a606b;font-size:13px}
 `;
 const shell=document.createElement('section');shell.className='mp-shell';shell.innerHTML='<header class="mp-head"><h2>Sojourner · Cobot-Programm</h2><button data-close>Schliessen</button></header><div class="mp-body"><aside class="mp-palette"><strong>Befehle</strong><p class="mp-help">Ziehe Blöcke frei auf die weisse Fläche. Nahe Verbinder rasten ein. Ziehe Blöcke zurück, um sie zu entfernen.</p><div data-palette></div></aside><main class="mp-work"><div class="mp-grid"></div></main></div><footer class="mp-footer"><p role="status">Ordne die Befehle. Prüfe beide Fälle.</p><button data-reset>Leeren</button><button data-run>▶ Testen und ausführen</button></footer>';
 overlay.append(css,shell);document.body.append(overlay);
 const grid=shell.querySelector('.mp-grid'),work=shell.querySelector('.mp-work'),palette=shell.querySelector('[data-palette]'),status=shell.querySelector('[role=status]');
 let closed=false,drag=null,marker=null;
 function close(resume=true){if(closed)return;closed=true;onSave(program);overlay.remove();window.removeEventListener('keydown',key,true);engine.dialogOpen=false;engine.syncHUD();if(resume)engine.captureMouse();}
 function key(e){if(e.key==='Escape'){e.stopImmediatePropagation();close();}}
 window.addEventListener('keydown',key,true);
 function point(e){const r=grid.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
 function block(id){const q=document.createElement('button');q.type='button';q.className='mp-block '+COMMANDS[id].kind+(id==='end'?' end':'');q.textContent=COMMANDS[id].label;return q;}
 function stackNode(s){const el=document.createElement('div');el.className='mp-stack';el.style.left=s.x+'px';el.style.top=s.y+'px';let branch=false;
  s.ids.forEach((id,i)=>{if(['otherwise','end'].includes(id))branch=false;const q=block(id);if(branch)q.classList.add('branch');if(['condition','otherwise'].includes(id))branch=true;q.onpointerdown=e=>begin(e,s,i);el.append(q);});return el;
 }
 function render(){palette.replaceChildren();grid.replaceChildren();const used=new Set(program.stacks.flatMap(s=>s.ids));for(const id of Object.keys(COMMANDS))if(!used.has(id)){const q=block(id);q.onpointerdown=e=>begin(e,null,0,id);palette.append(q);}for(const s of program.stacks)grid.append(stackNode(s));}
 function begin(e,s,i,id){if(e.button!==0||drag)return;e.preventDefault();const pt=point(e),r=e.currentTarget.getBoundingClientRect(),ox=e.clientX-r.left+(s?e.currentTarget.offsetLeft:0),oy=e.clientY-r.top;
  let moving;if(s){moving={x:s.x,y:s.y+i*42,ids:s.ids.splice(i)};if(!s.ids.length)program.stacks.splice(program.stacks.indexOf(s),1);}else moving={x:pt.x-ox,y:pt.y-oy,ids:[id]};
  program.stacks.push(moving);render();let el=grid.lastElementChild;el.classList.add('moving');drag={s:moving,el,ox,oy,pid:e.pointerId};overlay.setPointerCapture(e.pointerId);move(e);
 }
 function move(e){if(!drag)return;const pt=point(e);drag.s.x=pt.x-drag.ox;drag.s.y=pt.y-drag.oy;drag.el.style.left=drag.s.x+'px';drag.el.style.top=drag.s.y+'px';marker?.remove();marker=null;const target=snapCandidate(program.stacks,drag.s);if(target){marker=document.createElement('div');marker.className='mp-snap';marker.style.left=target.s.x+'px';marker.style.top=(target.s.y+target.i*42-2)+'px';grid.append(marker);}}
 function end(e){if(!drag)return;const s=drag.s,box=work.getBoundingClientRect(),inside=e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom;const snap=inside?snapCandidate(program.stacks,s):null;
  if(!inside||snap){program.stacks.splice(program.stacks.indexOf(s),1);if(snap){if(snap.above&&snap.s.y>=s.ids.length*42)snap.s.y-=s.ids.length*42;snap.s.ids.splice(snap.i,0,...s.ids);}}else{s.x=Math.max(0,s.x);s.y=Math.max(0,s.y);}
  if(overlay.hasPointerCapture(drag.pid))overlay.releasePointerCapture(drag.pid);drag=null;marker=null;render();
 }
 overlay.onpointermove=move;overlay.onpointerup=end;overlay.onpointercancel=end;
 shell.querySelector('[data-close]').onclick=()=>close();shell.querySelector('[data-reset]').onclick=()=>{program.stacks=[];render();status.textContent='Ordne die Befehle. Prüfe beide Fälle.';};
 shell.querySelector('[data-run]').onclick=()=>{if(!validateProgram(program)){status.textContent='Programm noch nicht ausführbar. Prüfe Verbindung, Reihenfolge und Verzweigung.';return;}onRun(program);close();};
 render();return ()=>close(false);
}
// Six independent rotary axes. The actual rover AABB determines all tool
// targets; a conservative swept-link clearance check protects its geometry.
export function buildCobot(k,bench,status){
 const {mat,M,group,cyl,ring,rod,slab}=k,root=group(bench,.64,.93,-.23);
 const blue=M(0x267a88,{metalness:.48,roughness:.30}),lamp=M(0x2bddd4,{emissive:0x2bddd4,emissiveIntensity:1.3});
 const L1=.57,L2=.52,tool=.17;
 cyl(root,.15,.065,mat.dark,0,.035,0);const yaw=group(root,0,.085,0);cyl(yaw,.105,.11,mat.steel,0,.055,0);ring(yaw,.108,.018,blue,0,.11,0,'y');
 const shoulder=group(yaw,0,.20,0);cyl(shoulder,.09,.19,blue,0,0,0,'x');rod(shoulder,V(),V(0,L1,0),.055,mat.white);
 const elbow=group(shoulder,0,L1,0);cyl(elbow,.075,.15,blue,0,0,0,'x');rod(elbow,V(),V(0,L2,0),.047,mat.white);
 const roll=group(elbow,0,L2,0);cyl(roll,.061,.10,blue,0,0,0);
 const wrist=group(roll);cyl(wrist,.057,.125,mat.steel,0,0,0,'x');
 const flange=group(wrist,0,.07,0);cyl(flange,.054,.055,blue,0,.018,0);
 slab(flange,.12,.063,.105,mat.dark,0,.064,0,.018);cyl(flange,.032,.024,lamp,0,.10,0);
 let job=null,index=0,time=0,from=null,box=null,point=null,lastPose=[0,0,0,0,PI,0];
 const S=V(0,.285,0);
 function pose(a){yaw.rotation.y=a[0];shoulder.rotation.x=a[1];elbow.rotation.x=a[2];roll.rotation.y=a[3];wrist.rotation.x=a[4];flange.rotation.y=a[5];lastPose=a;}
 function safeSegment(a,b,r){const expanded=box.clone().expandByScalar(r);for(let i=0;i<=32;i++)if(expanded.containsPoint(a.clone().lerp(b,i/32)))return false;return true;}
 function solutions(t){
  const w=t.clone().add(V(0,tool,0)),d=w.clone().sub(S),h=Math.hypot(d.x,d.z),D=d.length(),a=Math.atan2(d.x,d.z);
  if(D>L1+L2-.002||D<Math.abs(L1-L2)+.002)return [];
  const B=Math.acos(THREE.MathUtils.clamp((D*D-L1*L1-L2*L2)/(2*L1*L2),-1,1)),theta=Math.atan2(h,d.y);
  return [B,-B].map(b=>{const q=theta-Math.atan2(L2*Math.sin(b),L1+L2*Math.cos(b)),e=S.clone().add(V(Math.sin(a)*Math.sin(q)*L1,Math.cos(q)*L1,Math.cos(a)*Math.sin(q)*L1));return {a:[a,q,b,0,PI-q-b,0],e,w};}).filter(({e,w})=>safeSegment(S,e,.095)&&safeSegment(e,w,.085)&&safeSegment(w,t,.066));
 }
 function choose(t){return solutions(t).sort((u,v)=>Math.abs(u.a[1]-lastPose[1])+Math.abs(u.a[2]-lastPose[2])-Math.abs(v.a[1]-lastPose[1])-Math.abs(v.a[2]-lastPose[2]))[0];}
 function target(x,z,height){return V(x,height,z);}
 function start(program,rover,finish){
  const first=executionSteps(program,true),second=executionSteps(program,false);if(!first||!rover)return false;
  root.updateWorldMatrix(true,true);rover.updateWorldMatrix(true,true);
  box=new THREE.Box3().setFromObject(rover).applyMatrix4(root.matrixWorld.clone().invert());if(box.isEmpty())return false;
  const c=box.getCenter(V()),dim=box.getSize(V()),low=box.max.y+.095,high=low+.13;
  // The actual 0.65 m rover sits in a known tray; inspection locations are
  // defined relative to its measured top and footprint, not hard-coded poses.
  const scan=target(c.x+dim.x*.13,c.z,low),panel=target(c.x+dim.x*.18,c.z-dim.z*.19,low),motor=target(c.x+dim.x*.17,c.z+dim.z*.20,low);
  const above=t=>target(t.x,t.z,high),home=target(-.12,.08,Math.min(high,.93)),park=V(home.z,home.y,-home.x);
  const plan=[['init',park],['turn',home],['lower',above(scan)],['lower',scan],['scan',scan],['panel',above(scan)],['panel',above(panel)],['panel',panel],['panel',above(panel)],['motor',above(motor)],['motor',motor],['motor',above(motor)],['scan',above(scan)],['scan',scan],['confirm',above(scan)],['confirm',home]];
  if(plan.some(([,t])=>!solutions(t).length))return false;
  // Validate the full Cartesian paths before starting, including transitions.
  for(let i=1;i<plan.length;i++)for(let j=0;j<=30;j++)if(!solutions(plan[i-1][1].clone().lerp(plan[i][1],j/30)).length)return false;
  for(let i=0;i<=30;i++){const a=-PI/2*i/30,p=park.clone().applyAxisAngle(V(0,1,0),a);if(!solutions(p).length)return false;}
  job={plan,finish};index=0;time=0;point=park.clone();from=park.clone();pose(choose(park).a);return true;
 }
 pose(lastPose);
 return {root,start,update(dt){if(!job)return;const [id,tgt]=job.plan[index],duration=id==='scan'?1.9:id==='turn'?1.2:1.0;time+=dt;const t=ease(time/duration);point=id==='turn'?from.clone().applyAxisAngle(V(0,1,0),-PI/2*t):from.clone().lerp(tgt,t);const sol=choose(point);
 if(!sol){job=null;status.set('COBOT · SICHERHEITSSTOPP',['ABSTAND ZUM ROVER']);return;}
 const a=sol.a;if(id==='panel'||id==='motor')a[5]=.65*Math.sin(PI*t);
 pose(a);status.set('COBOT · '+COMMANDS[id].label.toUpperCase(),['FORTSCHRITT '+Math.round((index+t)/job.plan.length*100)+' %',id==='scan'?(index<11?'SCHADEN ERKANNT':'KEIN SCHADEN'):'SICHERER SENSORABSTAND']);
 if(time>=duration){from=tgt.clone();time=0;index++;if(index>=job.plan.length){const f=job.finish;job=null;f();}}}};
}
