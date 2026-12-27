"""Loopback-only API and static dashboard. Standard library, Python 3.10+."""
import os, re, json, time, sqlite3, secrets, math, threading
from collections import deque
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit,parse_qs
from pathlib import Path
from mimetypes import guess_type

from .operations import Operations,evaluate
from .telemetry import valid_aux
from .trace import valid_trace
ROOT=Path(__file__).resolve().parents[1]
LOCAL=ROOT/'local'
ROUTE='/api/v1/windows'
DEVICE=re.compile(r'[A-Za-z0-9][\w-]{0,31}',re.ASCII)
FIELDS='v seq uptime ms n lo adc hi edges'.split()
def validate(p):
    if not isinstance(p,dict) or set(p)-{'aux','trace'}!=set(FIELDS+['quality']):return False
    if 'aux' in p and not valid_aux(p['aux']):return False
    if 'trace' in p and not valid_trace(p):return False
    if any(type(p[k]) is not int or not 0<=p[k]<2**32 for k in FIELDS):return False
    return (p['v']==1 and 5000<=p['ms']<=5500 and 0<p['n']<=math.ceil(p['ms']/10)
        and 0<=p['lo']<=p['adc']<=p['hi']<=4095
        and p['edges']<=min(p['n'],math.ceil(p['ms']/100)) and p['quality'] in ('ok','check','sparse'))
def decode(data):
    p=json.loads(data)
    if not validate(p):raise ValueError('Invalid window')
    return p

def keys():
    LOCAL.mkdir(mode=0o700,exist_ok=True)
    result=[]
    for role in ['writer','reader']:
        val=os.getenv('BG_'+role.upper())
        if not val:
            path=LOCAL/(role+'.key')
            if not path.exists():
                with os.fdopen(os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'w') as f:
                    f.write(secrets.token_urlsafe(32))
            val=path.read_text().strip()
        if not re.fullmatch('[A-Za-z0-9_-]{32,128}',val):raise ValueError('Invalid '+role+' key')
        result.append(val)
    if result[0]==result[1]:raise ValueError('Use separate keys')
    return result

class Store:
    def __init__(self,path):
        self.path=path
        self.ops=Operations(path)
        with closing(sqlite3.connect(path)) as db:
            db.execute('CREATE TABLE IF NOT EXISTS windows(id INTEGER PRIMARY KEY, device TEXT, t INTEGER, payload TEXT, session TEXT, seq INTEGER, UNIQUE(device,session,seq))')
            db.execute('CREATE INDEX IF NOT EXISTS by_device ON windows(device,id)')
            db.commit()
    def add(self,device,session,t,p):
        with closing(sqlite3.connect(self.path)) as db,db:
            raw=json.dumps(p,sort_keys=True)
            n=db.execute('INSERT OR IGNORE INTO windows(device,t,payload,session,seq) VALUES(?,?,?,?,?)',(device,t,raw,session,p['seq'])).rowcount
            if n:
                evaluate(db,device,t,p,session)
                return 201
            row=db.execute('SELECT payload FROM windows WHERE device=? AND session=? AND seq=?',(device,session,p['seq'])).fetchone()
            return 200 if row[0]==raw else 409
    def read(self,device,after):
        with closing(sqlite3.connect(self.path)) as db:
            # Return the latest waveform. Keep scalar channels on older windows.
            data=db.execute('''SELECT id,t,CASE WHEN id=(SELECT max(id) FROM windows WHERE device=?)
                    OR (instr(payload,'"xyz"')=0 AND instr(payload,'"trace"')=0) THEN payload
                    ELSE json_remove(payload,'$.aux.xyz','$.aux.hz','$.trace') END
                    FROM windows WHERE device=? AND id>? ORDER BY id DESC LIMIT 5000''',
                    (device,device,after)).fetchall()
            return [dict(json.loads(p),id=i,t=t,device=device) for i,t,p in reversed(data)]

