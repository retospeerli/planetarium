import {THREE} from './engine.js?v=5.25';

// This is the actual luminous pixel surface in the monitor enclosure, not a
// plaque mounted in front of the original screen.
export function createMoonPCScreen(w,h,initial,{curved=true,mode="text"}={}){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);
 const ctx=c.getContext('2d'),tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const g=new THREE.PlaneGeometry(w,h,curved?24:1,1);
 if(curved){const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.025*(p.getX(i)/(w*.5))**2);g.computeVertexNormals();}
 const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));mesh.name='Aktive Monitoroberfläche';
 let last='';
 function refresh(lines){
  lines=Array.isArray(lines)?lines:[lines];const k=mode==="text"?JSON.stringify(lines):mode;if(k===last)return;last=k;
  const W=c.width,H=c.height;ctx.fillStyle='#0b1924';ctx.fillRect(0,0,W,H);
  if(mode==='play'){
   // Single large, familiar play affordance, no task labels.
   const r=H*.30,x=W*.5,y=H*.5;
   ctx.fillStyle='#183a4a';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#91d8e8';ctx.lineWidth=H*.014;ctx.stroke();
   ctx.fillStyle='#edfaff';ctx.beginPath();ctx.moveTo(x-r*.29,y-r*.49);ctx.lineTo(x+r*.52,y);ctx.lineTo(x-r*.29,y+r*.49);ctx.closePath();ctx.fill();
   tex.needsUpdate=true;return;
  }
  if(mode==='report'){
   const x=W*.5,y=H*.35,w=H*.28,h=H*.38,fold=H*.075;
   ctx.strokeStyle='#d8edf3';ctx.fillStyle='#234454';ctx.lineWidth=H*.012;ctx.lineJoin='round';
   ctx.beginPath();ctx.moveTo(x-w*.5,y-h*.5);ctx.lineTo(x+w*.5-fold,y-h*.5);ctx.lineTo(x+w*.5,y-h*.5+fold);ctx.lineTo(x+w*.5,y+h*.5);ctx.lineTo(x-w*.5,y+h*.5);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.beginPath();ctx.moveTo(x+w*.5-fold,y-h*.5);ctx.lineTo(x+w*.5-fold,y-h*.5+fold);ctx.lineTo(x+w*.5,y-h*.5+fold);ctx.stroke();
   ctx.strokeStyle='#91d8e8';ctx.lineWidth=H*.009;
   for(let i=0;i<3;i++){const yy=y-h*.03+i*H*.06;ctx.beginPath();ctx.moveTo(x-w*.29,yy);ctx.lineTo(x+w*.29,yy);ctx.stroke();}
   ctx.fillStyle='#edf7f8';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 '+Math.round(H*.123)+'px system-ui';ctx.fillText('BERICHT',x,H*.71,W*.85);
   tex.needsUpdate=true;return;
  }
  const heading=String(lines[0]??''),body=lines.slice(1).map(String);
  ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='600 '+Math.round(H*.105)+'px system-ui';ctx.fillStyle='#81d6ed';ctx.fillText(heading,W*.055,H*.16,W*.89);
  ctx.fillStyle='#173745';ctx.fillRect(W*.055,H*.27,W*.89,Math.max(2,H*.004));
  const step=Math.min(H*.18,H*.52/Math.max(1,body.length));
  ctx.font='500 '+Math.min(Math.round(H*.115),Math.round(step*.78))+'px system-ui';ctx.fillStyle='#edf7f8';
  body.forEach((s,i)=>ctx.fillText(s,W*.055,H*.45+i*step,W*.89));
  tex.needsUpdate=true;
 }
 refresh(initial);return {mesh,refresh};
}
