// Lokales Lernvideo als echte Three.js-VideoTexture auf der Laborwand.
import {THREE,box} from './engine.js?v=5.25';

const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.6,...extra});
function label(text,w,h,bg='#14242d',fg='#edf6f7'){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);
 const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);
 ctx.font=`bold ${Math.round(c.height*.48)}px system-ui`;ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,c.width/2,c.height/2,c.width*.94);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
}
function messageTexture(title,lines,playIcon=false){
 const c=document.createElement('canvas');c.width=1024;c.height=576;const ctx=c.getContext('2d');
 ctx.fillStyle='#eef1ef';ctx.fillRect(0,0,1024,576);ctx.fillStyle='#233741';ctx.textAlign='center';ctx.font='bold 36px system-ui';ctx.fillText(title,512,105,950);
 if(playIcon){ctx.fillStyle='#263d49';ctx.beginPath();ctx.roundRect(432,190,160,112,18);ctx.fill();ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(495,217);ctx.lineTo(495,275);ctx.lineTo(548,246);ctx.closePath();ctx.fill();}
 ctx.fillStyle='#233741';ctx.font='27px system-ui';lines.forEach((line,i)=>ctx.fillText(line,512,(playIcon?365:235)+i*45,960));
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}

export function installWallVideo222(engine,{videoSrc='./assets/video3.mp4',videoTitle='SONNE, ERDE UND MOND',videoLabel=null,additionalVideos=[],wallZ=8.30,mountOnRail=false,wallX=0,wallYaw=Math.PI,screenWidth=3.20,centerY=2.0,baseY=0,sequence=[],onActivate=()=>{}}={}){
 const width=screenWidth,height=width*9/16,center=new THREE.Vector3(0,centerY,wallZ),yaw=Math.PI;
 const wallOffset=wallZ-8.30;
 // Optional relocation of the entire assembly, including its controls and
 // projector. Default coordinates for levels 1 and 2 remain identical.
 const angle=wallYaw-yaw,axis=new THREE.Vector3(0,1,0),pivot=new THREE.Vector3(0,0,wallZ);
 const place=o=>{if(wallX!==0||angle!==0){o.position.sub(pivot).applyAxisAngle(axis,angle).add(pivot);o.position.x+=wallX;o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis,angle));}return o;};
 const clips=[{src:videoSrc,parts:[videoSrc,...sequence],title:videoTitle,label:videoLabel||videoTitle},...additionalVideos];let selected=0;
 const panel=new THREE.Group();panel.name='Beamer-Leinwand';panel.position.copy(center);panel.rotation.y=yaw;
 const frame=M(0x26343a), white=M(0xd8dedc);
 panel.add(box(width+.14,height+.14,.075,frame,0,0,-.025));
 const idle=new THREE.MeshBasicMaterial({color:0xd4dad8,toneMapped:false});
 const ready=clips.map(c=>new THREE.MeshBasicMaterial({map:messageTexture(c.title,['Leinwand anklicken: Video starten','Erneut anklicken: Pause / Fortsetzen','Beamer an/aus: Schalter neben der Leinwand'],true),toneMapped:false}));
 const failed=clips.map(c=>new THREE.MeshBasicMaterial({map:messageTexture('VIDEO NICHT VERFÜGBAR',[`Datei(en) ${(c.parts??[c.src]).map(src=>src.split('/').pop()).join(' / ')} prüfen.`,'MP4 mit H.264-Video und AAC-Ton verwenden.','Leinwand anklicken: erneut versuchen.']),toneMapped:false}));
 const denied=new THREE.MeshBasicMaterial({map:messageTexture('WIEDERGABE NICHT GESTARTET',['Leinwand nochmals anklicken.','Bei Bedarf Browser-Medienfreigabe prüfen.'],true),toneMapped:false});
 const loading=new THREE.MeshBasicMaterial({map:messageTexture('VIDEO WIRD GELADEN',['Das Lernvideo wird vorbereitet.']),toneMapped:false});
 const black=new THREE.MeshBasicMaterial({color:0x000000,toneMapped:false});
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(width,height),idle);screen.position.z=.023;screen.castShadow=false;screen.receiveShadow=false;panel.add(screen);
 const picture=new THREE.Mesh(new THREE.PlaneGeometry(width,height),black);picture.position.z=.025;picture.castShadow=false;picture.receiveShadow=false;picture.visible=false;panel.add(picture);
 engine.register(place(panel),{solid:true,interactive:true,onClick:togglePlayback});
 const title=label(clips.length>1?'LERNVIDEOS':'LERNVIDEO · '+videoTitle,width+.14,.20);title.position.set(0,height/2+.22,.025);panel.add(title);
 // Schalter an derselben Wand, auf bequemer Greifhöhe.
 const sw=new THREE.Group();sw.name='Beamer an/aus';sw.position.set(-width/2-.37,1.24+baseY,8.28+wallOffset);sw.rotation.y=yaw;
 const led=M(0x743d35,{emissive:0x9b3229,emissiveIntensity:.4});
 sw.add(box(.34,.38,.10,frame),box(.22,.17,.055,M(0x71848b),0,-.035,.075),box(.09,.055,.03,led,0,.115,.065));
 const switchLabel=label('AN / AUS',.59,.17);switchLabel.position.set(0,.32,.06);sw.add(switchLabel);
 engine.register(place(sw),{interactive:true,onClick:()=>setPower(!powered)});
 // Physical selection buttons underneath the same screen, not a second beamer.
 const choices=clips.length>1?clips.map((clip,i)=>{
  const button=new THREE.Group();button.name=clip.label;button.position.set((i-(clips.length-1)/2)*1.26,-1.11,.035);
  const status=M(i===0?0x369a73:0x455962,{emissive:i===0?0x319e72:0x000000,emissiveIntensity:.65});
  button.add(box(1.08,.29,.075,status));
  const face=label(clip.label, .92,.19);face.position.z=.044;button.add(face);panel.add(button);
  engine.register(button,{solid:false,interactive:true,hoverHint:clip.label,onClick:()=>choose(i)});
  return {button,status};
 }):[];
 // Open space platforms have no wall. A slim metal support at the rail
 // carries the same projection screen and the switch.
 if(mountOnRail){
  for(const x of [-1.48,1.48])engine.add(place(box(.12,3.62,.13,frame,x,1.81,wallZ+.10)),{solid:false});
  engine.add(place(box(3.13,.12,.13,frame,0,3.62,wallZ+.10)),{solid:false});
  engine.add(place(box(.10,1.55,.12,frame,-2.08,.775,wallZ+.06)),{solid:false});
 }
 // Wandmontierter Kurzdistanz-Beamer; lokale Videodatei als WebGL-Textur.
 const projector=new THREE.Group();projector.position.set(0,3.45+baseY,7.48+wallOffset);projector.lookAt(center);
 const caseMat=M(0xd2d9da),dark=M(0x17252d),lensMat=M(0x416d85,{metalness:.45,emissive:0x7ac9ff,emissiveIntensity:0});
 projector.add(box(.48,.16,.32,caseMat),box(.16,.12,.045,dark,.11,0,.18));
 const lens=new THREE.Mesh(new THREE.CylinderGeometry(.052,.052,.04,24),lensMat);lens.rotation.x=Math.PI/2;lens.position.set(.11,0,.215);projector.add(lens);
 for(let i=0;i<6;i++)projector.add(box(.012,.055,.012,dark,-.18+i*.026,.025,.167));
 engine.add(place(projector));engine.add(place(box(.09,.09,.80,frame,0,3.62+baseY,7.94+wallOffset)));engine.add(place(box(.09,.22,.09,frame,0,3.54+baseY,7.58+wallOffset)));
 const projectorLabel=label('BEAMER',.43,.12);projectorLabel.position.set(0,3.68+baseY,7.28+wallOffset);projectorLabel.rotation.y=yaw;engine.add(place(projectorLabel),{solid:false});

 let powered=false,disposed=false,video=null,videoMaterial=null,revision=0,pending=false,players=[],part=0,finished=false;
 function showMessage(material){picture.visible=false;screen.material=material;}
 function showPicture(player){
  if(!player||player!==players[part]||player.el.readyState<2)return;
  const el=player.el,ratio=el.videoWidth/el.videoHeight,frameRatio=width/height;
  if(ratio>0)picture.scale.set(Math.min(1,ratio/frameRatio),Math.min(1,frameRatio/ratio),1);
  videoMaterial=player.material;screen.material=black;picture.material=videoMaterial;picture.visible=true;
 }
 function choose(i){
  if(disposed||i===selected)return;
  removePlayer();selected=i;
  for(const [n,{status}] of choices.entries()){status.color.setHex(n===i?0x369a73:0x455962);status.emissive.setHex(n===i?0x319e72:0x000000);}
  if(powered)ensurePlayers();showMessage(powered?ready[selected]:idle);
 }
 function setPower(on){
  if(disposed)return;
  powered=on;led.color.setHex(on?0x2e8d60:0x743d35);led.emissive.setHex(on?0x50d994:0x9b3229);lensMat.emissiveIntensity=on?2:0;
  if(!on){removePlayer();showMessage(idle);}else{ensurePlayers();showMessage(ready[selected]);}
 }
 function ensurePlayers(){
  if(players.length)return;
  const sources=clips[selected].parts??[clips[selected].src];
  players=sources.map((src,i)=>{
   const el=document.createElement('video');el.preload='auto';el.autoplay=false;el.loop=false;el.muted=false;el.volume=.8;el.playsInline=true;el.setAttribute('playsinline','');
   const texture=new THREE.VideoTexture(el);texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;
   const player={el,texture,material:new THREE.MeshBasicMaterial({map:texture,toneMapped:false})};
   const isCurrent=()=>players[part]===player&&powered&&!disposed;
   el.addEventListener('playing',()=>{if(isCurrent()&&!el.paused){pending=false;showPicture(player);}});
   el.addEventListener('resize',()=>{if(isCurrent()&&!el.paused)showPicture(player);});
   el.addEventListener('ended',()=>{
    if(!isCurrent())return;
    pending=false;
    if(part+1<players.length){
     // Both files were preloaded from the moment the projector was switched
     // on. Keep the final frame visible until the next decoded frame plays.
     part++;video=players[part].el;
     start(players[part],true);
    }else{finished=true;showMessage(ready[selected]);}
   });
   el.addEventListener('error',()=>{if(isCurrent()&&pending){pending=false;showMessage(failed[selected]);console.error('Lernvideo:',el.error?.message,el.currentSrc);}});
   el.src=src;el.load();
   return player;
  });
  part=0;video=players[0].el;finished=false;
 }
 function start(player,automatic=false){
  const el=player.el,attempt=++revision;pending=true;
  if(!automatic&&el.readyState<2)showMessage(loading);
  try{Promise.resolve(el.play()).then(()=>{
    if(disposed||!powered||video!==el||attempt!==revision)return;
    pending=false;if(!el.paused)showPicture(player);
   }).catch(err=>{
    if(disposed||!powered||video!==el||attempt!==revision)return;
    pending=false;
    // If a restrictive browser disallows a second media element, reuse the
    // already user-activated first video element, without any extra click.
    if(automatic&&err.name==='NotAllowedError'&&part>0){
     const first=players[0],src=el.currentSrc||el.src;
     first.el.pause();first.el.src=src;first.el.load();
     players[part]=first;players[0]=player;video=first.el;
     start(first,false);return;
    }
    showMessage(err.name==='NotAllowedError'?denied:failed[selected]);console.error('Lernvideo konnte nicht starten:',err);
   });}catch(err){pending=false;showMessage(failed[selected]);console.error(err);}
 }
 function togglePlayback(){
  if(disposed||!powered||engine.state!=='playing'||!engine.withinReach(panel))return;
  if(video?.error||finished){removePlayer();ensurePlayers();}
  else ensurePlayers();
  const el=video;
  if(pending)return;
  if(el.paused)onActivate();
  if(!el.paused&&!el.ended){revision++;el.pause();return;}
  if(el.ended)el.currentTime=0;
  start(players[part]);
 }
 function removePlayer(){
  revision++;pending=false;video=null;finished=false;part=0;
  const old=players;players=[];
  for(const player of old){player.el.pause();player.el.removeAttribute('src');player.el.load();player.material.dispose();player.texture.dispose();}
  picture.visible=false;picture.material=black;picture.scale.set(1,1,1);videoMaterial=null;
 }
 const media={panel,switch:sw,clipButtons:choices.map(c=>c.button),screen,picture,get selected(){return selected;},get video(){return video;},
  powerOff(){setPower(false);},
  dispose(){if(disposed)return;setPower(false);disposed=true;for(const m of [idle,...ready,...failed,denied,loading,black]){m.map?.dispose();m.dispose();}if(engine.wallMedia===media)engine.wallMedia=null;}
 };
 engine.wallMedia=media;return media;
}
