"""Compare the corrected sleeve rig with the two takes used to time the score."""
import argparse,json
from pathlib import Path
from present import sha
from restore import catalog


def read(path):
    return json.loads(path.read_text())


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
        if verified(ref,old)!=candidate:raise ValueError('Divergence at '+label)
        results[label]=dict(previous=sha(ref),current=sha(path))
        if label in ['trajectory','scull']:
            cue=root/score/'qa'/path.name
            if score_inputs[str(cue)]!=sha(cue) or verified(cue,original)!=candidate:
                raise ValueError('Invalid soundtrack timing '+label)
            results[label]['score_input']=sha(cue)
    return dict(name=name,base=base,score=score,frames=168,project=master['sha256'],checks=results,
        shoulder=dict(report=sha(out/'mantle.json'),min_inward_m=body['min_inward_m'],contacts=body['max_contacts']),
        method='Every parsed report is unchanged after removing the checked project identity. The original '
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
