/* Orthographic, rigid, opaque assemblies. Depth and shading see the same GLB indices.
 * The depth test stores the winning face for deferred interpolation at visible pixels.
 * All positions and normals in the lighting pass use the Y-up study coordinate system. */
typedef unsigned int U;
typedef unsigned char Byte;
typedef struct { float x,y,z; } V;
typedef struct { V p,n; float ao,material; } Vertex;
typedef struct { V base,emission; float metal,rough; } Material;
typedef struct { V x,y,z,t; } Matrix;
typedef struct { float z,u,v; const U *face; } Hit;
typedef struct { V dir,power,halfv; float fresnel; } Lamp;
typedef struct { V eye; float environment; Lamp lights[3]; V lower,upper; } Setup;
#define api __attribute__((visibility("default")))
#define INV_PI .31830988618f
static inline float lo(float a,float b){return a<b?a:b;}
static inline float hi(float a,float b){return a>b?a:b;}
static inline float clip(float a){return lo(1,hi(0,a));}
static inline V rgb(float x){return (V){x,x,x};}
static inline V add(V a,V b){return (V){a.x+b.x,a.y+b.y,a.z+b.z};}
static inline V sub(V a,V b){return (V){a.x-b.x,a.y-b.y,a.z-b.z};}
static inline V scale(V a,float t){return (V){a.x*t,a.y*t,a.z*t};}
static inline V mul(V a,V b){return (V){a.x*b.x,a.y*b.y,a.z*b.z};}
static inline V mix(V a,V b,float t){return add(a,scale(sub(b,a),t));}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline float sq(float v){return v*v;}
static inline float fifth(float v){return v*sq(sq(v));}
static inline V unit(V v){return scale(v,1.f/__builtin_sqrtf(hi(1.e-18f,dot(v,v))));}
static inline V bary(V a,V b,V c,float u,float v){
    return add(a,add(scale(sub(b,a),u),scale(sub(c,a),v)));
}

api void project(const Vertex *verts,V *out,int count,const Matrix *m){
    for(int i=0;i<count;i++){
        V p=verts[i].p;
        out[i]=(V){dot(p,m->x)+m->t.x,dot(p,m->y)+m->t.y,dot(p,m->z)+m->t.z};
    }
}

api void wipe(Hit *h,float *shadow,int size){
    if(h) for(int i=0;i<size;i++){h[i].face=0;h[i].z=-1.e6f;}
    else for(int i=0;i<size;i++)shadow[i]=-1.e6f;
}

static inline void limit(float origin,float rise,float *left,float *right){
    if(rise>0)*left=hi(*left,(-.00002f-origin)/rise);
    else if(rise<0)*right=lo(*right,(-.00002f-origin)/rise);
    else if(origin<-.00002f)*right=-1;
}

static inline void pass(const V *xy,const U *ids,int count,int width,int height,Hit *hits,float *shadow){
    for(int i=0;i<count;i+=3){
        V a=xy[ids[i]],b=xy[ids[i+1]],c=xy[ids[i+2]];
        const int x0=(int)hi(0,__builtin_ceilf(lo(a.x,lo(b.x,c.x))-.5f));
        const int x1=(int)lo(width,__builtin_floorf(hi(a.x,hi(b.x,c.x))+.5f));
        if(x0>=x1)continue;
        const int y0=(int)hi(0,__builtin_ceilf(lo(a.y,lo(b.y,c.y))-.5f));
        const int y1=(int)lo(height,__builtin_floorf(hi(a.y,hi(b.y,c.y))+.5f));
        if(y0>=y1)continue;
        b=sub(b,a);
        c=sub(c,a);
        float det=b.x*c.y-b.y*c.x;
        if(__builtin_fabsf(det)<.0000001f)continue;
        float inv=1.f/det,du=c.y*inv,dv=-b.y*inv;
        for(int y=y0;y<y1;y++){
            float dy=y+.5f-a.y;
            float u=(x0+.5f-a.x)*du-c.x*inv*dy;
            float v=(x0+.5f-a.x)*dv+b.x*inv*dy;
            int start=x0,end=x1;
            if(x1-x0>16){
                float left=0,right=x1-x0;
                limit(u,du,&left,&right);
                limit(v,dv,&left,&right);
                limit(1-u-v,-du-dv,&left,&right);
                if(left>right+1)continue;
                int step=(int)hi(0,left-1);
                start+=step;
                end=x0+(int)lo(x1-x0,right+2);
                u+=du*step;v+=dv*step;
            }
            for(int x=start,t=y*width+start;x<end;x++,t++,u+=du,v+=dv){
                if(u<-.00002f||v<-.00002f||u+v>1.00002f)continue;
                float z=a.z+b.z*u+c.z*v;
                if(hits){
                    if(z>hits[t].z)hits[t]=(Hit){z,u,v,ids+i};
                }else shadow[t]=hi(shadow[t],z);
            }
        }
    }
}
api void visible(const V *xy,const U *ids,int n,int w,int h,Hit *hits){
    pass(xy,ids,n,w,h,hits,0);
}
api void cast(const V *xy,const U *ids,int n,int w,float *map){
    pass(xy,ids,n,w,w,0,map);
}

