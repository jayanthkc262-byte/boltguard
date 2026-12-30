"""Local team accounts, equipment registry and incident journal."""
import secrets, hashlib, re, time, sqlite3, datetime, json, threading
from contextlib import closing
from collections import deque
from pathlib import Path

ROLES=('viewer','engineer','admin')
TABLES="""
CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY, role TEXT, salt BLOB, digest BLOB);
CREATE TABLE IF NOT EXISTS assets(device TEXT PRIMARY KEY, bridge TEXT, joint TEXT, gateway TEXT, owner TEXT, installed TEXT, inspection TEXT, baseline INTEGER, deviation REAL, edges INTEGER);
CREATE TABLE IF NOT EXISTS incidents(id INTEGER PRIMARY KEY, device TEXT, kind TEXT, opened INTEGER, updated INTEGER, state TEXT, owner TEXT, note TEXT, mailed INTEGER DEFAULT 0);
CREATE UNIQUE INDEX IF NOT EXISTS pending_case ON incidents(device,kind) WHERE state!='Resolved';
CREATE TABLE IF NOT EXISTS journal(id INTEGER PRIMARY KEY, actor TEXT, action TEXT, t INTEGER, detail TEXT);
"""
def now():return int(time.time()*1000)
def text(s,n=70):
    if not isinstance(s,str) or not 0<len(s.strip())<=n or not s.isprintable():raise ValueError('Check text fields')
    return s.strip()
def derive(password,salt):
    return hashlib.scrypt(password.encode(),salt=salt,n=131072,r=8,p=1,maxmem=201326592)
def journal(db,actor,action,data):
    db.execute('INSERT INTO journal(actor,action,t,detail) VALUES(?,?,?,?)',(actor,action,now(),json.dumps(data)))
def add_user(db,name,role,password,actor='operator'):
    if role not in ROLES or not re.fullmatch('[a-zA-Z0-9_.-]{3,32}',name):raise ValueError('Invalid name or role')
    if not isinstance(password,str) or not 12<=len(password)<=128:raise ValueError('Use 12 to 128 characters')
    salt=secrets.token_bytes(16)
    db.execute('INSERT INTO users VALUES(?,?,?,?)',(name,role,salt,derive(password,salt)))
    journal(db,actor,'Created user',dict(user=name,role=role))
def flag(db,device,kind,owner,t):
    db.execute("INSERT OR IGNORE INTO incidents(device,kind,opened,updated,state,owner,note) VALUES(?,?,?,?,'Open',?,'')",(device,kind,t,t,owner))
def evaluate(db,device,t,p,session):
    a=db.execute('SELECT owner,baseline,deviation,edges FROM assets WHERE device=?',(device,)).fetchone()
    if not a or now()-t>16000:return
    owner,b,d,e=a
    def review(x):
        if x['quality']!='ok' or x['n']<450 or x['lo']==x['hi'] or not 4<=x['adc']<=4091:return 'Sensor quality'
        if b and abs(x['adc']-b)*100>=d*b:return 'Contact deviation'
        if x['edges']>=e:return 'Switch activity'
    kind=review(p)
    if not kind:return
    prev=db.execute('SELECT t,payload FROM windows WHERE device=? AND session=? AND seq=?',(device,session,p['seq']-1)).fetchone()
    if prev and 0<t-prev[0]<=16000 and review(json.loads(prev[1]))==kind:flag(db,device,kind,owner,t)
def reminders(db):
    today=datetime.date.today().isoformat()
    for device,owner,due in db.execute('SELECT device,owner,inspection FROM assets'):
        last=db.execute('SELECT max(t) FROM windows WHERE device=?',(device,)).fetchone()[0]
        if last and now()-last>16000:flag(db,device,'Stream interrupted',owner,now())
        if due<=today:flag(db,device,'Inspection due '+due,owner,now())
