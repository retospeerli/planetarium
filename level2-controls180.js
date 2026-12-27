// Low-profile precision console exclusively for Level 2. All control labels
// remain readable in a dark planetarium, without a billboard or HUD duplicate.
import {THREE} from './engine.js?v=5.25';
import {roundedSlab} from './lab-furniture.js?v=1.27';
const SPEEDS=Object.freeze([0,1,3,8]);
export {SPEEDS};
const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,metalness:.38,roughness:.43,...extra});
function plate(w,h,d,material,x,y,z,r=.045){const o=roundedSlab(w,d,h,material,r);o.rotation.x=Math.PI/2;o.position.set(x,y,z);o.castShadow=false;return o;}
function label(w,h,paint){const c=document.createElement('canvas');c.width=1024;c.height=Math.max(64,Math.round(1024*h/w));const ctx=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 const mat=new THREE.MeshBasicMaterial({map:t,toneMapped:false,transparent:true,depthWrite:false});mat.userData.planetariumDisplay=true;
 const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);o.castShadow=false;o.receiveShadow=false;o.raycast=()=>{};
 const update=(...a)=>{ctx.clearRect(0,0,c.width,c.height);paint(ctx,c.width,c.height,...a);t.needsUpdate=true;};update();return {mesh:o,update};}
