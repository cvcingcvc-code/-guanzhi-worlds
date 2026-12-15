/* A small, original depth buffer for machines limited to software GL.
 * Positions use metres. Camera rows give right, down, forward. Z stores reciprocal metres.
 * Opaque triangles only. One independent Wasm memory for each mounted shot. */
typedef unsigned int u32;
typedef unsigned char u8;
typedef struct {float x,y,z; u32 tint;} Vertex;
typedef struct {float x,y,z;} P;
typedef struct {int w,h; float f,near; float *z; u32 *tint;} Screen;
typedef struct {int w,h; const u32 *rgba; const float *z; float scale;} Lamp;
#define api __attribute__((visibility("default")))
static inline float small(float a,float b){return a<b?a:b;}
static inline float big(float a,float b){return a>b?a:b;}
static inline float clip(float x){return small(big(x,0),1);}
static inline float fract(float v){return v-__builtin_floorf(v);}
static inline float lerp(float a,float b,float t){return a+(b-a)*t;}
static inline float wave(float x){
    // Periodic, parabolic sine approximation with a second-order correction.
    float p=2*fract(x*.15915494309f+.5f)-1;
    float q=4*p*(1-__builtin_fabsf(p));
    return q*(.775f+.225f*__builtin_fabsf(q));
}
static inline u32 mix(u32 a,u32 b,u32 t) {
    const u32 mask=0xff00ff;
    u32 rb=(((a&mask)*(256-t)+(b&mask)*t)>>8)&mask;
    u32 g=((((a>>8)&255)*(256-t)+((b>>8)&255)*t))&0xff00;
    return rb|g;
}

api void clear(float *depth,u32 *color,int size) {
    for(int i=0;i<size;++i){depth[i]=0;if(color)color[i]=0;}
}

static inline P project(P a,const Screen *s) {
    const float z=1.f/a.z;
    return (P){s->w*.5f+a.x*s->f*z,s->h*.5f+a.y*s->f*z,z};
}

static inline void half(float u,float slope,float *lo,float *hi) {
    if(slope>0) *lo=big(*lo,(-.00004f-u)/slope);
    else if(slope<0) *hi=small(*hi,(-.00004f-u)/slope);
    else if(u<-.00004f)*hi=-4;
}

static inline void triangle(P a,P b,P c,const Screen *s,u32 tint) {
    const int x0=(int)big(0,small(s->w,__builtin_ceilf(small(a.x,small(b.x,c.x))-.5f)));
    const int x1=(int)small(s->w,big(0,__builtin_floorf(big(a.x,big(b.x,c.x))+.5f)));
    if(x0>=x1)return;
    const int y0=(int)big(0,small(s->h,__builtin_ceilf(small(a.y,small(b.y,c.y))-.5f)));
    const int y1=(int)small(s->h,big(0,__builtin_floorf(big(a.y,big(b.y,c.y))+.5f)));
    if(y0>=y1)return;
    float bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y;
    float det=bx*cy-by*cx;
    if(__builtin_fabsf(det)<.0000001f)return;
    float inv=1.f/det;
    float du=cy*inv,dv=-by*inv;
    float bz=b.z-a.z,cz=c.z-a.z;
    for(int y=y0;y<y1;y++) {
        float dy=y+.5f-a.y;
        float u=(x0+.5f-a.x)*du-cx*inv*dy,v=(x0+.5f-a.x)*dv+bx*inv*dy;
        int start=x0,end=x1;
        if(x1-x0>36){
            float a=0,b=x1-x0;
            half(u,du,&a,&b);
            half(v,dv,&a,&b);
            half(1.f-u-v,-du-dv,&a,&b);
            if(a>b+1.f)continue;
            int step=(int)big(0,a-1);
            start+=step;
            end=x0+(int)small(x1-x0,b+2);
            // Preserve sequential f32 rounding near fine edges.
            for(int j=0;j<step;j++){u+=du;v+=dv;}
        }
        int k=y*s->w+start;
        for(int x=start;x<end;++x,++k,u+=du,v+=dv){
            if(u<-.00002f||v<-.00002f||u+v>1.00002f)continue;
            float z=a.z+u*bz+v*cz;
            if(z>s->z[k]){
                s->z[k]=z;
                if(s->tint)s->tint[k]=tint;
            }
        }
    }
}

