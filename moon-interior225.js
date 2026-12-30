// Part 2 · stationary ISS-inspired service racks, cable runs and interior fixtures.
import {THREE} from './engine.js?v=5.25';
import {aerospaceMaterials,cube,line,label} from './moon-hardware225.js';
const P=Math.PI;
export function installInteriorRacks(base){
 const m=aerospaceMaterials(),F=.36,root=new THREE.Group();root.name='ISPR · Innenausstattung';base.root.add(root);
 function rack(x,z,yaw,w,h,y,kind){
  const g=new THREE.Group();g.position.set(x,F+y,z);g.rotation.y=yaw;root.add(g);
  cube(g,w,h,.095,m.dark);cube(g,w-.08,h-.08,.05,m.satin,0,0,.065);
  const x0=-w*.5+.1,x1=w*.5-.1,y0=-h*.5+.08,y1=h*.5-.08;
  for(const x of [x0,x1]){cube(g,.034,h-.07,.033,m.dark,x,0,.105);for(let yy=y0+.03;yy<y1-.01;yy+=.09)cube(g,.019,.025,.015,m.satin,x,yy,.126);}
  if(kind==='vent'){cube(g,w-.30,h-.20,.045,m.dark,0,0,.115);for(let yy=y0+.09;yy<y1-.05;yy+=.055)cube(g,w-.36,.019,.06,m.satin,0,yy,.148);}
  else if(kind==='cargo'){
   for(const x of [-w*.21,w*.21]){const bag=new THREE.Mesh(new THREE.SphereGeometry(1,24,14),m.pad);bag.scale.set(w*.21,h*.35,.105);bag.position.set(x,0,.14);g.add(bag);}
   for(let x=x0;x<x1+.01;x+=.15)line(g,[x,y0,.27],[Math.min(x+.35,x1),y1,.27],.009,m.rubber);
   for(let x=x0;x<x1+.01;x+=.15)line(g,[x,y1,.274],[Math.min(x+.35,x1),y0,.274],.009,m.rubber);
  }else{const num=3;for(let i=0;i<num;i++){const xx=(i-1)*(w-.24)/num;cube(g,(w-.28)/num-.012,h-.22,.065,m.pad,xx,0,.117);line(g,[xx-.07,.03,.163],[xx+.07,.03,.163],.014,m.blue);}}
  label(g,w*.69,.10,[kind==='vent'?'AIR CIRCULATION':kind==='cargo'?'CARGO RESTRAINT':'ISPR · SERVICE ACCESS'],0,h*.5-.075,.175);
  return g;
 }
 // Low former yellow boxes: windows, exhibits, screen and wall apertures remain clear.
 for(const x of [-9.28,9.28])for(const z of [23,31])rack(x,z,x<0?P/2:-P/2,1.40,.63,.53,'panel');
 for(const [x,z,yaw] of [[-3.03,22.2,P/2],[-3.03,30.6,P/2],[3.03,22.1,-P/2],[3.03,31.8,-P/2]])rack(x,z,yaw,1.20,.67,1.77,z>29?'cargo':'vent');
 // Upper utility lines: no collision objects, and no more furniture on walkways.
 for(const x of [-9.15,-3.33,3.33,9.15]){
  const inward=Math.sign(x)===-1?1:-1;
  for(const span of [[20.55,25.30],[28.70,33.5]]){
   const [a,b]=span;
   line(root,[x,F+2.27,a],[x,F+2.27,b],.027,m.blue);
   line(root,[x+.05*inward,F+2.18,a],[x+.05*inward,F+2.18,b],.018,m.satin);
   for(let z=a+.18;z<b;z+=.60)cube(root,.095,.105,.045,m.dark,x,F+2.23,z);
  }
  for(const z of [22.45,29.5,32.3]){
   line(root,[x,F+1.01,z-.27],[x+.10*inward,F+1.01,z-.27],.023,m.blue);
   line(root,[x+.10*inward,F+1.01,z-.27],[x+.10*inward,F+1.01,z+.27],.026,m.blue);
   line(root,[x+.10*inward,F+1.01,z+.27],[x,F+1.01,z+.27],.023,m.blue);
  }
 }
 // High braided cable bundle with visible repeating binding bands.
 for(const x of [-2.72,2.72])for(const z of [22.1,30.0]){
  for(let i=0;i<3;i++){const xx=x+(i-1)*.033;line(root,[xx,F+2.69,z],[xx,F+2.69,z+2.0],.014,i===1?m.blue:m.rubber);}
  for(let k=0;k<9;k++)cube(root,.12,.040,.03,m.satin,x,F+2.69,z+.10+k*.22);
  const v=new THREE.Mesh(new THREE.TorusGeometry(.083,.013,8,24),m.red);v.position.set(x,F+2.61,z+.08);root.add(v);
 }
 return root;
}
