"""Loopback-only player for the locally stored Guanzhi presentation set."""
import argparse
import re
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT=Path(__file__).resolve().parent
FILMS={'WenJing-%03ds.%s'%(s,ext) for s in [30,90,180,300] for ext in ['mp4','srt']}
class Screening(BaseHTTPRequestHandler):
    def log_message(self,*_):
        pass
    def reject(self,code,n=0):
        self.send_response(code)
        if code==416:self.send_header('Content-Range','bytes */%d'%n)
        self.send_header('Content-Length','0')
        self.end_headers()
    def do_HEAD(self):self.fetch(False)
    def do_GET(self):self.fetch(True)
    def fetch(self,body):
        if self.headers.get('Host')!='127.0.0.1:%d'%self.server.server_port:
            return self.reject(403)
        name=urlsplit(self.path).path[1:]
        if name in ('index.html',''):
            path=ROOT/'index.html'
            mime='text/html; charset=utf-8'
        elif name in FILMS:
            path=self.server.media/name
            mime='video/mp4' if name.endswith('.mp4') else 'application/x-subrip; charset=utf-8'
        else:return self.reject(404)
        if path.is_symlink() or not path.is_file():return self.reject(404)
        n=path.stat().st_size
        lo,hi=0,n-1
        chunk=self.headers.get('Range')
        if chunk is not None:
            m=re.fullmatch(r'bytes=(\d{0,16})-(\d{0,16})',chunk)
            if not m or not any(m.groups()):return self.reject(416,n)
            if m[1]:
                lo=int(m[1])
                if m[2]:hi=min(n-1,int(m[2]))
            else:lo=max(0,n-int(m[2]))
            if not lo<=hi:return self.reject(416,n)
        self.send_response(206 if chunk else 200)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','private, no-cache')
        self.send_header('Cross-Origin-Resource-Policy','same-origin')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Accept-Ranges','bytes')
        if chunk:self.send_header('Content-Range',f'bytes {lo}-{hi}/{n}')
        remaining=hi-lo+1
        self.send_header('Content-Length',str(remaining))
        self.end_headers()
        if not body:return
        try:
            with path.open('rb') as f:
                f.seek(lo)
                while remaining>0:
                    block=f.read(min(remaining,131072))
                    if not block:return
                    self.wfile.write(block)
                    remaining-=len(block)
        except (BrokenPipeError,ConnectionResetError):pass
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('media',nargs='?',type=Path,default=ROOT)
    opt=p.parse_args()
    with ThreadingHTTPServer(('127.0.0.1',0),Screening) as srv:
        srv.media=opt.media.resolve(strict=True)
        print('http://127.0.0.1:%d/'%srv.server_port,flush=True)
        try:srv.serve_forever()
        except KeyboardInterrupt:pass
if __name__=='__main__':main()
