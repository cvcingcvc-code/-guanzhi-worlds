"""Prepare reproducible project archives in Cloud, then re-read every member into a new directory."""
import argparse
import hashlib
import json
import re
import zipfile
from pathlib import Path, PurePosixPath

ROOT=Path(__file__).resolve().parents[1]
REPO='https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/codex/snow-courtyard'
EDITION=ROOT/'showcase/editable'
CHUNK=1024*1024


def digest(file):
    with file.open('rb') as src:
        return dict(bytes=file.stat().st_size,sha256=hashlib.file_digest(src,'sha256').hexdigest())


def json_bytes(value):
    return (json.dumps(value,ensure_ascii=False,indent=2)+'\n').encode('utf-8')


def scene_files(folder):
    edition=json.loads((EDITION/'edition.json').read_bytes())
    poses=json.loads((EDITION/'poses.json').read_bytes())
    if len(edition['files'])!=12 or set(edition['files'])!=set(poses['checked']):
        raise ValueError('Incomplete project edition')
    files={'edition.json':EDITION/'edition.json','poses.json':EDITION/'poses.json'}
    rows=(EDITION/'README.md').read_text(encoding='utf-8').splitlines()
    names=dict(reversed(re.search(r'^\| (.+?) \| \[([JS]\d+P?)\.blend\]',r).groups())
               for r in rows if '.blend](' in r)
    if names.keys()!=edition['files'].keys():raise ValueError('Missing a title in the scene index')
    lines=['# 观止·山河   /   可编辑工程','',
           '在授权云端使用 Blender '+edition['blender']+'，构建号 '+edition['build']+'。每个工程独立打开。保留原件，另存副本再编辑。无需网络素材、第三方插件或外部贴图。关闭自动执行脚本即可查看。','',
           '打开工程后进入相机视图。先看表中静帧，运镜从第 1 帧到第 168 帧，成片按每秒 24 帧输出。J90 的焦点会变，茶席静帧使用 J83。工程中保留相机和场景，成片调色、声音和剪辑在工程外完成。','',
           '| 场景 | 工程 | 相机 | 静帧 | 运镜 |','|---|---|---|---|---|']
    for key,entry in edition['files'].items():
        if entry['file']!=key+'.blend' or entry['external_paths']!=0:raise ValueError(key)
        file=folder/entry['file']
        check=digest(file)
        if any(check[k]!=entry[k] or check[k]!=poses['checked'][key][k] for k in check):raise ValueError(file)
        files[file.name]=file
        frame=entry.get('still',{}).get('frame','—')
        motion='1–168' if 'animation' in entry else '—'
        lines.append(f"| {names[key]} | [{file.name}]({file.name}) | {entry['camera']} | {frame} | {motion} |")
    lines+=['','各文件 SHA-256 见 SHA256SUMS。可在解压得到的目录执行 `sha256sum -c SHA256SUMS`。edition.json 记录源快照、相机原图和轨迹在仓库中的路径。poses.json 是逐帧复核回执。','',
            f'[工程记录与恢复方法]({REPO}/showcase/editable) · [静帧集]({REPO}/showcase/stills) · [运镜]({REPO}/showcase/films) · [素材说明]({REPO}/docs/assets.md)','']
    files['README.md']='\n'.join(lines).encode()
    return files


PRINTS=[
    ('S85','万重宫阙','snow/Aprint/A-rise.png'),
    ('S55','风雪长廊','snow/Bprint/B-gallery.png'),
    ('S82','檐下灯','snow/C/C-lantern.png'),
    ('S105P','承霁殿','snow/P2/C-plaque.png'),
    ('S100','引凤','snow/D/D-sky.png'),
    ('S95','御桥霏雪','snow/E/C.png'),
    ('J133','东廊听雨','river/J133print/J-stern.png'),
    ('J134','桨声过拱','river/J134print/J-archway.png'),
    ('J83','隔水问茶','river/J83print/J-after.png'),
    ('J132P','一橹近岸','river/J132Pprint/J-weir.png'),
    ('J139P','水巷回望','river/J139Pprint/J-porcelain.png'),
]


