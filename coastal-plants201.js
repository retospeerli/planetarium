import {THREE} from './engine.js?v=5.25';
import {rng} from './coastal-materials201.js?v=2.01';
const T=Math.PI*2,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const green=new THREE.Color(0x4b6234),gold=new THREE.Color(0xb8aa67),rootGreen=new THREE.Color(0x283b23);
function geometry(type,seed,far=false){
 const r=rng(seed),p=[],c=[],ix=[];
 function vertex(v,col){const i=p.length/3;p.push(v.x,v.y,v.z);c.push(col.r,col.g,col.b);return i;}
 function tri(a,b,d){ix.push(a,b,d);}
 function leaf(origin,dir,length,width,bend,base,tip,steps=5,fold=.14){
  const side=V(-dir.z,0,dir.x).normalize();let prev=null;
  for(let k=0;k<=steps;k++){const t=k/steps,w=width*(.18+.82*Math.sin(Math.PI*Math.pow(t,.60)))*Math.max(.015,1-t*.91);const center=origin.clone().addScaledVector(dir,length*t);center.y-=bend*t*t;
   const col=base.clone().lerp(tip,t*.85);const a=vertex(center.clone().addScaledVector(side,-w),col.clone().multiplyScalar(.88)),m=vertex(center.clone().add(V(0,w*fold,0)),col),b=vertex(center.clone().addScaledVector(side,w),col.clone().multiplyScalar(.94));
   if(prev){tri(prev[0],a,prev[1]);tri(prev[1],a,m);tri(prev[1],m,prev[2]);tri(prev[2],m,b);}prev=[a,m,b];
  }
 }
 function branch(a,b,r0,r1,col){const axis=b.clone().sub(a).normalize(),u=V(0,1,0).cross(axis);if(u.lengthSq()<.001)u.set(1,0,0);u.normalize();const v=axis.clone().cross(u);let first=p.length/3;
  for(let j=0;j<=1;j++)for(let k=0;k<5;k++){const a0=k*T/5,rad=j?r1:r0;vertex((j?b:a).clone().addScaledVector(u,Math.cos(a0)*rad).addScaledVector(v,Math.sin(a0)*rad),col.clone().multiplyScalar(j?1.15:.83));}
  for(let k=0;k<5;k++){let l=(k+1)%5;tri(first+k,first+l,first+k+5);tri(first+l,first+l+5,first+k+5);}
 }
 if(type==='grass'){
  for(let j=0;j<(far?6:12);j++){const a=r()*T,rad=Math.sqrt(r())*.12;const len=.6+r()*.48,dir=V(Math.cos(a)*(.13+r()*.38),.86+r()*.12,Math.sin(a)*(.13+r()*.38)).normalize();const base=rootGreen.clone().lerp(gold,r()*.23),tip=green.clone().lerp(gold,.3+r()*.67);leaf(V(Math.cos(a)*rad,0,Math.sin(a)*rad),dir,len,.026+r()*.021,.14+r()*.14,base,tip,far?2:4);}
 }else if(type==='shrub'){
  const bark=new THREE.Color(0x59462d);branch(V(0,0,0),V(.02,.53,.02),.031,.012,bark);
  for(let j=0;j<(far?4:8);j++){const a=j*2.399+r()*.5,y=.22+r()*.3;const start=V(0,y,0),end=V(Math.cos(a)*(.22+r()*.26),.54+r()*.41,Math.sin(a)*(.22+r()*.26));branch(start,end,.012,.004,bark);
   for(let k=0;k<(far?3:5);k++){const t=.36+k*(far?.27:.15),side=a+(k%2?1:-1)*(.58+r()*.8),o=start.clone().lerp(end,t),e=o.clone().add(V(Math.cos(side)*.17,.11+r()*.09,Math.sin(side)*.17));branch(o,e,.005,.0018,bark);
    for(let l=0;l<(far?3:6);l++){const aa=side+(l%2?1:-1)*(.55+l*.27)+r()*.4;leaf(o.clone().lerp(e,.32+l*(far?.26:.13)),V(Math.cos(aa),.35+r()*.4,Math.sin(aa)).normalize(),.18+r()*.13,.060+r()*.019,.045,rootGreen.clone().lerp(green,.6),green.clone().lerp(gold,.1+r()*.36),far?1:2,.2);}
   }
  }
 }else{
  branch(V(0,0,0),V(0,.28,0),.078,.042,new THREE.Color(0x665136));
  for(let j=0;j<(far?5:9);j++){const a=j*2.399+r()*.27;const origin=V(0,.24+r()*.10,0),dir=V(Math.cos(a)*.65,.6+r()*.45,Math.sin(a)*.65).normalize();const end=origin.clone().addScaledVector(dir,.75);branch(origin,end,.014,.003,new THREE.Color(0x69723a));
   const side=V(-dir.z,0,dir.x).normalize(),base=origin.clone().addScaledVector(dir,.28);
   for(let k=0;k<(far?7:13);k++){const theta=(k/(far?6:12)-.5)*2.35,d=dir.clone().multiplyScalar(Math.cos(theta)).addScaledVector(side,Math.sin(theta)).normalize();leaf(base,d,.53+.15*Math.cos(theta),.074,.06+r()*.05,rootGreen.clone().lerp(green,.45),green.clone().lerp(gold,.11+r()*.25),far?2:4,.3);}
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function growCoast(root,{height,roadDist,padDistance,coastX,field,waterY,camera}){
 const time={value:0},thrust={value:0},r=rng(219813),obj=new THREE.Object3D();
 const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.88,vertexColors:true,side:THREE.DoubleSide});
 mat.customProgramCacheKey=()=> 'coastal-wind-sss201';
 mat.onBeforeCompile=s=>{
  s.uniforms.windTime=time;s.uniforms.windThrust=thrust;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float windTime,windThrust;').replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 base=instanceMatrix[3].xyz;float w=pow(max(0.,position.y),1.65);
   float gust=sin(windTime*1.17+base.x*.042+base.z*.031)+.36*sin(windTime*2.3+base.z*.17);
   vec2 dir=normalize(vec2(.8,.46));vec2 push=normalize(base.xz+vec2(.01))*windThrust*exp(-length(base.xz)*.018)*.35;
   vec3 wind=vec3(dir.x*gust*.055+push.x,0.,dir.y*gust*.055+push.y);
   vec3 local=transpose(mat3(instanceMatrix))*wind;transformed+=w*local/max(.1,length(instanceMatrix[0].xyz));
  `);
  // Leaf backlighting: restrained transmission of direct sunlight only.
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS > 0
   float trans=pow(max(0.,dot(-normal,directionalLights[0].direction)),1.7);
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*trans*.10;
   #endif`);
 };
 const entries=[[],[],[]],allowed=(x,z,margin)=>padDistance(x,z)>3+margin&&roadDist(x,z)>1.4+margin&&height(x,z)>waterY+.13&&coastX(z)-x>3;
 function place(k,x,z,scale){if(!allowed(x,z,k===0?.1:scale*.45))return false;entries[k].push({x,z,y:height(x,z)-.035,s:scale,a:r()*T,t:.72+r()*.38});return true;}
 // Low roadside & foreshore colonies, irregular belts and clustered thickets.
 // Each batch is a real 3D mesh (not a textured rectangle).
 for(let k=0;k<3;k++){const count=[12000,2520,1180][k];let tries=0;
  // Visible natural colonies around the drive corridor. A patch contains
  // dozens of blades rather than scattered solitary tufts across kilometres.
  const targetNear=[7100,780,360][k];let nearTries=0;
  const colonies=Array.from({length:k===0?205:k===1?70:42},()=>{
    const t=r(),side=r()<.5?-1:1,dist=8+r()*(k===0?20:49);
    return {cx:10+72*t+side*.917*dist,cz:23+165*t-side*.400*dist,spread:1.5+r()*(k===0?5:8)};
  });
  while(entries[k].length<targetNear&&nearTries++<targetNear*45){
   const p=colonies[Math.floor(r()*colonies.length)],a=r()*T,d=Math.sqrt(r())*p.spread;
   const x=p.cx+Math.cos(a)*d,z=p.cz+Math.sin(a)*d;
   const s=k===0?.31+r()*.71:k===1?.83+r()*1.16:.72+r()*1.22;place(k,x,z,s);
  }
  while(entries[k].length<count&&tries++<count*95){
   let x,z;
   if(r()<.48){x=(r()-.5)*520;z=-235+r()*690;}
   else{x=-860+r()*1410;z=(r()-.5)*1600;}
   const d=roadDist(x,z),h=height(x,z),shore=coastX(z)-x,cluster=field(x*.024+23,z*.024-34),patch=field(x*.11+5,z*.11-17);
   const edge=d<19&&d>1.4,wet=h<waterY+.82,sea=shore<45;
   const probability=k===0?(edge?.85:wet||sea?.70:.11+.48*cluster*patch):k===1?(edge?.18:.025+.69*cluster*cluster*patch):(sea||wet?.42:.03+.32*cluster*patch);
   if(r()>probability)continue;
   const s=k===0?.24+r()*.62:k===1?.54+r()*1.08:.58+r()*1.10;place(k,x,z,s);
  }
 }
 // Partition into 128-m tiles so distant tiles get frustum culled.
 const names=['Dünengras und Schilf','Verästelte Küstensträucher','Fächerpalmen'];
 let total=0;const geos=[],lod=[];let lodClock=0;
 for(let k=0;k<3;k++){
  const geo=geometry(['grass','shrub','palmetto'][k],778+k*31);const low=geometry(['grass','shrub','palmetto'][k],778+k*31,true);geos.push(geo,low);const tiles=new Map();
  for(const e of entries[k]){const a=Math.floor(e.x/64),b=Math.floor(e.z/64),key=a+','+b;if(!tiles.has(key))tiles.set(key,[]);tiles.get(key).push(e);}
  for(const data of tiles.values()){const close=data.some(d=>Math.hypot(d.x-33,d.z-100)<150);const batch=new THREE.InstancedMesh(close?geo:low,mat,data.length);
   batch.name='KSC · '+names[k];batch.castShadow=k!==0&&data.some(d=>Math.hypot(d.x,d.z)<115);batch.receiveShadow=true;batch.raycast=()=>{};
   for(let i=0;i<data.length;i++){const d=data[i];obj.position.set(d.x,d.y,d.z);obj.rotation.set(0,d.a,0);obj.scale.set(d.s*(.85+r()*.30),d.s,d.s*(.85+r()*.30));obj.updateMatrix();batch.setMatrixAt(i,obj.matrix);batch.setColorAt(i,new THREE.Color(d.t,d.t*.99,d.t*.94));}
   batch.computeBoundingSphere();batch.boundingSphere.radius+=2;root.add(batch);lod.push({batch,geo,low});total+=data.length;
  }
 }
 // Fine rock fragments on the dry verge (no block-shaped plants).
 const rockGeo=new THREE.IcosahedronGeometry(1,0),rockMat=new THREE.MeshStandardMaterial({color:0x9c9583,roughness:.96});
 const rocks=new THREE.InstancedMesh(rockGeo,rockMat,1800);rocks.count=0;rocks.name='KSC · Kies und Muschelkalk';rocks.receiveShadow=true;rocks.raycast=()=>{};
 for(let i=0;i<50000&&rocks.count<1800;i++){const x=(r()-.5)*580,z=(r()-.5)*620;if(!allowed(x,z,.35)||roadDist(x,z)>12&&coastX(z)-x>30)continue;const size=.045+r()**3*.20;obj.position.set(x,height(x,z)+size*.15,z);obj.rotation.set(r()*T,r()*T,r()*T);obj.scale.set(size,size*.5,size*(.65+r()*.55));obj.updateMatrix();rocks.setMatrixAt(rocks.count,obj.matrix);rocks.setColorAt(rocks.count,new THREE.Color(.6+r()*.4,.62+r()*.36,.57+r()*.33));rocks.count++;}
 rocks.computeBoundingSphere();root.add(rocks);
 return {count:total,update(dt,state){time.value+=dt;thrust.value=state?.fire?state.thrust*Math.max(0,1-state.height/100):0;
  lodClock+=dt;if(camera&&lodClock>.22){lodClock=0;for(const {batch,geo,low} of lod){const d=batch.boundingSphere.center.distanceTo(camera.position)-batch.boundingSphere.radius;const detailed=batch.geometry===geo;batch.geometry=d<(detailed?78:64)?geo:low;}}},dispose(){for(const g of geos)g.dispose();}};
}