function text(c,s,x,y,size,color='#d6e4ed',align='center',weight=600,maxWidth=1000){c.fillStyle=color;c.font=weight+' '+size+'px system-ui';c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y,maxWidth);}
export function speedFromRail(x,left=-1.08,right=1.08){return SPEEDS[Math.round(THREE.MathUtils.clamp((x-left)/(right-left),0,1)*(SPEEDS.length-1))];}
export function buildPlanetariumConsole(engine,{x=3.65,y=1.53,z=-8.77,initial=1,baseDaysPerSecond=.25,onSpeed,onEclipse}={}){
 const root=new THREE.Group();root.position.set(x,y,z);root.name='Planetarium · Zeit- und Finsternissteuerung';engine.add(root,{solid:false});
 const shell=M(0x303e49,{metalness:.46}),trim=M(0x899aa5,{metalness:.63,roughness:.33}),inset=M(0x101b24,{metalness:.18,roughness:.64}),rail=M(0x091721,{metalness:.19,roughness:.34}),back=M(0x303d44,{metalness:.5});
 // Slim metal brackets connect the chassis to the low room parapet.
 for(const px of [-1.07,1.07])root.add(plate(.085,1.36,.12,back,px,-.31,-.087,.018));
 root.add(plate(2.88,1.22,.10,trim,0,0,0,.075),plate(2.83,1.17,.074,shell,0,0,.035,.067),plate(2.70,1.04,.032,inset,0,0,.083,.055));
 // Screen in its recessed well with current actual simulated duration.
 root.add(plate(2.53,.29,.022,rail,0,.355,.103,.035));
 const monitor=label(2.44,.235,(c,W,H,s=initial,kind='')=>{
  const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#173745');g.addColorStop(1,'#081d2a');c.fillStyle=g;c.fillRect(0,0,W,H);
  text(c,'ZEITSTEUERUNG',26,H*.25,H*.22,'#a5c9d8','left',650);
  text(c,s===0?'PAUSE':s+'×',26,H*.69,H*.43,'#f1f8fb','left',650);
  const hrs=s*baseDaysPerSecond*24;const info=kind==='solar'?'Sonnenfinsternis':kind==='lunar'?'Mondfinsternis':s===0?'Modell angehalten':hrs+' h / s';
  text(c,info,W-26,H*.69,H*.31,'#b0d9e8','right',600,W*.62);
 });monitor.mesh.position.set(0,.355,.117);root.add(monitor.mesh);
 let speed=initial,kind='',dragging=false,disposed=false;
 const LEFT=-1.08,RIGHT=1.08,TRACK_Y=.015;
 // The slider is one actual track with a movable thumb, illuminated selected
 // section, tick marks and a label below each of the existing four settings.
 const track=new THREE.Group();track.name='Geschwindigkeit · Schieberegler';track.position.set(0,TRACK_Y,.116);root.add(track);
 const railBase=plate(2.36,.108,.030,trim,0,0,0,.045),groove=plate(2.29,.069,.022,rail,0,0,.023,.030);track.add(railBase,groove);
 const accent=new THREE.Mesh(new THREE.BoxGeometry(1,.026,.008),new THREE.MeshBasicMaterial({color:0x66bce8,toneMapped:false}));accent.position.set(LEFT,0,.041);track.add(accent);
 const thumb=new THREE.Group();thumb.name='Schieber';track.add(thumb);
 thumb.add(plate(.17,.165,.05,trim,0,0,.045,.040),plate(.126,.122,.028,M(0x496a7c,{metalness:.55}),0,0,.077,.03));
 for(const dx of [-.023,0,.023])thumb.add(plate(.010,.067,.008,M(0xb7d0df,{metalness:.6}),dx,0,.097,.004));
 const tickLabels=label(2.52,.115,(c,W,H,s=initial)=>{
  SPEEDS.forEach((v,i)=>{const px=(LEFT+(RIGHT-LEFT)*i/3)/2.52*W+W/2;text(c,v===0?'Pause':v+'×',px,H*.54,H*.59,v===s?'#90d7ff':'#c4d1dd','center',v===s?750:500,220);});
 });tickLabels.mesh.position.set(0,-.155,.117);root.add(tickLabels.mesh);
 for(let i=0;i<4;i++){const o=new THREE.Mesh(new THREE.BoxGeometry(.009,.035,.007),new THREE.MeshBasicMaterial({color:0x92afbe,toneMapped:false}));o.position.set(LEFT+(RIGHT-LEFT)*i/3,-.083,.013);o.raycast=()=>{};track.add(o);}
 // Large invisible hit target includes the tick labels and both ends.
 const hit=new THREE.Mesh(new THREE.PlaneGeometry(2.52,.36),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.set(0,-.045,.124);track.add(hit);
 const keys=[];
 function key(px,title,icon,mode){
  const g=new THREE.Group();g.name=title;g.position.set(px,-.36,.11);root.add(g);
  const rim=plate(1.20,.235,.040,trim,0,0,0,.04),body=plate(1.16,.199,.029,M(0x294857),0,0,.026,.033);g.add(rim,body);
  const face=label(1.10,.17,(c,W,H,active=false)=>{
   const fg=active?'#e9fbff':'#dbe6ed';text(c,icon,W*.105,H*.50,H*.68,active?'#91daff':'#9db6c8','center',600);
   text(c,title,W*.56,H*.5,H*.49,fg,'center',650,W*.78);
  });face.mesh.position.z=.045;g.add(face.mesh);
  engine.register(g,{solid:false,interactive:true,hoverHint:title+' am Bahnknoten zeigen',onClick:()=>onEclipse?.(mode)});keys.push({body,face,mode});
 }
 key(-.65,'Sonnenfinsternis','◉','solar');key(.65,'Mondfinsternis','◐','lunar');
 function sync(s=initial,mode=''){
  speed=s;kind=mode;const i=Math.max(0,SPEEDS.indexOf(s));const at=LEFT+(RIGHT-LEFT)*i/3;
  thumb.position.x=at;accent.scale.x=Math.max(.001,at-LEFT);accent.position.x=(at+LEFT)/2;
  monitor.update(s,mode);tickLabels.update(s);
  for(const k of keys){const active=mode===k.mode;k.body.material.color.setHex(active?0x266c8b:0x294857);k.face.update(active);}
 }
 const plane=new THREE.Plane(),point=new THREE.Vector3(),norm=new THREE.Vector3(),world=new THREE.Vector3();
 function readAim(){
  if(disposed)return;engine.setRay();hit.getWorldPosition(world);norm.set(0,0,1).applyQuaternion(track.getWorldQuaternion(new THREE.Quaternion()));
  plane.setFromNormalAndCoplanarPoint(norm,world);const p=engine.ray.ray.intersectPlane(plane,point);if(!p)return;
  track.worldToLocal(p);const n=speedFromRail(p.x,LEFT,RIGHT);
  if(n!==speed||kind)onSpeed?.(n);
 }
 engine.register(track,{solid:false,interactive:true,hoverHint:'Tempo einstellen · klicken oder Schieber ziehen',onClick(){readAim();dragging=true;}});
 function end(){dragging=false;}
 document.addEventListener('mouseup',end,true);document.addEventListener('pointerlockchange',end,true);window.addEventListener('blur',end);
 sync(initial,'');
 return {root,track,thumb,sync,update(){if(!dragging)return;if(engine.dialogOpen||engine.state!=='playing'||!engine.locked||engine.held||!engine.withinReach(track)){end();return;}readAim();},dispose(){disposed=true;end();document.removeEventListener('mouseup',end,true);document.removeEventListener('pointerlockchange',end,true);window.removeEventListener('blur',end);}};
}
