"""Reopen either reverse angle. Verify shoulder and scull contacts, light path and the coat animation."""
import argparse,json
from pathlib import Path
from arch_light import NAME,sweep
from present import save,sha
from restore import verify,catalog
from scullqa import run
from studio import bpy


def inspect(name,root):
    path=Path('checkpoints')/(name+'.blend')
    record,=catalog()[name]
    verify(path,record)
    row=json.loads((root/'mantle.json').read_text())
    if (row['input_sha256']!=record['sha256'] or not row['passed'] or
        row['trial'] is not None or row['frames']!=168):
        raise ValueError('Wrong shoulder report')
    contact=run(path)
    if not contact['passed'] or contact['project']!=record['sha256']:raise ValueError('Unstable rowing')
    sc=bpy.context.scene
    light=sc.objects[NAME]
    if (light.hide_render or light.data.shape!='DISK' or abs(light.data.size-1.096)>.00001
        or abs(light.data.energy-3.183)>.00001 or light.parent.name!='乌篷 · 船体轴'):
        raise ValueError('Changed landing light')
    trace=sweep(sc,light)
    if trace['contact_count']!=0:raise ValueError('Light clips the bridge')
    actions={}
    for part in ('蓑衣内胎','蓑脚','草蓑','膝褶','短褐','挽袖','衣袖'):
        obj=sc.objects['舟子 · '+part]
        if obj.hide_render or obj.parent!=light.parent:raise ValueError(part)
        keys=obj.data.shape_keys
        action=keys.animation_data
        if not action or not action.action:raise ValueError(part)
        actions[part]=dict(name=action.action.name,slot=action.action_slot.identifier,poses=list(keys.key_blocks.keys()))
    if (actions['蓑衣内胎']!=actions['蓑脚'] or actions['膝褶']!=actions['短褐']):
        raise ValueError('Different timing functions')
    extra={}
    if name=='J149P':
        settings=json.loads(sc['settings'])
        if (settings['source_sha256']!=catalog()['J132P'][0]['sha256'] or sc.camera.name!='J-weir'
            or not sc.objects['摇橹 · 原把手'].hide_render or sc.objects['摇橹 · 把手'].hide_render
            or sc.objects['摇橹 · 把手'].parent!=sc.objects['摇橹 · 支点']):
            raise ValueError('Unexpected landing version or grip parent')
        detail=settings['detail']
        names=['舟子 · 箬笠',*detail['head']['parts'],detail['wicker']]
        objects=[sc.objects[k] for k in names]
        for ob in objects:
            keys=ob.data.shape_keys
            ac=keys.animation_data
            if ob.hide_render or ob.parent!=light.parent:raise ValueError(ob.name)
            actions[ob.name]=dict(name=ac.action.name,slot=ac.action_slot.identifier,poses=list(keys.key_blocks.keys()))
            if actions[ob.name]!=actions[names[0]]:raise ValueError('Changed driver '+ob.name)
        for fix in ['舟子 · 头巾与布靴','听雨桥 · 合拢石题额']:
            if not any(m.type=='MASK' and m.show_render and m.invert_vertex_group for m in sc.objects[fix].modifiers):
                raise ValueError('Disabled mask '+fix)
        samples=[]
        for f in range(1,169):
            sc.frame_set(f)
            weights=[tuple(k.value for k in ob.data.shape_keys.key_blocks[1:]) for ob in objects]
            if len(set(weights))!=1:raise ValueError('Out of phase at '+str(f))
            samples.append(weights[0])
        if any(max(seq)<.9 for seq in zip(*samples)):raise ValueError('Incomplete excursion')
        extra=dict(parts=names,actuation=samples,grip=detail['palm'],crown=detail['bridge'])
    save(root/'scull.json',contact)
    save(root/'lamp.json',dict(input_sha256=record['sha256'],**trace))
    return dict(project=name,sha256=record['sha256'],camera=sc.camera.name,actions=actions,
                evidence={key:sha(root/(key+'.json')) for key in ['mantle','lamp','scull']},
                lamp_contacts=trace['contact_count'],lamp_slab_frames=trace['inside_slab'],
                **extra,frames=row['frames'],min_inward_m=row['min_inward_m'],passed=True)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('name',choices=['J132H','J132P','J149P'])
    cli.add_argument('out',type=Path)
    args=cli.parse_args()
    data=inspect(args.name,args.out)
    save(args.out/'landing.json',data)
    print(data['project'],data['camera'],data['lamp_contacts'],data['min_inward_m'])
