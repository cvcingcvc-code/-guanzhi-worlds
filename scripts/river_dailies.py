"""Compare the corrected sleeve rig with the two takes used to time the score."""
import argparse,json
from collections import Counter
from pathlib import Path
from present import sha
from restore import catalog


def read(path):
    return json.loads(path.read_text())


def verify_occlusion(out,ref,path,old,master,candidate,reference):
    """Reconcile each change in first-hit surface before comparing identical camera records."""
    report=out/'sleeve-rays.json'
    proof=read(report)
    if (proof['cast']!=261 or proof['source']!=dict(project=old['sha256'],camera=sha(ref)) or
        proof['current']!=dict(project=master['sha256'],camera=sha(path))):
        raise ValueError('Stale projection check')
    fibres={'舟子 · 草蓑','舟子 · 叠蓑'}
    expected=Counter(reference['sampled_hits'])
    changes=proof['changes']
    if [(c['frame'],c['ray']) for c in changes]!=[(f,0) for f in range(115,152,6)]:
        raise ValueError('Unexpected surface changes')
    for record in changes:
        a,b=record['before'],record['after']
        if (a['eye']!=b['eye'] or a['direction']!=b['direction'] or b['surface'] not in fibres or
            not 0<a['distance']-b['distance']<.12 or
            (a['surface']=='舟子 · 衣袖')!=(record['frame'] in [145,151]) or
            a['surface'] not in fibres|{'舟子 · 衣袖'}):
            raise ValueError('Unaccounted change in projection')
        expected[a['surface']]-=1
        expected[b['surface']]+=1
    if +expected!=candidate['sampled_hits'] or -expected:raise ValueError('Surface count mismatch')
    return dict(report=sha(report),rays=proof['cast'],changed=len(changes),covered_sleeves=[145,151])


def compare(name,out):
    base,score={'J133':('J91','J56'),'J134':('J92','J82')}[name]
    master,=catalog()[name]
    old,=catalog()[base]
    original,=catalog()[score]
    root=Path('evidence/jiangnan')
    header=read(root/name/'run.json')
    if (header['settings']['source_sha256']!=old['sha256'] or
        header['settings']['garment']['revision']!=124 or not header['reopened'] or
        header['external_files']!=0 or header['sha256']!=master['delta']['compressed_sha256']):
        raise ValueError('Changed input, missing rig correction, or external files')
    body=read(out/'mantle.json')
    if (body['input_sha256']!=master['sha256'] or body['trial'] is not None or not body['passed'] or
        body['max_contacts']!=0 or body['min_inward_m']<=0 or [v['frame'] for v in body['samples']]!=list(range(1,169))):
        raise ValueError('Shoulder not covered in saved project')
    score_inputs=read(Path('showcase/films/soundtrack/wind.json'))['inputs']
    results={}
    labels=['trajectory','scull','voyage','rain','wake','arbor','berth']
    if name=='J134':labels+=['headroom','silhouette']
    for label in labels:
        path=out/(label+'.json')
        key={'trajectory':'sha256','rain':'asset','arbor':'source','berth':'asset','silhouette':'source'}.get(label,'project')
        def verified(p,asset):
            data=read(p)
            if data.pop(key)!=asset['sha256'] or not data.get('passed',True):raise ValueError('Invalid receipt '+str(p))
            if label=='trajectory':
                if data.pop('project')!=Path(asset['asset'].removesuffix('.zst')).name or data['n']!=168:raise ValueError('Wrong movie '+str(p))
            return data
        ref=root/base/'qa'/path.name
        candidate=verified(path,master)
        previous=verified(ref,old)
        results[label]=dict(previous=sha(ref),current=sha(path))
        if name=='J134' and label=='trajectory':
            results[label]['visibility']=verify_occlusion(out,ref,path,old,master,candidate,previous)
        if previous!=candidate and not (name=='J134' and label=='trajectory' and
                previous|{'sampled_hits':candidate['sampled_hits']}==candidate):
            raise ValueError('Divergence at '+label)
        if label in ['trajectory','scull']:
            cue=root/score/'qa'/path.name
            if score_inputs[str(cue)]!=sha(cue) or verified(cue,original)!=previous:
                raise ValueError('Invalid soundtrack timing '+label)
            results[label]['score_input']=sha(cue)
    if name=='J134':
        note=('All camera, timing and motion records match. Visibility changed at seven of 261 sampled rays '
              'on the corrected mantle. Each ray and the resulting first-hit histogram were separately verified.')
    else:note='Every parsed report is unchanged after removing the checked project identity.'
    return dict(name=name,base=base,score=score,frames=168,project=master['sha256'],checks=results,
        shoulder=dict(report=sha(out/'mantle.json'),min_inward_m=body['min_inward_m'],contacts=body['max_contacts']),
        method=note+' The original '
               'camera and rowing records that time the sound mix were separately checked against the score manifest.')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('name',choices=('J133','J134'))
    cli.add_argument('out',type=Path)
    args=cli.parse_args()
    data=compare(args.name,args.out)
    file=args.out/'compare.json'
    if file.exists():
        if read(file)!=data:raise ValueError('Previous comparison differs')
    else:
        with file.open('x') as f:print(json.dumps(data,indent=2),file=f)
    print(args.name, 'compared',len(data['checks']),'reports, two sound cues and 168 positions')
