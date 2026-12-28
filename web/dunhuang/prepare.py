"""Prepare self-contained site inputs, including OFL title subset and viewing posters."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil

import fontTools
from fontTools import subset
from fontTools.ttLib import TTFont
from PIL import Image, __version__ as pillow

ROOT = Path(__file__).resolve().parent


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def poster(source,out):
    with Image.open(source) as im:
        if im.width*9 != im.height*16:
            raise ValueError('Use original 16:9 stills')
        im.thumbnail((1152,648),Image.Resampling.LANCZOS)
        im.convert('RGB').save(out,quality=86,method=6)
    with Image.open(out) as result:
        result.load()
        return dict(source=digest(source),sha256=digest(out),size=result.size,bytes=out.stat().st_size)


def title(book, dest):
    face = Path('/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc')
    font = TTFont(face, fontNumber=2, recalcTimestamp=False)
    names = font['name']
    original = names.getDebugName(4)
    if original != 'Noto Serif CJK SC Bold':
        raise ValueError(original)
    # Extract only glyphs used in display type, keeping the archive's OFL notices.
    headings = [entry['title'] for entry in [*book['scenes'], book['study'], *book.get('paintings',[])]]
    chars = '观止·山河入境观览木构拆解千年敦煌镜木作研习观览指南'+''.join(headings)
    if book.get('paintings'):
        chars += '画中画外一梦飞天入画细看按键创作'
    codes = {ord(c) for c in chars if not c.isspace()}
    if codes - set(font.getBestCmap()):
        raise ValueError('Missing title glyph')
    opts = subset.Options()
    opts.layout_features = []
    opts.name_IDs = [0,1,2,3,4,5,6,7,13,14]
    opts.hinting = False
    job = subset.Subsetter(options=opts)
    job.populate(unicodes=codes)
    job.subset(font)
    family, ps = 'Guanzhi Scroll', 'GuanzhiScroll-Bold'
    changes = {1:family,3:ps+'-1',4:family+' Bold',6:ps}
    for n in names.names:
        if n.nameID in changes:
            n.string = changes[n.nameID].encode(n.getEncoding())
    cff = font['CFF '].cff
    cff.fontNames = [ps]
    cff[0].FullName = family+' Bold'
    cff[0].FamilyName = family
    for i, fd in enumerate(cff[0].FDArray):
        fd.FontName = ps+'-'+str(i)
    font.flavor = 'woff'
    font.save(dest)
    reopened = TTFont(dest)
    assert reopened['name'].getDebugName(6) == ps and reopened['name'].getDebugName(13)
    assert codes <= set(reopened.getBestCmap())
    return dict(font=original, version=names.getDebugName(5), copyright=names.getDebugName(0),
                license='OFL-1.1', glyphs=len(codes), fontTools=fontTools.__version__,
                source=digest(face), bytes=dest.stat().st_size, sha256=digest(dest))


def prepare(book, raw, output):
    output.mkdir(parents=True,exist_ok=False)
    manifest = json.loads(book.read_text())
    receipt = dict(lettering=title(manifest, output/'script.woff'), posters={}, pillow=pillow)
    for item in [*manifest['scenes'], manifest['study'], *manifest.get('paintings',[])]:
        key = item['key']
        if not re.fullmatch(r'[a-z0-9-]+', key):
            raise ValueError('Check asset name')
        model = raw/(key+'.glb')
        report = json.loads((raw/(key+'.json')).read_text())
        if digest(model) != report['sha256']:
            raise ValueError('Model differs from round-trip check')
        for suffix in ['.glb', '.json']:
            shutil.copyfile(raw/(key+suffix), output/(key+suffix))
        for name in ([key,key+'-arrival'] if item.get('opening',1)>1 else [key]):
            receipt['posters'][name]=poster(raw/(name+'.png'),output/(name+'.webp'))
    shutil.copyfile(book, output/'catalog.json')
    (output/'sources.json').write_text(json.dumps(receipt, ensure_ascii=False,indent=2)+'\n')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('book', type=Path)
    cli.add_argument('raw', type=Path)
    cli.add_argument('output', type=Path)
    prepare(**vars(cli.parse_args()))