def print_files():
    files={}
    index=[]
    for n,(project,name,source) in enumerate(PRINTS,1):
        path=ROOT/'showcase/stills'/source
        record,=[r for r in map(json.loads,path.with_name('frames.jsonl').read_text().splitlines())
                 if r['image']==path.name]
        if (record['size']!=[1920,1080] or
            any(record[k]!=v for k,v in digest(path).items())):raise ValueError(path)
        filename=f'stills/{n:02d}-{project}.png'
        files[filename]=path
        index.append(dict(title=name,file=filename,project=project,source=source,
                          **{k:record[k] for k in ['frame','lens','camera','size','sha256']}))
    files['stills/index.json']=json_bytes(index)
    return files,index


def site_files(folder,study=False):
    def load(path):
        return json.loads(path.read_bytes())

    proofs=ROOT/'evidence/web'
    inventory=load(proofs/'portable/package.json')
    fixed={}
    for source,entry in inventory['entries'].items():
        name=source.removeprefix('guanzhi/')
        if name not in ('README.md','index.d.ts','scenes.d.ts','index.html'):
            fixed[name]=entry
    models=load(proofs/'parts/package.json')['entries']
    if len(models)!=13 or not all(k.startswith('parts/') for k in models):
        raise ValueError('Unexpected parts package')
    fixed.update({k:v for k,v in models.items() if k!='parts/README.md'})
    for name,entry in load(proofs/'plates.json')['files'].items():
        fixed['plates/'+name]=entry
    fixed['plates/title.woff']=load(proofs/'lettering.json')
    for name in ('folio.js','folio.css','mark.svg','index.html'):
        fixed[name]=digest(ROOT/'web/site'/name)

    catalog={}
    for line in (folder/'catalogue.js').read_text().splitlines():
        match=re.fullmatch(r'export const (artwork|lenses|sizes|films|studies)=(.+)',line)
        if not match or match[1] in catalog:raise ValueError('Unexpected catalogue data')
        catalog[match[1]]=json.loads(match[2])
    if len(catalog)!=5 or len(catalog['artwork'])!=11:raise ValueError('Missing artwork')
    if sorted(a['name'] for a in catalog['artwork'].values())!=sorted(a[1] for a in PRINTS):
        raise ValueError('Inconsistent print names')
    fixed['catalogue.js']=digest(folder/'catalogue.js')
    report=load(proofs/('folio/parts/check.json' if study else 'folio/release/check.json'))
    for item,value in report['versions'].items():
        if fixed[item]['sha256']!=value:raise ValueError('Outdated browser evidence '+item)
    if report['screens']!=['desk','pocket','small','wide']:raise ValueError('Missing screen test')
    film=ROOT/'showcase/films'
    reels=dict(reel=film/'reel',axis=film/'A',gallery=film/'B',lantern=film/'C',
               tea=film/'J90',arch=film/'J134',stern=film/'J133')
    if study:reels={'reel':ROOT/'evidence/motion/S70'}
    sections=dict(films=reels,studies={k:film/'studies'/k for k in ('joinery','skiff')})
    sections['studies']['process']=ROOT/'evidence/motion/making/E05/trial' if study else film/'making'
    for section,movies in sections.items():
        if movies.keys()!=catalog[section].keys():raise ValueError('Unexpected movies')
        for key,source in movies.items():
            row=catalog[section][key]
            master=load(source/'check.json')
            name='films/'+key+'.mp4'
            reel=key=='reel' and not study
            count=1080 if reel else 576 if key=='process' else 48 if section=='studies' else 168
            if key=='process':
                if (master['study']!=study or master['plan']!=digest(source/'plan.json')['sha256'] or
                    master['chapter_starts']!=list(range(0,576,96)) or not master['all_starts_keyframes'] or
                    [c['second'] for c in row['chapters']]!=list(range(0,24,4)) or
                    master['comparison']!=digest(source/'comparison.json')['sha256']):
                    raise ValueError('Wrong process film or chapter map')
            if (row['src']!='./'+name or row['sha256']!=master['sha256'] or
                row['audio']!=reel or row['fps']!=24 or row['frames']!=count or row['seconds']!=count/24 or
                master['count']!=count or master['fps']!=24):
                raise ValueError('Unexpected duration or digest '+key)
            fixed[name]=digest(source/master['video'])
            if fixed[name]['sha256']!=master['sha256']:raise ValueError('Movie file differs '+key)
    if any(p.is_symlink() for p in folder.rglob('*')):raise ValueError('Linked site file')
    paths={p.relative_to(folder).as_posix() for p in folder.rglob('*') if p.is_file()}
    if paths!=fixed.keys():raise ValueError('Unexpected site files '+str(paths^fixed.keys()))
    results={}
    for name,entry in fixed.items():
        data=folder/name
        if any(entry[k]!=v for k,v in digest(data).items()):raise ValueError(data)
        results['exhibition/'+name]=data
    return results


