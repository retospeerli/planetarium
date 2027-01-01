/* Shared grade-separated surface model. All structure geometry and collision queries
 * reference the same precomputed centreline profiles. */
export const ROAD_WIDTH={motorway:15,trunk:10,primary:8,secondary:7,tertiary:6,minor:5,service:3.5,track:3,path:1.3,residential:5,unclassified:4,living_street:4};
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function segmentProjection(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz,t=l2?clamp(((x-a[0])*dx+(z-a[1])*dz)/l2,0,1):0;return {t,d:Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t),y:a[2]+(b[2]-a[2])*t}}
export function createTransport(data,structures){
 const cells=new Map(),portals=[],size=24;
 for(const s of structures){const w=ROAD_WIDTH[s.type]||4;
  for(let i=1;i<s.points.length;i++){const a=s.points[i-1],b=s.points[i];if(Math.hypot(b[0]-a[0],b[1]-a[1])<.01)continue;const seg={a,b,w,kind:s.kind,type:s.type};const margin=w/2+2;
   for(let x=Math.floor((Math.min(a[0],b[0])-margin)/size);x<=Math.floor((Math.max(a[0],b[0])+margin)/size);x++)for(let z=Math.floor((Math.min(a[1],b[1])-margin)/size);z<=Math.floor((Math.max(a[1],b[1])+margin)/size);z++){const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(seg)}
   if(s.kind==='tunnel'&&(data.height(a[0],a[1])-a[2]<4.7||data.height(b[0],b[1])-b[2]<4.7))portals.push(seg)
  }
 }
 function candidates(x,z){return cells.get(Math.floor(x/size)+','+Math.floor(z/size))||[]}
 function surface(x,z,referenceY,heading=null){const ground=data.height(x,z);let best={y:ground,kind:'ground',d:Infinity},score=Infinity;
  for(const s of candidates(x,z)){const q=segmentProjection(x,z,s.a,s.b);if(q.d>s.w*.5+.45)continue;let vertical=Math.abs(q.y-referenceY);if(vertical>2.0)continue;
   // A bridge crossing another road must not pull a vehicle up to its deck.
   let headingPenalty=0;if(heading!==null){const a=Math.atan2(s.b[0]-s.a[0],s.b[1]-s.a[1]);headingPenalty=(1-Math.abs(Math.cos(a-heading)))*1.4}
   const value=q.d*.45+vertical*.85+headingPenalty;if(value<score){score=value;best={y:q.y+.12,kind:s.kind,d:q.d,segment:s}}}
  // If an unrelated structure crosses this lane, keep the current terrain layer.
  if(best.kind!=='ground'&&Math.abs(referenceY-ground)<.65&&heading!==null){let s=best.segment,a=Math.atan2(s.b[0]-s.a[0],s.b[1]-s.a[1]);if(Math.abs(Math.cos(a-heading))<.35&&Math.abs(best.y-ground)>.65)return {y:ground,kind:'ground',d:Infinity}}
  return best
 }
 function visualHeight(x,z){let nearest=null;for(const s of candidates(x,z)){let q=segmentProjection(x,z,s.a,s.b);if(q.d<Math.min(s.w*.6,nearest?.d??Infinity))nearest=q}return nearest?nearest.y+.12:data.height(x,z)}
 function portalSegments(x,z,max=20){return portals.map(s=>[s,segmentProjection(x,z,s.a,s.b).d]).filter(v=>v[1]<90).sort((a,b)=>a[1]-b[1]).slice(0,max).map(v=>v[0])}
 return {surface,visualHeight,portalSegments,structures}
}
// Draw the same y-profile used by the road surface resolver. Bridges have deck
// soffit, guardrails and supports; tunnels have a floor, walls and ceiling.
export function buildStructure(batch,road,p,w,kind,height,color){
 const asphalt=color('#383a3e'),concrete=color('#777c7e'),rail=color('#b2b4ad'),interior=color('#666864');
 let lastPier=-Infinity,dist=0;
 for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.01)continue;const nx=-dz/l,nz=dx/l;
  const v=(q,side,dy=0)=>[q[0]+nx*side,q[2]+dy,q[1]+nz*side];
  road.quad(v(a,w/2,.12),v(b,w/2,.12),v(b,-w/2,.12),v(a,-w/2,.12),asphalt)
  if(w>=6){road.quad(v(a,.06,.145),v(b,.06,.145),v(b,-.06,.145),v(a,-.06,.145),color('#c5c4b8'))}
  if(kind==='bridge'){
   for(let s of [-1,1]){batch.quad(v(a,s*w/2,.12),v(b,s*w/2,.12),v(b,s*w/2,-.65),v(a,s*w/2,-.65),concrete);batch.quad(v(a,s*w/2,1.05),v(b,s*w/2,1.05),v(b,s*w/2,.75),v(a,s*w/2,.75),rail);batch.quad(v(a,s*w/2,.10),v(a,s*w/2,1.08),v(a,s*(w/2-.065),1.08),v(a,s*(w/2-.065),.10),rail)}
   batch.quad(v(a,w/2,-.65),v(a,-w/2,-.65),v(b,-w/2,-.65),v(b,w/2,-.65),concrete);
   if(dist-lastPier>18&&a[2]-height(a[0],a[1])>1.8){lastPier=dist;const y0=height(a[0],a[1])-.4,y1=a[2]-.65,s=Math.min(w*.28,1.3),x=a[0],z=a[1];const v0=[[x-s,y0,z-s],[x+s,y0,z-s],[x+s,y0,z+s],[x-s,y0,z+s]],v1=v0.map(q=>[q[0],y1,q[2]]);for(let j=0;j<4;j++)batch.quad(v0[j],v0[(j+1)%4],v1[(j+1)%4],v1[j],concrete)}
  }else{
   const h=4.7;for(let s of [-1,1])batch.quad(v(a,s*(w/2+.12),.1),v(b,s*(w/2+.12),.1),v(b,s*(w/2+.12),h),v(a,s*(w/2+.12),h),interior);
   batch.quad(v(a,-w/2-.12,h),v(b,-w/2-.12,h),v(b,w/2+.12,h),v(a,w/2+.12,h),concrete);
  }dist+=l;
 }
}