class Handler(BaseHTTPRequestHandler):
    def setup(self):
        super().setup();self.connection.settimeout(6)
    def log_message(self,*args):pass
    def reply(self,code,body,ctype='application/json'):
        data=body if isinstance(body,bytes) else json.dumps(body).encode()
        self.send_response(code)
        self.send_header('Content-Type',ctype)
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'")
        self.send_header('Content-Length',str(len(data)))
        self.end_headers();self.wfile.write(data)
    def allowed(self,write):
        token=self.headers.get('Authorization','').removeprefix('Bearer ')
        team=not write and self.headers.get('Authorization','').startswith('Bearer ') and self.server.store.ops.identity(token)
        if not team and not secrets.compare_digest(self.headers.get('Authorization','').encode(),b'Bearer '+self.server.keys[0 if write else 1].encode()):
            self.reply(401,{'error':'authentication required'});return False
        with self.server.lock:
            q=self.server.limits[write];t=time.monotonic()
            while q and q[0]<t-60:q.popleft()
            if len(q)>=(60 if write else 180):
                self.reply(429,{'error':'rate limit'});return False
            q.append(t)
        return True
    def video(self,path):
        # Seek without loading a full movie per request. Support the single
        # byte ranges used by browsers and reject invalid or multiple ranges.
        size=path.stat().st_size
        start,end=0,size-1
        requested=self.headers.get('Range')
        if requested:
            try:
                m=re.fullmatch(r'bytes=([0-9]{0,15})-([0-9]{0,15})',requested)
                if not m:raise ValueError
                a,b=m.groups()
                if a:
                    start=int(a)
                    if b:end=min(end,int(b))
                else:start=max(0,size-int(b))
                if start>end:raise ValueError
            except ValueError:
                self.send_response(416)
                self.send_header('Content-Range',f'bytes */{size}')
                self.send_header('Content-Length','0')
                self.end_headers()
                return
        self.send_response(206 if requested else 200)
        self.send_header('Content-Type','video/mp4')
        self.send_header('Accept-Ranges','bytes')
        if requested:self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
        remaining=end-start+1
        self.send_header('Content-Length',str(remaining))
        self.end_headers()
        try:
            with path.open('rb') as src:
                src.seek(start)
                while remaining:
                    chunk=src.read(min(remaining,65536))
                    if not chunk:break
                    self.wfile.write(chunk)
                    remaining-=len(chunk)
        except (BrokenPipeError,ConnectionResetError,TimeoutError):pass
    def do_GET(self):
        u=urlsplit(self.path)
        if u.path==ROUTE:
            if not self.allowed(False):return
            q=parse_qs(u.query)
            dev=q.get('device',[''])[0];after=q.get('after',['0'])[0]
            if not DEVICE.fullmatch(dev) or not re.fullmatch('[0-9]{1,18}',after):return self.reply(400,{'error':'invalid cursor or device'})
            return self.reply(200,self.server.store.read(dev,int(after)))
        root=ROOT/'web'
        path=(root/(u.path.lstrip('/') or 'index.html')).resolve()
        if root not in path.parents or not path.is_file():return self.reply(404,{'error':'not found'})
        if path.suffix=='.mp4':return self.video(path)
        self.reply(200,path.read_bytes(),'text/javascript' if path.suffix=='.mjs' else guess_type(path)[0] or 'application/octet-stream')
    def do_POST(self):
        if self.path.startswith('/api/team/'):
            try:
                if self.headers.get_content_type()!='application/json':return self.reply(415,{'error':'JSON required'})
                n=int(self.headers.get('Content-Length','0'))
                if not 0<n<=4096:raise ValueError()
                data=json.loads(self.rfile.read(n))
                if not isinstance(data,dict):raise ValueError()
                token=self.headers.get('Authorization','').removeprefix('Bearer ')
                result=self.server.store.ops.request(self.path[10:],token,data)
            except (ValueError,TypeError,KeyError,OverflowError,sqlite3.IntegrityError,RecursionError):
                return self.reply(400,{'error':'Check fields, unique usernames and inspection dates'})
            except sqlite3.Error:return self.reply(503,{'error':'Storage unavailable'})
            return self.reply(*result)

        if self.path!=ROUTE:return self.reply(404,{'error':'not found'})
        if not self.allowed(True):return
        if self.headers.get_content_type()!='application/json':return self.reply(415,{'error':'JSON required'})
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=(49152 if self.headers.get('X-BG-Aux')=='1' else 2048):return self.reply(413,{'error':'size'})
            data=json.loads(self.rfile.read(n))
            if set(data)!={'device','session','t','window'}:raise ValueError
            dev,s,t,p=(data[k] for k in ('device','session','t','window'))
            if not DEVICE.fullmatch(dev) or not re.fullmatch('[a-f0-9]{32}',s) or not validate(p):raise ValueError
            if type(t)!=int or not -2000<=time.time()*1000-t<86400000:raise ValueError
        except (ValueError,TypeError,KeyError,RecursionError):
            return self.reply(400,{'error':'malformed or expired packet'})
        try:code=self.server.store.add(dev,s,t,p)
        except sqlite3.Error:return self.reply(503,{'error':'storage unavailable'})
        return self.reply(code,{'result':{201:'stored',200:'duplicate',409:'sequence conflict'}[code]})
def make_server(path,credentials,port=8765):
    server=ThreadingHTTPServer(('127.0.0.1',port),Handler)
    server.keys=credentials;server.store=Store(path)
    server.lock=threading.Lock();server.limits={True:deque(),False:deque()}
    return server
if __name__=='__main__':
    with make_server(LOCAL/'windows.sqlite',keys()) as server:
        print('BoltGuard AI · http://127.0.0.1:8765 · see local/reader.key if using generated keys',flush=True)
        server.serve_forever()
