// The programs that move and draw the pieces on the graphics card. cols by rows is how many pieces there are.
// Names ending in P are the shape the pieces come from, names ending in C the one they are going to.
//   aQ aN aC the models planets turn into (shapes.js), um how far each has turned and for how long, mz where it is
//   fP, fC   1 0 0 for a picture, 0 1 0 for the home page, 0 0 0 for one planet     rP, rC   middle and size of the shape
import { MOVE } from './planets.js?v=7d04283e96';
import { MORPH } from './shapes.js?v=7d04283e96';

export const TW = 256; // pieces per row in the textures that hold them
export const EYE = 4.2; // how far away the viewer is

export function programs(cols, rows) {
  const target = MOVE + `uniform sampler2D oP,oC,nP,nC;uniform vec4 rP,rC;uniform vec3 fP,fC;uniform float time;
const vec2 GD=vec2(${cols}.,${rows}.);
float h11(float n){return fract(sin(n*12.9898)*43758.5453);}
// where piece number i belongs: x y z and the size of a piece there
vec4 place(int i,bool cur,out vec3 n){vec3 f=cur?fC:fP;vec4 r=cur?rC:rP;n=vec3(0.,0.,1.);if(f.x>.5){vec2 c=(vec2(float(i%${cols}),float(i/${cols}))+.5)/GD;return vec4(r.x+(c.x-.5)*r.z,r.y-(c.y-.5)*r.w,0.,1.);}ivec2 c=ivec2(i%${TW},i/${TW});int g;vec3 p=cur?obj(texelFetch(oC,c,0),texelFetch(nC,c,0),n,g):obj(texelFetch(oP,c,0),texelFetch(nP,c,0),n,g);vec4 z=cur?zC[g]:zP[g];return vec4(z.xyz+p*z.w,z.w);}`;
  const shape = turning => `uniform sampler2D tp,tv,cP,cC${turning ? ',aQ,aN,aC' : ''};uniform mat4 VP;uniform vec3 L;${turning ? 'uniform vec4 um[17],mz[17];' : ''}${target}${turning ? '\n' + MORPH : ''}
out vec2 q;out vec2 suv;out vec4 col;out float mP,mC,mx,sh,hi;
void main(){int i=gl_InstanceID;ivec2 c=ivec2(i%${TW},i/${TW});vec4 P=texelFetch(tp,c,0),V=texelFetch(tv,c,0);vec2 k=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));q=k*2.-1.;float r=h11(float(i)+.5);
 float w=V.w;vec3 no;vec4 tt=place(i,w>.5,no);vec3 t=tt.xyz;col=mix(texelFetch(cP,c,0),texelFetch(cC,c,0),w);float far=clamp(max(0.,length(t-P.xyz)-.05)*2.2,0.,1.),sp=clamp(length(V.xyz)*.35,0.,1.),m=mix(fP.x,fC.x,w);
 vec2 cell=mix(rP.zw,rC.zw,w)/GD;vec2 sz=mix(vec2(col.a*.08*tt.w*(.85+r*.35)),cell*.5*(1.+.05*(1.-far)),m);sz=mix(sz,vec2(.0088*(.6+r*.8)),max(far*.75,0.)*m);
 float an=(far*1.0+sin(w*3.1416)*.9)*(3.+r*5.)+far*time*2.*(r-.5);vec3 ax=normalize(vec3(r-.5,h11(r*91.)-.5,h11(r*37.)-.5)+1e-3);vec3 v=vec3(q*sz,0.),n=vec3(0.,0.,1.);float s=sin(an),co=cos(an);
 v=v*co+cross(ax,v)*s+ax*dot(ax,v)*(1.-co);n=n*co+cross(ax,n)*s+ax*dot(ax,n)*(1.-co);if(n.z<0.)n=-n;
 n=normalize(mix(mix(no,n,.12),n,max(m,far)));float df=clamp(dot(n,normalize(L)),0.,1.);sh=mix(.6+.56*df,1.,m*(1.-far));hi=pow(clamp(dot(n,normalize(vec3(-.3,.55,1.))),0.,1.),22.)*.3*(1.-m*(1.-far));
 suv=(vec2(float(i%${cols}),float(i/${cols}))+.5+vec2(q.x,-q.y)*.5*(1.+.05*(1.-far)))/GD;mP=fP.x;mC=fC.x;mx=w;
 vec3 pos=P.xyz;${turning ? `
 vec4 mn=texelFetch(aN,c,0);
 if(mn.w>.5){int g=int(mn.w)-1;float how=um[g].x;if(how>0.){
  // each piece sets off at its own moment and swirls over
  float go=clamp(how*1.45-fract(r*71.)*.45,0.,1.);go=go*go*(3.-2.*go);
  vec4 mq=texelFetch(aQ,c,0),mc=texelFetch(aC,c,0),z=mz[g];vec3 to=mq.xyz,tn=mn.xyz;float age=um[g].y;anim(int(mq.w+.5),to,tn,age);
  float sway=.42+sin(age*.9)*.32;to=z.xyz+G[g]*ry(to,sway)*.98*z.w;tn=G[g]*ry(tn,sway);
  float arc=sin(go*3.14159);pos=z.xyz+ry(mix(P.xyz,to,go)-z.xyz,arc*1.2)*(1.+arc*.22);
  v=mix(v,vec3(q*mc.a*.08*z.w*(.85+r*.35),0.),go);n=normalize(mix(n,tn,go)+1e-4);col.rgb=mix(col.rgb,mc.rgb,go);
  sh=mix(sh,.6+.56*clamp(dot(n,normalize(L)),0.,1.),go);hi=mix(hi,pow(clamp(dot(n,normalize(vec3(-.3,.55,1.))),0.,1.),22.)*.3,go);mP*=1.-go;mC*=1.-go;}}` : ''}
 gl_Position=VP*vec4(pos+v,1.);}`;
  return {
    // Speeds: a spring to the piece's place, a little wind, the pointer's push, and the burst and swirl between shapes.
    // The fourth number says how far a piece has changed over to the new shape.
    speed: `in vec2 uv;layout(location=0) out vec4 o;uniform sampler2D tp,tv;uniform vec4 pt;uniform vec3 pv;uniform float dt,tr,loose,push,burst,swirl;${target}
vec3 nz(vec3 p){return vec3(sin(p.y*3.1+time*.9)+cos(p.z*2.3-time*.7),sin(p.z*2.7+time*.8)+cos(p.x*3.3+time*.6),sin(p.x*2.9-time*.7)+cos(p.y*2.5+time));}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);int i=c.y*${TW}+c.x;vec4 P=texelFetch(tp,c,0),V=texelFetch(tv,c,0);float r=h11(float(i)+.5);vec2 g=vec2(float(i%${cols}),float(i/${cols}))/GD;
 float dl=fC.y>.5?float(int(texelFetch(oC,c,0).w+.5)/32)*.065+r*.22:(r*.3+(g.y*.55+g.x*.25))*.75;float sw=step(dl,tr);V.w=mix(V.w,sw,1.-exp(-9.*dt));if(sw>.5&&V.w>.995)V.w=1.;
 vec3 nn;vec3 t=place(i,sw>.5,nn).xyz;vec3 d=t-P.xyz;float l=length(d),m=sw>.5?fC.x:fP.x;
 float k=mix(64.,80.,m)*(.75+r*.5)*(1.-.8*loose);vec3 a=d*k;a+=nz(P.xyz*1.3+r*.4)*(min(l,1.)*5.+loose*9.);a+=cross(vec3(0.,1.,.25),d)*min(l,1.)*7.;
 float pz=(${EYE}-P.z)/${EYE};vec2 e=P.xy-pt.xy*pz;float R=pt.z,f=exp(-dot(e,e)/(R*R))*pt.w;vec3 dir=normalize(vec3(e,.35+r*.5)+1e-4);a+=dir*f*push*(.4+r)*mix(1.,.55,m);V.xyz+=pv*f*mix(.55,.2,m)*(.4+r)*dt*9.;
 a+=(vec3(-P.y,P.x,0.)*1.5+vec3(P.xy*.35,(r-.5)*1.4))*swirl*(.45+r*.9);a+=normalize(P.xyz-vec3(rC.xy,-.4)+(r-.5)*.3)*burst*(.3+r*1.4);
 V.xyz=(V.xyz+a*dt)*exp(-mix(9.,11.,m)*dt);if(m>.5&&f<.02&&l<.004&&length(V.xyz)<.09)V.xyz=d*20.;o=V;}`,
    place: `in vec2 uv;out vec4 o;uniform sampler2D tp,tv;uniform float dt;void main(){ivec2 c=ivec2(gl_FragCoord.xy);vec4 P=texelFetch(tp,c,0);P.xyz+=texelFetch(tv,c,0).xyz*dt;o=P;}`,
    // Straight to the new shape, for visitors who turned motion off.
    set: `out vec4 o;${target}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);vec3 n;o=vec4(place(c.y*${TW}+c.x,true,n).xyz,1.);}`,
    still: 'out vec4 o;void main(){o=vec4(0.,0.,0.,1.);}',
    // A new trip begins: every piece counts as belonging to the old shape again.
    leave: 'uniform sampler2D t;out vec4 o;void main(){o=vec4(texelFetch(t,ivec2(gl_FragCoord.xy),0).xyz,0.);}',
    // Drawing the pieces, and the longer version for while a planet turns into what its app does. A phone's graphics
    // chip left rectangles out of the planets in Orbit, which carried the turning code in every planet, so here too.
    pieceShape: shape(false), turningShape: shape(true),
    piece: `in vec2 q;in vec2 suv;in vec4 col;in float mP,mC,mx,sh,hi;out vec4 o;uniform sampler2D sP,sC;uniform float lit;
void main(){float m=mix(mP,mC,mx);float d=mix(dot(q,q),0.,m);if(d>1.)discard;vec3 a=mP>.5?texture(sP,suv,-.5).rgb:col.rgb,b=mC>.5?texture(sC,suv,-.5).rgb:col.rgb;vec3 c=mix(a,b,mx);o=vec4((c*sh+hi)*lit,1.);}`,
    // Behind the pieces: the app's two colors, and soft shadows under planets and pictures.
    back: `in vec2 uv;out vec4 o;uniform vec3 A,B;uniform vec4 rc;uniform vec2 R;uniform float m,lit,time,sp,hm;uniform vec4 zS[17];uniform int nz;
float hh(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 p=(uv*2.-1.)*vec2(R.x/R.y,1.);vec2 g=p-vec2(rc.x,rc.y+.15);vec3 c=mix(A*1.04,B,smoothstep(.1,2.1,length(g*vec2(.8,1.))));float fl=smoothstep(-.5,-1.1,p.y);c=mix(c,A,fl*.55);
 vec2 s=(p-vec2(rc.x+.04,rc.y-rc.z*.98-.04))/vec2(rc.z*1.0,rc.z*.13+.03);c*=1.-(1.-m)*(1.-hm)*.38*exp(-dot(s,s)*1.5)*(1.-sp*.7);if(hm>.01)for(int i=0;i<nz;i++){vec4 z=zS[i];vec2 u=(p-vec2(z.x,z.y-z.w*.98))/vec2(z.w*.8,z.w*.1+.012);c*=1.-hm*.3*exp(-dot(u,u)*1.6)*(1.-sp*.6);}
 vec2 q=abs(p-rc.xy+vec2(-.02,.07))-rc.zw*.5+.05;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.05;c*=1.-m*.42*exp(-pow(max(d+.06,0.)*7.,1.4))*(1.-sp*.5);
 c=pow(c*lit,vec3(1./2.2));o=vec4(c+(hh(p*R+time)-.5)*.012,1.);}`,
  };
}
