"""Run on UNO Q Linux. Never present the first cached RPC reply as fresh."""
import os,time,secrets,json,sqlite3,sys
from urllib.request import urlopen,Request
from urllib.error import HTTPError,URLError
from contextlib import closing
from .server import LOCAL,ROUTE,DEVICE,keys,decode

from .trace import retrieve

class Collector:
    def __init__(self,db,device):
        if not DEVICE.fullmatch(device):raise ValueError('Invalid BG_DEVICE')
        self.db=db;self.device=device
        db.execute('CREATE TABLE IF NOT EXISTS outbox(id INTEGER PRIMARY KEY,body TEXT)')
        self.session=secrets.token_hex(16)
        self.prev=None
    def capture(self,raw,now,trace_rpc=None):
        p=decode(raw)
        prev=self.prev
        self.prev=p
        if not prev or prev==p:return False
        if p['seq']<=prev['seq']:self.session=secrets.token_hex(16)
        post=p
        if trace_rpc is not None:
            try:post=dict(p,trace=retrieve(trace_rpc,p))
            except (ValueError,OSError,RuntimeError) as exc:
                print('Raw capture unavailable, retaining summary:',type(exc).__name__,file=sys.stderr)
        body=json.dumps(dict(window=post,t=now,session=self.session,device=self.device),separators=(',',':'))
        if len(body.encode())>49152:raise ValueError('Oversized window')
        with self.db:
            self.db.execute('INSERT INTO outbox(body) VALUES(?)',(body,))
            self.db.execute('DELETE FROM outbox WHERE id <= (SELECT max(id)-12000 FROM outbox)')
        return True
    def send(self,writer,port=8765):
        row=self.db.execute('SELECT id,body FROM outbox ORDER BY id LIMIT 1').fetchone()
        if not row:return
        req=Request(f'http://127.0.0.1:{port}'+ROUTE,row[1].encode(),headers={'X-BG-Aux':'1','Content-Type':'application/json','Authorization':'Bearer '+writer})
        try:
            with urlopen(req,timeout=1.5) as res:
                if res.status not in (200,201):raise ValueError('Unexpected status')
        except HTTPError as e:
            if e.code not in (400,409,413):raise
            print('Discarding rejected window',e.code,file=sys.stderr)
        with self.db:self.db.execute('DELETE FROM outbox WHERE id=?',(row[0],))
def main():
    from arduino.router_bridge import Bridge
    writer=keys()[0]
    with closing(sqlite3.connect(LOCAL/'outbox.sqlite')) as db:
        c=Collector(db,os.getenv('BG_DEVICE','uno-q-01'))
        retry=0;backoff=1;rpc=None
        while True:
            try:
                if rpc is None:
                    rpc=Bridge()
                    if rpc.connect(timeout=4) is False:raise TimeoutError()
                raw=rpc.call('boltguard_window',timeout=2)
                if raw:c.capture(raw,int(time.time()*1000),rpc if os.getenv('BG_TRACE')=='1' else None)
            except Exception as e:
                print('Check Arduino Router and firmware:',type(e).__name__,file=sys.stderr)
                if rpc:
                    try:rpc.disconnect()
                    except Exception:pass
                rpc=None;c.prev=None
            if time.monotonic()>=retry:
                try:c.send(writer);backoff=1
                except (OSError,URLError,ValueError) as e:
                    print('Receiver unavailable:',type(e).__name__,file=sys.stderr)
                    retry=time.monotonic()+backoff;backoff=min(backoff*2,30)
            time.sleep(1 if rpc else 4)
if __name__=='__main__':main()
