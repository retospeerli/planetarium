// Rounded, thin laminated worktops on real four-leg or braced tubular frames.
// A single geometry per top, correct working height; no heavy block pedestal.
import * as THREE from 'three';
function box(w,h,d,m,x=0,y=0,z=0){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o;}
const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.58,...extra});
export function roundedSlab(w,h,d,m,r=.055){
 const s=new THREE.Shape(),x=w/2-.006,z=d/2-.006; r=Math.min(r,x,z);
 s.moveTo(-x+r,-z);s.lineTo(x-r,-z);s.quadraticCurveTo(x,-z,x,-z+r);s.lineTo(x,z-r);s.quadraticCurveTo(x,z,x-r,z);s.lineTo(-x+r,z);s.quadraticCurveTo(-x,z,-x,z-r);s.lineTo(-x,-z+r);s.quadraticCurveTo(-x,-z,-x+r,-z);
 const bevel=Math.min(.006,h*.18),g=new THREE.ExtrudeGeometry(s,{depth:h-2*bevel,steps:1,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:8});
 g.translate(0,0,-(h-2*bevel)/2);g.rotateX(-Math.PI/2);const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o;
}
export function tableFrame(w,d,height=.80,{topColor=0xc0c9ca,frameColor=0x657784,topMaterial=null,frameMaterial=null,thickness=.045,frontApron=false}={}){
 const group=new THREE.Group(),top=topMaterial??M(topColor,{roughness:.48,metalness:.12}),steel=frameMaterial??M(frameColor,{metalness:.57,roughness:.39}),rubber=M(0x333b40);
 const worktop=roundedSlab(w,thickness,d,top);worktop.position.y=height-thickness/2;group.add(worktop);
 const span=w>3.8?[-w/2+.16,0,w/2-.16]:[-w/2+.13,w/2-.13],zs=[-d/2+.12,d/2-.12],legH=height-thickness-.035;
 for(const x of span)for(const z of zs){
  const leg=new THREE.Mesh(new THREE.CylinderGeometry(.030,.024,legH,16),steel);leg.position.set(x,.028+legH/2,z);leg.castShadow=leg.receiveShadow=true;group.add(leg);
  const foot=new THREE.Mesh(new THREE.CylinderGeometry(.038,.038,.025,16),rubber);foot.position.set(x,.013,z);group.add(foot);
 }
 const yy=height-thickness-.034;for(const z of zs)group.add(box(w-.22,.047,.037,steel,0,yy,z));
 for(const x of span){group.add(box(.038,.047,d-.22,steel,x,yy,0));group.add(box(.032,.030,d-.22,steel,x,.17,0));}
 if(frontApron){const rail=roundedSlab(w-.055,.018,.40,steel,.018);rail.rotation.x=Math.PI/2;rail.position.set(0,.49,d/2-.035);group.add(rail);}
 return group;
}