def source_links(path):
    from urllib.parse import quote
    def rewrite(match):
        name,anchor,frag=match[1].partition('#')
        target=(path.parent/name).resolve()
        if not target.exists():raise FileNotFoundError(target)
        return ']('+REPO+'/'+quote(target.relative_to(ROOT).as_posix())+anchor+frag+')'
    return re.sub(r'\]\((?!https?://|#)([^)]+)\)',rewrite,path.read_text(encoding='utf-8')).encode()


def book_files(folder,key,pages,study=False):
    proof=json.loads((folder/(key+'-verify.json')).read_bytes())
    if proof['rendered_pages']!=pages or proof['edition']!=('study' if study else 'delivery'):
        raise ValueError('Wrong book edition '+key)
    files={}
    for ext,entry in (('.pptx','deck'),('.pdf','pdf'),('-notes.md','notes')):
        file=folder/(key+ext)
        if digest(file)['sha256']!=proof[entry]:raise ValueError(file)
        files[key+'/'+file.name]=source_links(file) if entry=='notes' else file
    return files


def exhibition_prints(folder,study=False):
    proof=json.loads((folder/'preflight.json').read_bytes())
    files=book_files(folder,'panels',2,study)
    if (proof['study']!=study or len(proof['sheets'])!=2 or not proof['fonts'] or
        any(digest(files['panels/panels.'+ext])['sha256']!=proof[name]
            for ext,name in [('pdf','pdf'),('pptx','deck')])):
        raise ValueError('Print preflight does not refer to this edition')
    layout=json.loads((folder/'panels-layout.json').read_bytes())
    for record,project in zip(proof['sheets'],['S85','J132P' if study else 'J149P'],strict=True):
        plate=record['artwork'][0]
        path=plate['path']
        file=ROOT/path
        row=json.loads(file.with_name('frames.jsonl').read_bytes())
        expected=[1920,1080] if study else [3840,2160]
        if (record['mm']!=[420,594] or len(record['artwork'])!=4 or
            plate['pixels']!=expected or not plate['rgb_exact'] or row['size']!=expected or
            row['image']!=file.name or digest(file)['sha256']!=row['sha256'] or
            row['sha256']!=layout['images'][path]['source_sha256'] or
            (not study and file.parent!=ROOT/'showcase/exhibit'/(project+'print'))):
            raise ValueError('Incorrect print source '+project)
        if not study:
            review=json.loads((ROOT/'evidence/exhibit'/project/'detail.json').read_bytes())
            if review['still2160']!=row['sha256']:raise ValueError('Different enlargement')
            if project=='J149P':
                before=ROOT/'showcase/exhibit/J132Pprint/J-weir.png'
                crop=ROOT/'evidence/exhibit/J149P/detail.png'
                original=json.loads((ROOT/'docs/snapshots/J132P.json').read_bytes())
                improved=json.loads((ROOT/'docs/snapshots/J149P.json').read_bytes())
                if (review['reference2160']!=digest(before)['sha256'] or
                    review['sheet']!=digest(crop)['sha256'] or
                    [review['original_model'],review['model']]!=[original['sha256'],improved['sha256']]):
                    raise ValueError('Different native-size comparison')
                files['process/landing/J132P.png']=before
                for suffix in ('.json','.png'):
                    files['process/landing/detail'+suffix]=crop.with_suffix(suffix)
        files['panels/'+project+'.png']=file
    files['panels/preflight.json']=folder/'preflight.json'
    return files


