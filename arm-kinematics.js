// Fixed-length two-bone human arm IK. Shoulder/cuff is fixed, elbow is the
// only intermediate hinge, and wrist is the endpoint. Metres, right handed.
export const ARM_LENGTHS=Object.freeze({upper:.35,forearm:.31});
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>Math.hypot(...a),unit=a=>mul(a,1/(norm(a)||1));
export function solveArm(shoulder,wanted,side,{upper=.35,forearm=.31}={}){
 let delta=sub(wanted,shoulder),d=norm(delta);const axis=d>1e-8?unit(delta):[0,0,-1];
 // Limit elbow flexion, avoiding hyperextension or folding into the cuff.
 const min=Math.sqrt(upper*upper+forearm*forearm+2*upper*forearm*Math.cos(150*Math.PI/180));
 const max=upper+forearm-.008,distance=Math.max(min,Math.min(max,d));
 const wrist=add(shoulder,mul(axis,distance));
 // Elbows face away from the midline. Slightly down and forward, never down
 // into the tabletop. Project the pole onto the plane normal to the reach.
 let pole=[side,-.28,-.22],perp=sub(pole,mul(axis,dot(pole,axis)));
 if(norm(perp)<1e-5){pole=[side,0,-1];perp=sub(pole,mul(axis,dot(pole,axis)));}
 if(norm(perp)<1e-5)perp=sub([0,1,0],mul(axis,axis[1]));
 const a=(upper*upper-forearm*forearm+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,upper*upper-a*a));
 const center=add(shoulder,mul(axis,a)),u=unit(perp),v=unit([axis[1]*u[2]-axis[2]*u[1],axis[2]*u[0]-axis[0]*u[2],axis[0]*u[1]-axis[1]*u[0]]);
 // Swivel around the wrist axis to keep the elbow inside the glovebox.
 // The pole is still preferred; only its angle changes, not bone lengths.
 let elbow=null,best=Infinity;
 for(let k=0;k<72;k++){const theta=(k>36?k-72:k)*Math.PI/36,e=add(center,mul(add(mul(u,Math.cos(theta)),mul(v,Math.sin(theta))),h));
  const penalty=Math.max(0,e[2]-.425)**2+Math.max(0,.08-e[1])**2+Math.max(0,e[1]-.67)**2+Math.max(0,Math.abs(e[0])-.745)**2;
  const score=1-Math.cos(theta)+penalty*1600;if(score<best){best=score;elbow=e;}
 }
 return {shoulder:[...shoulder],elbow,wrist,upper,forearm};
}
