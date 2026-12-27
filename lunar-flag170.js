import {THREE} from './engine.js?v=5.25';
export const LUNAR_FLAG_SITE=Object.freeze({x:-7.65,z:-2.25,r:3.0});
export const FLAG_IMAGE='./assets/level4/Swiss-flag-original.webp';
export const FLAG_DIMENSIONS=Object.freeze({width:1.20,height:1.20,pole:2.52,top:2.28,embedded:.24});
const S=FLAG_DIMENSIONS,PI=Math.PI,clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t);};
// A fabric plane, not a rigid waving billboard. The horizontal support and
// the sleeve at the mast fix the entire top edge and left edge. The free
// lower/right edges keep their folds when all movement has stopped.
export function clothPoint(u,v,elapsed,open=1){
 const f=clamp(open),free=Math.pow(u,.77)*Math.pow(v,.86),damping=elapsed>=14?0:Math.exp(-Math.max(0,elapsed)*.45)*(1-ease((elapsed-11)/3));
 const folds=free*(.052*Math.sin(2*PI*(u*2.35+v*.16))+.023*Math.sin(2*PI*(u*4.15-v*.29)+.5));
 const wave=free*damping*(.19*Math.sin(5.15*elapsed-8.0*u+2.2*v)+.055*Math.sin(9.0*elapsed-14.5*u+5.0*v));
 return [u*S.width*f,-v*S.height+free*.025*Math.sin(PI*u)*v,(folds+wave)*f];
}
function tube(parent,r,len,mat,x,y,z,axis='y'){
 const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,20),mat);
 mesh.position.set(x,y,z);if(axis==='x')mesh.rotation.z=-PI/2;
 mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
