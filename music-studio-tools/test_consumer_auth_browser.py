"""Consumer email auth UI with mocked Supabase. No real account/email/provider call."""
import os,json
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as p:
   engine=os.environ.get('RUNLU_TEST_ENGINE','chromium');browser=getattr(p,engine).launch(headless=True);page=browser.new_page(viewport={'width':390,'height':844});calls=[];errors=[];state={'unconfirmed':True,'limited':False,'mail_blocked':False};page.on('pageerror',lambda e:errors.append(str(e)))
   def auth(route):
    r=route.request;calls.append({'url':r.url,'body':r.post_data_json,'headers':r.headers});assert r.headers.get('apikey','').startswith('sb_publishable_')
    if '/signup?' in r.url:
     assert r.post_data_json=={'email':'customer@example.test','password':'Fake-customer-password1'}
     assert 'redirect_to=https%3A%2F%2Frunlu.ca%2Faccount.html' in r.url
     if state['mail_blocked']:route.fulfill(status=400,json={'code':'email_address_not_authorized'})
     else:route.fulfill(json={'user':{'id':'fake-fixture-user'}})
    elif '/token?' in r.url:
     if state['unconfirmed']:route.fulfill(status=400,json={'code':'email_not_confirmed'})
     else:route.fulfill(json={'access_token':'fake-customer-token','expires_in':3600,'user':{'is_anonymous':False}})
    elif '/recover?' in r.url:
     assert r.post_data_json=={'email':'customer@example.test'};assert 'redirect_to=https%3A%2F%2Frunlu.ca%2Faccount.html' in r.url
     if state['limited']:route.fulfill(status=429,json={'code':'over_email_send_rate_limit'})
     else:route.fulfill(json={})
    elif '/logout' in r.url:route.fulfill(json={})
    else:raise AssertionError('Unexpected auth route')
   page.route('https://ekrnknlawekeoszzkamd.supabase.co/**',auth)
   page.route('**/api/music/library?*',lambda route:route.fulfill(json={'items':[],'has_more':False}))
   page.goto(os.environ.get('RUNLU_TEST_BASE_URL',f'http://127.0.0.1:{server.server_port}')+'/music-studio-v2.html');page.locator('[data-runlu-language-select]').select_option('zh');assert not calls
   page.locator('#account-nav').click();assert page.url.endswith('#cloud-library');page.locator('#cloud-signup-mode').click();assert page.locator('#cloud-confirm').is_visible();assert page.locator('#cloud-password').get_attribute('minlength')=='8';page.locator('#cloud-library').screenshot(path=str(Path(gettempdir())/'runlu-consumer-account.png'))
   page.locator('#cloud-email').fill('customer@example.test');page.locator('#cloud-password').fill('Fake-customer-password1');page.locator('#cloud-confirm').fill('Mismatch-password');page.locator('#cloud-submit').click();page.wait_for_function("()=>document.querySelector('#cloud-status').textContent.includes('不一致')");assert not calls
   def signup():
    page.locator('#cloud-password').fill('Fake-customer-password1');page.locator('#cloud-confirm').fill('Fake-customer-password1');page.locator('#cloud-submit').click();page.wait_for_function("()=>!document.querySelector('#cloud-submit').disabled")
   signup();assert page.locator('#cloud-confirm-field').is_hidden();assert '验证邮箱' in page.locator('#cloud-status').inner_text();assert page.locator('#cloud-account').is_hidden();assert page.locator('#cloud-password').input_value()==''
   page.locator('#cloud-password').fill('Fake-customer-password1');page.locator('#cloud-submit').click();page.wait_for_function("()=>document.querySelector('#cloud-status').textContent.includes('邮箱验证')");assert page.locator('#cloud-account').is_hidden()
   state['unconfirmed']=False;page.locator('#cloud-password').fill('Fake-customer-password1');page.locator('#cloud-submit').click();page.wait_for_selector('#cloud-account:not([hidden])');assert 'customer@example.test' in page.locator('#cloud-account').inner_text();assert page.locator('#cloud-auth-modes').is_hidden();assert page.locator('#account-nav').inner_text()=='我的账号'
   page.locator('#cloud-logout').click();page.wait_for_selector('#cloud-login:not([hidden])');page.locator('#cloud-reset').click();page.wait_for_function("()=>document.querySelector('#cloud-status').textContent.includes('如果该邮箱已注册')")
   state['limited']=True;before=len(calls);page.locator('#cloud-reset').click();page.wait_for_function("()=>document.querySelector('#cloud-status').textContent.includes('过于频繁')");assert len(calls)==before+1;assert page.locator('#cloud-reset').is_enabled()
   state['mail_blocked']=True;page.locator('#cloud-signup-mode').click();signup();assert '公众投递' in page.locator('#cloud-status').inner_text()
   for lang,word in [('en','Create account'),('fr','Créer un compte'),('es','Crear cuenta'),('zh','创建账号')]:
    page.locator('[data-runlu-language-select]').select_option(lang);page.wait_for_function('(word)=>document.querySelector("#cloud-signup-mode").textContent===word',arg=word)
   assert page.evaluate('Object.keys(localStorage)')==['runlu_site_language'];assert not errors,errors;assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');browser.close();print(engine+': PASS own-email signup, confirmation mismatch, email verification gate, sign-in/logout, fixed recovery redirect, generic reset response, rate/delivery errors, four languages, no stored credentials. Mocked Auth only; zero real emails/accounts.')
 finally:server.shutdown();server.server_close()
if __name__=='__main__':main()
