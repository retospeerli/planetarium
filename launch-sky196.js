// Continuous volumetric cloud layer in world coordinates. No downloaded textures.
export const CLOUD_GLSL=`
float cHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float cNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(cHash(i),cHash(i+vec3(1,0,0)),f.x),mix(cHash(i+vec3(0,1,0)),cHash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(cHash(i+vec3(0,0,1)),cHash(i+vec3(1,0,1)),f.x),mix(cHash(i+vec3(0,1,1)),cHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float cFbm(vec3 p){return .58*cNoise(p)+.27*cNoise(p*2.03+3.17)+.15*cNoise(p*4.14-6.23);}
float densityAt(vec3 p,float time){float h=(p.y-230.)/150.;
float mask=smoothstep(0.,.18,h)*(1.-smoothstep(.63,1.,h));
vec3 q=p*vec3(.006,.015,.006)+vec3(time*.014,0.,time*.006);
float broad=cNoise(q*.39+12.);return max(0.,cFbm(q)-mix(.38,.61,broad))*mask*2.9;}
vec3 launchSky(vec3 v,vec3 eye,vec3 sd,float time,float ascent){
float h=max(v.y,0.);float mu=max(0.,dot(sd,v));
vec3 sky=mix(vec3(.47,.59,.68),vec3(.045,.17,.43),pow(h,.48));
sky+=vec3(.64,.46,.25)*pow(mu,12.)*(1.-h*.55)*.36;
sky+=vec3(5.8,5.3,4.1)*smoothstep(.99986,.99996,mu);
if(v.y>.018&&ascent<.94){
 float nearT=max(0.,(230.-eye.y)/v.y),farT=max(0.,(380.-eye.y)/v.y);
 farT=min(farT,6200.);
 if(farT>nearT){
 float stepLen=(farT-nearT)/12.; vec4 sum=vec4(0.);
 // Stable world-space samples, no camera-dependent flicker.
 for(int i=0;i<12;i++){
   vec3 p=eye+v*(nearT+(float(i)+.5)*stepLen);float d=densityAt(p,time);
   if(d>.004){float blocker=densityAt(p+sd*31.,time);float shade=clamp(.60+(d-blocker)*1.9+p.y*.001,0.,1.);
   vec3 col=mix(vec3(.25,.31,.39),vec3(1.12,1.06,.96),shade);
   col+=vec3(.25,.18,.10)*pow(mu,9.)*(1.-d*.4);
   float a=1.-exp(-d*min(stepLen,100.)*.037);
   sum.rgb+=(1.-sum.a)*col*a;sum.a+=(1.-sum.a)*a;}
   if(sum.a>.985)break;
 }
 float edge=smoothstep(.018,.115,v.y)*(1.-smoothstep(.45,.93,ascent));
 sky=mix(sky,sum.rgb/max(.001,sum.a),sum.a*edge);
 }}
 sky=mix(sky,sky*vec3(.48,.37,.36)+vec3(.08,.025,.012)*(1.-pow(h,.4)),smoothstep(0.,.42,ascent));
 return sky*(1.-smoothstep(.29,1.,ascent));
}
`;
