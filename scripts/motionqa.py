"""Verify sequence, sampled camera clearance and wind motion against the actual saved .blend."""
import argparse
import json
from pathlib import Path
from statistics import median
from math import degrees, atan2
from studio import bpy, reopen, sha, weather_at
from mathutils import Quaternion
from meshkit import V, X, Y, Z


def mount_report(sc,rigs):
    motions=[]
    for d in rigs:
        pin=V(d['pin'])
        delta=V(d['rest_offset'])
        lamp,struct,chains=[sc.objects[name] for name in d['lamps']]
        # Compare all three quaternions and the point of suspension, independent of mesh order.
        obs=[lamp,struct,chains]
        keys=next(o for o in obs if '璎珞' in o.name).data.shape_keys.key_blocks
        light=sc.objects[d['light']]
        body=obs[0]
        rest=Quaternion(d['rest_quat'])
        swing=body.rotation_quaternion@rest.inverted()
        gap=(light.location-pin-swing@delta).length
        shift=(light.location-pin-delta).length
        if gap>.0005 or max((o.location-pin).length for o in obs)>1e-4:raise ValueError('Lamp detached')
        if max(abs(1.-abs(body.rotation_quaternion.dot(o.rotation_quaternion))) for o in obs)>.0001:
            raise ValueError('Lamp pieces do not rotate together')
        flex=keys[2].value-keys[1].value
        if keys[2].value+keys[1].value>1.00001:raise ValueError('Outside tassel envelope')
        motions.append(dict(frame=sc.frame_current,x=d['x'],light_move=shift,
                            drift=gap,bend=flex,light_xyz=list(light.location)))
    return motions


def inspect(path):
    sc=reopen(path)
    # Falling streaks may pass through the lens. Keep all physical geometry in the ray test.
    excluded=[]
    for ob in sc.objects:
        if ob.get('air_effect') and ob.name.startswith('余雨 · '):
            excluded.append(ob.name)
            ob.hide_set(True)
    c=sc.camera
    fps=sc.render.fps/sc.render.fps_base
    assert fps>0 and sc.frame_end>sc.frame_start
    timeline=[]
    first_pose=None
    rates=[]
    turns=[]
    points=set()
    closest=None
    hits={}
    roots=[]
    flakes=[]
    lamps=json.loads(sc.get('lamp_rig','[]'))
    movement={str(r['x']):[] for r in lamps}
    if 'aux_scene' in sc:
        fx=bpy.data.scenes[sc['aux_scene']]
        assert fx.camera==sc.camera and fx.render.fps==sc.render.fps
        roots=[o for o in fx.objects if o.get('weather')]
    # Ray-cast through centre, corners and edge midpoints in the evaluated main scene.
    # For close occlusion checks include the swept segment and the four near-plane corners.
    corners=c.data.view_frame(scene=sc)
    grid=[V((0,0,-1))]
    for i,corner in enumerate(corners):
        grid.extend([corner,(corner+corners[(i+1)%4])/2])
    for frame in range(sc.frame_start,sc.frame_end+1):
        sc.frame_set(frame)
        if roots:
            flakes.append(weather_at(sc)['wind'])
        bpy.context.view_layer.update()
        if lamps:
            for entry in mount_report(sc,lamps):movement[str(entry['x'])].append(entry)
        dg=bpy.context.evaluated_depsgraph_get()
        mat=c.evaluated_get(dg).matrix_world.copy()
        p=mat.translation
        quat=mat.to_quaternion()
        points.add(tuple(p))
        if first_pose is None:first_pose=p
        if timeline:
            diff=p-prev
            rates.append(diff.length*fps)
            delta_q=prev_q.rotation_difference(quat)
            turns.append(degrees(2*atan2(V(tuple(delta_q)[1:]).length,abs(delta_q.w)))*fps)
            direction=diff.normalized()
            hit,loc,_,_,ob,_=sc.ray_cast(dg,prev,direction,distance=diff.length)
            if hit:raise ValueError(f'Camera path intersection at {frame}, {ob.name}')
        prev=p
        prev_q=quat
        timeline.append(dict(frame=frame,eye=list(p),quaternion=list(quat),mm=c.data.lens,
                             focus=c.data.dof.focus_distance,exposure=sc.view_settings.exposure))
        if frame in [sc.frame_start,sc.frame_end] or (frame-1)%6==0:
            for i,v in enumerate(grid):
                hit,loc,_,_,ob,_=sc.ray_cast(dg,p,quat@v.normalized(),distance=c.data.clip_end)
                if hit:
                    r=(loc-p).length
                    hits[ob.name]=hits.get(ob.name,0)+1
                    if closest is None or r<closest['m']:
                        closest=dict(frame=frame,ray=i,m=r,object=ob.name)
                    if r<=c.data.clip_start:raise ValueError(f'Near clipping at {frame}')
    if len(points)!=len(timeline):raise ValueError('Repeated camera position')
    if roots and any(any(new[2]>=old[2] for old,new in zip(a,b)) for a,b in zip(flakes,flakes[1:])):
        raise ValueError('Wind layer stopped falling')
    def stats(values):
        return {'min':min(values),'max':max(values),'median':median(values)}
    prop_data=[]
    for rig in lamps:
        swing=movement[str(rig['x'])]
        if len({tuple(r['light_xyz']) for r in swing})!=len(swing):
            raise ValueError('Stationary lamp')
        prop_data.append(dict(x=rig['x'],gap=rig['conservative_gap_m'],
                              max_light_drift_m=max(r['drift'] for r in swing),
                              travel_m=stats([r['light_move'] for r in swing]),
                              bend=stats([r['bend'] for r in swing])))
    return dict(project=path.name,sha256=sha(path),camera=c.name,n=len(timeline),fps=fps,
                duration=len(timeline)/fps,metres=sum(rates)/fps,speed_m_s=stats(rates),
                degrees_s=stats(turns),excluded_weather=excluded,exposures=sorted({p['exposure'] for p in timeline}),
                clip_start=c.data.clip_start,nearest=closest,sampled_hits=hits,
                flake_cells=len(roots),wind_first=flakes[0] if flakes else None,
                wind_last=flakes[-1] if flakes else None,trajectory=timeline,lamp_rig=prop_data)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('project',type=Path)
    cli.add_argument('out',type=Path)
    opts=cli.parse_args()
    result=inspect(opts.project.resolve())
    with opts.out.open('x') as f:print(json.dumps(result,ensure_ascii=False),file=f)
    print({k:v for k,v in result.items() if k not in ['sampled_hits','trajectory','wind_first','wind_last']})
