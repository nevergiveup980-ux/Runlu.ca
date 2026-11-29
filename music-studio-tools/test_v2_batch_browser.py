"""Private existing MP3 batch regression; never uploads or generates audio."""
import hashlib
import os
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 audio=Path(os.environ['RUNLU_TEST_MP3']).read_bytes()
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
 Thread(target=server.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as p,TemporaryDirectory() as temp:
   engine=os.environ.get('RUNLU_TEST_ENGINE','chromium');assert engine in ('chromium','webkit')
   browser=getattr(p,engine).launch(headless=True)
   context=browser.new_context(accept_downloads=True,**(p.devices['iPhone 13'] if engine=='webkit' else {'viewport':{'width':390,'height':844}}))
   page=context.new_page();posts=[];errors=[]
   page.on('request',lambda r:posts.append(r.url) if r.method=='POST' else None)
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(os.environ.get('RUNLU_TEST_BASE_URL',f'http://127.0.0.1:{server.server_port}')+'/music-studio-v2.html');page.locator('[data-runlu-language-select]').select_option('zh')
   page.wait_for_function("() => document.querySelector('#status').textContent.includes('已就绪')")
   def file(name,body=audio):return {'name':name,'mimeType':'audio/mpeg','buffer':body}
   page.locator('#file').set_input_files(file('original.mp3'));page.locator('#save').click();page.wait_for_selector('#songs article')
   original=page.evaluate("async()=>{const {openLibrary,transact}=await import('/music/v2/library.mjs');const db=await openLibrary();try{return (await transact(db,'readonly',s=>s.getAll()))[0].id;}finally{db.close();}}")
   page.locator('#file').set_input_files([file('First Song.mp3'),file('bad.mp3',b'not mp3'*50),file('第二首.mp3')])
   page.locator('#save').click();page.wait_for_function("() => !document.querySelector('#save').disabled")
   assert page.locator('#songs article').count()==3,page.locator('#status').inner_text()
   assert page.locator('#import-results li').count()==3
   assert '不是 MP3' in page.locator('#import-results li').nth(1).inner_text()
   assert 'First Song · V1' in page.locator('#songs').inner_text();assert '第二首 · V1' in page.locator('#songs').inner_text()
   # Single-file V2 reimport adds a new version without replacing original V1.
   page.locator('#title').fill('When the Lights Go Down');page.locator('#version').select_option('V2');page.locator('#file').set_input_files(file('new.mp3'));page.locator('#save').click();page.wait_for_function("() => !document.querySelector('#save').disabled")
   assert page.locator('#songs article').count()==4
   page.reload();page.wait_for_selector('#songs article');assert page.locator('#songs article').count()==4
   ids=page.evaluate("async()=>{const {openLibrary,transact}=await import('/music/v2/library.mjs');const db=await openLibrary();try{return (await transact(db,'readonly',s=>s.getAll())).map(r=>r.id);}finally{db.close();}}")
   assert original in ids and len(set(ids))==4
   for card in page.locator('#songs article').all():
    a=card.locator('audio');a.evaluate('(a)=>a.load()');page.wait_for_function('(a)=>a.readyState>=1',arg=a.element_handle())
    if os.environ.get('RUNLU_TEST_PLAYBACK')=='1':
     a.evaluate('(a)=>a.play()');page.wait_for_function('(a)=>a.currentTime>0',arg=a.element_handle(),timeout=10000)
     assert page.locator('#songs audio').evaluate_all('(all)=>all.filter(a=>!a.paused).length')==1
     a.evaluate('(a)=>a.pause()')
   card=page.locator('#songs article').filter(has=page.get_by_role('heading',name='第二首 · V1',exact=True))
   with page.expect_download() as pending:card.get_by_role('button',name='Download MP3',exact=True).click()
   d=pending.value;assert d.suggested_filename=='第二首-V1.mp3';target=Path(temp)/'download.mp3';d.save_as(target);assert hashlib.sha256(target.read_bytes()).digest()==hashlib.sha256(audio).digest()
   assert not posts and not errors,(posts,errors)
   browser.close();print(engine+': PASS batch 2 valid/1 invalid, original V1 retained, independent V2, reload, all media metadata, named byte-identical download, zero POST'+('; each song plays and only one at a time' if os.environ.get('RUNLU_TEST_PLAYBACK')=='1' else '; import/metadata/download only, not playback or real iPhone'))
 finally:server.shutdown();server.server_close()
if __name__=='__main__':main()
