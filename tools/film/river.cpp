// BoltGuard AI | fictional river crossing. Build with Embree 4 and OpenMP.
// Minimal Embree 4 C entry points. The renderer uses triangle meshes only.
#include <algorithm>
#include <vector>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
using namespace std;
struct V{
 float x=0,y=0,z=0;
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator*(float s)const{return{x*s,y*s,z*s};}
 V operator*(V b)const{return{x*b.x,y*b.y,z*b.z};}
 V operator-()const{return {-x,-y,-z};}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
float len(V v){return sqrtf(dot(v,v));}
V unit(V a){return a*(1/max(.000001f,len(a)));}
V mix(V a,V b,float f){return a+(b-a)*f;}
float sat(float f){return clamp(f,0.f,1.f);}
float smooth(float f){f=sat(f);return f*f*(3-2*f);}
V X{1,0,0},Y{0,1,0},Z{0,0,1},white{1,1,1};
constexpr float pi=3.14159265f;
V rz(V v,float a){return {v.x*cosf(a)-v.y*sinf(a),v.x*sinf(a)+v.y*cosf(a),v.z};}
V ry(V v,float a){return {v.x*cosf(a)+v.z*sinf(a),v.y,v.z*cosf(a)-v.x*sinf(a)};}
V rx(V v,float a){return {v.x,v.y*cosf(a)-v.z*sinf(a),v.z*cosf(a)+v.y*sinf(a)};}
struct alignas(16) Ray{V o;float tn;V d;float time=0,t=10000;unsigned mask=~0u,id=0,flags=0;};
struct alignas(16) Hit{Ray r;V n;float u,v;unsigned idx=~0u,g=~0u,pad[40];};
extern "C" {
 void* rtcNewDevice(const char*);
 void* rtcNewScene(void*);
 void* rtcNewGeometry(void*,int);
 void rtcSetSharedGeometryBuffer(void*,int,unsigned,int,const void*,size_t,size_t,size_t);
 void rtcCommitGeometry(void*);unsigned rtcAttachGeometry(void*,void*);
 void rtcReleaseGeometry(void*);void rtcCommitScene(void*);
 void rtcReleaseScene(void*);void rtcReleaseDevice(void*);
 void rtcIntersect1(void*,Hit*,void*);void rtcOccluded1(void*,Ray*,void*);
}
void *dev,*scene;
struct Tri{unsigned a,b,c;};
struct Mat{V rgb;float shine=0;int tag=0;};
vector<V> verts;
vector<Tri> faces;
vector<Mat> paint;
float timeS,phys;bool macro,prevention;
const Mat red{{.87,.205,.045},.19},rust{{.53,.11,.055},.16},edge{{1,.42,.105},.15},steel{{.61,.69,.75},.65},dark{{.1,.145,.18},.12},black{{.06,.075,.085}},silver{{.85,.9,.95},.5},stone{{.62,.645,.63}},gold{{1,.66,.1},.25},glass{{.095,.23,.31},.86},lamp{{1,.74,.26},.2,1},stop{{1,.12,.06},.2,1},foam{{.85,.96,1},.1,2};
struct Transform{
 V shift{};float pitch=0,roll=0,yaw=0;
 V at(V p){return shift+rz(ry(rx(p,roll),pitch),yaw);}
} tf;
void tri(V a,V b,V c,Mat m){
 unsigned i=verts.size();verts.insert(verts.end(),{tf.at(a),tf.at(b),tf.at(c)});
 faces.push_back({i,i+1,i+2});paint.push_back(m);
}
void quad(V a,V b,V c,V d,Mat m){tri(a,b,c,m);tri(a,c,d,m);}
void block(V p,V x,V y,V z,Mat m){
 V a=p-(x+y+z)*.5f;quad(a,a+x,a+x+y,a+y,m);quad(a+z,a+x+z,a+x+y+z,a+y+z,m);
 for(int i=0;i<2;i++){
  V b=a+x*i;quad(b,b+y,b+y+z,b+z,m);
  b=a+y*i;quad(b,b+x,b+x+z,b+z,m);
 }
}
void box(V p,V d,Mat m){block(p,X*d.x,Y*d.y,Z*d.z,m);}
void beam(V a,V b,float w,float h,Mat m){
 V v=unit(b-a),u=unit(cross(v,abs(v.y)>.95f?Z:Y));
 block((a+b)*.5f,b-a,u*w,cross(v,u)*h,m);
}
void cyl(V c,V vec,float r,Mat m,int n=16,float r2=-1,float a0=0){
 if(r2<0)r2=r;
 V v=unit(vec),u=unit(cross(v,abs(v.y)>.95f?Z:Y)),q=cross(v,u);
 V a=c-vec*.5f,b=a+vec,s=u*cosf(a0)+q*sinf(a0);
 for(int k=1;k<=n;k++){
  float ang=a0+2*pi*k/n;V t=u*cosf(ang)+q*sinf(ang);
  quad(a+s*r,b+s*r2,b+t*r2,a+t*r,m);
  tri(a,a+s*r,a+t*r,m);tri(b,b+s*r2,b+t*r2,m);s=t;
 }
}
float hash32(unsigned x){x^=x>>16;x*=0x7feb352d;x^=x>>15;x*=0x846ca68b;x^=x>>16;return (x&65535)/65535.f;}
float noise(float x,float y){
 int i=floorf(x),j=floorf(y);float a=smooth(x-i),b=smooth(y-j);unsigned h=i+7919u*j;
 return (hash32(h)*(1-a)+hash32(h+1)*a)*(1-b)+(hash32(h+7919)*(1-a)+hash32(h+7920)*a)*b;
}
void commit(){
 scene=rtcNewScene(dev);
 auto g=rtcNewGeometry(dev,0);
 rtcSetSharedGeometryBuffer(g,1,0,0x9003,verts.data(),0,12,verts.size());
 rtcSetSharedGeometryBuffer(g,0,0,0x5003,faces.data(),0,12,faces.size());
 rtcCommitGeometry(g);rtcAttachGeometry(scene,g);rtcReleaseGeometry(g);rtcCommitScene(scene);
}
V sun=unit({-.55,-.56,.92}),fog{.83,.88,.91};
V sky(V d){
 float n=noise(d.x*6,d.z*17)*.6+noise(21*d.x,55*d.z)*.4;
 V b=mix(fog,{.27,.54,.76},sat(d.z*2.4));
 return mix(b,white,smooth((n-.45)*3.2)*.55f)+V{1,.78,.45}*powf(max(0.f,dot(d,sun)),18);
}
V surface(const Hit &h,bool secondary=false){
 V P=h.r.o+h.r.d*h.r.t,N=unit(h.n);if(dot(h.r.d,N)>0)N=-N;
 Mat m=paint[h.idx];
 float diffuse=max(dot(N,sun),0.f),shine=0;
 V refl=h.r.d-N*(2*dot(N,h.r.d));
 float sc=macro?.25:1;
 if(diffuse>.01f){
  Ray shadow{P+N*(sc*.001f),.001f*sc,sun};
  rtcOccluded1(scene,&shadow,nullptr);
  if(shadow.t<0)diffuse=0;
  else shine=powf(sat(dot(refl,sun)),55)*m.shine;
 }
 V base=m.rgb;
 if(macro){
  float pat=noise(P.x*140+P.y*64,P.z*119)-.5;
  base=base*(1+pat*.13f);
 }
 V col=base*(V{.37,.47,.61}*(.91f+.29f*N.z)+V{.68,.596,.45}*diffuse)+white*shine;
 if(m.shine>.3f){
  V env=mix({.17,.21,.23},{.86,.97,1},smooth((refl.z+.35)*2.5));
  env=env*(.57f+.43f*abs(sinf(refl.x*7+refl.z*2)));
  col=mix(col,env,m.shine*.76f);
 }
 if(m.tag==1)col=base*1.25;
 if(m.tag==2)col=base*(.83f+diffuse*.3f);
 if(!secondary&&macro){
  Ray ao{P+N*.001f,.001f,unit(N+V{-.6f,-.55f,.75f})};ao.t=.42;
  rtcOccluded1(scene,&ao,nullptr);if(ao.t<0)col=col*.68f;
 }
 return mix(col,fog,1-expf(-.0036f*max(0.f,h.r.t-15)));
}
V trace(V o,V d){
 Hit h{};h.r={o,.01f,d};
 float water=d.z<-.0001?-o.z/d.z:10000;
 if(macro)water=10000;
 h.r.t=water;rtcIntersect1(scene,&h,nullptr);
 if(h.g!=~0u)return surface(h);
 if(water>=10000)return sky(d);
 V p=o+d*water;
 float T=timeS;
 float f=noise(p.x*1.23+T*.4,p.y*7+T*.75)-.5f;
 float g=noise(p.x*.53-T*.4,p.y*1.6)-.5f;
 V n=unit({.075f*g,.16f*f+.07f*g,1});
 V rd=d-n*(2*dot(d,n));rd.z=abs(rd.z);
 Hit b{};b.r={p,.02f,rd};rtcIntersect1(scene,&b,nullptr);
 V ref=b.g==~0u?sky(rd):surface(b,true);
 V body={.032,.35,.41};
 Ray shade{p,.01f,sun};rtcOccluded1(scene,&shade,nullptr);
 if(shade.t<0)body=body*.52f;
 V c=mix(body*(1+.24f*f+.13f*g),ref,.155+.64*powf(1-abs(d.z),3));
 float glow=powf(sat(dot(rd,sun)),520);
 c=c+white*glow;
 return mix(c,fog,1-expf(-.0035f*max(0.f,water-25)));
}
void terrain(){
 for(int side:{-1,1})for(int k=0;k<3;k++){
  float y=side*(92+58*k);
  for(int i=-120;i<120;i++){
   auto top=[=](int i){return V{float(4*i),y,12+float(15*k)+noise(i*.05f,k)*24+noise(i*.19f,side)*9};};
   V a=top(i),b=top(i+1);
   quad(a,b,{b.x,y,-2},{a.x,y,-2},{{.11,.235,.27}});
  }
 }
 for(int k=0;k<480;k++){
  float x=hash32(k+1)*320-160,y=60+hash32(321+k)*32;
  float h=(2+hash32(3219+k)*25)*(.35f+.65f*powf(cosf(.044f*x+1.6f),2));
  float color=hash32(923+k)*.38f;
  box({x,y,h*.5f},{2+hash32(k)*6,4,h},{{.23f+color,.30f+color,.35f+color},.27});
  for(int z=2;z<h-1;z+=2)box({x,y-2.04f,float(z)},{2.2,.05,.95},glass);
 }
}
void truck(float x,float y,float z,float pitch,float roll,Mat body,bool van,float wheelTurn){
 tf={{x,y,z},pitch,roll};
 box({0,0,.46},{4.5,1.9,.29},dark);
 box({0,0,.85},{4.6,1.96,.67},body);
 box({-.31,0,1.24},{3.34,1.90,.44},body);
 box({-.39,0,1.57},{2.95,1.82,.68},glass);
 box({-.42,0,1.945},{2.98,1.93,.115},body);
 for(int side:{-1,1}){
  float h=side*.945;
  for(float k:{-1.81f,-.55f,1.05f})box({k,h,1.59},{.113,.082,.75},body);
  box({-.36f,h,1.29},{3.12,.09,.09},body);
  box({.9f,side*1.07f,1.38},{.23,.28,.18},dark);
  for(float a:{-1.51f,1.51f}){
   cyl({a,h,.49},Y*.32,.48,black,24);
   cyl({a,h*1.18f,.49},Y*.04,.285,steel);
   cyl({a,h*1.21f,.49},Y*.04,.196,dark);
   for(int i=0;i<5;i++){
    float ang=wheelTurn+2*pi*i/5;
    beam({a,h*1.235f,.49},{a+.24f*cosf(ang),h*1.235f,.49f+.24f*sinf(ang)},.045,.03,silver);
   }
  }
  box({2.308f,.69f*side,.91},{.061,.49,.19},lamp);
  box({-2.315f,.77f*side,.91},{.06,.26,.3},stop);
  box({-.85f,h*.8f,2.06},{1.91,.07,.09},dark);
 }
 box({2.33,0,.87},{.05,.85,.36},dark);
 box({2.36,0,.68},{.03,.42,.14},silver);
 if(van){
  box({-1.18,0,1.92},{2.41,2.18,2},body);
  for(int i=0;i<7;i++)box({-2.29f+i*.35f,-1.11f,2},{.044,.05,1.64},steel);
  box({-1.2,-1.12,1.35},{2.21,.02,.14},gold);
 }
 tf={};
}
void girder(float L){
 box({0,0,-.48},{L,9.6,.94},stone);
 box({0,0,-.065},{L,8.7,.13},{{.22,.25,.265}});
 for(int sign:{-1,1}){
  float y=sign*4.75;
  box({0,sign*3.94f,.014},{L,.13,.028},silver);
  box({0,y,-1.1},{L,.4,1.65},rust);
  for(float z:{-.3f,-1.8f})box({0,y,z},{L,.69,.18},red);
  for(float x=-L/2;x<L/2;x+=2){
   box({x,y,-1.01},{.105,.53,1.48},red);
   box({x,y,.56},{.098,.1,1.15},steel);
  }
  for(float z:{.51f,1.05f})box({0,y,z},{L,.12,.106},silver);
 }
 for(float x=-L/2;x<L/2-.6;x+=3)box({x+.72f,0,.02},{1.4,.14,.03},gold);
 for(float x=-L/2;x<L/2;x+=3)box({x,0,-1.35},{.36,9.5,.71},rust);
}
void truss(float start,float finish){
 for(int side:{-1,1}){
  float y=side*4.9f;
  for(float x=start;x<finish;x+=6){
   V a{x,y,15.75},b{x+3,y,22.5},c{x+6,y,15.75};
   for(V v:{a,c}){
    beam(v,b,.45,.38,red);beam(v+Y*.21,b+Y*.21,.51,.08,edge);
    beam(v-Y*.21,b-Y*.21,.51,.08,red);
   }
   box(a,{1.28,.7,1.16},red);
   for(int u:{-1,0,1})for(int w:{-1,1})cyl(a+V{u*.37f,-.39f,w*.29f},Y*.14,.095,steel,6);
   box(b,{1,.76,.93},red);
   beam(b-Y*4.9,b+Y*4.9,.33,.33,rust);
   beam(b+V{-3,0,-6.8},b,.11,.62,red);
   if(x+6<finish){
    beam(b,b+X*6,.45,.56,red);
    beam(b+Z*.24,b+Z*.24+X*6,.14,.75,edge);
    beam(b,b+X*6-Y*(side*9.8),.16,.16,rust);
   }
  }
 }
}
void support(float x){
 box({x,0,.65},{5,13,2.4},stone);
 for(int k:{-1,1}){
  box({x,3.f*k,7.24},{2.65,3.3,13},stone);
  box({x-1.32f,3.f*k,7.24},{.25,2,13},{{.5,.53,.54}});
  box({x,4.3f*k,13.95},{1.61,1.65,.59},dark);
 }
 box({x,0,13.17},{3.55,11.75,1.63},stone);
 box({x,0,12.31},{3,10.2,.59},stone);
}
void splash(float x,float y,float age,float size){
 if(age<=0||age>4)return;
 // Rising, then collapsing crown of spray
 for(int i=0;i<90;i++){
  float a=i*2*pi/90,t=age;
  float h=(6.7f*size*t-5.25f*t*t)*(.71f+.48f*hash32(i+417));
  if(h<=0)continue;
  V p{x,y,.02};
  V d={cosf(a),sinf(a),0},q={cosf(a+.091f),sinf(a+.091f),0};
  float r=size*1.25f+t*2.9f;
  quad(p+d*r*.52,p+q*r*.52,p+q*r+Z*h*.87,p+d*r+Z*h, i%4?Mat{{.56,.86,.92}}:foam);
  cyl(p+d*r+Z*h,Z*(h*.22),.15,foam,5,.05);
 }
 float wave=age*4.4f;
 for(int k=0;k<480;k++){
  float a=hash32(3017+k)*2*pi,t=age-hash32(k+57)*.24f;
  if(t<0)continue;
  float v=(5+hash32(539+k)*6)*size,r=(1+hash32(231+k)*2)*(size+t*1.8f);
  float h=v*t-4.905f*t*t;
  if(h<0)continue;
  V pos={x+r*cosf(a),y+r*sinf(a),h};
  float thick=.12f*size*(.22f+hash32(k)*2)/(1+t);
  V d=unit({cosf(a)*r,sinf(a)*r,v-9.81f*t});
  cyl(pos,d*(thick*3.8),thick,k%3?foam:Mat{{.43,.8,.87}},5,thick*.5f);
 }
 for(int k=0;k<240;k++){
  float a=k*2*pi/240,r=wave+hash32(k+83)*1.8f;
  V u={cosf(a),sinf(a),0};
  float m=(.45f+hash32(k)*.35f)*sat((4-age)/3);
  if(m>.04f)block(V{x,y,.025}+u*r,u*m,cross(Z,u)*(.15f+.03f*r),Z*(.045f*m),foam);
 }
}
void river(float T){
 terrain();
 tf={{-52,0,16}};girder(80);
 tf={{52,0,16}};girder(80);tf={};
 for(float x:{-84,-60,-36,36,60,84})support(x);
 for(float x:{-60,12})truss(x,x+48);
 for(float x:{-12.9f,12.9f})support(x);
 for(int s:{-1,1}){
  float t=max(0.f,phys-(s==1?.14f:0.f));
  float a=t*min(t*1.12f,.82f);
  tf={{s*(6+2.7f*sat(t)),t*t*1.4f,16-4.905f*t*t},-s*a,.22f*a,.15f*a*s};
  if(t<2.5f)girder(12);
  tf={};
  splash(s*7,3,t-1.43f,1.14);
 }
 // Two separated parts of the central connection and scattered debris.
 for(int i=0;i<54;i++){
  float t=max(0.f,phys-.05f*hash32(i));
  float x=hash32(i+75)*22-11;
  float z=15.f-4.905f*t*t+hash32(i+492)*t*2.6f;
  if(phys>0&&z>0){
   tf={{x+t*hash32(i),hash32(i+300)*12-6,z},float(i+t*2.4),t*2};
   box({},{.6f*hash32(i)+.1f,.19,.17},i%2?stone:rust);
  }
 }
 tf={};
 if(!prevention){
  for(int i=0;i<2;i++){
   const float depart=1.24f+.54f*i;
   float t=phys-depart,age=max(0.f,t);
   float v=i?7.3f:9.35f;
   float x=-12+v*t,y=i?1.86:-1.95;
   float z=16-4.905f*age*age,theta=age*(i?.62f:.48f);
   if(z>-3)truck(x,y,z,theta,(i?-.23f:.21f)*age,i?Mat{{.23,.61,.88},.3}:gold,i,-x*2);
   splash(-12+v*1.79f,y,age-1.67f,1);
  }
 }else{
  float t=sat((T-25)/3.5f);
  float x=-70-12*(1-t)*(1-t);
  truck(x,-1.96f,16,0,0,gold,false,-x*2);
  truck(x-6.7f,1.87f,16,0,0,{{.23,.61,.88},.3},true,-x*2);
  for(int side:{-1,1}){
   float y=side*4.25;
   box({-64,y,17.15},{.42,.42,2.3},dark);
   box({-64,y,18.74},{.49,.73,1.9},black);
   for(int j=0;j<3;j++)cyl({-64.265f,y,19.35f-.58f*j},X*.1,.223,j?dark:stop);
  }
  for(int i=0;i<13;i++)box({-64,(i-6)*.63f,17.1},{.14,.63,.43},i%2?red:silver);
  for(int i=-3;i<=3;i++){
   float y=i*1.19f;
   box({-65,y,16.055},{.54,.54,.11},black);
   cyl({-65,y,16.49},Z*.84,.246,red,14,.04);
   cyl({-65,y,16.57},Z*.16,.147,silver,14,.105);
  }
 }
}
void nut(){
 auto rim=[](int i,float y,float r){
  
  int k=i/8;
  V p=rz(X*r,k*pi/3),q=rz(X*r,(k+1)*pi/3);
  V v=mix(p,q,(i%8)/8.f);
  return V{v.x,y,v.y};
 };
 for(int i=0;i<48;i++){
  auto a=[&](int k,float y){return V{.348f*cosf(k*pi/24),y,.348f*sinf(k*pi/24)};};
  quad(rim(i,-.205,.577),rim(i+1,-.205,.577),rim(i+1,.205,.577),rim(i,.205,.577),steel);
  quad(a(i,-.26),a(i+1,-.26),a(i+1,.26),a(i,.26),dark);
  for(int v:{1,-1}){
   float y=.26f*v,z=.205f*v;
   quad(rim(i,z,.577),rim(i+1,z,.577),rim(i+1,y,.514),rim(i,y,.514),silver);
   quad(rim(i,y,.514),rim(i+1,y,.514),a(i+1,y),a(i,y),steel);
  }
 }
}
void fastener(float T){
 // A solid illustrative splice. Dimensions and motion exaggerated.
 float loss=smooth((T-4.65f)/4.6f);
 float release=max(0.f,T-9.15f);
 float crack=smooth((T-10.4f)/1.4f),gap=smooth((T-11.2f)/2.7f);
 for(int i:{-1,1}){
  tf={{i*.42f*gap,.37f*gap*i,-(i>0?1.74f:.11f)*gap},i*.13f*gap};
  box({i*2.1f,.24,0},{4.16,.5,4.7},rust);
  box({i*2.04f,0,0},{4.04,.35,3.8},red);
  for(float z:{-2.18f,2.18f})box({i*2.02f,.15,z},{4.03,.93,.18},edge);
  for(float x:{.93f,2.71f})for(float z:{-.88f,.88f}){
   V p{i*x,-.175f,z};
   bool focus=i<0&&x<2&&z>0;
   bool other=x<2&&!focus;
   float e=other?crack:0;
   auto base=tf;
   cyl(p-Y*.075,Y*.15,.653,steel,48);
   cyl(p-Y*.157,Y*.03,.55,dark,48);
   float l=.85f-(focus?.54f*smooth((T-10.45f)*14):e*.46f);
   cyl(p-Y*(l/2),Y*l,.319,steel,56);
   for(float u=.035f;u<l;u+=.062f){
    cyl(p-Y*u,Y*.031,.33,silver,36,.302);
    cyl(p-Y*(u+.031f),Y*.031,.302,dark,36,.331);
   }
   cyl(p-Y*l,Y*.02,.31,steel,48);
   if(focus&&T>10.45f){
    float dt=(T-10.45f)*.64f;
    V dir=unit({sinf(dt*5),-cosf(dt*5),-.42f*dt});
    V pos=p+V{dt*.58f,-.6f-1.26f*dt,-4.905f*dt*dt};
    cyl(pos,dir*.56,.31,steel,36);
    for(int k=-4;k<=4;k++)cyl(pos+dir*(k*.06f),dir*.03,.327,silver,36,.302);
   }
   float h=focus?release*.52f:e*.85f;
   float r=focus?loss*7.86f:0;
   V a=p-Y*(.403f+(focus?.68f*loss:0));
   tf={base.at(a+V{.21f*h,-h*.935f,-3.35f*h*h}),base.pitch+r,1.87f*h,1.19f*h};
   nut();
   if(focus){
    box({.428,-.275,0},{.203,.035,.087},gold);
    box({.531,-.013,0},{.034,.495,.082},gold);
   }
   tf=base;
   if(focus){
    box(p+V{.795f,-.009,0},{.39,.03,.093},gold);
    box(p+V{.601f,-.163,0},{.1,.03,.093},gold);
   }
  }
  tf={};
 }
 // Status light on a demonstration sensor.
 box({-2.85,-.388,.12},{1.37,.5,.58},dark);
 for(float dx:{-.52f,.52f})cyl({-2.85f+dx,-.676f,.12},Y*.12,.077,silver,6);
 cyl({-2.85,-.689,.12},Y*.13,.19,T>7?stop:Mat{{.03,1,.69},0,1},30);
}
void render(float T,int W,int H){
 timeS=T;macro=T>=4&&T<14;prevention=T>=25;
 V cam,look;float lens;
 phys= T<4?-1.16f+T*.27f:T<25?(T-14)*.55f-.25f:-1.f;
 if(macro){
  fastener(T);
  float a=smooth((T-4)/6),b=smooth((T-9)/3.4f);
  cam={-2.26f+4.16f*a-2.91f*b,-5.02f+1.13f*a-2.07f*b,2.51f-.94f*a-.49f*b};
  look={-1.29f+.42f*a+.45f*b,-.56,.41f+.29f*a-1.0f*b};
  lens=1.065f-.16f*b;
 }else{
  river(T);
  if(T<4){
   cam={-67+6*T,-49+3*T,33-2.32f*T};look={-23+T*2,0,15.2};lens=1.13;
  }else if(T<25){
   float a=smooth((T-17)/4.5f),b=smooth((T-21)/4);
   cam={-15+18*a+14*b,-46+4*a-10*b,26-15*a+8*b};
   look={-5+6*a,0,11.1f-a*3.9f+b*2.6f};lens=.82f-.15f*sinf(pi*a);
  }else{
   float t=smooth((T-25)/8);
   cam={-87+6*t,-20.f-5*t,23.8f+3*t};look={-64,0,17.3};lens=1.07;
  }
 }
 commit();
 V f=unit(look-cam),r=unit(cross(f,Z)),u=cross(r,f);
 vector<unsigned char> pix(W*H*3);
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
  float x=(i+.5f)/W-.5f,y=(H*.5f-j-.5f)/W;
  V col=trace(cam,unit(f*lens+r*x+u*y));
  float vig=1.045f-.47f*(x*x+y*y);
  auto cv=[&](float a){return (unsigned char)(255*sat((a*1.055f-.012f)*vig));};
  int k=(i+j*W)*3;
  pix[k]=cv(col.x);pix[k+1]=cv(col.y);pix[k+2]=cv(col.z);
 }
 fwrite(pix.data(),1,pix.size(),stdout);
 rtcReleaseScene(scene);verts.clear();faces.clear();paint.clear();
}
int main(int argc,char**argv){
 if(argc<6)return 1;
 dev=rtcNewDevice("threads=6");
 int w=atoi(argv[1]),h=atoi(argv[2]),first=atoi(argv[3]),last=atoi(argv[4]),fps=atoi(argv[5]);
 for(int i=first;i<=last;i++){render(float(i)/fps,w,h);if(i%fps==0)fprintf(stderr,"%02d s\n",i/fps);}
 rtcReleaseDevice(dev);
}