class Operations:
    def __init__(self,path):
        self.path=path;self.sessions={};self.lock=threading.RLock();self.attempts=deque()
        with closing(sqlite3.connect(path)) as db:db.executescript(TABLES)
    def identity(self,key):
        with self.lock:
            row=self.sessions.get(key)
            if row and row[2]>time.monotonic():return row[:2]
            self.sessions.pop(key,None)
    def request(self,action,key,data):
        with self.lock,closing(sqlite3.connect(self.path)) as db,db:
            db.row_factory=sqlite3.Row
            if action=='login':
                at=time.monotonic()
                while self.attempts and self.attempts[0]<at-60:self.attempts.popleft()
                if len(self.attempts)>=8:return 429,{'error':'Try again in a minute'}
                self.attempts.append(at)
                row=db.execute('SELECT * FROM users WHERE name=?',(text(data['name'],32),)).fetchone()
                pwd=data['password']
                if not isinstance(pwd,str) or len(pwd)>128:raise ValueError()
                digest=derive(pwd,row['salt'] if row else bytes(16))
                if not row or not secrets.compare_digest(digest,row['digest']):return 401,{'error':'Invalid login'}
                for k in list(self.sessions):self.identity(k)
                token=secrets.token_urlsafe(32)
                self.sessions[token]=(row['name'],row['role'],at+3600)
                return 200,dict(token=token,name=row['name'],role=row['role'])
            user=self.identity(key)
            if not user:return 401,{'error':'Sign in again'}
            actor,role=user
            if action=='logout':self.sessions.pop(key,None);return 200,{}
            if action=='team':
                reminders(db)
                def rows(q):return list(map(dict,db.execute(q)))
                return 200,dict(assets=rows('SELECT a.*,(SELECT max(t) FROM windows WHERE device=a.device) AS last FROM assets a ORDER BY device'),
                    incidents=rows('SELECT * FROM incidents ORDER BY updated DESC LIMIT 250'),
                    journal=rows('SELECT * FROM journal ORDER BY id DESC LIMIT 75') if role=='admin' else [],
                    users=rows('SELECT name,role FROM users') if role=='admin' else [])
            if role=='viewer' or (action=='users' and role!='admin'):return 403,{'error':'Insufficient role'}
            if action=='users':add_user(db,data['name'],data['role'],data['password'],actor)
            elif action=='asset':
                device=text(data['device'],32)
                if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]*',device):raise ValueError()
                a=[text(data[k]) for k in ('bridge','joint','gateway','owner','installed','inspection')]
                if datetime.date.fromisoformat(a[4])>datetime.date.fromisoformat(a[5]):raise ValueError()
                b,d,e=int(data['baseline']),float(data['deviation']),int(data['edges'])
                if not (0<=b<=4095 and 0<d<=100 and 1<=e<=55):raise ValueError()
                db.execute('INSERT OR REPLACE INTO assets VALUES(?,?,?,?,?,?,?,?,?,?)',(device,*a,b,d,e))
                journal(db,actor,'Saved equipment',data)
            elif action=='incident':
                state=data['state']
                if state not in ('Assigned','In review','Escalated','Resolved'):raise ValueError()
                n=db.execute("UPDATE incidents SET updated=?,state=?,owner=?,note=?,mailed=0 WHERE id=? AND state!='Resolved'",
                             (now(),state,text(data['owner']),text(data['note'],240),int(data['id']))).rowcount
                if not n:return 409,{'error':'Ticket already closed or missing'}
                journal(db,actor,'Updated incident',data)
            else:return 404,{'error':'Unknown operation'}
            return 200,{'saved':True}

if __name__=='__main__':
    import getpass
    from .server import LOCAL,Store
    LOCAL.mkdir(exist_ok=True,mode=0o700)
    path=LOCAL/'windows.sqlite';Store(path);Operations(path)
    with closing(sqlite3.connect(path)) as db,db:
        name=input('New administrator username: ').strip()
        password=getpass.getpass('Password (12+ characters): ')
        if password!=getpass.getpass('Repeat password: '):raise SystemExit('Passwords differ')
        add_user(db,name,'admin',password)
        print('Local administrator created.')