// Points behind the near plane are marked in the scratch buffer by 0 inverse depth.
// Rebuild the three unclipped coordinates from the original vertices on that uncommon path.
static inline P view(Vertex a,const float *m){
    return (P){a.x*m[0]+a.y*m[1]+a.z*m[2]+m[3],
              a.x*m[4]+a.y*m[5]+a.z*m[6]+m[7],
              a.x*m[8]+a.y*m[9]+a.z*m[10]+m[11]};
}
static void edge(const Vertex *v,const u32 *idx,const float *m,const Screen *s,u32 tint){
    P p[3],q[4];
    for(int i=0;i<3;i++)p[i]=view(v[idx[i]],m);
    int n=0;
    for(int i=0;i<3;i++){
        P a=p[i],b=p[(i+1)%3];
        int here=a.z>=s->near;
        if(here)q[n++]=project(a,s);
        if(here!=(b.z>=s->near)){
            float t=(s->near-a.z)/(b.z-a.z);
            q[n++]=project((P){lerp(a.x,b.x,t),lerp(a.y,b.y,t),s->near},s);
        }
    }
    if(n>=3)triangle(q[0],q[1],q[2],s,tint);
    if(n==4)triangle(q[0],q[2],q[3],s,tint);
}
api void draw(const Vertex *v,int count,const u32 *index,int faces,P *scratch,
              const float *matrix,int w,int h,float f,float near,float *depth,u32 *color,
              int kind,float t,float weather) {
    const Screen screen={w,h,f,near,depth,color};
    for(int i=0;i<count;i++){
        Vertex a=v[i];
        if(color){
            if(kind==1){
                a.y+=.0057f*wave(2.35f*a.x+1.85f*a.z-2.53f*t)+.0032f*wave(-2.15f*a.x+3.96f*a.z+2.05f*t);
            }else if(kind==6){
                float roll=.0031f*wave(1.59f*t);
                a.y+=.011f*wave(1.27f*t)+roll*a.x;
                a.x+=.014f*wave(.741f*t)-roll*a.y;
                a.z+=.021f*wave(.59f*t);
            }else if(kind==7){
                float breeze=(.013f+.015f*weather)*(.64f*wave(t*1.52f+a.y*.93f)+.35f*wave(t*2.01f+a.x+1.5708f));
                a.x+=breeze;
                a.z+=.27f*breeze;
            }
        }
        P p=view(a,matrix);
        scratch[i]=p.z>=near?project(p,&screen):(P){0,0,0};
    }
    for(int j=0;j<faces;j++,index+=3){
        P a=scratch[index[0]],b=scratch[index[1]],c=scratch[index[2]];
        u32 tint=v[index[0]].tint;
        if(a.z>0&&b.z>0&&c.z>0)triangle(a,b,c,&screen,tint);
        else if(a.z>0||b.z>0||c.z>0)edge(v,index,matrix,&screen,tint);
    }
}

static inline u32 linear(const Lamp *map,float x,float y){
    x=small(big(0,x-.5f),map->w-1.001f);
    y=small(big(0,y-.5f),map->h-1.001f);
    int i=(int)x,j=(int)y;
    u32 tx=(u32)(256*(x-i)),ty=(u32)(256*(y-j));
    const u32 *p=map->rgba+j*map->w+i;
    return mix(mix(p[0],p[1],tx),mix(p[map->w],p[map->w+1],tx),ty);
}
static inline int valid(const Lamp *map,float x,float y,float z,float limit){
    if(x<0||y<0||x>=map->w||y>=map->h||z<=0)return 0;
    return __builtin_fabsf(z-map->z[(int)y*map->w+(int)x])<limit*z;
}
// For a disocclusion on the same object (the cup standing on its tray), the second view
// does not contain that object. Look for another projected sample on the measured plane.
static inline int relight(const Lamp *m,float x,float y,float z,u32 *out) {
    int x0=(int)x, y0=(int)y;
    if(x0<-18||y0<-18||x0>=m->w+18||y0>=m->h+18||z<=0)return 0;
    int radii[6]={2,3,5,8,12,17};
    const int ox[8]={1,-1,0,0,1,1,-1,-1},oy[8]={0,0,1,-1,1,-1,1,-1};
    for(int k=0;k<6;k++){
        int radius=radii[k];
        float best=.0085f+radius*.0018f;
        int hit=-1;
        for(int d=0;d<8;d++){
            int i=x0+ox[d]*radius,j=y0+oy[d]*radius;
            if(i<1||j<1||i>=m->w-1||j>=m->h-1)continue;
            int at=j*m->w+i;
            float gap=__builtin_fabsf(m->z[at]-z);
            if(gap<best*z&&__builtin_fabsf(m->z[at-1]-m->z[at+1])<.028f*z&&
                    __builtin_fabsf(m->z[at-m->w]-m->z[at+m->w])<.028f*z){
                hit=at;
                best=gap/z;
            }
        }
        if(hit>=0){
            *out=m->rgba[hit];return 1;
        }
    }
    return 0;
}

