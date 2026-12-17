varying vec3 N,P;
uniform float time,entry,dark;
float band(float x,float a,float b,float w){
 return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));
}
void main(){
 vec3 n=normalize(N);
 vec3 v=normalize(-P);
 vec3 r=reflect(-v,n);
 float edge=pow(1.-abs(dot(v,n)),2.);
 float h=r.y+.14*r.x+.085*sin(5.*r.x+time*.37)+.15*r.z;
 float key=band(h,.28,.92,.07)+.95*band(h,-.68,-.58,.034);
 float strip=band(r.x+.18*r.y,-.92,-.72,.035)+band(r.x,.51,.56,.02);
 vec3 ink=vec3(.045,.048,.057)+.07*smoothstep(-.23,.38,h)+.29*key*(1.-smoothstep(.76,.98,n.z))+.16*strip+.32*edge;
 ink+=.072*band(h,-.29,-.16,.045);
 ink=mix(ink,vec3(.82,.88,.99)*(.57+.43*abs(n.z))+.135*key+.07*strip-.18*edge,dark);
 ink+=vec3(.015,.105,.42)*pow(1.-abs(n.z),3.)*smoothstep(-.4,.8,-n.y);
 float shine=abs(P.x+.38*P.y-mix(-238.,244.,smoothstep(.48,1.,entry)));
 ink+=vec3(.27,.29,.32)*(1.-smoothstep(.0,58.,shine))*(1.-smoothstep(.94,1.,entry));
 gl_FragColor=vec4(ink,1.);
}