def process_files():
    materials=ROOT/'showcase/breakdown'
    source=['snow/old/A-rise-study.png','snow/model/A-rise.png','snow/axis/A-rise.png',
            'river/J00-clay/J-stern-study.png','river/J56-clay/J-stern-study.png',
            'layers/bay.png','assembled/bay.png','mingjian/bay-48.png','skiff/skiff-48.png',
            'swatch-snow/Enamel.png','swatch-river/Enamel.png']
    files={}
    for item in source:
        file=materials/item
        row,=[r for r in map(json.loads,file.with_name('frames.jsonl').read_text().splitlines())
              if r['image']==file.name]
        if digest(file)['sha256']!=row['sha256']:raise ValueError(file)
        files['process/'+item]=file
    for code in ['Mingjian','MingjianInner','Skiff','J149P']:
        rec=json.loads((ROOT/'docs/snapshots'/(code+'.json')).read_bytes())
        orig=ROOT/'checkpoints'/(code+'.blend')
        if not rec['independent_fetch'] or any(rec[k]!=v for k,v in digest(orig).items()):
            raise ValueError('Study master differs '+code)
        files['process/studies/'+orig.name]=orig
    music=ROOT/'showcase/films/soundtrack/wind.flac'
    record=json.loads(music.with_suffix('.json').read_bytes())
    if digest(music)['sha256']!=record['sha256'] or record['seconds']!=45:raise ValueError(music)
    files['process/wind.flac']=music
    files['process/interview.md']=source_links(ROOT/'docs/interview.md')
    return files


def edit_files(folder,media,proof,*,trial=False):
    """Include the compact edit and reference only its existing, verified media."""
    entry=json.loads((proof/'edit.json').read_bytes())
    project=folder/'edit/guanzhi.blend'
    if (entry['trial']!=trial or entry['fps']!=24 or entry['timeline']!=[1,1080] or
        digest(project)['sha256']!=entry['project'] or entry['script']!=digest(ROOT/'scripts/cut_project.py')['sha256'] or
        entry['board']!=digest(proof/'timeline.jpg')['sha256'] or not entry['mix']['exact_int16'] or
        entry['mix']['per_channel']!=2160000 or entry['mix']['hz']!=48000 or
        [p[1] for p in entry['markers']]!=([505,841,1009] if trial else list(range(1,1010,168)))):
        raise ValueError('Incomplete edit proof')
    tags=['tea','stern'] if trial else ['axis','gallery','lantern','tea','arch','stern']
    used={'exhibition/films/'+key+'.mp4' for key in tags}|{'process/wind.flac'}
    art={'edit/'+k+'.png' for k in (['river','ink','colophon'] if trial else ['snow','river','ink','colophon'])}
    if (len(entry['tracks'])!=len(used|art) or {x['file'] for x in entry['tracks']}!=used|art):
        raise ValueError('Invalid edit assets')
    files={'edit/guanzhi.blend':project,'edit/edit.json':proof/'edit.json','edit/timeline.jpg':proof/'timeline.jpg'}
    for row in entry['tracks']:
        name=row['file']
        asset=media[name] if name in used else folder/name
        if not row['relative'].startswith('//') or digest(asset)['sha256']!=row['sha256']:
            raise ValueError('Edit source mismatch '+name)
        if name in art:files[name]=asset
    return files


