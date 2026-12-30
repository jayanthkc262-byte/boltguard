"""Integration test against the local Python receiver with isolated synthetic test data."""
from pathlib import Path
import tempfile,threading,sys,secrets,os,time,json
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from backend.server import make_server
def run(p,root):
    writer=secrets.token_hex(20);reader=secrets.token_hex(20)
    server=make_server(root/'test.db',(writer,reader),0)
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    url='http://127.0.0.1:'+str(server.server_port)
    # Use the built-in lightweight bridge view on CPU-only Actions runners.
    # Software WebGL can starve the event loop while the dashboard initializes.
    browser=p.chromium.launch(executable_path=os.getenv('BG_CHROME') or None,args=['--disable-dev-shm-usage','--disable-webgl'])
    ctx=browser.new_context(accept_downloads=True,viewport={'width':1366,'height':960})
    page=ctx.new_page();page.set_default_timeout(20000)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def button(label):page.get_by_role('button',name=label,exact=True).first.click()
    def nav(label):
        if page.locator('#menu').is_visible():button('Open navigation')
        page.get_by_role('navigation').get_by_role('link',name=label,exact=True).click()
    def scenario(label):page.get_by_label('Demo scenario',exact=True).select_option(label=label)
    def check(text,sel='body'):
        if sel=='#stateBadge':
            from playwright.sync_api import expect
            expect(page.locator(sel)).to_have_text(text,timeout=20000)
        else:
            page.locator(sel).get_by_text(text,exact=True).first.wait_for()
    def fits():assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),page.viewport_size
    try:
        page.goto(url+'/#overview',wait_until='domcontentloaded');check('Warning','#stateBadge');fits()
        button('Select J-04');check('Normal','#stateBadge')
        button('Select J-03');check('Warning','#stateBadge');nav('Bolt assembly')
        button('Assembled');button('Rotate left')
        assert page.locator('#metal').get_attribute('src')=='parts/0-11.webp'
        button('FSR402');page.get_by_role('dialog').get_by_text('FSR402 · Pressure').wait_for();page.keyboard.press('Escape')
        nav('Overview');button('Toggle theme');assert page.locator('html.dark').count()
        for label,status in [('Baseline drift','Warning'),('Critical drop','Critical'),('Sensor offline','Offline'),('Normal','Normal'),('High vibration','Warning')]:
            scenario(label);check(status,'#stateBadge')
        nav('Alert centre');button('Acknowledge');check('Acknowledged','.list')
        page.reload();check('Acknowledged','.list')
        page.add_init_script("""window.Notification=class {static permission='granted';static requestPermission(){return Promise.resolve('granted')}constructor(title){window.lastNotice=title}}""")
        page.reload();button('Enable notifications');check('Disable notifications')
        scenario('Critical drop');page.wait_for_function("window.lastNotice?.includes('Critical')")
        print('PASS assembly, theme, scenarios, acknowledgment persistence, mock notification')
        nav('Calibration');button('Clear baseline');scenario('Normal');nav('Overview');check('Pending','#stateBadge')
        nav('Calibration');scenario('Normal');scenario('Normal');scenario('Normal');button('Capture baseline')
        page.locator('[name=warn]').fill('20');button('Save settings');page.locator('#limitError').get_by_text('Critical values',exact=False).wait_for()
        button('Use defaults');nav('Overview');scenario('Normal');check('Normal','#stateBadge')
        button('Pause stream');button('Export report')
        with page.expect_download() as dl:button('Download readings CSV')
        csv=root/'readings.csv';dl.value.save_as(csv);assert 'DEMO,KAV-J-03' in csv.read_text()
        button('Export report')
        with page.expect_download() as dl:button('Download summary and alerts (.txt)')
        assert 'Mean ADC' in dl.value.path().read_text(encoding='utf8')
        button('Demo mode');button('Replay · recorded CSV')
        page.locator('#file').set_input_files(dict(name='bad.csv',mimeType='text/csv',buffer=b'bad'))
        page.get_by_text('Choose a BoltGuard',exact=False).wait_for()
        page.locator('#file').set_input_files(csv);page.get_by_role('button',name='Replay',exact=True).wait_for()
        button('Pause stream');button('Resume stream')
        print('PASS calibration, limits, both downloads, malformed and valid replay')
        for w in [360,390,768,1024,1280]:
            page.set_viewport_size({'width':w,'height':840});fits()
        page.set_viewport_size({'width':390,'height':844})
        for label,route in [('History','history'),('Alert centre','alerts'),('Calibration','calibration'),('UNO Q monitor','device')]:
            nav(label);page.wait_for_url('**/#'+route);fits()
        print('PASS responsive layout')
        def connect():
            page.locator('[name=reader]').fill(reader);button('Connect receiver')
        connect();check('No fresh windows','#health')
        window=dict(v=1,seq=1,uptime=5000,ms=5000,n=500,lo=1770,adc=1810,hi=1860,edges=4,quality='ok')
        data=dict(device='uno-q-01',session='a'*32,t=int(time.time()*1000)-9000,window=window)
        response=ctx.request.post(url+'/api/v1/windows',data=data,headers={'Authorization':'Bearer '+writer})
        assert response.status==201
        connect();check('Receiving','#health');nav('Overview');check('1810 ADC','#metrics')
        check('Offline','#metrics')
        assert 'Simulated stream' not in page.locator('#fresh').inner_text()
        assert not errors,errors
        print('PASS authenticated fixture, stale reading suppression, no demo fallback')
    finally:
        browser.close();server.shutdown();server.server_close();thread.join()
if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp,sync_playwright() as p:run(p,Path(tmp))
