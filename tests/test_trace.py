import json,shutil,subprocess,unittest,tempfile,sqlite3,secrets,threading,time
from contextlib import closing
from pathlib import Path
from backend.trace import retrieve
from backend.server import validate,make_server,Store
from backend.bridge import Collector

class RPC:
    def __init__(self,blocks):self.blocks=blocks
    def call(self,name,i,timeout):
        assert name=='boltguard_trace' and 0<timeout<=.5
        return self.blocks[i]

@unittest.skipUnless(shutil.which('g++'),'g++ required for native sampler')
class Trace(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with tempfile.TemporaryDirectory() as d:
            out=Path(d)/'sampler'
            subprocess.run(['g++','-std=c++17','-Wall','-Wextra','-Werror',str(Path(__file__).with_name('sampler.cpp')),'-o',str(out)],check=True)
            cls.blocks=subprocess.check_output([str(out)],text=True).splitlines()
        cls.p=dict(v=1,seq=1,uptime=3804,ms=5000,n=500,lo=1800,hi=2200,adc=2000,edges=2,quality='ok')
    def test_roundtrip(self):
        t=retrieve(RPC(self.blocks),self.p)
        self.assertEqual(t['samples'][2],[20,1800,1])
        self.assertEqual(t['samples'][-1],[4990,2200,0])
        self.assertTrue(validate(dict(self.p,trace=t)))
        for k,v in [('adc',2001),('edges',3),('lo',1500),('n',499)]:
            self.assertFalse(validate(dict(self.p,trace=t,**{k:v})))
        t['samples'][1][0]=1
        self.assertFalse(validate(dict(self.p,trace=t)))
    def test_bad_rpc(self):
        for bad in [self.blocks[2],self.blocks[0][:-1],self.blocks[0].replace('1:3804','2:3804'),None]:
            with self.assertRaises(ValueError):retrieve(RPC([bad]+self.blocks[1:]),self.p)
    def test_loopback(self):
        with tempfile.TemporaryDirectory() as d,closing(sqlite3.connect(':memory:')) as queue:
            path=Path(d)/'test.db'
            writer=secrets.token_hex(20)
            srv=make_server(path,(writer,secrets.token_hex(20)),0)
            th=threading.Thread(target=srv.serve_forever,args=(.02,),daemon=True);th.start()
            try:
                c=Collector(queue,'test')
                now=int(time.time()*1000)
                self.assertFalse(c.capture(json.dumps(dict(self.p,seq=0)),now-14000))
                self.assertTrue(c.capture(json.dumps(self.p),now-7000,RPC(self.blocks)))
                self.assertFalse(c.capture(json.dumps(self.p),now-6000,RPC(self.blocks)))
                c.send(writer,srv.server_port)
                self.assertEqual(len(Store(path).read('test',0)[0]['trace']['samples']),500)
                self.assertTrue(c.capture(json.dumps(dict(self.p,seq=2)),now,RPC(self.blocks)))
                c.send(writer,srv.server_port)
                rows=Store(path).read('test',0)
                self.assertEqual(len(rows),2)
                self.assertTrue(all('trace' not in r for r in rows))
            finally:
                srv.shutdown();srv.server_close();th.join()