def screen_files(stage,files,report,*,trial=False):
    proof=json.loads((stage/'screen.json').read_bytes())
    check=json.loads((report/'screen-check.json').read_bytes())
    assets=proof['files']
    if (proof['trial']!=trial or check['trial']!=trial or proof['frames']!=[1920,1080] or
        proof['short']!=[1,2,4,8,10,11,13,14,15,17,18] or
        proof['script']!=digest(ROOT/'scripts/projector.py')['sha256'] or
        check['script']!=digest(ROOT/'web/tests/screen.mjs')['sha256'] or
        proof['host']!=digest(ROOT/'scripts/screen_host.py') or check['launcher']!=proof['host']['sha256'] or
        proof['host']!=digest(stage/'serve.py') or
        set(check['views'])!={'desk','pocket','small','wide','thin','square','tablet','low'} or
        {k:v['sha256'] for k,v in assets.items() if not k.startswith('pages/')}!=check['files'] or
        len(assets)!=37 or set(assets)!={p.relative_to(stage/'screen').as_posix() for p in (stage/'screen').rglob('*')
                                         if p.is_file()}):
        raise ValueError('Wrong screening copy or incomplete rehearsal')
    valid={'pages/'+book+'-'+str(i+1).zfill(2)+'.webp' for book,n in (('defense',18),('portfolio',14)) for i in range(n)}
    if (set(check['views']['desk']['decoded'])!=valid or not valid.issubset(assets) or
        check['media']!=proof['media'] or check['views']['desk']['movies'].keys()!=proof['media'].keys()):
        raise ValueError('Missing projection slide or movie')
    for result in check['views'].values():
        if (result['errors'] or result['externalRequests'] or result['live']['before']==result['live']['after'] or
            max(result['live']['overflow'])>1):raise ValueError('Recheck live viewer')
    pack={'serve.py':stage/'serve.py'}
    for name,entry in assets.items():
        source=stage/'screen'/name
        if name in ('show.css','show.js','index.html') and entry!=digest(ROOT/'web/screen'/name):
            raise ValueError('Old interface '+name)
        if digest(source)!=entry:raise ValueError('Screen asset changed '+name)
        pack['screen/'+name]=source
    for key,sig in proof['pdfs'].items():
        if digest(files[key+'/'+key+'.pdf'])['sha256']!=sig:raise ValueError('Different lecture '+key)
    for key,sig in proof['media'].items():
        if digest(files['exhibition/films/'+key+'.mp4'])['sha256']!=sig:raise ValueError('Different film '+key)
    for name,asset in proof['viewer'].items():
        if digest(files['exhibition/'+name])!=asset:raise ValueError('Different viewer '+name)
    return pack


