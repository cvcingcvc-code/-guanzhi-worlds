// Offline conservative selection for a constrained dolly. All retained faces are original scenery.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

namespace {
struct Point { float x,y,z; };
struct Face { uint32_t a,b,c,material; };
struct Raster {
    int w,h;
    const float* cam;
    float focal,near;
    std::vector<float> inv;
    std::vector<int> owner;
    Raster(int W,int H,const float *m,float F,float N):
        w(W),h(H),cam(m),focal(F),near(N),inv(W*H,0),owner(W*H,-1) {}
    Point transform(Point p){
        Point t;
        float x=p.x-cam[3],y=p.y-cam[7],z=p.z-cam[11];
        t.x=x*cam[0]+y*cam[4]+z*cam[8];
        t.y=x*cam[1]+y*cam[5]+z*cam[9];
        t.z=-x*cam[2]-y*cam[6]-z*cam[10];
        return t;
    }
    Point clip(Point a,Point b){
        const float t=(near-a.z)/(b.z-a.z);
        return {a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,near};
    }
    Point project(Point p){
        const float d=1.f/p.z;
        return {w*.5f+focal*p.x*d,h*.5f-focal*p.y*d,d};
    }
    void scan(Point a,Point b,Point c,int id){
        int left=int(std::max(0.f,std::ceil(std::min({a.x,b.x,c.x})-.5f)));
        int right=int(std::min(float(w-1),std::floor(std::max({a.x,b.x,c.x})-.5f)));
        if(left>right)return;
        int top=int(std::max(0.f,std::ceil(std::min({a.y,b.y,c.y})-.5f)));
        int bottom=int(std::min(float(h-1),std::floor(std::max({a.y,b.y,c.y})-.5f)));
        if(top>bottom)return;
        float x1=b.x-a.x,y1=b.y-a.y,x2=c.x-a.x,y2=c.y-a.y;
        float det=x1*y2-x2*y1;
        if(std::abs(det)<1e-8f)return;
        x1/=det; x2/=det; y1/=det; y2/=det;
        for(int y=top;y<=bottom;++y){
            const float dy=y+.5f-a.y;
            int pix=w*y+left;
            for(int x=left;x<=right;++x,++pix){
                const float dx=x+.5f-a.x;
                float u=dx*y2-dy*x2,v=dy*x1-dx*y1;
                if(u<-.00001f||v<-.00001f||u+v>1.00001f)continue;
                const float z=a.z+u*(b.z-a.z)+v*(c.z-a.z);
                if(z>inv[pix]){
                    inv[pix]=z;
                    owner[pix]=id;
                }
            }
        }
    }
    void tri(Point a,Point b,Point c,int id){
        if(std::min({a.z,b.z,c.z})>=near){scan(project(a),project(b),project(c),id);return;}
        if(std::max({a.z,b.z,c.z})<near)return;
        Point p[4];
        int count=0;
        Point prev=c;
        for(Point next:{a,b,c}){
            if((prev.z>=near)!=(next.z>=near))p[count++]=project(clip(prev,next));
            if(next.z>=near)p[count++]=project(next);
            prev=next;
        }
        for(int i=2;i<count;++i)scan(p[0],p[i-1],p[i],id);
    }
};
}

extern "C" void measure(const Point *vertices,int n,const Face *faces,int count,
                        const float *transform,int w,int h,float focal,float near,
                        uint32_t *score,float *visibleDepth){
    Raster r(w,h,transform,focal,near);
    std::vector<Point> view(n);
    for(int i=0;i<n;++i)view[i]=r.transform(vertices[i]);
    for(int i=0;i<count;++i){
        const auto &f=faces[i];
        r.tri(view[f.a],view[f.b],view[f.c],i);
    }
    for(int i=0;i<w*h;++i){
        if(r.owner[i]>=0)score[r.owner[i]]++;
        if(visibleDepth)visibleDepth[i]=r.inv[i];
    }
}

// Keep an entire connected part when required, e.g. the unbroken shaft of a single railing post.
extern "C" void islands(int n,const Face *faces,int count,uint32_t *ids){
    std::vector<uint32_t> parents(n);
    for(int i=0;i<n;++i)parents[i]=i;
    auto root=[&](uint32_t x){
        while(parents[x]!=x){
            parents[x]=parents[parents[x]];
            x=parents[x];
        }
        return x;
    };
    for(int i=0;i<count;++i){
        auto a=root(faces[i].a);
        parents[root(faces[i].b)]=a;
        parents[root(faces[i].c)]=a;
    }
    for(int i=0;i<count;++i)ids[i]=root(faces[i].a);
}

// Identify the real surface behind each pixel of an oblique Cycles tile.
extern "C" void resolveSurface(const Point *vertices,int n,const Face *faces,int count,
                               const float *transform,int w,int h,float focal,float near,int *out){
    Raster r(w,h,transform,focal,near);
    std::vector<Point> view(n);
    for(int i=0;i<n;++i)view[i]=r.transform(vertices[i]);
    for(int i=0;i<count;++i){
        const auto &f=faces[i];
        r.tri(view[f.a],view[f.b],view[f.c],i);
    }
    std::copy(r.owner.begin(),r.owner.end(),out);
}
