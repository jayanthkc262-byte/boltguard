import unittest,tempfile,threading,time,http.client,json,sqlite3
from pathlib import Path
from backend.server import make_server,ROUTE,Store,decode
from backend.bridge import Collector
from backend.legacy import records
from contextlib import closing
import secrets

def sample():
    return dict(device='uno-q-01',session='a'*32,t=int(time.time()*1000),
        window=dict(v=1,seq=1,uptime=5000,ms=5000,n=500,lo=1700,adc=1750,hi=1800,edges=3,quality='ok'))
class API(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.db=Path(self.tmp.name)/'records.sqlite'
        self.w,self.r=secrets.token_hex(20),secrets.token_hex(20)
        self.srv=make_server(self.db,(self.w,self.r),0)
        self.th=threading.Thread(target=self.srv.serve_forever,args=(.02,),daemon=True);self.th.start()
    def tearDown(self):
        self.srv.shutdown();self.srv.server_close();self.th.join();self.tmp.cleanup()
    def call(self,key,data=None,path=ROUTE):
        conn=http.client.HTTPConnection(*self.srv.server_address,timeout=2)
        try:
            conn.request('GET' if data is None else 'POST',path,data if isinstance(data,str) else json.dumps(data),{'Authorization':'Bearer '+key,'Content-Type':'application/json'})
            r=conn.getresponse()
            return r.status,r.read()
        finally:conn.close()
    def test_unauthorized(self):
        self.assertEqual(self.call(self.r,sample())[0],401)
        self.assertEqual(self.call(self.w)[0],401)
        self.assertEqual(self.call('')[0],401)
    def test_malformed(self):
        for data in ['[','null','[]',{},dict(sample(),t=1),dict(sample(),device='../')]:
            self.assertEqual(self.call(self.w,data)[0],400)
        self.assertEqual(self.call(self.w,'z'*2100)[0],413)
        for k,v in [('n',0),('n',None),('n',False),('v',2),('edges',51),('hi',4100),('adc',12),('ms',300)]:
            p=sample();p['window'][k]=v
            self.assertEqual(self.call(self.w,p)[0],400)
    def test_persist_and_duplicate(self):
        p=sample()
        self.assertEqual(self.call(self.w,p)[0],201)
        self.assertEqual(self.call(self.w,p)[0],200)
        p['window']['edges']=2
        self.assertEqual(self.call(self.w,p)[0],409)
        self.assertEqual(len(Store(self.db).read('uno-q-01',0)),1)
        self.assertEqual(len(json.loads(self.call(self.r,path=ROUTE+'?device=uno-q-01')[1])),1)
        self.assertEqual(self.call(self.r,path=ROUTE+'?device=uno-q-01&after=1')[1],b'[]')
    def test_limit(self):
        self.srv.limits[True].extend([time.monotonic()]*60)
        self.assertEqual(self.call(self.w,sample())[0],429)
    def test_cached_and_repeated_rpc(self):
        with closing(sqlite3.connect(':memory:')) as db:
            c=Collector(db,'uno-q-01');p=sample()['window']
            self.assertFalse(c.capture(json.dumps(p),1))
            p.update(seq=2,uptime=12000)
            self.assertTrue(c.capture(json.dumps(p),2))
            self.assertFalse(c.capture(json.dumps(p),3))
            self.assertEqual(db.execute('SELECT COUNT(*) FROM outbox').fetchone()[0],1)
    def test_bridge_to_private_reader(self):
        from urllib.error import HTTPError
        with closing(sqlite3.connect(':memory:')) as db:
            c=Collector(db,'uno-q-01')
            now=int(time.time()*1000)
            for i in range(3):
                w=sample()['window']
                w.update(seq=i+1,uptime=i*7000+5000)
                c.capture(json.dumps(w),now-(2-i)*7000)
            with self.assertRaises(HTTPError):c.send(self.r,self.srv.server_port)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM outbox").fetchone()[0],2)
            for _ in range(2):c.send(self.w,self.srv.server_port)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM outbox").fetchone()[0],0)
            data=json.loads(self.call(self.r,path=ROUTE+'?device=uno-q-01')[1])
            self.assertEqual([r["seq"] for r in data],[2,3])
            self.assertEqual([r["t"] for r in data],[now-7000,now])
    def test_legacy(self):
        lines=['Average Pressure: 123','Vibration Events: 2','Samples: 450']
        self.assertEqual(list(records(lines)),[[123,2,450]])
        with self.assertRaises(ValueError):list(records(lines[:2]))
        with self.assertRaises(ValueError):decode('{}')
    def test_static_boundary(self):
        self.assertEqual(self.call('',path='/../.env.example')[0],404)
        self.assertEqual(self.call('',path='/')[0],200)
    def test_safety_video_seeking(self):
        file=Path(__file__).resolve().parents[1]/'web/BoltGuard-Safety.mp4'
        size=file.stat().st_size
        with file.open('rb') as f:
            for spec,code,a,n in [('0-31',206,0,32),('125-419',206,125,295),('-87',206,size-87,87),(str(size-10)+'-',206,size-10,10),('3-1',416,0,0),(str(size)+'-',416,0,0),('1-2,3-4',416,0,0)]:
                conn=http.client.HTTPConnection(*self.srv.server_address,timeout=3)
                try:
                    conn.request('GET','/BoltGuard-Safety.mp4',headers={'Range':'bytes='+spec})
                    response=conn.getresponse()
                    self.assertEqual(response.status,code)
                    f.seek(a)
                    self.assertEqual(response.read(),f.read(n))
                    if code==206:self.assertEqual(response.getheader('Content-Range'),f'bytes {a}-{a+n-1}/{size}')
                finally:conn.close()
