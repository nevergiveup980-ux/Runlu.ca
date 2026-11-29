"""Deterministic transport UI/queue regression, not an acoustic/device test."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1]
def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as p:
   engine=os.environ.get('RUNLU_TEST_ENGINE','chromium');browser=getattr(p,engine).launch(headless=True);page=browser.new_page(viewport={'width':390,'height':844})
   page.goto(os.environ.get('RUNLU_TEST_BASE_URL',f'http://127.0.0.1:{server.server_port}')+'/music-studio-v2.html')
   page.locator('[data-runlu-language-select]').select_option('zh')
   page.wait_for_function("()=>document.querySelector('#status').textContent.includes('已就绪')")
   page.evaluate('''async()=>{
    const {addTransport}=await import('/music/v2/transport.mjs');const {connectMedia}=await import('/music/v2/media.mjs');const group=document.querySelector('#songs');group.replaceChildren();window.fixture=[];
    for(const title of ['First song','Second song']){const card=document.createElement('article'),h=document.createElement('h3'),audio=document.createElement('audio');h.textContent=title;audio.src='blob:test-fixture';audio.controls=true;let paused=true;Object.defineProperty(audio,'duration',{get:()=>180});Object.defineProperty(audio,'paused',{get:()=>paused});audio.play=()=>{paused=false;audio.dispatchEvent(new Event('play'));audio.dispatchEvent(new Event('playing'));return Promise.resolve();};audio.pause=()=>{paused=true;audio.dispatchEvent(new Event('pause'));};connectMedia(audio,title,'V1');const t=addTransport(audio,group);card.append(h,audio,t.element);group.append(card);fixture.push({audio,cleanup:t.cleanup});}
   }''')
   a=page.locator('#songs article').nth(0);b=page.locator('#songs article').nth(1)
   a.locator('[data-action=toggle]').click();assert a.locator('.is-playing').count()==1
   page.evaluate('fixture[0].audio.currentTime=175');a.locator('[data-action=forward]').click();assert page.evaluate('fixture[0].audio.currentTime')==180
   page.evaluate('fixture[0].audio.currentTime=5');a.locator('[data-action=back]').click();assert page.evaluate('fixture[0].audio.currentTime')==0
   a.locator('[data-action=repeat]').click();assert page.evaluate('fixture.every(x=>x.audio.loop)')
   a.locator('[data-action=repeat]').click();assert not page.evaluate('fixture.some(x=>x.audio.loop)');assert '全部' in b.locator('[data-action=repeat]').inner_text()
   a.locator('[data-action=next]').click();assert page.evaluate('fixture[0].audio.paused&&!fixture[1].audio.paused');assert a.locator('.is-playing').count()==0
   page.evaluate("fixture[1].audio.dispatchEvent(new Event('ended'))");page.wait_for_function('()=>!fixture[0].audio.paused')
   a.locator('[data-action=repeat]').click();page.evaluate("fixture[0].audio.dispatchEvent(new Event('ended'))");page.wait_for_function('()=>!fixture[1].audio.paused')
   b.locator('[data-action=toggle]').click();assert b.locator('.is-playing').count()==0
   b.locator('[data-action=previous]').click();assert a.locator('.is-playing').count()==1
   page.evaluate("fixture[0].audio.dispatchEvent(new Event('waiting'))");assert a.locator('.is-playing').count()==0
   for button in page.locator('.music-buttons button').all():assert button.bounding_box()['height']>=44
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   page.emulate_media(reduced_motion='reduce');assert a.locator('.music-meter i').first.evaluate('(x)=>getComputedStyle(x).animationName')=='none'
   page.screenshot(path=str(Path(gettempdir())/'runlu-transport-mobile.png'),full_page=True)
   page.evaluate('fixture.forEach(x=>x.cleanup())');browser.close();print(engine+': PASS simulated previous/next, seek bounds, repeat off/one/all, auto-next, animation playing/pause/waiting, 44px controls, mobile width, reduced motion. Not actual audio/iPhone.')
 finally:server.shutdown();server.server_close()
if __name__=='__main__':main()
