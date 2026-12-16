"""Serve the unpacked Guanzhi screening and exhibition folders on loopback, with movie seeking."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import argparse
from pathlib import Path
import re
from urllib.parse import unquote,urlsplit

TYPES={'.css':'text/css','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
       '.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg',
       '.glb':'model/gltf-binary','.bin':'application/octet-stream','.mp4':'video/mp4',
       '.json':'application/json','.md':'text/plain; charset=utf-8','.woff':'font/woff','.woff2':'font/woff2',
       '.wasm':'application/wasm'}


def select_bytes(request,size):
    match=re.fullmatch(r'bytes=(\d*)-(\d*)',request)
    if not match or not any(match.groups()):raise ValueError('Only single byte ranges')
    start,stop=match.groups()
    first=int(start) if start else max(size-int(stop),0)
    last=min(size-1,int(stop)) if start and stop else size-1
    if not 0<=first<=last<size:raise ValueError('Range outside file')
    return first,last


class Viewer(BaseHTTPRequestHandler):
    def do_HEAD(self):
        self.deliver(False)

    def do_GET(self):
        self.deliver(True)

    def deliver(self,send_data):
        port=self.server.server_port
        if self.headers.get('Host') not in (f'127.0.0.1:{port}',f'localhost:{port}'):
            self.send_error(400)
            return
        path=unquote(urlsplit(self.path).path)
        if path in ('/','/screen','/exhibition'):
            self.send_response(302)
            self.send_header('Location','/screen/' if path=='/' else path+'/')
            self.send_header('Content-Length','0')
            self.end_headers()
            return
        if path.endswith('/'):path+='index.html'
        parts=path.split('/')[1:]
        if (len(parts)<2 or parts[0] not in ('exhibition','screen') or
            any(not s or s.startswith('.') or '\\' in s or '\x00' in s for s in parts)):
            self.send_error(404)
            return
        file=self.server.root
        for name in parts:
            file=file/name
            if file.is_symlink():
                self.send_error(404)
                return
        if file.suffix not in TYPES or not file.is_file():
            self.send_error(404)
            return
        size=file.stat().st_size
        partial='Range' in self.headers
        try:
            a,b=select_bytes(self.headers['Range'],size) if partial else (0,size-1)
        except ValueError:
            self.send_response(416)
            self.send_header('Content-Range',f'bytes */{size}')
            self.send_header('Content-Length','0')
            self.end_headers()
            return
        self.send_response(206 if partial else 200)
        self.send_header('Content-Type',TYPES[file.suffix])
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Accept-Ranges','bytes')
        self.send_header('Content-Length',str(b-a+1))
        self.send_header('Cache-Control','private, max-age=60')
        if partial:self.send_header('Content-Range',f'bytes {a}-{b}/{size}')
        self.end_headers()
        if not send_data:return
        with file.open('rb') as fp:
            fp.seek(a)
            left=b-a+1
            try:
                while left:
                    chunk=fp.read(min(left,128*1024))
                    if not chunk:raise OSError('Incomplete file')
                    self.wfile.write(chunk)
                    left-=len(chunk)
            except (BrokenPipeError,ConnectionResetError):
                # Seeking or returning to the slide can interrupt an in-progress transfer.
                return


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--port',type=int,default=8125)
    cli.add_argument('--root',type=Path,default=Path(__file__).resolve().parent)
    opt=cli.parse_args()
    root=opt.root.resolve()
    if not (root/'screen/index.html').is_file():cli.error('Run inside the unpacked portfolio or set --root')
    with ThreadingHTTPServer(('127.0.0.1',opt.port),Viewer) as server:
        server.root=root
        print('http://127.0.0.1:'+str(server.server_port)+'/screen/',flush=True)
        if (root/'exhibition/index.html').is_file():
            print('http://127.0.0.1:'+str(server.server_port)+'/exhibition/',flush=True)
        try:server.serve_forever()
        except KeyboardInterrupt:pass
