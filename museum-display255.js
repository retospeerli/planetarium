// Materials and physical museum displays exclusive to Level 0.
// Procedural seamless PBR texture maps; no network dependencies.
import {THREE,box} from './engine.js?v=5.25';
const FONT='Arial, Helvetica, sans-serif', PI=Math.PI;
const clamp=(v,a=0,b=255)=>Math.max(a,Math.min(b,v));
function hash(x,y,s=0){
 let n=Math.imul(x+1,374761393)^Math.imul(y+1,668265263)^Math.imul(s+1,1597334677);
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;
}
function noise(x,y,s=0){
 const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,a=u*u*(3-2*u),b=v*v*(3-2*v);
 return (hash(X,Y,s)*(1-a)+hash(X+1,Y,s)*a)*(1-b)+(hash(X,Y+1,s)*(1-a)+hash(X+1,Y+1,s)*a)*b;
}
function pixelMap(n,paint,{linear=false,repeatX=1,repeatY=1}={}){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
 const c=canvas.getContext('2d'),im=c.createImageData(n,n),d=im.data;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,p=paint(x,y,n);d[i]=p[0];d[i+1]=p[1];d[i+2]=p[2];d[i+3]=255;}
 c.putImageData(im,0,0);
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=linear?THREE.NoColorSpace:THREE.SRGBColorSpace;
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.anisotropy=8;return t;
}
export function graniteMaterial(){
 const n=1536,tile=384,rep=7;
 const map=pixelMap(n,(x,y)=>{
  const tx=x%tile,ty=y%tile,e=Math.min(tx,tile-1-tx,ty,tile-1-ty);
  if(e<1)return [12,14,17];
  const tone=hash(Math.floor(x/tile),Math.floor(y/tile),17)*5;
  // Black gabbro-like polished granite: irregular tiny mineral flecks,
  // a dark mineral matrix, no marble veins or uniform checkerboard fill.
  const large=noise(x/8,y/8,11),medium=noise(x/2.7,y/2.7,22),small=hash(x,y,38);
  const mica=Math.max(0,(medium-.68)*3.1)*Math.max(0,(large-.31)*2.0);
  const grain=(large-.5)*12+(medium-.5)*14+(small-.5)*7+mica*68;
  const bevel=e<3?6*(3-e):0;
  const v=15+tone+grain+bevel;return [clamp(v*.96),clamp(v*1.01),clamp(v*1.075)];
 },{repeatX:rep,repeatY:rep});
 const bump=pixelMap(n,(x,y)=>{
  const e=Math.min(x%tile,tile-1-x%tile,y%tile,tile-1-y%tile),v=e===0?30:e===1?112:220;
  return [v,v,v];
 },{linear:true,repeatX:rep,repeatY:rep});
 return new THREE.MeshPhysicalMaterial({color:0xffffff,map,bumpMap:bump,bumpScale:.0035,roughness:.22,metalness:0,clearcoat:.42,clearcoatRoughness:.14,envMapIntensity:.85});
}
export function plasterMaterialFactory(){
 const map=pixelMap(512,(x,y)=>{
  const a=(noise(x/2.4,y/2.4,31)-.5)*8+(hash(x,y,55)-.5)*5;
  return [clamp(239+a),clamp(238+a),clamp(234+a)];
 });
 const bump=pixelMap(512,(x,y)=>{
  const v=127+(noise(x/1.8,y/1.8,17)-.5)*112+(hash(x,y,19)-.5)*34;
  return [v,v,v];
 },{linear:true});
 return (w,h)=>{
  const m=map.clone(),b=bump.clone();m.repeat.set(w/1.15,h/1.15);b.repeat.copy(m.repeat);m.needsUpdate=b.needsUpdate=true;
  return new THREE.MeshStandardMaterial({color:0xffffff,map:m,bumpMap:b,bumpScale:.018,roughness:.98,metalness:0,envMapIntensity:.18});
 };
}
export function acousticCeilingMaterial(){
 const n=512;
 const map=pixelMap(n,(x,y)=>{
  const e=Math.min(x,n-1-x,y,n-1-y);
  if(e<3)return [15,30,49];
  const bevel=e<8?(8-e)*2.5:0;
  const f=(noise(x/3.3,y/3.3,4)-.5)*15+(hash(x,y,8)-.5)*10;
  const dx=x%13-6.5,dy=y%13-6.5,hole=dx*dx+dy*dy<2.6?12:0;
  return [clamp(42+f-bevel-hole),clamp(84+f-bevel-hole),clamp(130+f-bevel-hole)];
 },{repeatX:23,repeatY:23});
 const bump=pixelMap(n,(x,y)=>{
  const e=Math.min(x,n-1-x,y,n-1-y),dx=x%13-6.5,dy=y%13-6.5;
  const v=e<3?18:e<8?100+(e-3)*24:188+(hash(x,y,4)-.5)*24-(dx*dx+dy*dy<2.6?35:0);
  return [v,v,v];
 },{linear:true,repeatX:23,repeatY:23});
 return new THREE.MeshStandardMaterial({map,bumpMap:bump,bumpScale:.027,roughness:.99,metalness:0,envMapIntensity:.18});
}
export function circularCeilingLight(radius=.48){
 const g=new THREE.Group();g.name='Runde matte LED-Deckenleuchte';
 const rim=new THREE.MeshStandardMaterial({color:0xc8d0d7,roughness:.72,metalness:.25});
 const diffuser=new THREE.MeshStandardMaterial({color:0xf3f5f4,emissive:0xe4efff,emissiveIntensity:1.15,roughness:1,metalness:0});
 const housing=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.11,48),rim);
 const lens=new THREE.Mesh(new THREE.CylinderGeometry(radius*.90,radius*.90,.025,48),diffuser);lens.position.y=-.063;
 g.add(housing,lens);return g;
}
// Efficient one-off orthographic illustration from the exhibit's ORIGINAL
// visible geometry. Clone scene nodes, not meshes' geometry or source maps.
// Use surface normals plus silhouette/normal-discontinuity detection, not a
// synthetic generic satellite icon and not a dense triangle wireframe.
function cpuTechnicalImage(copy,camera,W,H){
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const ctx=cv.getContext('2d'),triangles=[],meshes=[];
 let total=0;
 copy.traverseVisible(o=>{const g=o.geometry,p=g?.attributes?.position;if(o.isMesh&&p){const count=Math.floor((g.index?.count??p.count)/3);meshes.push({o,g,p,count});total+=count;}});
 const stride=Math.max(1,Math.ceil(total/40000));
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3(),t=new THREE.Vector3();
 for(const {o,g,p,count} of meshes){
  const matrix=new THREE.Matrix4().multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
  const at=(q,k)=>q.fromBufferAttribute(p,g.index?g.index.getX(k):k).applyMatrix4(matrix);
  for(let j=0;j<count;j+=stride){
   at(a,j*3);at(b,j*3+1);at(c,j*3+2);
   n.subVectors(b,a).cross(t.subVectors(c,a)).normalize();
   const shade=Math.round(193+45*Math.abs(n.dot(new THREE.Vector3(.38,.47,.80))));
   const z=(a.z+b.z+c.z)/3;
   const xy=q=>[(q.x/camera.right+1)*W/2,(1-q.y/camera.top)*H/2];
   triangles.push({z,shade,pts:[xy(a),xy(b),xy(c)]});
  }
 }
 triangles.sort((a,b)=>a.z-b.z);
 ctx.lineWidth=.65;
 for(const {shade,pts} of triangles){
  const col='rgb('+shade+','+(shade+5)+','+(shade+9)+')';
  ctx.fillStyle=col;ctx.strokeStyle=col;ctx.beginPath();ctx.moveTo(...pts[0]);ctx.lineTo(...pts[1]);ctx.lineTo(...pts[2]);ctx.closePath();ctx.fill();ctx.stroke();
 }
 // Draw a fine silhouette from the rasterized real model geometry.
 const im=ctx.getImageData(0,0,W,H),v=im.data,alpha=new Uint8Array(W*H);
 for(let i=0;i<alpha.length;i++)alpha[i]=v[i*4+3];
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  const k=y*W+x;if(alpha[k]<100)continue;
  if(Math.min(alpha[k-1],alpha[k+1],alpha[k-W],alpha[k+W])<30){const i=k*4;v[i]=29;v[i+1]=60;v[i+2]=86;}
 }
 ctx.putImageData(im,0,0);return cv;
}
export function technicalImage(renderer,source,{view=[2.1,1.25,3.8]}={}){
 const W=1200,H=650,scene=new THREE.Scene(),copy=source.clone(true);
 const normal=new THREE.MeshNormalMaterial({side:THREE.DoubleSide});
 copy.traverse(o=>{if(o.isMesh){o.material=normal;o.castShadow=false;o.receiveShadow=false;}});
 scene.add(copy);copy.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(copy,true);
 if(bounds.isEmpty()){normal.dispose();return null;}
 const center=bounds.getCenter(new THREE.Vector3()),s=bounds.getSize(new THREE.Vector3()),d=Math.max(s.length(),.001);
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,.001,Math.max(10,d*8));
 camera.position.copy(center).add(new THREE.Vector3(...view).normalize().multiplyScalar(d*2.5));
 camera.lookAt(center);camera.updateMatrixWorld(true);
 let x=0,y=0;
 for(const a of [bounds.min.x,bounds.max.x])for(const b of [bounds.min.y,bounds.max.y])for(const c of [bounds.min.z,bounds.max.z]){
  const p=new THREE.Vector3(a,b,c).applyMatrix4(camera.matrixWorldInverse);x=Math.max(x,Math.abs(p.x));y=Math.max(y,Math.abs(p.y));
 }
 const halfH=Math.max(y,x*H/W,.0001)*1.07;
 camera.left=-halfH*W/H;camera.right=-camera.left;camera.top=halfH;camera.bottom=-halfH;camera.updateProjectionMatrix();
 if(!renderer?.setRenderTarget||!renderer?.readRenderTargetPixels){normal.dispose();return cpuTechnicalImage(copy,camera,W,H);}
 const target=new THREE.WebGLRenderTarget(W,H,{depthBuffer:true,stencilBuffer:false});
 const oldTarget=renderer.getRenderTarget(),oldColor=renderer.getClearColor(new THREE.Color()),oldAlpha=renderer.getClearAlpha(),oldAuto=renderer.autoClear;
 const raw=new Uint8Array(W*H*4);let rendered=false;
 try{
  renderer.autoClear=true;renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera);
  renderer.readRenderTargetPixels(target,0,0,W,H,raw);
  rendered=raw.some((v,i)=>i%4===3&&v>20);
 }catch(err){console.warn('Level 0: technical illustration fallback',err);
 }finally{
  renderer.setRenderTarget(oldTarget);renderer.setClearColor(oldColor,oldAlpha);renderer.autoClear=oldAuto;target.dispose();normal.dispose();
 }
 if(!rendered)return cpuTechnicalImage(copy,camera,W,H);
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d'),im=ctx.createImageData(W,H),out=im.data;
 const idx=(x,y)=>((H-1-y)*W+x)*4;
 const neighbors=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1]];
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  const k=idx(x,y),o=(y*W+x)*4;if(raw[k+3]<20)continue;
  let edge=0;
  for(const [dx,dy] of neighbors){
   const n=idx(x+dx,y+dy);
   if(raw[n+3]<20)edge=1;
   else edge=Math.max(edge,clamp((Math.abs(raw[k]-raw[n])+Math.abs(raw[k+1]-raw[n+1])+Math.abs(raw[k+2]-raw[n+2])-13)/150,0,1));
  }
  const shade=(raw[k]*.28+raw[k+1]*.46+raw[k+2]*.26)/255,fill=198+shade*45;
  const a=clamp(edge*.94,0,1);out[o]=fill*(1-a)+22*a;out[o+1]=(fill+5)*(1-a)+53*a;out[o+2]=(fill+9)*(1-a)+82*a;out[o+3]=255;
 }
 ctx.putImageData(im,0,0);return cv;
}
function line(c,pts,color='#294f73',width=8){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();for(let i=0;i<pts.length;i++)i?c.lineTo(...pts[i]):c.moveTo(...pts[i]);c.stroke();
}
function ellipse(c,x,y,rx,ry,angle=0,fill=null,stroke='#315c7e',width=7){
 c.beginPath();c.ellipse(x,y,rx,ry,angle,0,PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function txt(c,text,x,y,size=70,color='#183951',align='center'){
 c.font='bold '+size+'px '+FONT;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(text,x,y);
}
function arrow(c,x1,y1,x2,y2,color='#315c7e'){
 line(c,[[x1,y1],[x2,y2]],color,8);const a=Math.atan2(y2-y1,x2-x1),r=31;line(c,[[x2-r*Math.cos(a-.5),y2-r*Math.sin(a-.5)],[x2,y2],[x2-r*Math.cos(a+.5),y2-r*Math.sin(a+.5)]],color,8);
}
function globe(c,x,y,r,{fill='#bfd6e7',rings=false,axis=false,label=''}={}){
 ellipse(c,x,y,r,r,0,fill);
 ellipse(c,x,y,r*.45,r,0,null,'#7199b6',4);ellipse(c,x,y,r,r*.38,0,null,'#7199b6',4);
 if(axis){line(c,[[x-r*.55,y+r*1.3],[x+r*.55,y-r*1.3]],'#286c99',8);arrow(c,x+r*.52,y-r*1.2,x+r*.68,y-r*1.47);}
 if(rings){ellipse(c,x,y,r*1.82,r*.38,-.24,null,'#315c7e',13);ellipse(c,x,y,r*1.63,r*.30,-.24,null,'#7298b3',5);}
 if(label)txt(c,label,x,y+r+72,70);
}
function schematic(c,i,W,H){
 c.save();c.scale(W/1200,H/1500);
 if(i===0){
  globe(c,455,490,225,{axis:true,label:'Erde'});globe(c,945,830,61.5,{fill:'#d0d9df',label:'Mond'});
  c.setLineDash([20,18]);ellipse(c,455,490,480,315,-.24,null,'#6d94ad',6);c.setLineDash([]);
  arrow(c,140,210,278,210);txt(c,'Sonnenlicht',320,142,61);txt(c,'Erdachse',835,225,61);line(c,[[790,275],[573,356]],'#315c7e',6);
  txt(c,'Tag / Nacht',410,1190,74);txt(c,'Grössenvergleich',660,1330,68);
 }else if(i===1){
  ellipse(c,610,660,470,350,-.18,null,'#7c9db5',7);globe(c,610,655,145,{axis:true,label:'Erde'});
  const pts=[[610,295],[1065,550],[650,1025],[165,770]];for(const [x,y] of pts)ellipse(c,x,y,58,58,0,'#d5e0e9','#315c7e',6);
  ellipse(c,150,180,110,110,0,'#e7c87c','#7a6737',6);txt(c,'Sonne',150,325,63);
  arrow(c,278,255,410,390,'#9b7734');arrow(c,300,170,520,290,'#9b7734');txt(c,'Mondbahn',650,1180,72);
  txt(c,'Bewegung und Finsternisse',600,1325,60);
 }else if(i===2){
  const x=600,y=690;
  for(const r of [160,230,320,440])ellipse(c,x,y,r,r*.54,-.12,null,'#99b3c7',5);
  globe(c,x,y,115,{fill:'#e5c675',label:'Sonne'});
  globe(c,x+155,y-58,45,{fill:'#c58d6f',label:'Mars'});
  globe(c,x-325,y-105,92,{fill:'#dec5ac',label:'Jupiter'});
  globe(c,x+354,y+170,78,{fill:'#d3c5a6',rings:true,label:'Saturn'});
  txt(c,'Umlaufbahnen',600,1140,78);txt(c,'Schematisch · nicht massstäblich',600,1280,57);
 }else if(i===7){
  const x=590,y=495;
  c.strokeStyle='#547c9a';c.lineWidth=17;
  for(let arm=0;arm<4;arm++){c.beginPath();for(let j=0;j<=150;j++){const t=j/150,a=t*PI*2.2+arm*PI/2,r=22+t*395,p=[x+r*Math.cos(a),y+r*.63*Math.sin(a)];j?c.lineTo(...p):c.moveTo(...p);}c.stroke();}
  ellipse(c,x,y,72,47,0,'#d7c29b','#315c7e',6);txt(c,'Spiralgalaxie',600,795,75);
  ellipse(c,600,1110,295,93,-.13,null,'#a1855e',32);ellipse(c,600,1110,107,107,0,'#19344a','#19344a',5);ellipse(c,600,1110,142,142,0,null,'#6189a6',6);
  txt(c,'Schwarzes Loch',600,1360,75);
 }else{
  txt(c,'Technische Modellansicht',600,690,66);
 }
 c.restore();
}
function wrap(c,text,max){
 const rows=[];let line='';for(const word of text.split(' ')){const next=line?line+' '+word:word;if(line&&c.measureText(next).width>max){rows.push(line);line=word;}else line=next;}if(line)rows.push(line);return rows;
}
export function createGoalMonitor(goal,index,{width=4.8}={}){
 const W=3840,H=2160,h=width*9/16;
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;tex.minFilter=THREE.LinearMipmapLinearFilter;
 const group=new THREE.Group();group.name=goal.title;
 const bezel=new THREE.MeshStandardMaterial({color:0x141a20,roughness:.7,metalness:.08});
 const back=new THREE.MeshStandardMaterial({color:0x333c45,roughness:.82,metalness:.12});
 const body=box(width+.10,h+.13,.112,bezel,0,-.012,-.055);body.castShadow=false;group.add(body);
 const mount=box(Math.min(1.04,width*.24),.68,.15,back,0,0,-.18);mount.castShadow=false;group.add(mount);
 // The actual LCD is distinctly in front of the housing (+14 mm). 
 // No coplanar polygons, no lighting washout, no glass overlay.
 const display=new THREE.Mesh(new THREE.PlaneGeometry(width,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
 display.name='4K UHD · 3840 × 2160';display.position.z=.016;group.add(display);
 const power=new THREE.Mesh(new THREE.CircleGeometry(.012,16),new THREE.MeshBasicMaterial({color:0x75c8a7,toneMapped:false}));power.position.set(width/2-.06,-h/2-.045,.017);group.add(power);
 let read=false,drawings=[];
 function paint(){
  c.fillStyle='#101e2c';c.fillRect(0,0,W,H);
  c.fillStyle='#1a3045';c.fillRect(0,0,W,310);
  c.fillStyle=read?'#6bc8a4':'#77b9e4';c.fillRect(0,0,22,H);
  c.textAlign='left';c.textBaseline='middle';c.fillStyle='#cae5f7';c.font='bold 72px '+FONT;c.fillText('LERNZIELE',132,77);
  let titleSize=144;do{c.font='bold '+titleSize+'px '+FONT;if(c.measureText(goal.title).width<W-265)break;titleSize-=3;}while(titleSize>=98);
  c.fillStyle='#ffffff';c.fillText(goal.title,132,204);
  const left=145,tx=260,bodyWidth=2060;let size=138,rows;
  for(;size>=104;size-=2){
   c.font=size+'px '+FONT;rows=goal.lines.map(l=>wrap(c,l,bodyWidth));
   if(rows.reduce((n,r)=>n+r.length*size*1.22+105,0)<=1570)break;
  }
  c.textBaseline='top';c.font=size+'px '+FONT;let y=432;
  for(const [j,rs] of rows.entries()){
   c.fillStyle=read?'#79d3aa':'#86bfeb';c.beginPath();c.arc(left+36,y+size*.56,21,0,PI*2);c.fill();
   c.fillStyle='#f3f8fc';for(const row of rs){c.fillText(row,tx,y);y+=size*1.22;}y+=105;
  }
  // Large, quiet white technical panel with a subtle engineering grid.
  const px=2490,py=360,pw=1210,ph=1550;
  c.fillStyle='#e9f0f5';c.fillRect(px,py,pw,ph);
  c.strokeStyle='#d2dfe9';c.lineWidth=3;
  for(let x=px+40;x<px+pw;x+=100)line(c,[[x,py+20],[x,py+ph-20]],'#d2dfe9',2);
  for(let y=py+40;y<py+ph;y+=100)line(c,[[px+20,y],[px+pw-20,y]],'#d2dfe9',2);
  if(drawings.length){
   const rowH=ph/drawings.length;
   for(let j=0;j<drawings.length;j++){
    const d=drawings[j],dy=py+j*rowH;
    if(d.image){
     const hAvail=rowH-115,k=Math.min((pw-34)/d.image.width,hAvail/d.image.height),dw=d.image.width*k,dh=d.image.height*k;
     c.drawImage(d.image,px+(pw-dw)/2,dy+15+(hAvail-dh)/2,dw,dh);
    }else{
     c.save();c.translate(px+18,dy+24);schematic(c,index,pw-36,rowH-130);c.restore();
    }
    let fs=76;do{c.font='bold '+fs+'px '+FONT;if(c.measureText(d.name).width<pw-48)break;fs-=2;}while(fs>45);
    txt(c,d.name,px+pw/2,dy+rowH-69,fs);
    if(j<drawings.length-1)line(c,[[px+35,dy+rowH],[px+pw-35,dy+rowH]],'#9ab4c7',4);
   }
  }else{c.save();c.translate(px+10,py+10);schematic(c,index,pw-20,ph-20);c.restore();}
  c.fillStyle=read?'#153e34':'#203b51';c.fillRect(0,1970,W,190);
  c.fillStyle=read?'#b3f2d2':'#e1f0fb';c.textAlign='left';c.textBaseline='middle';c.font='bold 100px '+FONT;c.fillText(read?'✓ Lernziele gelesen':'Anklicken, wenn gelesen',137,2064);
  tex.needsUpdate=true;
 }
 paint();
 return {group,display,texture:tex,canvas:cv,refresh(value){read=value;paint();},setDrawings(d){drawings=d;paint();}};
}
