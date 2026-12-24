import {THREE,EYE} from './engine.js?v=5.25';
import {FOOT_LENGTH,FOOT_WIDTH,createFootstepTracker,projectFootprint} from './lunar-footprint-geometry.js?v=1.40';

// Apollo overshoe impression: rounded toe, narrower heel, broad transverse
// ribs, dark compressed grooves and a rough powder rim. No photographic
// background rectangle or drawn shoe outline is projected onto the soil.
function apolloTread(){
 const cv=document.createElement('canvas');cv.width=192;cv.height=384;
 const c=cv.getContext('2d');c.clearRect(0,0,192,384);
 let seed=19690720;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function shape(){
  c.beginPath();c.moveTo(99,12);c.bezierCurveTo(39,10,22,27,20,65);
  c.bezierCurveTo(11,119,31,182,37,224);c.bezierCurveTo(46,271,31,327,46,353);
  c.bezierCurveTo(66,376,125,378,145,351);c.bezierCurveTo(165,314,150,273,155,219);
  c.bezierCurveTo(162,178,180,104,168,53);c.bezierCurveTo(161,21,132,11,99,12);c.closePath();
 }
 c.save();shape();c.shadowBlur=10;c.shadowColor='rgba(42,39,37,.52)';c.fillStyle='rgba(48,45,42,.72)';c.fill();c.restore();
 c.save();shape();c.clip();
 // The sole is compressed, with deep shaded impressions between the
 // transverse bars; irregular grain shading mimics broken regolith edges.
 const shade=c.createLinearGradient(0,0,192,0);shade.addColorStop(0,'rgba(39,36,34,.80)');shade.addColorStop(.12,'rgba(79,75,70,.86)');shade.addColorStop(.75,'rgba(69,65,61,.80)');shade.addColorStop(1,'rgba(34,32,29,.86)');c.fillStyle=shade;c.fillRect(0,0,192,384);
 for(let j=0;j<10;j++){
  const y=28+j*33+Math.sin(j*.51)*2;
  c.save();c.translate(96,y);c.rotate(-.035+Math.sin(j*.7)*.013);
  c.fillStyle='rgba(179,173,163,.88)';c.beginPath();c.roundRect(-82,-2,164,16,4);c.fill();
  c.fillStyle='rgba(218,209,193,.66)';c.fillRect(-82,0,164,4);
  c.fillStyle='rgba(38,34,31,.84)';c.fillRect(-82,15,164,9);
  c.restore();
 }
 for(let i=0;i<12500;i++){
  const x=rnd()*192,y=rnd()*384,s=.7+rnd()*2.2;
  c.fillStyle=rnd()<.52?'rgba(34,31,28,.18)':'rgba(200,195,182,.18)';c.fillRect(x,y,s,s*.72);
 }
 c.restore();
 // Loose material at the rim is subtle, never a rectangular sticker.
 c.save();shape();c.strokeStyle='rgba(166,158,147,.30)';c.lineWidth=3.4;c.stroke();c.restore();
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;return tex;
}

