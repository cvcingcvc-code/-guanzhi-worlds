"""Measure the scull bearing, palms, cuffs, feet and blade in an evaluated project."""
import json,sys
from pathlib import Path
import numpy as np
from studio import bpy,sha,reopen
from meshkit import V,Z
from mathutils.kdtree import KDTree


def coords(ob,frame):
    arr=np.empty(len(ob.data.vertices)*3,dtype='float32')
    ob.data.vertices.foreach_get('co',arr)
    m=np.asarray(frame@ob.matrix_world)
    return arr.reshape(-1,3)@m[:3,:3].T+m[:3,3]


def nearest(points):
    tree=KDTree(len(points))
    for i,p in enumerate(points):tree.insert(p,i)
    tree.balance()
    return tree


def run(path):
    sc=reopen(path.resolve())
    metrics=[]
    n=sc.objects
    for frame in range(sc.frame_start,sc.frame_end+1):
        sc.frame_set(frame)
        dg=bpy.context.evaluated_depsgraph_get()
        fetch=lambda name:n[name].evaluated_get(dg)
        root=fetch('乌篷 · 船体轴')
        local=root.matrix_world.inverted()
        pin=fetch('摇橹 · 支点')
        shaft=fetch('摇橹 · 长柄与橹叶')
        sleeves=fetch('舟子 · 衣袖')
        grips=fetch('摇橹 · 把手')
        shoe=fetch('舟子 · 头巾与布靴')
        deck=fetch('篷船 · 脚板与横凳')
        hood=fetch('艄篷 · 黑油篾席与里衬')
        deck_to_local=local@deck.matrix_world
        points=coords(shoe,local)
        soles=points[(points[:,2]<.485)]
        feet=[]
        for sign in [-1,1]:
            shoe_pts=soles[(soles[:,1]+2.244)*sign>0]
            low=shoe_pts[:,2].min()
            foot=V(shoe_pts[shoe_pts[:,2]<=low+.00001].mean(axis=0))
            found,at,normal,index=deck.ray_cast(deck_to_local.inverted()@(foot+Z*.02),-Z,distance=.055)
            if not found:raise ValueError(('sole misses footboard',frame,foot))
            feet.append(foot.z-(deck_to_local@at).z)
        contacts=[]
        # Closest sampled pair on each cuff and grasp. The two surface meshes remain distinct.
        finger_pts=coords(grips,pin.matrix_world.inverted())
        cuff_pts=coords(sleeves,pin.matrix_world.inverted())
        for p in pin['grips']:
            centre=V(p)
            palm=finger_pts[np.linalg.norm(finger_pts-np.array(centre),axis=1)<.14]
            tree=nearest(palm)
            cuff=cuff_pts[np.linalg.norm(cuff_pts-np.array(centre),axis=1)<.137]
            contacts.append(min(tree.find(q)[2] for q in cuff))
        pivots=[pin.matrix_world.translation]
        err=max(((shaft.matrix_world@V(p))-(pin.matrix_world@V(p))).length for p in pin['grips'])
        blade=shaft.matrix_world@V(pin['blade'])
        # Check an enclosing radius around the last half metre of the handle.
        axis=V(pin['unit_axis'])
        free=[]
        for s in np.linspace(.6,1.177,15):
            tip=hood.matrix_world.inverted()@(shaft.matrix_world@(axis*float(s)))
            hit,pt,norm,index=hood.closest_point_on_mesh(tip)
            if not hit:raise ValueError(frame)
            free.append((tip-pt).length-.036)
        metrics.append(dict(frame=frame,pin=list(pivots[0]),blade=list(blade),axis_error_m=err,
                           sole_gaps_m=feet,cuff_distances_m=contacts,handle_clearance_m=min(free),
                           stroke=pin.rotation_euler.z,roll=shaft.rotation_axis_angle[0]))
    limits=dict(shaft_error=max(q['axis_error_m'] for q in metrics),
        sole_abs_delta=max(abs(d) for q in metrics for d in q['sole_gaps_m']),
        sampled_cuff_distance=max(d for q in metrics for d in q['cuff_distances_m']),
        blade_high=max(q['blade'][2] for q in metrics),blade_low=min(q['blade'][2] for q in metrics),
        handle_clearance=min(q['handle_clearance_m'] for q in metrics),
        stroke_range=[fn(q['stroke'] for q in metrics) for fn in (min,max)])
    print(limits,flush=True)
    passed=(limits['shaft_error']<.0001 and limits['sole_abs_delta']<.002 and
            limits['sampled_cuff_distance']<.013 and limits['handle_clearance']>.02 and
            limits['blade_high']<-.144 and abs(limits['stroke_range'][0]-limits['stroke_range'][1])>.35)
    return dict(project=sha(path),frames=len(metrics),fps=sc.render.fps,passed=passed,limits=limits,measurements=metrics)


if __name__=='__main__':
    report=run(Path(sys.argv[1]))
    with Path(sys.argv[2]).open('x') as fp:
        print(json.dumps(report,ensure_ascii=False,indent=1),file=fp)
    if not report['passed']:raise ValueError(report['limits'])