export function buildLunarFlag(engine,world,{wearingSuit,notice,image=FLAG_IMAGE}){
 const site=LUNAR_FLAG_SITE;
 const root=new THREE.Group();root.name='Bonusmission · Schweizer Flagge';root.position.set(site.x,world.height(site.x,site.z),site.z);root.rotation.y=.14;world.root.add(root);
 const mast=new THREE.Group();mast.name='Apollo-Fahnenmast mit Querträger';root.add(mast);
 const alloy=new THREE.MeshStandardMaterial({color:0xb6bbc0,metalness:.78,roughness:.39});
 const grip=new THREE.MeshStandardMaterial({color:0x4e5358,metalness:.2,roughness:.76});
 const red=new THREE.MeshStandardMaterial({color:0x9d0812,roughness:.88});
 const clothMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.91,metalness:0,side:THREE.DoubleSide});
 // Use the supplied photograph itself; exclude only its white background and
 // the eyelet strip via UVs. The cross and red fabric are the original pixels.
 let alive=true;
 const tex=new THREE.TextureLoader().load(image,t=>{if(!alive)return;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,engine.renderer.capabilities.getMaxAnisotropy());},undefined,()=>{if(alive){console.error('Schweizer Flagge: Originalbild fehlt:',image);notice('Bonusmission','Das Schweizer Flaggenbild konnte nicht geladen werden.');}});
 tex.colorSpace=THREE.SRGBColorSpace;clothMat.map=tex;
 tube(mast,.021,S.pole,alloy,0,S.pole*.5,0);
 tube(mast,.034,.29,grip,0,.68,0);
 for(const h of [.86,1.53,2.28])tube(mast,.03,.085,alloy,0,h,0);
 const point=new THREE.Mesh(new THREE.ConeGeometry(.028,.14,20),alloy);point.rotation.x=PI;point.position.y=-.07;point.castShadow=true;mast.add(point);
 const upper=new THREE.Group();upper.position.set(0,S.top,0);mast.add(upper);
 const bar=tube(upper,.014,S.width+.06,alloy,(S.width+.06)/2,0,0,'x');
 const latch=new THREE.Mesh(new THREE.SphereGeometry(.036,18,10),alloy);latch.castShadow=true;upper.add(latch);
 // Folded cloth visible as a red fabric roll along the upper shaft.
 const roll=tube(mast,.074,1.18,red,0,S.top-.59,0);
 for(const y of [S.top-.19,S.top-.96])tube(mast,.08,.055,grip,0,y,0);
 const n=34,m=34,geo=new THREE.PlaneGeometry(S.width,S.height,n,m);
 const pos=geo.attributes.position,uv=geo.attributes.uv;
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const k=j*(n+1)+i,u=i/n,v=j/m;uv.setXY(k,.043+.929*u,.025+.950*(1-v));
 }
 uv.needsUpdate=true;pos.setUsage(THREE.DynamicDrawUsage);
 // Local +Y upwards; the cloth is suspended from the rod, not from its centre.
 const cloth=new THREE.Mesh(geo,clothMat);cloth.position.x=.022;cloth.position.y=-.012;cloth.name='Schweizer Flagge · gefaltetes Tuch';
 cloth.castShadow=cloth.receiveShadow=true;cloth.frustumCulled=false;upper.add(cloth);
 function shape(t,open){
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const u=i/n,v=j/m,k=j*(n+1)+i;pos.setXYZ(k,...clothPoint(u,v,t,open));}
  pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
 }
 shape(14,1);
 let phase='ready',time=0,planted=false,collider=null;
 mast.rotation.z=PI/2;mast.position.y=.12;upper.rotation.z=-PI/2;cloth.visible=false;bar.visible=false;
 // The real rolled flag and pole can be clicked from crouch-free standing
 // player height; the invisible proxy covers only the visible kit.
 const proxy=new THREE.Mesh(new THREE.BoxGeometry(.25,2.64,.28),new THREE.MeshBasicMaterial({visible:false}));
 proxy.position.y=1.24;mast.add(proxy);
 function click(){
  if(phase==='done'){notice('Bonusmission','Schweizer Flagge aufgestellt. Ohne Wind bleibt sie nach dem Ausschwingen ruhig.');return;}
  if(phase!=='ready')return;
  if(!wearingSuit()){notice('Bonusmission','Zum Aufstellen brauchst du den Raumanzug.');return;}
  if(engine.held||engine.labWork)return;
  time=0;phase='planting';notice('Bonusmission','Setze den Fahnenmast in den Regolith und klappe die Querstange aus.');
 }
 engine.register(root,{solid:false,interactive:true,silentClick:true,allowAfterComplete:true,hoverHint:'Schweizer Flagge aufstellen (Bonus)',onClick:click});
 function update(dt,active=true){
  if(!active||phase==='ready'||phase==='done')return;
  time+=Math.max(0,dt);
  const lift=ease(time/1.30),insert=ease((time-1.30)/.70);
  mast.rotation.z=(PI/2)*(1-lift);mast.position.y=.12+.46*lift-(.58+S.embedded)*insert;
  // Snap to the fully inserted ground position once, keeping only the shaft
  // as a collider (the overhanging textile is not an invisible wall).
  if(time>=2&&!planted){
   planted=true;mast.position.y=-S.embedded;
   collider=new THREE.Box3(new THREE.Vector3(site.x-.065,root.position.y,site.z-.065),new THREE.Vector3(site.x+.065,root.position.y+S.pole-S.embedded,site.z+.065));
   engine.furniture.push(collider);
  }
  const deploy=ease((time-2.0)/1.35);
  bar.visible=time>=2;bar.scale.y=Math.max(.001,deploy);
  // Tube was rotated, so length is its local Y scale. Its anchor stays
  // at the mast as it telescopes out to support the upper edge.
  bar.position.x=(S.width+.06)*deploy*.5;
  upper.rotation.z=0;
  roll.visible=time<3.30;roll.scale.x=roll.scale.z=Math.max(.10,1-deploy);
  cloth.visible=time>=2.06;
  if(cloth.visible)shape(Math.max(0,time-2.0),Math.max(.025,deploy));
  if(time>=3.35&&phase==='planting'){
   phase='settling';notice('Bonusmission erfüllt','Die Schweizer Flagge steht auf dem Mond. Das Tuch schwingt durch das Aufstellen noch nach – nicht durch Wind.');
   engine.objects.get(root).hoverHint='Schweizer Flagge · Bonus erfüllt';
  }
  if(time>=16){shape(14,1);phase='done';}
 }
 return {root,mast,cloth,bar,site,click,update,get complete(){return phase==='settling'||phase==='done';},get phase(){return phase;},dispose(){alive=false;if(collider){const i=engine.furniture.indexOf(collider);if(i>=0)engine.furniture.splice(i,1);}/* scene cleanup owns mesh materials and texture */}};
}
