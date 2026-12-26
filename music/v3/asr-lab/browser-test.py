"""Real Chromium probe with synthetic speech, not user music."""
import os
import shutil
import subprocess
import tempfile
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
chrome=shutil.which('google-chrome') or shutil.which('chromium') or shutil.which('chromium-browser')
assert chrome,'Chromium required'
with tempfile.TemporaryDirectory() as temp:
    fixture=Path(temp)/'speech.wav'
    subprocess.run(['espeak-ng','-v','en-us','-s','135','-w',str(fixture),'The morning light comes through the window. We begin a new day.'],check=True)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root.parents[2])))
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/music/v3/asr-lab/index.html'
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox'])
        context=browser.new_context(viewport={'width':390,'height':844})
        page=context.new_page();requests=[];errors=[]
        context.on('request',lambda r:requests.append((r.method,r.url)))
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url)
        assert page.locator('#file').is_disabled()
        for value,expected in [('zh','等待主动初始化'),('fr','Non initialisé'),('es','Sin inicializar'),('en','Not initialized')]:
            page.locator('#language').select_option(value)
            assert page.locator('#status').inner_text()==expected
        page.locator('#traditional').click()
        assert page.locator('#status').inner_text()=='等待主動初始化'
        page.locator('#language').select_option('en')
        assert not [u for _,u in requests if u.startswith('http') and not u.startswith('http://127.0.0.1:')]
        page.locator('#init').click()
        try:
            page.wait_for_function("!document.querySelector('#file').disabled||document.querySelector('#status').textContent.includes('failed')||document.querySelector('#status').textContent.includes('Could not initialize')",timeout=240000)
            print('MODEL STATE:',page.locator('#status').inner_text(),flush=True)
            assert not page.locator('#file').is_disabled()
            before=len(requests)
            page.locator('#file').set_input_files(str(fixture))
            assert page.locator('#filename').inner_text()=='speech.wav'
            page.wait_for_function("!document.querySelector('#fromPlayhead').disabled")
            page.evaluate("document.querySelector('#audio').currentTime=0.5")
            page.wait_for_function("Math.abs(document.querySelector('#audio').currentTime-0.5)<0.05")
            page.locator('#fromPlayhead').click()
            assert page.locator('#start').input_value()=='0.5'
            assert not page.locator('#manual').evaluate('(el)=>el.open')
            assert 'primary' in page.locator('#fromPlayhead').get_attribute('class')
            assert page.evaluate("document.querySelector('#audio').paused")
            page.wait_for_function("!document.querySelector('#recognize').disabled",timeout=180000)
            print('RESULT STATE:',page.locator('#status').inner_text(),flush=True)
            result=page.locator('#result').input_value()
            print('MODEL OUTPUT:',result,flush=True)
            assert '-->' in result and result.strip()
            assert page.locator('#windowTime').inner_text().startswith('0.5 – ')
            assert page.locator('#draftStatus').inner_text()=='Review draft'
            assert result.splitlines()[1].split(' --> ')[0] >= '00:00:00,500',result
            with page.expect_download() as download:
                page.locator('#export').click()
            assert download.value.path().read_text()==result
            assert not [u for m,u in requests[before:] if u.startswith('http') and not u.startswith('http://127.0.0.1:')],requests[before:]
            assert not [m for m,u in requests if m not in ('GET','HEAD') and u.startswith('http')],requests
            assert not errors,errors
            print('PASS actual local browser recognition and SRT export; no external requests after model initialization',flush=True)
        finally:
            print('FINAL STATE:',page.locator('#status').inner_text(),flush=True)
            browser.close()
    server.shutdown()
