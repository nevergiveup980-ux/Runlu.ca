"""Creation-first UI/draft checks. No provider requests, fake jobs or audio."""
import json,os
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory,gettempdir
from threading import Thread
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as p,TemporaryDirectory() as temp:
   engine=os.environ.get('RUNLU_TEST_ENGINE','chromium');browser=getattr(p,engine).launch(headless=True);page=browser.new_page(viewport={'width':390,'height':844},accept_downloads=True);posts=[];errors=[]
   page.on('request',lambda r:posts.append(r.url) if r.method=='POST' else None);page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(os.environ.get('RUNLU_TEST_BASE_URL',f'http://127.0.0.1:{server.server_port}')+'/music-studio-v2.html');page.locator('[data-runlu-language-select]').select_option('zh')
   assert page.locator('main section').first.get_attribute('id')=='create'
   assert page.locator('#create-generate').is_disabled()
   page.locator('#create-prompt').fill('Original story 原创故事');page.locator('#create-title').fill('My title 原创');page.locator('#create-voice').select_option('duet');page.locator('#create-style').select_option('blues_pop');page.locator('#create-check').click()
   page.wait_for_selector('#create-review:not([hidden])');project=json.loads(page.locator('#create-review-text').text_content());assert project['lyrics_mode']=='from_idea';assert project['prompt']=='Original story 原创故事';assert page.locator('#songs article').count()==0
   for lang,word in [('en','Draft checked'),('fr','Brouillon vérifié'),('es','Borrador revisado'),('zh','检查完成')]:
    page.locator('[data-runlu-language-select]').select_option(lang);page.wait_for_function('(word)=>document.querySelector("#create-status").textContent.includes(word)',arg=word);assert page.locator('#create-prompt').input_value()=='Original story 原创故事';assert json.loads(page.locator('#create-review-text').text_content())==project
   assert page.evaluate('localStorage.getItem("runlu_music_creation_v1")') is None
   page.locator('#create-save').click();page.reload();assert page.locator('#create-title').input_value()=='My title 原创';assert page.locator('#create-prompt').input_value()=='Original story 原创故事';assert page.locator('#create-generate').is_disabled()
   with page.expect_download() as pending:page.locator('#create-export').click()
   target=Path(temp)/'draft.json';pending.value.save_as(target);assert json.loads(target.read_text())['kind']=='runlu-music-creation-draft'
   page.locator('#create-check').click();page.locator('#create-prompt').fill('Changed');assert page.locator('#create-review').is_hidden()
   page.locator('#create-template').click();page.wait_for_function("()=>document.querySelector('#create-lyrics').value.includes('Love still glows')");assert 'Love still glows' in page.locator('#create-lyrics').input_value();assert page.locator('#create-generate').is_disabled();assert not posts and not errors,(posts,errors)
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');page.screenshot(path=str(Path(gettempdir())/'runlu-create-mobile.png'),full_page=True);browser.close();print(engine+': PASS creation-first layout, prompt-only draft, four languages, unchanged authored text, explicit save/reload/export, invalidated review, V2 template, no jobs/audio/POST. Not paid or genuine iPhone generation.')
 finally:server.shutdown();server.server_close()
if __name__=='__main__':main()