// A narrow mullion may not have a full two-texel footprint on the wide plate.
// Demand two in-depth samples and use their mean instead of crossing to the hero.
static inline int sliver(const Lamp *m,float x,float y,float z,u32 *out){
    int ix=(int)x, iy=(int)y;
    if(ix<3||iy<3||ix>=m->w-3||iy>=m->h-3)return 0;
    int count=0;
    u32 r=0,g=0,b=0;
    for(int row=-2;row<=2;row++)for(int col=-2;col<=2;col++){
        int at=(iy+row)*m->w+ix+col;
        if(__builtin_fabsf(m->z[at]-z)<.015f*z){
            u32 c=m->rgba[at];
            r+=c&255;g+=(c>>8)&255;b+=(c>>16)&255;
            ++count;
        }
    }
    if(count<2)return 0;
    *out=(r/count)|((g/count)<<8)|((b/count)<<16);
    return 1;
}

// Filter a world-space crest as its projected ellipse narrows at grazing angles.
static inline float ring(float x,float y,float z,float t){
    float a=fract(__builtin_floorf(x)*.1031f);
    float b=fract(__builtin_floorf(y)*.11369f);
    float seed=fract((a*37.73f+b*9.19f)*(a+b+.271f));
    if(seed<.31f)return 0;
    float n=fract(t*(.83f+seed*.35f)+fract(seed*11.47f));
    float u=fract(x)-.5f-(fract(a+seed*.9f)-.5f)*.38f;
    float v=fract(y)-.5f-(fract(b+seed*3.4f)-.5f)*.38f;
    float d=__builtin_sqrtf(u*u+v*v)-(.146f+.096f*b)*__builtin_sqrtf(n);
    float band=small(.064f,big(.033f,.0056f/z));
    float q=clip(1.f-__builtin_fabsf(d)/band);
    float light=.63f+.37f*wave(u*15.7f+v*6.2f+seed*21.5f);
    return q*q*(3-2*q)*clip(9*n)*clip(1.32f-1.4f*n)*light;
}
static inline u32 water(const Lamp *img,float a,float b,float z,float x,float y,float t,float rain) {
    float fade=clip(z*11.f);
    float k=rain>0?rain*ring(x*1.43f,y*1.43f,z,t)*clip((z-.048f)*16):0.f;
    float dx=wave(7.1f*x+19.43f*y-4.72f*t);
    float dy=wave(-8.3f*x+13.1f*y+4.12f*t+1.5708f);
    float sx=a+img->w*.00134f*fade*(dx+.32f*wave(y*25.32f+dy+3.74f*t));
    float sy=b-img->h*.00256f*fade*(dy+.32f*wave(x*25.32f+dx+3.74f*t)+1.65f*k);
    if(!valid(img,sx,sy,z,.13f)){sx=a;sy=b;}
    return mix(linear(img,sx,sy),0xc8bbaa,(u32)(k*77));
}

