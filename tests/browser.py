import os
import subprocess
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
base = Path(__file__).resolve().parents[1]
extension = base / 'keep-chrome'
browser = os.environ.get('KEEP_TEST_CHROMIUM')

# Exercise Greek Keep controls alongside the English rich editor.
mock = """<!doctype html><meta charset="utf-8"><header id="gb">
<a aria-label="Λογαριασμός Google: Test (EMAIL)" href="https://accounts.google.com/SignOutOptions">User</a></header>
<article><div id="title" hidden contenteditable="true" aria-label="Τίτλος"></div>
<div aria-label="Take a note…" id="text" contenteditable="true" onclick="document.getElementById('title').hidden=false"></div>
<button onclick="this.parentNode.hidden=true">Κλείσιμο</button></article>"""
sample = 'Hello, world!\n\n# café <b> & "word" 🧩'
rich = mock.split('<article>')[0] + """<div class="h1U9Be-xhiy4 qAWA2">
<article><div><div><div class="IZ65Hb-r4nke-haAclf">
<div role="textbox" id="title" class="vIzZGf-r4nke-YPqjbf" contenteditable="true" hidden></div></div>
<div class="fmcmS-h1U9Be-LS81yb">
<div id="text" role="combobox" contenteditable="false"><p role="presentation"><br></p></div>
<div class="fmcmS-LwH6nd" onmousedown="document.getElementById('title').hidden=false;document.getElementById('text').contentEditable='true'">Take a note…</div>
</div></div><div role="button" onclick="this.closest('article').hidden=true">Close</div></div></article></div>
<div class="IZ65Hb-WsjYwc-nUpftc"><div contenteditable="false" role="textbox">Existing</div></div>
<script>
const heading = document.getElementById('title');
const editor = () => document.getElementById('text');
window.order = [];
document.addEventListener('input', event => {window.order.push(event.target.id)});
document.addEventListener('click', event => {
    if (event.target === editor() && document.activeElement !== heading)
        editor().contentEditable = 'true';
});
heading.addEventListener('focus', () => {
    const replacement = editor().cloneNode(true);
    replacement.contentEditable = 'false';
    editor().replaceWith(replacement);
});
</script>"""
with sync_playwright() as pw:
    for mode in ('rich','match','wrong','manual'):
        with tempfile.TemporaryDirectory(dir=base/'tests') as profile:
            args = [] if mode=='manual' else [f'--disable-extensions-except={extension}',f'--load-extension={extension}']
            ctx = pw.chromium.launch_persistent_context(profile,executable_path=browser or pw.chromium.executable_path,headless=True,
                args=args+['--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],permissions=['clipboard-write','clipboard-read'])
            try:
                def handle(route):
                    url=route.request.url
                    assert '#' not in url, 'The token must stay in the local URL fragment'
                    if url.startswith('http://127.0.0.1:'):
                        return route.continue_()
                    if url.startswith('https://keep.google.com/'):
                        addr='other@example.com' if mode=='wrong' else 'test@example.com'
                        html=rich if mode in ('rich','wrong') else mock
                        return route.fulfill(content_type='text/html; charset=utf-8',body=html.replace('EMAIL',addr))
                    return route.abort()
                ctx.route('**/*',handle)
                ctx.on('weberror',lambda e: print('WEB ERROR',e.error))
                proc = subprocess.Popen(['node',str(base/'tests'/'obsidian.cjs'),'browser'],stdout=subprocess.PIPE,encoding='utf-8')
                try:
                    url=proc.stdout.readline().strip()
                    ctx.on('response', lambda r: print('HTTP',r.status, r.url.split('#')[0]))
                    page=ctx.pages[0]
                    ctx.on('console', lambda e: print(e.type, e.text[:160]))
                    print('tabs',[p.url for p in ctx.pages])
                    page.set_default_timeout(6000)
                    # Browser-created navigation may start before Playwright attaches.
                    # Open an empty tab and let Playwright perform that first navigation.
                    if mode != 'manual':
                        worker = next(iter(ctx.service_workers), None) or ctx.wait_for_event('serviceworker',timeout=8000)
                        worker.evaluate("""() => {
                            const inject = chrome.scripting.executeScript.bind(chrome.scripting);
                            chrome.scripting.executeScript = async options => {
                                try {
                                    const result = await inject(options);
                                    self.debug = JSON.stringify(result);
                                    return result;
                                } catch(e) { self.debug=String(e); throw e; }
                            };
                            const create = chrome.tabs.create.bind(chrome.tabs);
                            chrome.tabs.create = async options => {
                                self.destination = options.url;
                                const ready = new Promise(resolve => self.proceed=resolve);
                                const t = await create({...options, url:'about:blank'});
                                await ready;
                                return t;
                            };
                        }""")
                    page.goto(url)
                    if mode=='manual':
                        page.locator('button').click()
                        page.wait_for_url('https://keep.google.com/**')
                        tab=page
                    else:
                        tab=next((x for x in ctx.pages if x!=page),None) or ctx.wait_for_event('page',timeout=8000)
                        destination = worker.evaluate('self.destination')
                        tab.goto(destination)
                        tab.bring_to_front()
                        worker.evaluate('self.proceed()')
                    tab.wait_for_url('https://keep.google.com/**', timeout=5000)
                    tab.wait_for_selector('#text',state='attached',timeout=3000)
                    tab.wait_for_timeout(2400)
                    print('text',repr(tab.evaluate('document.getElementById("text").innerText')))
                    if mode!='manual': print('worker',worker.evaluate('self.debug'))
                    for _ in range(100):
                        if proc.poll() is not None: break
                        tab.wait_for_timeout(100)
                    msg=proc.communicate(timeout=2)[0]
                    print(mode,msg.strip())
                    assert 'authuser=test%40example.com' in tab.url
                    title,body,hidden=tab.evaluate("() => [document.querySelector('#title').innerText,document.querySelector('#text').innerText,document.querySelector('article').hidden]")
                    if mode in ('match','rich'):
                        assert 'editor closed' in msg and hidden and title=='Trip ideas', (title,body,hidden)
                        if mode=='rich':
                            assert tab.evaluate('window.order[0]')=='title'
                            assert tab.evaluate('window.order.includes("text")')
                        assert tab.locator('#text b').count()==0
                        actual=tab.evaluate("() => {document.querySelector('article').hidden=false;return document.querySelector('#text').innerText}")
                        assert actual.split()==sample.split() and '\n\n' in actual, repr(actual)
                    elif mode=='wrong':
                        assert 'different account' in msg and title=='' and not body.strip()
                    else:
                        assert 'Copied.' in msg
                        assert tab.evaluate('navigator.clipboard.readText()').replace('\r\n','\n')=='Trip ideas\n\n'+sample
                finally:
                    if proc.poll() is None:
                        proc.kill()
                        print('remaining',proc.communicate())
            finally:
                ctx.close()
print('PASS Chromium extension + mock Keep + manual copy')
