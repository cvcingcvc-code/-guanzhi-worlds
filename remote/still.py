"""Run the same verified Cycles plate entry point inside the hosted Blender distribution."""
import os
import sys
from pathlib import Path
import bpy

if not (os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted' and os.environ.get('GITHUB_ACTIONS')=='true'
        and os.environ.get('RUNNER_OS')=='Linux'
        and os.environ.get('GITHUB_REPOSITORY')=='cvcingcvc-code/-guanzhi-worlds'
        and os.environ.get('GITHUB_REF')=='refs/heads/codex/snow-courtyard'):
    raise RuntimeError('Requires the authorized project runner')
if bpy.app.version_string!='4.5.17 LTS' or bpy.app.build_hash.decode()!='2f5ec98689b8':
    raise RuntimeError((bpy.app.version_string,bpy.app.build_hash))
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
import plates
from restore import catalog,verify

name,frame,mode,samples=sys.argv[sys.argv.index('--')+1:]
entry,=catalog()[name]
asset=root/'checkpoints'/(name+'.blend')
verify(asset,entry)
out=Path(os.environ['RESULT_DIR'])/name
sys.argv=['scripts/plates.py',str(asset.relative_to(root)),str(out),'--mode',mode,'--width','1920',
          '--frame',frame,'--samples',samples,'--bounces','4','--no-blur']
print(' '.join(sys.argv),flush=True)
plates.main()
