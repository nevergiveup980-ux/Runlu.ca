"""Actual loopback HTTP/API/worker fixture + UI; separate from real DB rollback tests."""
import json,os,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 server=subprocess.Popen(['node','music-studio-tools/free-job-fixture-server.mjs'],cwd=ROOT,stdout=subprocess.PIPE,text=True)
 try:
  port=json.loads(server.stdout.readline())['port']
  with sync_playwright() as p:
   engine=os.environ.get('RUNLU_TEST_ENGINE','chromium');browser=getattr(p,engine).launch(headless=True);page=browser.new_page(viewport={'width':390,'height':844});errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('request',lambda r:requests.append((r.method,r.url,r.headers.get('idempotency-key'))))
   def auth(route):
    assert '/auth/v1/' in route.request.url,'Unexpected cloud request'
    if '/token?' in route.request.url:
     other=route.request.post_data_json.get('email')=='other@example.test';route.fulfill(json={'access_token':'fixture-other' if other else 'fixture-owner','expires_in':3600,'user':{'is_anonymous':False}})
    else:route.fulfill(json={})
   page.route('https://ekrnknlawekeoszzkamd.supabase.co/**',auth)
   page.goto(f'http://127.0.0.1:{port}/music-studio-v2.html');page.locator('[data-runlu-language-select]').select_option('zh')
   def login(email):
    page.locator('#cloud-email').fill(email);page.locator('#cloud-password').fill('fake-fixture-password');page.locator('#cloud-submit').click();page.wait_for_selector('#cloud-account:not([hidden])')
   login('owner@example.test');page.locator('#create-prompt').fill('Original free test duet');page.locator('#create-test-job').click();page.wait_for_function("()=>document.querySelector('#create-job-status').textContent.includes('验证完成')")
   first=page.locator('#create-job-id').inner_text();assert first;assert page.locator('#create-generate').is_disabled();assert page.locator('#songs article').count()==0
   page.locator('#create-test-job').click();page.wait_for_function("()=>!document.querySelector('#create-test-job').disabled");assert page.locator('#create-job-id').inner_text()==first
   posts=[r for r in requests if r[0]=='POST' and '/api/music/jobs' in r[1]];assert len(posts)==2 and posts[0][2]==posts[1][2]
   page.reload();login('owner@example.test');page.locator('#create-job-refresh').click();page.wait_for_selector('#create-job-detail:not([hidden])');assert page.locator('#create-job-id').inner_text()==first
   page.locator('#cloud-logout').click();assert page.locator('#create-job-detail').is_hidden();assert page.locator('#create-job-id').inner_text()==''
   login('other@example.test');page.locator('#create-job-refresh').click();page.wait_for_function("()=>!document.querySelector('#create-job-refresh').disabled");assert page.locator('#create-job-detail').is_hidden();assert page.locator('#create-job-id').inner_text()==''
   assert not errors,errors;assert not any('googleapis' in r[1] for r in requests);browser.close();print(engine+': PASS real loopback API + injected free worker, same-key reuse, refresh/relogin recovery, logout clears task, other user denied, no audio/provider/paid call. Not live Supabase JWT/real iPhone.')
 finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
