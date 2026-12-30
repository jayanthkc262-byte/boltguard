"""Optional one-shot delivery for the private receiver. Dry run by default."""
import smtplib,os,ssl,sqlite3,sys
from email.message import EmailMessage
from contextlib import closing
from .operations import reminders
from .server import LOCAL
def run(db,send=False):
    with db:reminders(db)
    rows=db.execute("SELECT id,device,kind,state,owner,updated FROM incidents WHERE mailed=0 AND state!='Resolved'").fetchall()
    if not send or not rows:return len(rows)
    with smtplib.SMTP_SSL(os.environ['BG_SMTP_HOST'],int(os.getenv('BG_SMTP_PORT','465')),context=ssl.create_default_context(),timeout=12) as smtp:
        smtp.login(os.environ['BG_SMTP_USER'],os.environ['BG_SMTP_PASSWORD'])
        for i,device,kind,state,owner,t in rows:
            m=EmailMessage();m['From']=os.environ['BG_SMTP_USER'];m['To']=os.environ['BG_SMTP_TO']
            m['Subject']=f'BoltGuard AI | {state} | {device}'
            m.set_content(f'Bench incident {i}. {kind}. Assigned to {owner}. Review the local dashboard. This is an experimental signal flag.')
            smtp.send_message(m)
            with db:db.execute('UPDATE incidents SET mailed=1 WHERE id=? AND updated=?',(i,t))
    return len(rows)
if __name__=='__main__':
    with closing(sqlite3.connect(LOCAL/'windows.sqlite')) as db:print(run(db,sys.argv[1:]==['--send']),'incident(s)')
