// Level 3 only. All coordinates are metres. Two independent viewing routes;
// each separates rocky worlds from the giants, with a lower ice-giant landing
// because a single constant height cannot match both Jupiter and Neptune.
export const EYE_HEIGHT=1.70, WAIST_HEIGHT=.95, MAX_RISER=.18, GALLERY_RADIUS=.22;
const avg=(a)=>a.reduce((sum,x)=>sum+x,0)/a.length;
export function makeGalleryLayout(planets){
 const by=Object.fromEntries(planets.map(p=>[p.key,p]));
 const group=[['Mercury','Venus','Earth','Mars'],['Jupiter','Saturn'],['Uranus','Neptune']];
 const levels=group.map(keys=>Math.max(.16,avg(keys.map(k=>by[k].center))-EYE_HEIGHT));
 const tops=group.map(keys=>Math.max(.35,avg(keys.map(k=>by[k].top))-WAIST_HEIGHT));
 const [r,g,i]=levels,[R,G,I]=tops;
 const surfaces=[],flights=[],entries=[];
 const deck=(x0,x1,z0,z1,h,route,name)=>{const s={x0,x1,z0,z1,h,route,name,kind:'deck'};surfaces.push(s);return s;};
 // Axis-aligned flight. from/to marks walking direction, including descending
 // flights. Exact physical risers and tread surfaces share these rectangles.
 function flight(axis,from,to,lo,hi,a,b,route,{entry=false,name='Treppe'}={}){
  const n=Math.ceil(Math.abs(b-a)/MAX_RISER),d=(to-from)/n;
  const f={axis,from,to,lo,hi,a,b,n,route,name,steps:[]};flights.push(f);
  for(let j=0;j<n;j++){
   const v=from+j*d,w=v+d,h=a+(b-a)*(b>a?j+1:j)/n;
   const s={x0:axis==='x'?Math.min(v,w):lo,x1:axis==='x'?Math.max(v,w):hi,z0:axis==='z'?Math.min(v,w):lo,z1:axis==='z'?Math.max(v,w):hi,h,route,name,kind:'step',flight:f};
   f.steps.push(s);surfaces.push(s);
  }
  if(entry){const c=a===0?from:to;entries.push({axis,coord:c,lo,hi,route});}
  return f;
 }
 // Lower route: clear eye-level promenade, then staircase to Jupiter/Saturn,
 // then a descending staircase to the two smaller ice giants.
 deck(-15.55,-6.1,8.10,9.40,r,0,'Äquatorgalerie · Gesteinsplaneten');
 flight('x',-16.20,-15.55,8.1,9.4,0,r,0,{entry:true,name:'Zugang Äquatorgalerie'});
 flight('z',9.40,12.25,-7.40,-6.10,r,g,0,{name:'Aufgang Gasplaneten'});
 deck(-7.40,6.0,12.25,13.55,g,0,'Äquatorgalerie · Jupiter und Saturn');
 flight('x',6.0,10.20,12.25,13.55,g,i,0,{name:'Abgang Eisriesen'});
 deck(10.20,15.0,12.25,13.55,i,0,'Äquatorgalerie · Uranus und Neptun');
 flight('z',12.25,10.40,13.70,15.0,i,0,0,{entry:true,name:'Abgang Äquatorgalerie'});
 // Upper route: no deck blocks the line of sight from the lower promenade.
 // Two full-sized stair flights with a generous turning landing climb to
 // the high giant deck; no ladder, steep ramp or solid stepped block.
 deck(-15.55,-7.40,9.90,11.30,R,1,'Draufsicht · Gesteinsplaneten');
 flight('z',13.10,11.30,-15.55,-14.25,0,R,1,{entry:true,name:'Zugang Draufsicht'});
 deck(-8.70,-7.40,11.30,12.65,R,1,'Unteres Treppenpodest');
 const middle=(R+G)/2;
 flight('x',-8.70,-12.35,11.35,12.65,R,middle,1,{name:'Treppe zur Draufsicht I'});
 deck(-13.70,-12.35,11.35,14.85,middle,1,'Wendepodest');
 flight('x',-12.35,-8.70,13.55,14.85,middle,G,1,{name:'Treppe zur Draufsicht II'});
 deck(-8.70,6.0,13.55,14.85,G,1,'Draufsicht · Jupiter und Saturn');
 flight('x',6.0,10.20,13.55,14.85,G,I,1,{name:'Treppe zu den Eisriesen'});
 deck(10.20,16.30,13.55,14.85,I,1,'Draufsicht · Uranus und Neptun');
 flight('z',13.55,9.55,15.0,16.30,I,0,1,{entry:true,name:'Abgang Draufsicht'});
 const eps=1e-7;
 function surfaceAt(x,z){return surfaces.find(s=>x>s.x0-eps&&x<s.x1+eps&&z>s.z0-eps&&z<s.z1+eps);}
 const height=(x,z)=>surfaceAt(x,z)?.h??0;
 // Open shared edges only where adjoining treads/landings have a normal
 // riser height. Different galleries never connect through their side rails.
 const rails=[];
 function openAt(s,axis,coord,u,side){
  if(entries.some(e=>e.route===s.route&&e.axis===axis&&Math.abs(e.coord-coord)<eps&&u>e.lo-eps&&u<e.hi+eps))return true;
  return surfaces.some(t=>t!==s&&t.route===s.route&&Math.abs(t.h-s.h)<=MAX_RISER+eps&&
   (axis==='x'?Math.abs((side<0?t.x1:t.x0)-coord)<eps&&u>t.z0-eps&&u<t.z1+eps:Math.abs((side<0?t.z1:t.z0)-coord)<eps&&u>t.x0-eps&&u<t.x1+eps));
 }
 for(const s of surfaces){
  for(const [axis,coord,lo,hi,side] of [['x',s.x0,s.z0,s.z1,-1],['x',s.x1,s.z0,s.z1,1],['z',s.z0,s.x0,s.x1,-1],['z',s.z1,s.x0,s.x1,1]]){
   const cuts=[lo,hi];
   for(const t of surfaces){
    if(axis==='x'?Math.abs((side<0?t.x1:t.x0)-coord)<eps:Math.abs((side<0?t.z1:t.z0)-coord)<eps){
     for(const u of axis==='x'?[t.z0,t.z1]:[t.x0,t.x1])if(u>lo+eps&&u<hi-eps)cuts.push(u);
    }
   }
   cuts.sort((a,b)=>a-b);
   for(let j=0;j<cuts.length-1;j++){const a=cuts[j],b=cuts[j+1];if(b-a<eps||openAt(s,axis,coord,(a+b)/2,side))continue;rails.push({axis,coord,lo:a,hi:b,h:s.h,route:s.route,s,side});}
  }
 }
 function blocked(x,z,fromX,fromZ){
  const h=height(fromX,fromZ),next=height(x,z);
  if(Math.abs(next-h)>MAX_RISER+.015)return true;
  // Rail collisions are elevation-aware; floor visitors are not blocked by rails high
  // above their heads. The deck-height check prevents climbing through the sides.
  for(const a of rails){
   if(Math.abs(a.h-h)>.24)continue;
   const p=a.axis==='x'?x:z,u=a.axis==='x'?z:x;
   const d=Math.hypot(p-a.coord,u-Math.max(a.lo,Math.min(a.hi,u)));
   if(d<GALLERY_RADIUS+.025)return true;
  }
  return false;
 }
 return {surfaces,flights,entries,rails,levels,tops,height,blocked};
}
