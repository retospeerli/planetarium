import {THREE} from './engine.js?v=5.25';
import {V,PI,ease} from './mars-render.js?v=1.42';
import {COMMANDS,validateProgram,executionSteps} from './mars-program.js?v=1.45';
// Own Mars console design: coloured interlocking blocks, nested branch and
// drag-and-drop ordering, not a replica of a proprietary editor.
export function openProgram(engine,initial,onRun,onSave=()=>{}){
 const program=Object.fromEntries(['main','yes','no'].map(k=>[k,[...(initial[k]||[])]]));
 engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
 const overlay=document.createElement('div');overlay.style.cssText='position:fixed;inset:0;z-index:9999;background:#111b25dc;display:grid;place-items:center;font:15px system-ui;color:#182832';
 const css=document.createElement('style');css.textContent=`
 .mp-shell{width:min(1060px,96vw);height:min(800px,94vh);display:flex;flex-direction:column;background:#f5f7f9;border-radius:14px;overflow:hidden;box-shadow:0 15px 80px #0008}
 .mp-head{padding:16px 22px;background:#1b343f;color:#eaf8f9;display:flex;align-items:center;gap:16px}.mp-head h2{margin:0;font-size:20px;flex:1}
 .mp-body{display:grid;grid-template-columns:minmax(200px,30%) 1fr;flex:1;min-height:0;overflow:auto}.mp-palette{padding:18px;background:#e9eff2;border-right:1px solid #cdd9df}.mp-work{padding:22px;background:white;overflow:auto}
 .mp-block{position:relative;box-sizing:border-box;display:block;text-align:left;width:max-content;max-width:100%;padding:11px 16px;border:0;border-radius:7px;font:600 14px/1.3 system-ui;color:white;cursor:grab;margin:6px 0;box-shadow:inset 0 -3px #0002;touch-action:none}.mp-block:after{content:'';position:absolute;bottom:-6px;left:18px;width:24px;height:8px;border-radius:0 0 5px 5px;background:inherit}.mp-block.motion{background:#3977aa}.mp-block.sensor{background:#257e79}.mp-block.control{background:#a56a28}.mp-block.selected{outline:3px solid #1c2935;outline-offset:3px}
 .mp-slot{min-height:35px;border:1px dashed #bdcad1;border-radius:7px;margin:5px 0;background:#f6f9fb;display:grid;place-items:center;color:#647884;font-size:12px;cursor:pointer}.mp-work .mp-slot{height:9px;min-height:9px;margin:0 0 0 12px;border-color:transparent;color:transparent;max-width:320px}.mp-work .mp-slot:last-child{min-height:30px;border-color:#bdcad1;color:#647884;margin-top:6px}.mp-work .mp-slot:hover,.mp-work .mp-slot.over{height:30px;color:#456878;border-color:#218596}.mp-work .mp-block{margin:0 0 -10px 0;padding-bottom:17px;clip-path:polygon(0 0,17px 0,23px 5px,39px 5px,45px 0,100% 0,100% calc(100% - 6px),45px calc(100% - 6px),39px 100%,23px 100%,17px calc(100% - 6px),0 calc(100% - 6px))}.mp-work .mp-block:after{display:none}.mp-condition>.mp-block{margin-bottom:0}.mp-slot:hover,.mp-slot.over{background:#d0eff5;border-color:#218596}
 .mp-condition{background:#f6e7d2;border-left:9px solid #a56a28;padding:8px 13px 13px;border-radius:8px;margin-top:6px}.mp-condition h4{margin:12px 0 4px;color:#6b4823}
 .mp-footer{display:flex;gap:12px;align-items:center;padding:12px 20px;background:#e6eef1}.mp-footer p{flex:1;margin:0}.mp-shell button:not(.mp-block){border:0;border-radius:6px;padding:10px 15px;cursor:pointer;font:600 14px system-ui;background:#2d6478;color:white}.mp-head button{background:#47646d!important}
 `;
 const shell=document.createElement('section');shell.className='mp-shell';shell.innerHTML='<header class="mp-head"><h2>Sojourner · Cobot-Programm</h2><button type="button" data-close>Schliessen</button></header><div class="mp-body"><aside class="mp-palette"><strong>Befehle</strong><p>Ziehe die Blöcke auf die Arbeitsfläche.</p><div data-palette></div></aside><main class="mp-work"><strong>Programm</strong><div data-main></div></main></div><footer class="mp-footer"><p role="status">Ordne die Befehle. Prüfe beide Fälle.</p><button type="button" data-reset>Leeren</button><button type="button" data-run>▶ Testen und ausführen</button></footer>';
 overlay.append(css,shell);document.body.append(overlay);
 let chosen=null,closed=false;
 const status=shell.querySelector('[role=status]');
 function close(resume=true){if(closed)return;closed=true;onSave(program);overlay.remove();window.removeEventListener('keydown',key);engine.dialogOpen=false;engine.syncHUD();if(resume)engine.captureMouse();}
 function key(e){if(e.key==='Escape'){e.stopImmediatePropagation();close();}}
 window.addEventListener('keydown',key,true);
 function remove(id){for(const k of Object.keys(program)){const i=program[k].indexOf(id);if(i>=0)program[k].splice(i,1);}}
 function insert(id,k,i){if(!COMMANDS[id]||id==='condition'&&k!=='main')return;const old=program[k].indexOf(id);if(old>=0&&old<i)i--;remove(id);program[k].splice(i,0,id);chosen=null;render();}
 function block(id){const q=document.createElement('button');q.type='button';q.className='mp-block '+COMMANDS[id].kind+(chosen===id?' selected':'');q.textContent=COMMANDS[id].label;q.draggable=true;q.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',id);e.dataTransfer.effectAllowed='move';});q.onclick=()=>{chosen=id;render();};return q;}
 function slot(k,i){const q=document.createElement('div');q.className='mp-slot';q.textContent='Hier einsetzen';q.tabIndex=0;q.ondragover=e=>{e.preventDefault();q.classList.add('over');};q.ondragleave=()=>q.classList.remove('over');q.ondrop=e=>{e.preventDefault();insert(e.dataTransfer.getData('text/plain'),k,i);};q.onclick=()=>{if(chosen)insert(chosen,k,i);};q.onkeydown=e=>{if(e.key==='Enter'&&chosen)insert(chosen,k,i);};return q;}
 function list(k,parent){program[k].forEach((id,i)=>{parent.append(slot(k,i));const draggable=block(id);draggable.ondragover=e=>e.preventDefault();draggable.ondrop=e=>{e.preventDefault();insert(e.dataTransfer.getData('text/plain'),k,i+(e.clientY>draggable.getBoundingClientRect().top+draggable.offsetHeight/2?1:0));};if(id==='condition'){const box=document.createElement('div');box.className='mp-condition';box.append(draggable);for(const [key,label] of [['yes','Dann'],['no','Sonst']]){const h=document.createElement('h4');h.textContent=label;box.append(h);list(key,box);}parent.append(box);}else parent.append(draggable);});parent.append(slot(k,program[k].length));}
 function render(){const palette=shell.querySelector('[data-palette]'),main=shell.querySelector('[data-main]');palette.replaceChildren();main.replaceChildren();for(const id of Object.keys(COMMANDS))if(!Object.values(program).some(a=>a.includes(id)))palette.append(block(id));const trash=document.createElement('div');trash.className='mp-slot';trash.textContent='Block zurücklegen';trash.ondragover=e=>e.preventDefault();trash.ondrop=e=>{e.preventDefault();remove(e.dataTransfer.getData('text/plain'));chosen=null;render();};trash.onclick=()=>{if(chosen){remove(chosen);chosen=null;render();}};palette.append(trash);list('main',main);}
 shell.querySelector('[data-close]').onclick=()=>close();shell.querySelector('[data-reset]').onclick=()=>{for(const k of Object.keys(program))program[k]=[];chosen=null;render();status.textContent='Ordne die Befehle. Prüfe beide Fälle.';};
 shell.querySelector('[data-run]').onclick=()=>{if(!validateProgram(program)){status.textContent='Programm noch nicht ausführbar. Prüfe Reihenfolge und Verzweigung.';return;}onRun(program);close();};
 render();return ()=>close(false);
}
export function buildCobot(k,bench,status){
 const {mat,M,group,cyl,ring,rod,slab,mesh,b}=k,root=group(bench,.64,.93,-.23),blue=M(0x24838d,{metalness:.45,roughness:.3}),lamp=M(0x2bddd4,{emissive:0x2bddd4,emissiveIntensity:1.3});
 cyl(root,.15,.065,mat.dark,0,.035,0);const yaw=group(root,0,.085,0);cyl(yaw,.105,.11,mat.steel,0,.055,0);ring(yaw,.108,.018,blue,0,.11,0,'y');
 const shoulder=group(yaw,0,.20,0);cyl(shoulder,.09,.19,blue,0,0,0,'x');rod(shoulder,V(0,0,0),V(0,.39,0),.057,mat.white);
 const elbow=group(shoulder,0,.39,0);cyl(elbow,.075,.15,blue,0,0,0,'x');rod(elbow,V(0,0,0),V(0,.32,0),.047,mat.white);
 const wrist=group(elbow,0,.32,0);cyl(wrist,.056,.10,blue,0,0,0,'x');slab(wrist,.13,.14,.105,mat.dark,0,.095,0,.025);cyl(wrist,.035,.025,lamp,0,.17,0);for(const s of [-1,1])rod(wrist,V(s*.038,.13,0),V(s*.055,.22,0),.014,mat.steel);
 let steps=[],index=0,time=0,from=[0,.35,-1.35,1],done=null,retestAt=0;
 const poses={init:[0,.35,-1.35,1],turn:[-PI/2,.35,-1.35,1],lower:[-PI/2,.75,1.05,1.10],scan:[-PI/2,.83,.98,1.10],panel:[-PI/2,.78,1.06,1.05],motor:[-PI/2+.18,.98,.9,1.02],confirm:[-PI/2,.35,-1.35,1]};
 function pose(a){yaw.rotation.y=a[0];shoulder.rotation.x=a[1];elbow.rotation.x=a[2];wrist.rotation.x=a[3];}
 pose(from);
 return {start(program,finish){steps=executionSteps(program,true);if(!steps)return false;retestAt=steps.length;steps.push(...executionSteps(program,false));index=0;time=0;done=finish;return true;},update(dt){if(!done)return;const id=steps[index],target=poses[id],duration=id==='scan'?2.5:1.45;time+=dt;let t=ease(time/duration),a=from.map((v,i)=>THREE.MathUtils.lerp(v,target[i],t));if(['scan','panel','motor'].includes(id))a[0]+=.08*Math.sin(t*PI*4);pose(a);status.set('COBOT · '+COMMANDS[id].label.toUpperCase(),['FORTSCHRITT '+Math.round((index+t)/steps.length*100)+' %',id==='scan'?(index<retestAt?'SCHADEN ERKANNT':'KEIN SCHADEN'):'PROGRAMM LÄUFT']);if(time>=duration){from=target.slice();time=0;index++;if(index>=steps.length){pose(poses.confirm);from=poses.confirm.slice();const finish=done;done=null;finish();}}}};
}
