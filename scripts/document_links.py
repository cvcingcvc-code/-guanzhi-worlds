"""Check our relative in-line links against files tracked on this branch and local ATX headings."""
from pathlib import Path
from urllib.parse import unquote,urlsplit
import re
import subprocess

ROOT=Path(__file__).resolve().parents[1]


def lines(doc):
    block=None
    for n,line in enumerate(doc.read_text(encoding='utf8').splitlines(),1):
        fence=re.match(r'^\s*(```|~~~)',line)
        if fence:
            if block==fence[1]:block=None
            elif not block:block=fence[1]
        elif not block:
            yield n,line


def headings(doc):
    labels=set()
    for _,line in lines(doc):
        labels.update(re.findall(r'<a (?:name|id)="([^"]+)">',line))
        title=re.match(r'^#{1,6}\s+(.+)',line)
        if not title:continue
        name=re.sub(r'\[([^\]]*)\]\([^)]*\)',r'\1',title[1].strip())
        label=re.sub(r'[^\w -]','',name.lower()).replace(' ','-')
        i=0
        key=label
        while key in labels:
            i+=1
            key=f'{label}-{i}'
        labels.add(key)
    return labels


def main():
    stream=subprocess.check_output(['git','ls-files','-z'],cwd=ROOT).decode('utf8')
    tracked=set(ROOT/f for f in stream.split('\0') if f)
    dirs=set(p for f in tracked for p in f.parents if p.is_relative_to(ROOT))
    docs={p:headings(p) for p in sorted(tracked) if p.suffix=='.md'}
    errors=[]
    count=0
    anchors=0
    for path in docs:
        for idx,line in lines(path):
            for target in re.findall(r'\]\(([^()\s]+)\)',line):
                url=urlsplit(target)
                if url.scheme or url.netloc:continue
                count+=1
                dest=(path.parent/unquote(url.path)).resolve() if url.path else path
                tag=unquote(url.fragment)
                if (dest not in tracked and dest not in dirs) or not dest.exists():
                    errors.append((path.relative_to(ROOT),idx,'absent',target))
                elif tag and dest in docs:
                    anchors+=1
                    if tag not in docs[dest]:
                        errors.append((path.relative_to(ROOT),idx,'heading',target))
    for error in errors:print(*error)
    print(len(docs),'tracked documents,',count,'relative links,',anchors,'headings,',len(errors),'problems')
    if errors:raise SystemExit(1)


if __name__=='__main__':main()