// Light and camera both use an orthographic projection. Depth increases towards the source.
static inline float visibility(const float *map,int side,V a,float nl){
    int x=(int)a.x,y=(int)a.y;
    if(x<2||x>=side-2||y<2||y>=side-2)return 1;
    float z=a.z+.75f+1.6f*(1-nl);
    const float *p=map+x+y*side;
    int count=0;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)count+=p[j*side+i]<=z;
    return count/9.f;
}

static inline V texel(const float *p){return (V){p[0],p[1],p[2]};}
static inline V bilinear(const float *face,float s,float t,int level){
    int w=64>>level;
    float px=clip(s)*(w-1),py=clip(t)*(w-1);
    int x=(int)lo(px,w-2),y=(int)lo(py,w-2);
    float a=px-x,b=py-y;
    int offset=(4096-(w*w))*4/3;
    const float *p=face+4*(offset+x+y*w),*q=p+4*w;
    return mix(mix(texel(p),texel(p+4),a),mix(texel(q),texel(q+4),a),b);
}
static inline V environment(const float *atlas,V d,float lod){
    d.x=-d.x;
    float x=__builtin_fabsf(d.x),y=__builtin_fabsf(d.y),z=__builtin_fabsf(d.z),s,t;
    int index;
    if(x>=y&&x>=z){
        index=d.x>=0?0:1;
        s=(index?d.z:-d.z)/hi(x,1.e-10f);t=-d.y/hi(x,1.e-10f);
    }else if(y>=z){
        index=d.y>=0?2:3;
        s=d.x/y;t=(index==2?d.z:-d.z)/y;
    }else{
        index=d.z>=0?4:5;
        s=(index==4?d.x:-d.x)/z;t=-d.y/z;
    }
    const float *face=atlas+index*5460*4;
    s=.5f+.5f*s;t=.5f+.5f*t;
    if(lod>=5)return bilinear(face,s,t,5);
    int level=(int)lod;
    return mix(bilinear(face,s,t,level),bilinear(face,s,t,level+1),lod-level);
}

// Same neutral shoulder as the Three.js stage. The gamma table is built in the host.
static inline U output(V c,const Byte *lut){
    float a=lo(c.x,lo(c.y,c.z));
    c=sub(c,rgb(a<.08f?a-6.25f*a*a:.04f));
    float peak=hi(c.x,hi(c.y,c.z));
    if(peak>.76f){
        float p=1.f-.0576f/(peak-.52f);
        c=mix(scale(c,p/peak),rgb(p),1.f-1.f/(.15f*(peak-p)+1.f));
    }
    return 0xff000000u|lut[(U)(clip(c.x)*4095+.5f)]|((U)lut[(U)(clip(c.y)*4095+.5f)]<<8)|
            ((U)lut[(U)(clip(c.z)*4095+.5f)]<<16);
}

api void light(const Hit *pixels,int area,U *rgba,const Vertex *verts,const V *uv,
              const Material *materials,const float *shadow,int side,
              const float *atlas,const Byte *lut,const Setup *rig,int neutral){
    V white=rgb(1),eye=rig->eye;
    for(int i=0;i<area;i++){
        const Hit h=pixels[i];
        if(!h.face){rgba[i]=0;continue;}
        const U *f=h.face;
        Vertex a=verts[f[0]],b=verts[f[1]],c=verts[f[2]];
        V n=unit(bary(a.n,b.n,c.n,h.u,h.v));
        float nv=dot(n,eye);
        if(nv<0){n=scale(n,-1.f);nv=-nv;}
        nv=hi(.001f,lo(1,nv));
        Material m=materials[neutral?0:(int)a.material];
        float rough=hi(.08f,m.rough),metal=m.metal;
        float ao=clip(a.ao+(b.ao-a.ao)*h.u+(c.ao-a.ao)*h.v);
        V base=scale(m.base,ao),diffuse=scale(base,1.f-metal);
        V spec=mix(rgb(.04f),base,metal);
        V p=bary(uv[f[0]],uv[f[1]],uv[f[2]],h.u,h.v);
        V energy=mix(rig->lower,rig->upper,.5f+.5f*n.y);
        V result=m.emission;
        for(int l=0;l<3;l++){
            Lamp src=rig->lights[l];
            float nl=dot(n,src.dir);
            if(nl<=0)continue;
            float amount=l?1:visibility(shadow,side,p,nl);
            if(amount<=0)continue;
            V irradiance=scale(src.power,amount*nl);
            energy=add(energy,irradiance);
            float nh=clip(dot(n,src.halfv));
            float a2=sq(sq(rough)),d=1.f+nh*nh*(a2-1.f);
            float D=INV_PI*a2/(d*d);
            float v=nl*__builtin_sqrtf(nv*nv*(1-a2)+a2)+nv*__builtin_sqrtf(nl*nl*(1-a2)+a2);
            V F=mix(spec,white,src.fresnel);
            result=add(result,scale(mul(F,irradiance),D*.5f/hi(1.e-5f,v)));
        }
        result=add(result,scale(mul(energy,diffuse),INV_PI));
        V bounce=environment(atlas,n,5);
        V r=mix(sub(scale(n,2*nv),eye),n,sq(sq(rough)));
        V reflect=environment(atlas,r,5.f*rough*(2-rough));
        V F=mix(spec,white,fifth(1-nv)*sq(1-rough));
        V indirect=add(mul(bounce,diffuse),scale(mul(F,reflect),1.f-.59f*rough*rough));
        rgba[i]=output(add(result,scale(indirect,rig->environment)),lut);
    }
}
