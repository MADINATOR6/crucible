// Deterministic CPU-only architectural renderer. World X,Y(Z in plan),Z(up).
// Uses the same geometry.js faces and camera origins as the live view.
#include <cstdio>
#include <cmath>
#include <cstring>
#include <vector>
#include <array>
#include <string>
#include <fstream>
#include <iostream>
#include <algorithm>
#include <cfloat>
using std::vector;using std::string;
struct V{float x,y,z;float operator[](int i)const{return i==0?x:i==1?y:z;}};
V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}V operator*(V a,float b){return{a.x*b,a.y*b,a.z*b};}V mult(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};}
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}float len(V a){return sqrtf(dot(a,a));}V unit(V a){float f=len(a);return a*(1.f/std::max(f,.0000001f));}
V mn(V a,V b){return{std::min(a.x,b.x),std::min(a.y,b.y),std::min(a.z,b.z)};}V mx(V a,V b){return{std::max(a.x,b.x),std::max(a.y,b.y),std::max(a.z,b.z)};}
struct Tri{V a,ab,ac,n,c,lo,hi;int m;};struct Node{V lo,hi;int l,r,start,count;};
vector<Tri>T;vector<Node>N;vector<int>ord;
int build(int l,int r){int idx=N.size();N.push_back({});V hi={-FLT_MAX,-FLT_MAX,-FLT_MAX},lo=hi*-1,C=lo,D=hi;for(int i=l;i<r;i++){auto&t=T[ord[i]];hi=mx(hi,t.hi);lo=mn(lo,t.lo);C=mn(C,t.c);D=mx(D,t.c);}
 N[idx]={lo,hi,0,0,l,r-l};if(r-l<=7)return idx;V s=D-C;int ax=s.x>s.y?(s.x>s.z?0:2):(s.y>s.z?1:2),m=(l+r)/2;
 std::nth_element(ord.begin()+l,ord.begin()+m,ord.begin()+r,[ax](int a,int b){return T[a].c[ax]<T[b].c[ax];});
 int a=build(l,m),b=build(m,r);N[idx].l=a;N[idx].r=b;N[idx].count=0;return idx;
}
struct Ray{V o,d,inv;};Ray ray(V o,V d){return{o,d,{1.f/(d.x==0?.00000001f:d.x),1.f/(d.y==0?.00000001f:d.y),1.f/(d.z==0?.00000001f:d.z)}};}
float box(const Ray&r,const Node&n,float far){V a=mult(n.lo-r.o,r.inv),b=mult(n.hi-r.o,r.inv),lo=mn(a,b),hi=mx(a,b);float near=std::max(0.f,std::max(lo.x,std::max(lo.y,lo.z)));return near<=far&&near<=std::min(hi.x,std::min(hi.y,hi.z))?near:1e20;}
int trace(const Ray&r,float &best,bool any=false){int id=-1,stack[100],k=1;stack[0]=0;while(k){int i=stack[--k];const auto&n=N[i];if(box(r,n,best)>best)continue;
 if(n.count){for(int j=n.start;j<n.start+n.count;j++){const auto&t=T[ord[j]];V p=cross(r.d,t.ac);float det=dot(t.ab,p);if(fabs(det)<1e-9)continue;float inv=1/det;V d=r.o-t.a;float u=dot(d,p)*inv;if(u<0||u>1)continue;V q=cross(d,t.ab);float v=dot(r.d,q)*inv;if(v<0||u+v>1)continue;float s=dot(t.ac,q)*inv;if(s>.0008&&s<best){id=ord[j];best=s;if(any)return id;}}}
 else{float a=box(r,N[n.l],best),b=box(r,N[n.r],best);if(a<b){if(b<best)stack[k++]=n.r;if(a<best)stack[k++]=n.l;}else{if(a<best)stack[k++]=n.l;if(b<best)stack[k++]=n.r;}}}return id;}
