import unittest,sqlite3,secrets,json,threading,tempfile,http.client,time
from pathlib import Path
from contextlib import closing
from backend.operations import add_user
from backend.server import make_server,validate
from backend.dispatch import run
from backend.telemetry import valid_aux

class TeamTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.path=Path(self.tmp.name)/'team.db'
        self.keys=secrets.token_hex(20),secrets.token_hex(20)
        self.server=make_server(self.path,self.keys,0)
        self.thread=threading.Thread(target=self.server.serve_forever,args=(.02,),daemon=True)
        self.thread.start()
    def tearDown(self):
        self.server.shutdown();self.server.server_close();self.thread.join()
        self.tmp.cleanup()
    def call(self,action,body=None,key='',method='POST'):
        path=action if action.startswith('/') else '/api/team/'+action
        with closing(http.client.HTTPConnection(*self.server.server_address,timeout=10)) as conn:
            conn.request(method,path,json.dumps(body or {}),{'Authorization':'Bearer '+key,'Content-Type':'application/json','X-BG-Aux':'1'})
            r=conn.getresponse()
            return r.status,json.loads(r.read())
    def login(self,role='admin'):
        password=secrets.token_hex(14)
        with closing(sqlite3.connect(self.path)) as db,db:add_user(db,'tester',role,password)
        status,session=self.call('login',dict(name='tester',password=password))
        self.assertEqual(status,200)
        return session['token']
    def test_viewer_and_token_revocation(self):
        token=self.login('viewer')
        self.assertEqual(self.call('asset',{},token)[0],403)
        self.assertEqual(self.call('users',{},token)[0],403)
        self.assertEqual(self.call('team',{},token)[0],200)
        self.assertEqual(self.call('/api/v1/windows?device=q',{},token,'GET')[0],200)
        self.assertEqual(self.call('/api/v1/windows',{},token)[0],401)
        self.assertEqual(self.call('logout',{},token)[0],200)
        self.assertEqual(self.call('team',{},token)[0],401)
    def test_accounts_and_role_boundaries(self):
        key=self.login()
        new=dict(name='engineer',role='engineer',password=secrets.token_hex(14))
        self.assertEqual(self.call('users',new,key)[0],200)
        self.assertEqual(self.call('users',new,key)[0],400)
        self.assertEqual(self.call('login',dict(new,password='wrong'))[0],401)
        k=self.call('login',new)[1]['token']
        self.assertEqual(self.call('users',new,k)[0],403)
        self.assertFalse(self.call('team',{},k)[1]['users'])
        self.assertEqual(len(self.call('team',{},key)[1]['users']),2)
        self.assertNotIn(new['password'],json.dumps(self.call('team',{},key)))
    def test_real_http_alert_and_telemetry(self):
        token=self.login('engineer')
        a=dict(device='bench',bridge='test',joint='J-03',gateway='UNO Q',owner='QA',installed='2024-01-01',inspection='2099-01-01',baseline=2000,deviation=8,edges=8)
        self.assertEqual(self.call('asset',a,token)[0],200)
        start=int(time.time()*1000)-14000
        for index in range(3):
            p=dict(v=1,seq=index+1,uptime=(index+1)*7000,ms=5000,n=500,lo=1670,adc=1700,hi=1730,edges=3,quality='ok',
                aux=dict(xyz=[[.001,.002,1]]*256,hz=128,batteryV=3.8,tempC=25))
            self.assertTrue(validate(p))
            status,_=self.call('/api/v1/windows',dict(device='bench',t=start+7000*index,session='a'*32,window=p),self.keys[0])
            self.assertEqual(status,201)
            if index==0:self.assertFalse(self.call('team',{},token)[1]['incidents'])
        result=self.call('/api/v1/windows?device=bench',{},token,'GET')[1]
        self.assertEqual(result[-1]['aux'],p['aux'])
        self.assertEqual(result[0]['aux'],dict(batteryV=3.8,tempC=25))
        team=self.call('team',{},token)[1]
        self.assertEqual(len(team['incidents']),1)
        self.assertEqual(team['incidents'][0]['kind'],'Contact deviation')
        with closing(sqlite3.connect(self.path)) as db:self.assertEqual(run(db),1)
        update=dict(id=team['incidents'][0]['id'],state='Resolved',owner='QA',note='Lab trial')
        self.assertEqual(self.call('incident',update,token)[0],200)
        self.assertEqual(self.call('incident',update,token)[0],409)
        with closing(sqlite3.connect(self.path)) as db:self.assertEqual(run(db),0)
    def test_invalid_auxiliary_channels(self):
        for bad in ({},{'hz':100},{'lat':23},{'rssiDbm':3},{'batteryV':float('nan')},{'humidity':114},{'xyz':[[0,1]]*32,'hz':100}):
            self.assertFalse(valid_aux(bad))
        self.assertTrue(valid_aux(dict(lat=13,lon=77,rssiDbm=-65)))
