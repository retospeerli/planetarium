// Shared museum push button: identical physical blue quiz control across Levels 1 and 3.
import {THREE} from './engine.js?v=5.25';
import {mat} from './astro-room.js?v=1.68';
export function tableQuestionButton(engine,parent,{x=.58,y=.805,z=.19,title='',icon='?',action,hoverHint}={}){
 const question=new THREE.Group();question.position.set(x,y,z);question.name=(icon==='?'?'Quiz · ':'Info · ')+title;parent.add(question);
 const housing=new THREE.Mesh(new THREE.CylinderGeometry(.174,.184,.045,48),mat(0x364b59,{metalness:.55,roughness:.35}));housing.position.y=.0225;question.add(housing);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 184px system-ui';ctx.fillStyle='#132c40';ctx.fillText(icon,128,134);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const markMat=new THREE.MeshBasicMaterial({map:tex,color:0x62bfff,toneMapped:false});
 const capMat=mat(0x55b7ff,{emissive:0x55b7ff,emissiveIntensity:.44,roughness:.35});
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.149,.149,.027,48),capMat);cap.position.y=.050;question.add(cap);
 const mark=new THREE.Mesh(new THREE.CircleGeometry(.142,48),markMat);mark.rotation.x=-Math.PI/2;mark.position.y=.064;question.add(mark);
 const halo=new THREE.PointLight(0x3e9fff,.18,.75,2);halo.position.y=.18;question.add(halo);
 let done=false;
 const update=(t,solved=done)=>{const value=solved?1:.62+.38*Math.sin(t*3.5);markMat.color.setHex(solved?0x4de88a:0x55b7ff).multiplyScalar(value);halo.color.setHex(solved?0x38e987:0x3e9fff);halo.intensity=solved?.18:.24*value;capMat.emissive.setHex(solved?0x38e987:0x3e9fff);capMat.emissiveIntensity=solved?.55:.6*value;};
 engine.register(question,{interactive:true,solid:false,hoverHint:hoverHint??'Quiz: '+title,onClick:()=>action?.(question,()=>{done=true;})});
 return {question,root:question,markMat,capMat,halo,update};
}
