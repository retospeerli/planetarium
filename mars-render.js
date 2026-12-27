import {createExteriorFinish} from './mars-exterior.js?v=1.77';
import {THREE,box} from './engine.js?v=5.25';
import {roundedSlab,tableFrame} from './lab-furniture.js?v=1.27';
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),PI=Math.PI;
export const ease=t=>{t=THREE.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
export function createMarsKit(engine,world,{weathered=true}={}){
 const exterior=weathered?createExteriorFinish():null;
 const M=(c,extra={})=>new THREE.MeshStandardMaterial({color:c,roughness:.56,...extra});
 // Small-scale finish maps for powder-coated alloy, brushed metal and grip flooring.
 function finish(kind){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),im=g.createImageData(256,256);let seed=92481;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rows=Array.from({length:256},()=>rng());
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4;
   const grip=kind==='floor'?9*Math.sin(x*Math.PI/4)*Math.sin(y*Math.PI/4):0;
   const brush=kind==='steel'?18*(rows[y]-.5):0;
   const a=225+brush+grip+(rng()-.5)*(kind==='floor'?25:14);
   im.data[i]=im.data[i+1]=im.data[i+2]=a;im.data[i+3]=255;}
  g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.colorSpace=THREE.NoColorSpace;t.anisotropy=Math.min(8,engine.renderer.capabilities.getMaxAnisotropy());return t;
 }
 const coat=finish('coat'),brushed=finish('steel'),grip=finish('floor');
 const mat={
  shell:M(0xc5cbcb,{metalness:.12,roughness:.66,roughnessMap:coat,bumpMap:coat,bumpScale:.008,envMapIntensity:.55,fog:false}),edge:M(0x7c847e,{metalness:.68,roughness:.34,fog:false}),
  dark:M(0x263136,{metalness:.28,roughness:.58,fog:false}),gasket:M(0x11191b,{roughness:.81,fog:false}),
  steel:M(0x9ba5a5,{metalness:.76,roughness:.36,bumpMap:brushed,bumpScale:.004,fog:false}),floor:M(0x56636a,{roughness:.83,bumpMap:grip,bumpScale:.018,fog:false}),
  seam:M(0x4d585b,{roughness:.71,fog:false}),orange:M(0xb96330,{roughness:.48,metalness:.12,fog:false}),
  white:M(0xdce2e0,{roughness:.58,bumpMap:coat,bumpScale:.004,fog:false}),fabric:M(0x9ca7a1,{roughness:.94,fog:false}),
  soil:M(0x71503a,{roughness:1}),deepSoil:M(0x4a3826,{roughness:1,fog:false}),
  grow:M(0xa6cfee,{emissive:0xccdcff,emissiveIntensity:2.1,fog:false}),
  plantPink:M(0xffa8e1,{emissive:0xff57c0,emissiveIntensity:3.5,fog:false}),
  plantBlue:M(0xc5acff,{emissive:0x8655ff,emissiveIntensity:2.8,fog:false}),
  warm:M(0xffd2a2,{emissive:0xffbd78,emissiveIntensity:1.7,fog:false}),
  teal:M(0x366773,{metalness:.35,fog:false}),
  glass:new THREE.MeshPhysicalMaterial({color:0xf0fbff,metalness:0,roughness:.027,transmission:.99,thickness:.06,ior:1.47,clearcoat:1,clearcoatRoughness:.035,side:THREE.DoubleSide,envMapIntensity:.82,fog:false}),
  vessel:new THREE.MeshPhysicalMaterial({color:0xeffaff,metalness:0,roughness:.023,transmission:.99,thickness:.025,ior:1.46,clearcoat:1,side:THREE.DoubleSide,envMapIntensity:.75,fog:false})
 };
 function mesh(root,g,m,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=m.transmission==null||m.transmission===0;o.receiveShadow=true;root.add(o);return o;}
 function b(root,w,h,d,m,x=0,y=0,z=0){const o=box(w,h,d,m,x,y,z);o.castShadow=true;o.receiveShadow=true;root.add(o);return o;}
 function slab(root,w,h,d,m,x,y,z,r=.06){const o=roundedSlab(w,h,d,m,r);o.position.set(x,y,z);root.add(o);return o;}
 function cyl(root,r,h,m,x=0,y=0,z=0,axis='y',r2=r){const o=mesh(root,new THREE.CylinderGeometry(r,r2,h,32),m,x,y,z);if(axis==='x')o.rotation.z=PI/2;if(axis==='z')o.rotation.x=PI/2;return o;}
 function ring(root,r,t,m,x=0,y=0,z=0,axis='z'){const o=mesh(root,new THREE.TorusGeometry(r,t,12,64),m,x,y,z);if(axis==='y')o.rotation.x=PI/2;if(axis==='x')o.rotation.y=PI/2;return o;}
 function rod(root,a,c,r,m=mat.steel){const d=c.clone().sub(a),o=cyl(root,r,d.length(),m);o.position.copy(a).lerp(c,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;}
 function tube(root,points,r,m=mat.dark){return mesh(root,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),Math.max(16,points.length*8),r,10,false),m);}
 function group(root,x=0,y=0,z=0,yaw=0){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=yaw;root.add(g);return g;}
 function collider(o){o.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(o);if(!b.isEmpty())engine.furniture.push(b);return b;}
 function aabb(x,y,z,w,h,d){const q=new THREE.Box3().setFromCenterAndSize(V(x,y,z),V(w,h,d));engine.furniture.push(q);return q;}
 function bolt(root,x,y,z,axis='z',r=.025){return cyl(root,r,.018,mat.steel,x,y,z,axis);}
 function light(root,x,y,z,watts=16,color=0xe0f3ff,dist=7){const l=new THREE.PointLight(color,watts,dist,2);l.position.set(x,y,z);root.add(l);return l;}
 function screen(root,w,h,x,y,z,title,lines=[]){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const c=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
  const g=group(root,x,y,z);b(g,w+.06,h+.06,.07,mat.dark);const plane=mesh(g,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,fog:false}),0,0,.038);
  let key='';const set=(heading,rows=[])=>{const k=heading+JSON.stringify(rows);if(k===key)return;key=k;
   c.fillStyle='#091619';c.fillRect(0,0,1024,512);c.strokeStyle='#193c40';c.lineWidth=1;for(let i=0;i<16;i++){c.beginPath();c.moveTo(i*68,0);c.lineTo(i*68,512);c.stroke();}for(let i=0;i<8;i++){c.beginPath();c.moveTo(0,i*68);c.lineTo(1024,i*68);c.stroke();}
   c.fillStyle='#16393f';c.fillRect(0,0,1024,86);c.fillStyle='#c4f7f3';c.font='bold 48px sans-serif';c.fillText(heading,30,58,960);
   c.font='38px monospace';rows.forEach((s,i)=>{c.fillStyle=i===rows.length-1?'#b6e4a8':'#b2d8d7';c.fillText(s,30,144+i*68,958);});tex.needsUpdate=true;
  };set(title,lines);return {root:g,plane,set};
 }
 function table(root,w,d,x,y,z,yaw=0){const g=tableFrame(w,d,.91,{topMaterial:mat.white,frameMaterial:mat.steel,thickness:.048});g.position.set(x,y,z);g.rotation.y=yaw;root.add(g);collider(g);return g;}
 function keyboard(root,x,y,z){const g=group(root,x,y,z);slab(g,.55,.025,.20,mat.dark,0,0,0,.024);for(let row=0;row<4;row++)for(let i=0;i<15;i++)b(g,.029,.009,.030,mat.seam,(i-7)*.034,.018,(row-1.5)*.043);return g;}
 function chair(root,x,y,z,yaw=0){const g=group(root,x,y,z,yaw);cyl(g,.052,.45,mat.steel,0,.25,0);for(let i=0;i<5;i++){const a=2*PI*i/5;rod(g,V(0,.07,0),V(.31*Math.cos(a),.07,.31*Math.sin(a)),.028,mat.steel);cyl(g,.052,.04,mat.gasket,.31*Math.cos(a),.053,.31*Math.sin(a),'x');}slab(g,.51,.12,.47,mat.fabric,0,.48,0,.09);rod(g,V(-.16,.47,-.2),V(-.16,.78,-.25),.024);rod(g,V(.16,.47,-.2),V(.16,.78,-.25),.024);const back=slab(g,.48,.09,.46,mat.fabric,0,.77,-.24,.09);back.rotation.x=PI/2-.12;collider(g);return g;}
 return {exterior,M,mat,mesh,b,slab,cyl,ring,rod,tube,group,collider,aabb,bolt,light,screen,table,keyboard,chair};
}
