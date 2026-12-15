"""Compare the loaded displacement to still water plus the eight deep-water modes."""
from pathlib import Path
import sys,json,numpy as np
from studio import bpy,reopen,sha
from stream import wavefield
from meshkit import V


def check(path,frames):
    sc=reopen(path.resolve())
    ob=sc.objects['河面 · 长短波']
    stamps=[]
    for mod in ob.modifiers:
        if mod.type!='DISPLACE':continue
        img=mod.texture.image
        if not img.packed_file:raise ValueError('Unpacked mode')
        stamps.append(dict(brush=mod.name,image=img.name,size=list(img.size),
                           bytes=img.packed_file.size,coords=mod.texture_coords_object.name))
    rows=[]
    for frame in frames:
        sc.frame_set(frame)
        dg=bpy.context.evaluated_depsgraph_get()
        verts=ob.evaluated_get(dg).data.vertices
        test=np.empty(len(verts)*3,dtype='float32')
        verts.foreach_get('co',test)
        world=test.reshape(-1,3).astype('float64')
        x,y,z=world.T
        base=wavefield(x,y,(frame-1)/24)
        dz=z-base
        mat=np.asarray(sc.objects['乌篷 · 船体轴'].matrix_world.inverted())
        xx,yy,_=(world@mat[:3,:3].T+mat[:3,3]).T
        near=(np.abs(xx)<2.3)&(yy>-.25)&(yy<3.6)
        tail=(np.abs(xx)<3)&(yy< -1.7)&(yy>-7.68)
        far=np.hypot(xx,yy)>10
        def peak(mask):return round(float(np.max(np.abs(dz[mask]))),8)
        rows.append(dict(frame=frame,bow_m=peak(near),trail_m=peak(tail),far_m=peak(far),
                         support_over_mm=int((np.abs(dz)>.001).sum())))
        if '橹花 · 水线' in sc.objects:
            driver=sc.objects['橹花 · 水线']
            pivot=sc.objects['摇橹 · 支点']
            axis=sc.objects['摇橹 · 长柄与橹叶'].matrix_world.to_3x3()@V(pivot['unit_axis'])
            pos=pivot.matrix_world.translation
            contact=pos-axis*pos.z/axis.z
            rows[-1]['paddle_gap_m']=(driver.matrix_world.translation-contact).length
    print(stamps,rows,flush=True)
    passed=all(.004<r['bow_m']<.046 and .004<r['trail_m']<.046 and r['far_m']<.0001 and r.get('paddle_gap_m',0)<.0001 for r in rows)
    return dict(project=sha(path),passed=passed,sampled_heights=rows,packed_displacement=stamps)


if __name__=='__main__':
    report=check(Path(sys.argv[1]),[1,42,84,126,168])
    with Path(sys.argv[2]).open('x') as fp:print(json.dumps(report,ensure_ascii=False,indent=2),file=fp)
    if not report['passed']:raise ValueError('Unexpected displacement envelope')