struct Mat{string key;V col;int type=0;};vector<Mat>M;struct Cam{string id;V o,t;};vector<Cam>C;float clamp(float x){return std::max(0.f,std::min(1.f,x));}float lin(float x){x/=255.f;return x<.04045?x/12.92f:powf((x+.055f)/1.055f,2.4f);}unsigned char srgb(float x){x=std::max(0.f,x);float v=x<.0031308f?12.92f*x:1.055f*powf(x,.4166667f)-.055f;return(unsigned char)(255*clamp(v));}
float hash(int x,int y,int z){unsigned u=(unsigned)x*1597334677u^(unsigned)y*3812015801u^(unsigned)z*3266489917u;u^=u>>16;u*=2246822519u;u^=u>>13;return (u&65535)/65535.f;}
float noise(float x,float y,float z){int i=floorf(x),j=floorf(y),k=floorf(z);float a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);float h=0;for(int s=0;s<8;s++)h+=hash(i+(s&1),j+((s>>1)&1),k+((s>>2)&1))*((s&1)?a:1-a)*((s&2)?b:1-b)*((s&4)?c:1-c);return h;}
int main(int argc,char**argv){
 string tmp=getenv("WALK_BUILD")?string(getenv("WALK_BUILD"))+"/":"";std::ifstream cfg(tmp+".rays.txt");string key;while(cfg>>key&&key!="END"){int r,g,b;cfg>>r>>g>>b;Mat m={key,{lin(r),lin(g),lin(b)}};m.type=(key=="walnut"||key=="oak"||key=="lightwood")?1:(key=="cream"||key=="flax"||key=="linen")?2:(key=="brick"||key=="pot"||key=="clay"||key=="ox"||key=="rose")?3:0;M.push_back(m);}Cam c;while(cfg>>c.id>>c.o.x>>c.o.y>>c.o.z>>c.t.x>>c.t.y>>c.t.z)C.push_back(c);
 FILE*f=fopen((tmp+".rays.bin").c_str(),"rb");float v[10];while(fread(v,4,10,f)==10){V a={v[0],v[1],v[2]},b={v[3],v[4],v[5]},c={v[6],v[7],v[8]},ab=b-a,ac=c-a,n=cross(ab,ac);if(len(n)<1e-9)continue;ord.push_back(T.size());T.push_back({a,ab,ac,unit(n),(a+b+c)*.3333333f,mn(a,mn(b,c)),mx(a,mx(b,c)),(int)v[9]});}fclose(f);N.reserve(T.size());build(0,ord.size());
 string room=argc>1?argv[1]:"all",phase=argc>2?argv[2]:"all";
 for(auto&cam:C){if(room!="all"&&room!=cam.id)continue;
 for(int ph=0;ph<3;ph++){string time=ph==0?"mid":ph==1?"early":"late";if(phase!="all"&&phase!=time)continue;
 int w=cam.id=="living"?1216:736,h=cam.id=="living"?760:478;if(argc>3){w=atoi(argv[3]);h=int(w*.625);}
 V sun=unit(ph==0?V{-.6f,.99f,.88f}:ph==1?V{-.81f,.92f,1.32f}:V{.69f,.94f,.58f});
 V suncol=ph==0?V{1,.89f,.72f}:ph==1?V{1,.80f,.56f}:V{1,.62f,.34f};
 V fwd=unit(cam.t-cam.o),right=unit(cross(fwd,{0,0,1})),up=cross(right,fwd);float fy=2*tanf(61.f*3.14159265f/360)/h;
 vector<unsigned char> px(w*h*3);
 // Fixed hemisphere directions, long-range sky and short-range contact. No Monte Carlo grain.
 for(int y=0;y<h;y++){for(int x=0;x<w;x++){
  V d=unit(fwd+right*((x+.5f-w*.5f)*fy)+up*((h*.5f-y-.5f)*fy));Ray r=ray(cam.o,d);float dist=70;int tri=trace(r,dist);V color;
  if(tri<0){float ss=clamp(d.z*.6f+.35f);color=V{.82,.86,.83}*(1-ss)+V{.37,.57,.68}*ss;}
  else{auto&t=T[tri];auto&m=M[t.m];V hit=cam.o+d*dist,n=t.n;if(dot(n,d)>0)n=n*-1;V o=hit+n*.003f;
    V A=unit(cross(fabs(n.z)>.8?V{0,1,0}:V{0,0,1},n)),B=cross(n,A);float occ=0,sky=0;
    const int rays=8;for(int j=0;j<rays;j++){float a=(j+.45f)/rays,b=j*2.399963f+.48f;V v=A*(sqrtf(a)*cosf(b))+B*(sqrtf(a)*sinf(b))+n*sqrtf(1-a);float max=2.5;int id=trace(ray(o,v),max);
     if(id>=0){occ+=clamp(1-max/1.2f)*clamp(1-max/1.2f);sky+=clamp(1-max/2.5f);} }
    occ/=rays;sky/=rays;float ambient=(.51f+.13f*std::max(0.f,n.z)+.05f*(n.x+.3f*n.y))*(1-.63f*occ)*(1-.23f*sky);
    float nd=std::max(0.f,dot(n,sun)),sunLit=0;if(nd>.001f){float test=50;sunLit=trace(ray(o,sun),test,true)<0?1:0;}
    // Broad sky through the closest front, side or rear aperture; gentle interior fill remains.
    float illum=.0f;std::array<V,4> wi={V{3,12.7f,hit.z>2.79f?4.6f:1.45f},V{-.25f,5.5f,hit.z>2.79f?4.65f:1.8f},V{6.25f,4.08f,hit.z>2.79f?4.7f:1.9f},V{2.8f,-.1f,hit.z>2.79f?4.6f:1.6f}};
    for(auto w:wi){V v=w-o;float ds=len(v);v=v*(1/std::max(.001f,ds));float dotn=dot(v,n);if(dotn<.02)continue;float max=ds-.05f;int occid=trace(ray(o,v),max,true);float trans=occid<0?1.f:.64f;illum+=.48f*dotn*trans/(1+.105f*ds*ds);}
    float grain=1;if(m.type==1){float nz=noise(hit.x*108,hit.y*3.7,hit.z*23);grain=.91+.1*nz+.05*noise(hit.x*255,hit.y*8,hit.z*81);}
    else if(m.type==2){grain=.934+.058*noise(hit.x*120,hit.y*105,hit.z*30)+.024*sinf((hit.y+hit.x)*860)*sinf(hit.z*690+hit.x*412);}
    else if(m.type==3)grain=.86+.20*noise(hit.x*59,hit.y*57,hit.z*52);
    else grain=.953+.06*noise(hit.x*68,hit.y*61,hit.z*48);
    V lit=V{ambient+illum,ambient*.985f+illum,ambient*.94f+illum*1.04f}+suncol*(nd*sunLit*1.23f);
    color=mult(m.col,lit)*grain;
    // Mild highlight shoulder retains the detail on cream upholstery.
    color={color.x/(.86f+.16f*color.x),color.y/(.86f+.16f*color.y),color.z/(.86f+.16f*color.z)};
  }
  int k=(y*w+x)*3;px[k]=srgb(color.x);px[k+1]=srgb(color.y);px[k+2]=srgb(color.z);
 }}
 string path=string(getenv("OUTDIR")?getenv("OUTDIR"):".work")+"/"+cam.id+"-"+time+".ppm";f=fopen(path.c_str(),"wb");fprintf(f,"P6\n%d %d\n255\n",w,h);fwrite(px.data(),1,px.size(),f);fclose(f);std::cerr<<path<<"\n";
 }}
}
