"""Preflight the A2 sheets. Inspect decoded PDF pixels, alpha masks, effective resolution and fonts."""
import argparse
import json
from pathlib import Path
import fitz
from PIL import Image, ImageChops
from folio_verify import clear_margin, compare_or_record, hx


def check_artwork(document, info, masks, path):
    pix = fitz.Pixmap(document, info['xref'])
    with Image.open(path) as source:
        if pix.n!=3 or source.size!=(pix.width,pix.height):
            raise ValueError('Artwork resampled or converted '+path)
        printed = Image.frombytes('RGB',source.size,pix.samples)
        a,b,c,d = info['bbox']
        dpi = (72*pix.width/(c-a),72*pix.height/(d-b))
        if abs(dpi[0]-dpi[1])>.25:
            raise ValueError('Unequal horizontal and vertical scale '+path)
        result = dict(path=path, pixels=source.size, pixels_per_inch=[round(p,2) for p in dpi],
                      rgb=hx(pix.samples))
        if source.mode=='RGBA':
            mask = fitz.Pixmap(document,masks[info['xref']])
            if mask.samples!=source.getchannel('A').tobytes():
                raise ValueError('Different opacities '+path)
            printed.putalpha(Image.frombytes('L',source.size,mask.samples))
            def paper(art):
                bg=Image.new('RGB',art.size,'#f4f0e7')
                bg.paste(art,(0,0),art)
                return bg
            error = max(v[1] for v in ImageChops.difference(paper(printed),paper(source)).getextrema())
            if error>1:raise ValueError(('Different RGBA image against paper',error,path))
            result.update(alpha=hx(mask.samples), paper_rgb_max_error=error)
        elif source.mode!='RGB' or pix.samples!=source.tobytes():
            raise ValueError('Changed RGB original '+path)
        else:result.update(rgb_exact=True)
    return result


def confirm(folder):
    layout=json.loads((folder/'panels-layout.json').read_bytes())
    verify=json.loads((folder/'panels-verify.json').read_bytes())
    path=folder/'panels.pdf'
    if (layout['version']!='A2' or verify['pdf']!=hx(path.read_bytes()) or
            verify['deck']!=hx((folder/'panels.pptx').read_bytes()) or verify['rendered_pages']!=2):
        raise ValueError('Different exhibition layout')
    evidence=dict(pdf=verify['pdf'], deck=verify['deck'], study=layout['study'], sheets=[], fonts={})
    with fitz.open(path) as pdf:
        for p,data in zip(pdf,layout['slides'],strict=True):
            for ref,_,_,name,*_ in p.get_fonts():
                if name in evidence['fonts']:continue
                blob=pdf.extract_font(ref)[-1]
                if not blob or 'Noto' not in name:raise ValueError('Missing or unexpected font '+name)
                evidence['fonts'][name]=hx(blob)
            masks=dict(row[:2] for row in p.get_images())
            art=[v for v in data['elements'] if v['kind']=='image']
            mark,*images=p.get_image_info(xrefs=True)
            if mark['width']!=224 or len(art)!=4:raise ValueError('Unexpected number or order of images')
            row=[]
            for info,element in zip(images,art,strict=True):
                source=element['path']
                if hx(Path(source).read_bytes())!=layout['images'][source]['source_sha256']:
                    raise ValueError('Different source '+source)
                rec=check_artwork(pdf,info,masks,source)
                if not layout['study'] and min(rec['pixels_per_inch'])<180:
                    raise ValueError('Insufficient detail '+source)
                row.append(rec)
            if not layout['study'] and tuple(row[0]['pixels'])!=(3840,2160):
                raise ValueError('Missing original UHD plate')
            # Check each annotation rule against the actual opacity, including the red tip.
            figure=art[1]
            x,y,w,h=figure['box']
            area=fitz.Rect(.6*x,.6*y,.6*(x+w),.6*(y+h))
            for element in data['elements']:
                if element['kind']!='shape':continue
                x,y,w,h=element['box']
                border=fitz.Rect(.6*x,.6*y,.6*(x+w),.6*(y+h))
                if (area&border).get_area() and not clear_margin(border,area,figure['path']):
                    raise ValueError(('Leader crosses a part',data['slide'],element['box']))
            evidence['sheets'].append(dict(mm=[round(z*25.4/72,3) for z in (p.rect.width,p.rect.height)],
                                           title=data['title'],artwork=row))
    compare_or_record(folder/'preflight.json',(json.dumps(evidence,indent=2,ensure_ascii=False)+'\n').encode())
    print('Embedded subsets',len(evidence['fonts']),'effective ppi',
          [[r['pixels_per_inch'][0] for r in sheet['artwork']] for sheet in evidence['sheets']])


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder',type=Path)
    confirm(cli.parse_args().folder)
