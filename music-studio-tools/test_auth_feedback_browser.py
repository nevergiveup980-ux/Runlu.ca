"""Reported mobile no-feedback regression. Auth responses are simulated; no mail sent."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as p:
   engine=os.environ.get('RUNLU_TEST_ENGINE','chromium');browser=getattr(p,engine).launch(headless=True);page=browser.new_page(viewport={'width':390,'height':620});state={'mode':'hold'};calls=[];held=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   def auth(route):
    calls.append(route.request.url)
    if state['mode'] in ('hold','timeout'):held.append(route);return
    if state['mode']=='network':route.abort();return
    if state['mode']=='private_error':route.fulfill(status=500,json={'code':'untrusted_private_code','message':'feedback@example.test Fake-password1'});return
    route.fulfill(status=400,json={'code':'email_not_confirmed'})
   page.route('https://ekrnknlawekeoszzkamd.supabase.co/**',auth)
   base=os.environ.get('RUNLU_TEST_BASE_URL',f'http://127.0.0.1:{server.server_port}')
   def ready():
    page.goto(base+'/music-studio-v2.html#cloud-library');page.locator('[data-runlu-language-select]').select_option('zh');page.wait_for_function("()=>document.querySelector('#cloud-login').dataset.authReady==='true'")
   def visible():
    b=page.locator('#cloud-status').bounding_box();assert b and b['y']>=0 and b['y']+b['height']<=620.5,b
    assert page.evaluate("document.activeElement.id==='cloud-status'")
   ready();assert page.locator('#cloud-login').get_attribute('novalidate') is not None
   assert page.evaluate("!document.querySelector('#cloud-login').contains(document.querySelector('#cloud-status'))")
   page.locator('#cloud-submit').click();page.wait_for_function("()=>document.querySelector('#cloud-status').textContent.includes('有效的邮箱')");visible();assert not calls;assert page.locator('#cloud-status').get_attribute('role')=='alert'
   page.locator('#cloud-signup-mode').click();page.locator('#cloud-email').fill('feedback@example.test');page.locator('#cloud-password').fill('short');page.locator('#cloud-confirm').fill('short');page.locator('#cloud-submit').click();page.wait_for_function("()=>document.querySelector('#cloud-status').textContent.includes('至少需要 8')");visible();assert not calls
   def fill(signup=False):
    page.locator('#cloud-email').fill('feedback@example.test');page.locator('#cloud-password').fill('Fake-password1')
    if signup:page.locator('#cloud-confirm').fill('Fake-password1')
   fill(True);page.locator('#cloud-submit').click();page.wait_for_function("()=>document.querySelector('#cloud-submit').disabled");assert '正在创建' in page.locator('#cloud-submit').inner_text();assert page.locator('#cloud-login').get_attribute('aria-busy')=='true';assert len(held)==1
   held.pop().fulfill(json={'user':{'id':'fake'}});page.wait_for_function("()=>!document.querySelector('#cloud-submit').disabled");assert '注册申请已提交' in page.locator('#cloud-status').inner_text();visible()
   state['mode']='unconfirmed';fill();page.locator('#cloud-submit').click();page.wait_for_function("()=>document.querySelector('#cloud-status').textContent.includes('邮箱验证')");visible();assert page.locator('#cloud-auth-detail').is_visible();assert page.locator('#cloud-auth-code').text_content()=='HTTP 400 · email_not_confirmed';assert page.locator('#cloud-account').is_hidden()
   state['mode']='private_error';fill();page.locator('#cloud-submit').click();page.wait_for_function("()=>!document.querySelector('#cloud-submit').disabled");visible();assert page.locator('#cloud-auth-code').text_content()=='HTTP 500 · AUTH_RESPONSE_ERROR';assert 'feedback@example.test' not in page.locator('#cloud-status').inner_text();assert 'Fake-password1' not in page.locator('#cloud-auth-code').text_content()
   state['mode']='network';before=len(calls);fill();page.locator('#cloud-submit').click();page.wait_for_function("()=>document.querySelector('#cloud-auth-code').textContent==='AUTH_NETWORK_ERROR'");visible();page.wait_for_timeout(100);assert len(calls)==before+1
   state['mode']='hold';fill();page.locator('#cloud-submit').click();page.wait_for_function("()=>document.querySelector('#cloud-submit').disabled");page.evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));");assert '结果尚未确认' in page.locator('#cloud-status').inner_text();visible();before=len(calls);held.pop().fulfill(json={'access_token':'fake-old-token','expires_in':3600,'user':{'is_anonymous':False}});page.wait_for_timeout(100);assert page.locator('#cloud-account').is_hidden();assert len(calls)==before
   state['mode']='timeout';page.add_init_script("const original=window.setTimeout.bind(window);window.setTimeout=(f,ms,...args)=>original(f,ms===20000?100:ms,...args);window.__authTimerPatched=true");page.reload();ready();assert page.evaluate('window.__authTimerPatched===true');fill();page.locator('#cloud-submit').click();page.wait_for_function("()=>document.querySelector('#cloud-auth-code').textContent==='AUTH_TIMEOUT'",timeout=5000);visible();assert page.locator('#cloud-submit').is_enabled();assert not errors,errors
   for route in held:
    try:route.abort()
    except Exception:pass
   held.clear()
   blocked=browser.new_page(viewport={'width':390,'height':620});blocked.route('**/music/v2/cloud.mjs',lambda r:r.abort());blocked.goto(base+'/music-studio-v2.html#cloud-library');assert blocked.locator('#cloud-submit').is_disabled();assert blocked.locator('#cloud-status').inner_text();browser.close()
   print(engine+': PASS mobile-visible focused results, explicit empty/short-password validation, delayed request/busy, signup outcome, unconfirmed/HTTP diagnostics without private data, network/timeout no retry, pagehide stale response rejected, module-load fallback. Mock Auth; no real email/account/iPhone.')
 finally:server.shutdown();server.server_close()
if __name__=='__main__':main()