export function installLunarFootprints(engine,level,BASE){
 const {world,physics,base}=level,terrain=world.terrain,grid=terrain.userData.terrainGrid;
 const surface={...grid,positions:terrain.geometry.attributes.position.array,normals:terrain.geometry.attributes.normal.array};
 const root=new THREE.Group();root.name='Fussabdrücke des Spielers';world.root.add(root);
 const material=new THREE.MeshStandardMaterial({map:apolloTread(),transparent:true,alphaTest:.025,depthWrite:false,roughness:1,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:THREE.DoubleSide});
 const BATCH_VERTICES=24576,batches=[];let batch=null,count=0,disposed=false;
 const newBatch=()=>{
  const g=new THREE.BufferGeometry(),p=new THREE.BufferAttribute(new Float32Array(BATCH_VERTICES*3),3),n=new THREE.BufferAttribute(new Float32Array(BATCH_VERTICES*3),3),uv=new THREE.BufferAttribute(new Float32Array(BATCH_VERTICES*2),2);
  for(const a of [p,n,uv])a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position',p);g.setAttribute('normal',n);g.setAttribute('uv',uv);g.setDrawRange(0,0);
  const mesh=new THREE.Mesh(g,material);mesh.name='Mondspur · Abschnitt '+(batches.length+1);mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=2;mesh.raycast=()=>{};root.add(mesh);
  batch={g,p,n,uv,used:0};batches.push(batch);return batch;
 };
 function exposed(x,z){
  // The pressure cabin, access ramp, niche, stairway, tubes and boarding
  // platform are not regolith. No footprint is ever deposited on them.
  if(Math.abs(x)<BASE.half&&z>=BASE.front&&z<=BASE.back)return false;
  if(Math.abs(x)<1.31&&z>=13.25&&z<=BASE.back)return false;
  if(x>=1.31&&x<3.07&&z>=16.68&&z<=19.32)return false;
  if(level.departure?.contains(x,z))return false;
  return Math.abs(base.floorAt(x,z)-world.height(x,z))<.025;
 }
 function append(foot){
  if(!exposed(foot.x,foot.z))return;
  // Refuse partial prints that would straddle the ramp or cabin edge.
  for(const f of [-1,1])for(const s of [-1,1]){
   const x=foot.x+foot.dx*f*FOOT_LENGTH/2-foot.dz*s*FOOT_WIDTH/2,z=foot.z+foot.dz*f*FOOT_LENGTH/2+foot.dx*s*FOOT_WIDTH/2;
   if(!exposed(x,z))return;
  }
  const verts=projectFootprint(surface,foot);if(!verts.length)return;
  for(let k=0;k<verts.length;k+=3){
   if(!batch||batch.used+3>BATCH_VERTICES)newBatch();
   const b=batch;
   for(let j=k;j<k+3;j++){
    const [u,v,x,y,z,nx,ny,nz]=verts[j],i=b.used++;
    b.p.setXYZ(i,x,y+.0015,z);b.n.setXYZ(i,nx,ny,nz);b.uv.setXY(i,u,v);
   }
   b.g.setDrawRange(0,b.used);b.p.needsUpdate=b.n.needsUpdate=b.uv.needsUpdate=true;
  }
  count++;
 }
 const tracker=createFootstepTracker(append),movement=engine.surfaceMovement;
 function eligible(){
  return level.wearingSuit&&level.lem?.mode==='ground'&&!engine.labWork&&!engine.dialogOpen&&(engine.state==='playing'||engine.state==='escaping');
 }
 function soilContact(p){
  return exposed(p.x,p.z)&&Math.abs(physics.velocity)<1e-6&&Math.abs(physics.feet-world.height(p.x,p.z))<=.025&&Math.abs(p.y-EYE-physics.feet)<.04;
 }
 function move(dt){
  const start=engine.camera.position.clone(),allowed=eligible(),fromContact=allowed&&soilContact(start);
  const airborne=allowed&&exposed(start.x,start.z)&&!fromContact&&Math.abs(physics.velocity)>1e-6;
  movement?.(dt);
  if(!allowed||!eligible()){tracker.reset();return;}
  const end=engine.camera.position,toContact=soilContact(end);
  tracker.advance(start,end,{fromContact,toContact,landing:airborne&&toContact,fallbackHeading:{x:-Math.sin(engine.yaw),z:-Math.cos(engine.yaw)}});
 }
 engine.surfaceMovement=move;
 return {root,get count(){return count;},dispose(){
  if(disposed)return;disposed=true;if(engine.surfaceMovement===move)engine.surfaceMovement=movement;
  root.removeFromParent();for(const b of batches)b.g.dispose();material.map.dispose();material.dispose();batches.length=0;tracker.reset();
 }};
}