def portfolio_files(edit=ROOT/'build/edit-bundle',projection=ROOT/'build/projection'):
    files,prints=print_files()
    files.update(site_files(ROOT/'web/exhibition'))
    for book,pages in (('defense',18),('portfolio',14)):
        files.update(book_files(ROOT/'showcase'/book,book,pages))
    files.update(process_files())
    files.update(screen_files(projection,files,ROOT/'evidence/screen/release'))
    files.update(edit_files(edit,files,ROOT/'showcase/films/edit'))
    files.update(exhibition_prints(ROOT/'showcase/panels'))
    viewer=ROOT/'showcase/web/guanzhi-viewer.zip'
    if digest(viewer)!=json.loads((ROOT/'evidence/web/portable/package.json').read_bytes())['archive']:
        raise ValueError('Wrong component ZIP')
    files[viewer.name]=viewer
    components=ROOT/'showcase/web/guanzhi-parts.zip'
    if digest(components)!=json.loads((ROOT/'evidence/web/parts/package.json').read_bytes())['archive']:
        raise ValueError('Wrong assembly ZIP')
    files[components.name]=components
    lines=['# 观止·山河   /   雪落京华与烟雨江南','',
           '[45 秒合辑](exhibition/films/reel.mp4) · [24 秒制作拆解](exhibition/films/process.mp4) · [作品集](portfolio/portfolio.pdf) · [毕业答辩](defense/defense.pdf) · [面试与分工](process/interview.md)','',
           '## 放映','',
           '先看 45 秒合辑。前 21 秒从宫门走到檐下，雨声接入茶席，后三镜随船过桥，最后 3 秒落款。H.264，1280 × 720，24 帧每秒，立体声。六个独立镜头各 7 秒，无声。','',
           '| 雪落京华 | 烟雨江南 |','|---|---|',
           '| [万重宫阙](exhibition/films/axis.mp4) | [隔水问茶](exhibition/films/tea.mp4) |',
           '| [风雪长廊](exhibition/films/gallery.mp4) | [桨声过拱](exhibition/films/arch.mp4) |',
           '| [檐下灯](exhibition/films/lantern.mp4) | [东廊听雨](exhibition/films/stern.mp4) |','',
           '## 重新剪辑','',
           '[Blender 4.5 时间线](edit/guanzhi.blend) · [画面抽查](edit/timeline.jpg) · [分轨与校验](edit/edit.json)','',
           '保留解压后的目录结构。在授权云端打开工程，鼠标停在时间线上按 Home 查看全片。第 1 轨为无损母带，第 2 轨为六段无声影片，第 3 轨为章名和片尾底色，第 4 轨为落款。渲染目标在 edit/renders。工程直接引用上面的单镜头，成片由调色 PNG 合成，重新编码会有色彩与压缩差异。','',
           '## 静帧','',
           '以下十一张 PNG 均为 1920 × 1080。相机、焦距和对应工程见 [index.json](stills/index.json)。','']
    lines+=['- [{title}]({file})　{project}'.format(**row) for row in prints]
    lines+=['','## 答辩与求职','',
            '可编辑的 [答辩演示](defense/defense.pptx)与[求职作品集](portfolio/portfolio.pptx)含逐页演讲者备注。另有独立的[答辩提纲](defense/defense-notes.md)和[作品集提纲](portfolio/portfolio-notes.md)。演示文稿使用思源同系的 Noto Serif CJK SC 与 Noto Sans CJK SC。需要固定版式时看 PDF。短片在演示文稿外单独播放。','',
            '## 同页放映与实演','',
            '在授权云端从解压目录运行下方命令，可以在同一环回服务使用 [答辩放映页](screen/index.html) 与交互网站。实际地址以工具打印为准。','',
            '~~~bash','python3 serve.py','~~~','',
            '在同一云端浏览器进入 /screen/。M 选择完整答辩、五分钟选页或作品集。方向键翻页，N 看提纲或计时，F 全屏，V 播放本页影片，G 进入相应的三维演示。第 13 页合辑有声音，结束后回到原页。在答辩 14、15 页和作品集 13 页可进入三维。合辑、影片、GLB 与浏览器程序均从同目录读取。完成后按 Ctrl+C 关闭环回服务。','',
            '项目发起人选定双景方向、用途、审美与验证要求并确认皇城方案。Codex 按这些要求在云端完成建模、渲染、技术实现与后续迭代。分工说明按实际记录编写。','',
            '## 双景展板','',
            '[两张 A2 展板](panels/panels.pdf) · [可编辑版式](panels/panels.pptx) · [讲解提纲](panels/panels-notes.md) · [文件检查](panels/preflight.json)','',
            '单独重渲的 3840 × 2160 主图为[万重宫阙](panels/S85.png)和[一橹近岸](panels/J149P.png)。展板为 420 × 594 毫米竖版。文件保留 RGB 和页面留白，打印前请结合纸张和印厂要求打样。','',
            '水边的展板图沿用第 84 帧，另修莲纹、眼眉与鬓须、笠面和手。可在[原大局部对照](process/landing/detail.png)中左右看两版，另有[旧版原图](process/landing/J132P.png)和[新版的 Blender 工程](process/studies/J149P.blend)。原有高清图和影片保留各自拍摄时的造型。','',
            '## 制作拆解','',
            '[单间](exhibition/films/joinery.mp4) · [乌篷船](exhibition/films/skiff.mp4) · [京华材质](process/swatch-snow/Enamel.png) · [江南材质](process/swatch-river/Enamel.png) · [立体声母带](process/wind.flac)','',
            'process 目录中另有早期灰模、精修灰模、单间装配和两件分解原图。交互站的制作手记可以拖动查看同机位对比。点击双景拆解可以在六个章节之间跳转，暂停查看原始构件。','',
            '## 交互站与独立接入','',
            '使用 Blender 4.5 LTS 打开两秒的[明间原件](process/studies/Mingjian.blend)、[明间内外版](process/studies/MingjianInner.blend)与[乌篷船](process/studies/Skiff.blend)。第 7 帧为合拢，第 42 帧为展开。','',
            '同一环回服务下进入 /exhibition/ 。避免直接双击 HTML。可切换场景、观察范围、降水和自动运镜。活动范围由各组相机贴图覆盖范围决定。打开页面无需第三方服务。主动点击资料链接会前往 GitHub。','',
            '在制作手记中点「转动明间」或「拆看篷船」查看独立构件。也可在同一服务的 /exhibition/parts/ 打开。嵌入这两件展品用 [guanzhi-parts.zip](guanzhi-parts.zip)，按 parts/README.md 接入。','',
            '接入双景六镜时，单独解压 [guanzhi-viewer.zip](guanzhi-viewer.zip)，按 guanzhi/README.md 使用。第三方说明见 [THIRD_PARTY.md](exhibition/THIRD_PARTY.md)。','',
            f'仓库保留[恢复说明]({REPO}/showcase/editable)和[技术记录]({REPO}/docs/handoff.md)。在解压目录运行 `sha256sum -c SHA256SUMS` 即可核对完整性。','']
    files['README.md']='\n'.join(lines).encode()
    return files