static inline P world(float u,float v,float z,const float *r) {
    return (P){(r[0]*u+r[1]*v+r[2])/z+r[3],(r[4]*u+r[5]*v+r[6])/z+r[7],(r[8]*u+r[9]*v+r[10])/z+r[11]};
}
// Test the bilinear footprint, not just the centre. A depth edge may otherwise
// contribute colour from a railing to a distant sky ray when the camera shifts.
static inline int openSky(const Lamp *map,float x,float y){
    if(x<0||y<0||x>=map->w||y>=map->h)return 0;
    int i=(int)x,j=(int)y,w=map->w;
    const float *z=map->z+w*j+i;
    if(*z)return 0;
    if(i<2||j<2||i>=w-2||j>=map->h-2)return 1;
    return !(z[-1]||z[1]||z[-w]||z[w]||z[-2*w-2]||z[-2*w+2]||z[2*w-2]||z[2*w+2]);
}
// Reconstruct each surviving point from the current camera's reciprocal depth.
// Only a matching surface in either reference z-buffer may contribute its illumination.
api void shade(int w,int h,float f,const float *depth,const u32 *paint,u32 *frame,
          const float *toRef,const float *toWorld,const float *ref,
          int mw,int mh,const u32 *image,const float *first,
          int bw,int bh,const u32 *clean,const float *second,float backScale,
          int sky,float clock,float rain,float fogStart,float fogGain,float fogLength,u32 *report,
          const u32 *detail,const float *detailZ,const u32 *clouds,int cw,int ch,u32 *shore) {
    u32 covered=0,secondHit=0,edgeHit=0,fallback=0;
    const float eyeY=-(ref[1]*ref[3]+ref[5]*ref[7]+ref[9]*ref[11]);
    const Lamp main={mw,mh,image,first,mw*f/w};
    const Lamp back={bw,bh,clean,second,bw*f/w*backScale};
    const Lamp dome={cw,ch,clouds,0,cw*f/w*backScale};
    const Lamp restored={bw,bh,detail,detailZ,back.scale};
    for(int j=0;j<h;++j){
        float v=(j+.5f-h*.5f)/f;
        float a=toRef[1]*v+toRef[2],b=toRef[5]*v+toRef[6],c=toRef[9]*v+toRef[10];
        for(int i=0;i<w;i++){
            int k=j*w+i;
            float z=depth[k];
            // Bit 30 is unused by the original materials. Only opaque static fragments
            // carry this flag. A nearer moving triangle replaces the entire word.
            u32 tint=paint[k];
            if(shore&&(tint&0x40000000u)){
                covered+=(tint>>24)&1;
                secondHit+=(tint>>25)&1;
                edgeHit+=(tint>>26)&3;
                fallback+=(tint>>28)&1;
                frame[k]=tint|0xff000000u;
                continue;
            }
            if(!z){
                float u=(i+.5f-w*.5f)/f;
                float q=1.f/(u*toRef[8]+c);
                float x=(u*toRef[0]+a)*q,y=(u*toRef[4]+b)*q;
                if(clouds){
                    frame[k]=0xff000000u|linear(&dome,cw*.5f+dome.scale*x,ch*.5f+dome.scale*y);
                    if(shore)shore[k]=frame[k]&0x40ffffffu;
                    continue;
                }
                float ax=mw*.5f+main.scale*x,ay=mh*.5f+main.scale*y;
                float bx=bw*.5f+back.scale*x,by=bh*.5f+back.scale*y;
                u32 color=sky;
                int hero=openSky(&main,ax,ay);
                if(hero)color=linear(&main,ax,ay);
                float gap=small(small(ax,mw-ax)/mw,small(ay,mh-ay)/mh);
                if((!hero||gap<.075f)&&openSky(&back,bx,by)){
                    u32 base=linear(&back,bx,by);
                    float t=clip(gap*(1.f/.075f));
                    color=hero?mix(base,color,(u32)(256*t*t*(3-2*t))):base;
                }
                frame[k]=0xff000000u|color;
                continue;
            }
            u32 color=tint;
            u32 fromFront=covered,fromBack=secondHit,fromEdge=edgeHit,fromFill=fallback;
            int kind=(color>>24)&63,hidden=color>>31;
            const Lamp *fill=&back;
            if(kind==8&&detailZ){fill=&restored;hidden=0;}
            if(kind==5){frame[k]=color|0xff000000u;continue;}
            float u=(i+.5f-w*.5f)/f;
            float x=u*toRef[0]+a+z*toRef[3];
            float y=u*toRef[4]+b+z*toRef[7];
            float d=u*toRef[8]+c+z*toRef[11];
            // Search the eaves normally, but avoid vertical colour transfers
            // around the 1.32 m collar at the base of an east-gallery post.
            float transfer=1.f;
            if(kind==9){
                float u0=clip((world(u,v,z,toWorld).y-1.61f)*(1.f/.71f));
                transfer=u0*u0*(3-2*u0);
            }
            P p;
            if(kind==1||kind==6||kind==7){
                p=world(u,v,z,toWorld);
                if(kind==6){
                    float roll=.0031f*wave(1.59f*clock);
                    p.z-=.021f*wave(.59f*clock);
                    p.x-=.014f*wave(.741f*clock)-roll*p.y;
                    p.y-=.011f*wave(1.27f*clock)+roll*p.x;
                }else if(kind==7){
                    float breeze=(.013f+.015f*rain)*(.64f*wave(clock*1.52f+p.y*.93f)+.35f*wave(clock*2.01f+p.x+1.5708f));
                    p.x-=breeze;
                    p.z-=.27f*breeze;
                }else{
                    p.y-=.0057f*wave(2.35f*p.x+1.85f*p.z-2.53f*clock)+.0032f*wave(-2.15f*p.x+3.96f*p.z+2.05f*clock);
                }
                P eye=view((Vertex){p.x,p.y,p.z,0},ref);
                x=eye.x;y=eye.y;d=eye.z;z=1.f;
            }
            float inv=1.f/d;
            x*=inv;y*=inv;z*=inv;
            float x0=mw*.5f+main.scale*x,y0=mh*.5f+main.scale*y;
            float x1=bw*.5f+back.scale*x,y1=bh*.5f+back.scale*y;
            float mainDepth=z,backDepth=z;
            if(kind==1){
                // Intersect both actual reference pixel centres with the horizontal water surface.
                // The stored reciprocal depth is affine on a plane. Ref has orthonormal rows.
                float drop=p.y-eyeY;
                if(__builtin_fabsf(drop)>.001f){
                    float invDrop=1.f/drop;
                    mainDepth+=((__builtin_floorf(x0)+.5f-x0)*ref[1]+
                                (__builtin_floorf(y0)+.5f-y0)*ref[5])*invDrop/main.scale;
                    backDepth+=((__builtin_floorf(x1)+.5f-x1)*ref[1]+
                                (__builtin_floorf(y1)+.5f-y1)*ref[5])*invDrop/back.scale;
                }
            }
            int ok=valid(&main,x0,y0,mainDepth,.017f);
            int indirectPost=kind==9&&!ok;
            // On a newly exposed timber face a nearby texel at the same distance
            // may be a brass ring above or below the current point. Use the measured
            // indirect colour if the central projector cannot see the actual post.
            if(!ok&&transfer>0.f&&kind!=1&&x0>=1&&y0>=1&&x0<mw-1&&y0<mh-1){
                // At sub-pixel edges, ask for proof of the same depth in the surrounding footprint.
                int ix=((int)y0)*mw+(int)x0;
                float tolerance=.019f*z;
                if(__builtin_fabsf(z-first[ix-1])<tolerance||__builtin_fabsf(z-first[ix+1])<tolerance||
                   __builtin_fabsf(z-first[ix-mw])<tolerance||__builtin_fabsf(z-first[ix+mw])<tolerance){
                    ok=1;
                    ++edgeHit;
                }
            }
            // Both the moving water and the far wall can share a footprint with a foreground edge.
            // Use the wider lens only if it can see the background at the measured distance.
            int close=z>.31f;
            if(ok&&(!hidden||close)&&x0>=2&&y0>=2&&x0<mw-2&&y0<mh-2){
                int ix=(int)y0*mw+(int)x0;
                float limit=z*(close?1.047f:1.16f);
                if(first[ix]>limit||first[ix-1]>limit||first[ix+1]>limit||
                    first[ix-mw]>limit||first[ix+mw]>limit||
                    first[ix-mw*2-2]>limit||first[ix-mw*2+2]>limit||
                    first[ix+mw*2-2]>limit||first[ix+mw*2+2]>limit){
                    if(!hidden&&valid(fill,x1,y1,backDepth,.026f))ok=0;
                    else if((close&&relight(&main,x0,y0,z,&color))||
                            (clouds&&!hidden&&kind==0&&z<.100f&&relight(fill,x1,y1,z,&color))){
                        ++edgeHit;frame[k]=color|0xff000000u;continue;
                    }
                }
            }
            if(ok){
                ++covered;
                color=kind==1?water(&main,x0,y0,z,p.x,p.z,clock,rain):linear(&main,x0,y0);
            }else if(!hidden&&valid(fill,x1,y1,backDepth,.026f)){
                ++secondHit;
                color=kind==1?water(fill,x1,y1,z,p.x,p.z,clock,rain):linear(fill,x1,y1);
            }else if(transfer>0.f&&kind!=1&&((!hidden&&!close&&relight(fill,x1,y1,z,&color))||
                               (clouds&&kind==0&&!hidden&&z<1.f/33.f&&sliver(fill,x1,y1,z,&color))||
                               relight(&main,x0,y0,z,&color))){
                ++edgeHit;
            }else{
                ++fallback;
                float range=big(0,1.f/z-fogStart);
                float q=fogGain*range*range/(range+fogLength);
                // Approximate camera-space attenuation for geometry hidden from both bakes.
                float a=q*(1+.5f*q);
                color=mix(color,sky,(u32)(255*a/(1+a)));
            }
            if(indirectPost&&transfer<1.f)
                color=mix(tint,color,(u32)(256*transfer));
            // Distant fog on the opposite bank sets a lower bound on luminance.
            // Work in display bytes here, with the same transfer curve as spillWeight in GLSL.
            if(ok&&kind==0&&!hidden&&clouds&&z>0.f&&z<1.f/33.f){
                float distance=1.f/z;
                float r=big(0.f,distance-fogStart);
                float q=fogGain*r*r/(r+fogLength);
                float a=q*(1.f+.5f*q);
                float veil=__builtin_sqrtf(a/(1.f+a));
                float luma=(54*(color&255)+183*((color>>8)&255)+19*((color>>16)&255))*(1.f/256.f);
                if(luma<204.f*veil&&veil>0.f){
                    u32 candidate;
                    int matched=valid(fill,x1,y1,z,.026f);
                    if(matched)candidate=linear(fill,x1,y1);
                    else matched=relight(fill,x1,y1,z,&candidate);
                    if(matched){
                        float u=clip((distance-33.f)/17.f);
                        float t=clip((204.f-luma/veil)/58.f);
                        float amount=u*u*(3.f-2.f*u)*t*t*(3.f-2.f*t);
                        color=mix(color,candidate,(u32)(256.f*amount));
                        if(amount>.5f){--covered;++secondHit;}
                    }
                }
            }
            frame[k]=0xff000000u|color;
            // Save the diagnostic contributions with the colour. Some edge pixels
            // take two neighbourhood tests. Leave any early exits for the next pass.
            if(shore&&(kind==0||kind==8||kind==9)){
                u32 flags=(covered-fromFront)|((secondHit-fromBack)<<1)|
                          ((edgeHit-fromEdge)<<2)|((fallback-fromFill)<<4);
                shore[k]=(color&0xffffffu)|0x40000000u|(flags<<24);
            }
        }
    }
    report[0]=covered;report[1]=edgeHit;report[2]=secondHit;report[3]=fallback;
}

