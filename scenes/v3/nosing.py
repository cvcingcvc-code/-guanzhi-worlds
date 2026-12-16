"""Keep the highest stone visibly proud of the snow plane at the top of every flight."""
import json
from meshkit import bpy,V,Z


def islands(mesh):
    adj=[[] for _ in mesh.vertices]
    for e in mesh.edges:
        i,j=e.vertices
        adj[i].append(j)
        adj[j].append(i)
    seen=set()
    for vert in mesh.vertices:
        if vert.index in seen:continue
        pending=[vert.index]
        nodes=set()
        while pending:
            i=pending.pop()
            if i in nodes:continue
            nodes.add(i)
            pending.extend(adj[i])
        seen.update(nodes)
        yield nodes


def raise_lip(sc,lift=.006):
    if 'tread_clearance' in sc:raise ValueError('Use an unmodified flight')
    records=[]
    bpy.context.view_layer.update()
    for level in range(1,4):
        edge=-39+7.2*(level-1)
        z=2.7*level
        tread=sc.objects[f'阶石 · {level}']
        coping=sc.objects[f'须弥座 · {level}']
        top=max((coping.matrix_world@v.co).z for v in coping.data.vertices)
        if abs(z-top)>.0001:raise ValueError('Check seat design')
        # The body and the bullnose are each a closed eight-vertex prism before the bevel.
        delta=tread.matrix_world.to_3x3().inverted()@Z*lift
        groups={'body':[],'bullnose':[]}
        mesh=tread.data
        if mesh.users!=1:raise ValueError('Unexpected linked step object')
        for ids in islands(mesh):
            if len(ids)!=8:continue
            points=[tread.matrix_world@mesh.vertices[i].co for i in ids]
            low,high=[list(map(op,zip(*points))) for op in (min,max)]
            depth=high[1]-low[1]
            mid=(low[1]+high[1])/2
            if abs(mid-(edge-.16))<.0001 and abs(depth-.339)<.0001:key='body'
            elif abs(mid-(edge-.305))<.0001 and abs(depth-.074)<.0001:key='bullnose'
            else:continue
            expect=(0 if key=='body' else .0025)
            if abs(high[2]-top-expect)>.0001:raise ValueError((level,key,low,high))
            for i in ids:mesh.vertices[i].co+=delta
            after=max((tread.matrix_world@mesh.vertices[i].co).z for i in ids)
            if abs(after-top-expect-lift)>.0001:raise ValueError('Did not clear')
            groups[key].append(dict(x=(low[0]+high[0])*.5,level0=high[2],level1=after))
        mesh.update()
        for key,blocks in groups.items():
            xs=[v['x'] for v in blocks]
            if (sum(x<-20 for x in xs),sum(abs(x)<10 for x in xs),sum(x>20 for x in xs))!=(5,9,5):
                raise ValueError((key,len(xs)))
        records.append(dict(level=level,top=top,blocks=groups))
    sc['tread_clearance']=json.dumps(dict(lift_m=lift,tiers=records))
    return records
