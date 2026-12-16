"""Make the optional Chinese title subset using the Cloud image's packaged OFL font."""
from pathlib import Path
import re,hashlib,json
from fontTools.ttLib import TTFont
from fontTools import subset,__version__

root=Path(__file__).resolve().parents[1]
source=Path('/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc')
target=root/'plates/title.woff'
index=2
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
font=TTFont(source,fontNumber=index,recalcTimestamp=False)
names=font['name']
family=names.getDebugName(4)
assert family=='Noto Serif CJK SC Bold'
files=['site/index.html','site/folio.js','src/scenes.ts','src/chrome.ts','tools/site.mjs']
text=''.join((root/path).read_text() for path in files)
chars=sorted(set('·' + ''.join(re.findall('[\u3000-\u9fff\uff01-\uffef]',text))))
codes=[ord(c) for c in chars]
missing=set(codes).difference(font.getBestCmap())
if missing:raise ValueError('No source glyph for '+str(missing))
info=dict(font=family,copyright=names.getDebugName(0),version=names.getDebugName(5),license='OFL-1.1',
          archive=source.name,face=index,input_sha256=digest(source),fontTools=__version__,
          codepoints=len(codes),inputs=files)
options=subset.Options()
options.layout_features=[]
options.name_IDs=[0,1,2,3,4,5,6,7,13,14]
options.hinting=False
pick=subset.Subsetter(options=options)
pick.populate(unicodes=codes)
pick.subset(font)
family='Guanzhi Title'
psname='GuanzhiTitle-Bold'
rename={1:family,3:'GuanzhiTitle-Bold-1',4:family+' Bold',6:psname}
for n in names.names:
    if n.nameID in rename:n.string=rename[n.nameID].encode(n.getEncoding())
cff=font['CFF '].cff
cff.fontNames=[psname]
d=cff[0]
d.FullName=family+' Bold'
d.FamilyName=family
for i,fd in enumerate(d.FDArray):fd.FontName=psname+'-'+str(i)
font.flavor='woff'
font.save(target)
reopen=TTFont(target)
assert set(codes)<=set(reopen.getBestCmap()) and reopen['name'].getDebugName(6)==psname
assert reopen['name'].getDebugName(13)
info.update(bytes=target.stat().st_size,sha256=digest(target))
(root.parent/'evidence/web/lettering.json').write_text(json.dumps(info,indent=2,ensure_ascii=False)+'\n')
print('Subset',info['codepoints'],info['bytes'],info['sha256'])