// World-space drops/snow from the same seeded cell and lifetime arrays as WebGL.
api int weather(int w,int h,float f,float near,const float *depth,u32 *frame,const float *camera,
       const float *cell,const float *life,int n,int rain,float t,float amount){
    int shown=0;
    for(int k=0;k<n;++k,cell+=4,life+=4) {
        float density=clip((amount-life[2]*.93f)/.07f);
        if(!density)continue;
        float phase=life[1]*6.283185f;
        float speed=rain?5.2f+life[2]*3.5f:.612f+.687f*life[2];
        float drift=rain?.238f+.124f*wave(t*.73f+phase):.684f+.41f*wave(t*.57f+phase+1.5708f);
        float age=fract(life[0]+t*speed/cell[3]);
        float x=cell[0]+(age-.5f)*cell[3]*drift/speed;
        float y=cell[1]+(.5f-age)*cell[3],z=cell[2];
        if(!rain){x+=.143f*wave(phase+t*1.49f);z+=.239f*wave(phase+t*.83f+1.5708f);}
        P p=view((Vertex){x,y,z,0},camera);
        if(p.z<near)continue;
        float inv=1.f/p.z;
        float cx=.5f*w+p.x*f*inv,cy=.5f*h+p.y*f*inv;
        if(cx<-8||cx>w+8||cy<-19||cy>h+19)continue;
        float size=small(4.2f,big(.64f,(.0033f+.007f*life[3])*f*inv));
        float rx=rain?.63f+.49f*life[3]:size;
        float ry=rain?small(17,big(1.43f,.037f*speed*.24f*f*inv)):size*1.14f;
        float alpha=density*clip(age/.065f)*clip((1-age)/.066f)*(rain?.108f+.234f*life[3]:.32f+.47f*life[3]);
        int y0=(int)big(0,cy-ry),y1=(int)small(h,cy+ry+1);
        for(int j=y0;j<y1;j++){
            float dy=(j+.5f-cy)/ry;
            float centre=cx+(rain?drift*(j+.5f-cy)*camera[0]/speed:0);
            int x0=(int)big(0,centre-rx),x1=(int)small(w,centre+rx+1);
            for(int i=x0;i<x1;i++){
                int ix=j*w+i;
                float dx=(i+.5f-centre)/rx;
                float v=clip(1-(dx*dx+dy*dy));
                if(depth[ix]>inv||!v)continue;
                frame[ix]=0xff000000u|mix(frame[ix],rain?0xedddc9:0xfff7ef,(u32)(255*v*v*(3-2*v)*alpha));
                ++shown;
            }
        }
    }
    return shown;
}