def check_links(files):
    links=re.findall(r'\]\(([^)]+)\)',files['README.md'].decode('utf-8'))
    for target in links:
        if not target.startswith('https://') and target not in files:
            raise ValueError('Missing package link '+target)


def inventory(files):
    seen=set()
    entries={}
    for name,data in sorted(files.items()):
        path=PurePosixPath(name)
        if (not name or name!=str(path) or set(path.parts)&{'.','..'} or path.is_absolute()
                or any(c in name for c in '\\\r\n:') or name.casefold() in seen):
            raise ValueError('Invalid archive entry '+repr(name))
        seen.add(name.casefold())
        if isinstance(data,bytes):
            entry=dict(bytes=len(data),sha256=hashlib.sha256(data).hexdigest())
        else:
            if not data.is_file() or data.is_symlink():raise ValueError(data)
            entry=digest(data)
        if not entry['bytes']:raise ValueError('Empty member '+name)
        entries[name]=entry
    return entries


def package(files,destination,out,check=False,*,store_png=False):
    if out.exists():raise FileExistsError(out)
    check_links(files)
    entries=inventory(files)
    if 'SHA256SUMS' in entries:raise ValueError('Reserved file name')
    sums=''.join(row['sha256']+'  '+path+'\n' for path,row in entries.items()).encode()
    files['SHA256SUMS']=sums
    entries.update(inventory({'SHA256SUMS':sums}))
    prefix=destination.stem+'/'
    if not re.fullmatch(r'guanzhi-[a-z]+\.zip',destination.name):raise ValueError(destination.name)
    names=sorted(files)
    if not check:
        destination.parent.mkdir(exist_ok=True,parents=True)
        with zipfile.ZipFile(destination,'x') as archive:
            for name in names:
                data=files[name]
                item=zipfile.ZipInfo(prefix+name)
                item.create_system=3
                item.external_attr=0o100644<<16
                # Files are written one at a time, with a fixed date and order.
                native=store_png and name.endswith('.png')
                archive.writestr(item,data if isinstance(data,bytes) else data.read_bytes(),
                                 compress_type=zipfile.ZIP_STORED if native else zipfile.ZIP_DEFLATED,
                                 compresslevel=None if native else 6)
                if not native:print('packed',name,flush=True)
    with zipfile.ZipFile(destination) as archive:
        if archive.namelist()!=[prefix+n for n in names]:raise ValueError('Incorrect paths, order or duplicates')
        out.mkdir(exist_ok=False,parents=True)
        for name in names:
            item=archive.getinfo(prefix+name)
            if item.file_size!=entries[name]['bytes']:raise ValueError('Unexpected size '+name)
            target=out/prefix/name
            target.parent.mkdir(parents=True,exist_ok=True)
            with archive.open(item) as src,target.open('xb') as dest:
                while chunk:=src.read(CHUNK):dest.write(chunk)
            if digest(target)!=entries[name]:raise ValueError('Readback failed '+name)
    report=dict(file=destination.name,archive=digest(destination),files=len(names),
                uncompressed=sum(x['bytes'] for x in entries.values()),entries=entries)
    with (out/'receipt.json').open('xb') as dest:dest.write(json_bytes(report))
    print(len(names),'files verified',report['archive'],flush=True)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('kind',choices=['scenes','portfolio'])
    cli.add_argument('destination',type=Path,help='Directory to hold the ZIP')
    cli.add_argument('out',type=Path,help='New directory to extract to')
    cli.add_argument('--edition',type=Path,default=ROOT/'build/from-archive',help='Verified .blend directory')
    cli.add_argument('--projection',type=Path,default=ROOT/'build/projection',help='Tested projection bundle')
    cli.add_argument('--edit',type=Path,default=ROOT/'build/edit-bundle',help='Verified VSE staging root')
    cli.add_argument('--check',action='store_true',help='Read back an existing archive without generating another')
    a=cli.parse_args()
    files=scene_files(a.edition) if a.kind=='scenes' else portfolio_files(a.edit,a.projection)
    package(files,a.destination/('guanzhi-'+a.kind+'.zip'),a.out,a.check)
