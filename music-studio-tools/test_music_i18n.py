"""Four-language music UI regression. Authored text stays unchanged; no paid calls."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]

def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            engine=os.environ.get('RUNLU_TEST_ENGINE','chromium')
            if engine not in ('chromium','webkit'): raise ValueError('Unsupported engine')
            browser=getattr(pw,engine).launch(headless=True)
            page=browser.new_page(viewport={'width':390,'height':844})
            errors=[];posts=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('request',lambda r:posts.append(r.url) if r.method=='POST' else None)
            page.goto(f'http://127.0.0.1:{server.server_port}/music-studio-v2.html')
            page.locator('#title').fill('自写标题 · Mon titre')
            page.locator('[data-runlu-language-select]').select_option('zh')
            page.locator('#recipe-load').click()
            page.wait_for_function("() => !document.querySelector('#recipe-view').hidden")
            lyrics=page.locator('#recipe-lyrics').inner_text();notes=page.locator('#recipe-notes').inner_text()
            for lang,heading in [('en','Turn an idea into a song.'),('fr','Transformez une idée en chanson.'),('es','Convierte una idea en canción.'),('zh','把想法，写成一首歌。')]:
                page.locator('[data-runlu-language-select]').select_option(lang)
                page.wait_for_function('(expected)=>document.querySelector("h1").textContent===expected',arg=heading)
                assert page.locator('#title').input_value()=='自写标题 · Mon titre'
                assert page.locator('#recipe-lyrics').inner_text()==lyrics
                assert page.locator('#recipe-notes').inner_text()==notes
            page.locator('[data-runlu-language-select]').select_option('en')
            page.locator('#file').set_input_files({'name':'bad.mp3','mimeType':'audio/mpeg','buffer':b'not mp3'*100})
            page.locator('#save').click()
            page.wait_for_function("() => document.querySelector('#import-results').textContent.includes('not MP3')")
            page.locator('[data-runlu-language-select]').select_option('fr')
            page.wait_for_function("() => document.querySelector('#import-results').textContent.includes('n’est pas un MP3')")
            assert page.locator('article').count()==0
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.goto(f'http://127.0.0.1:{server.server_port}/music-studio-duet-workshop.html')
            fields=['title','lyrics','prompt','notes','bpm','key']
            page.locator('#title').fill('原创标题 · Original')
            page.locator('#notes').fill('Keep my notes 原文')
            authored={key:page.locator('#'+key).input_value() for key in fields}
            for lang,label in [('en','Song title'),('fr','Titre du morceau'),('es','Título de la canción'),('zh','歌曲名称')]:
                page.locator('[data-runlu-language-select]').select_option(lang)
                page.wait_for_function('(expected)=>document.querySelector("label[for=title]").textContent===expected',arg=label)
                assert {key:page.locator('#'+key).input_value() for key in fields}==authored
            page.locator('#save').click()
            page.wait_for_function("() => document.querySelector('#status').textContent.includes('已保存在此设备')")
            page.locator('[data-runlu-language-select]').select_option('fr')
            page.wait_for_function("() => document.querySelector('#status').textContent.includes('Enregistré localement')")
            page.reload()
            assert page.locator('#title').input_value()==authored['title']
            assert page.locator('#notes').input_value()==authored['notes']
            assert not posts,posts
            assert not errors,errors
            browser.close()
            print(engine+': PASS four UI languages, dynamic errors/save status, unchanged lyrics/prompts/fields, reload, mobile width; zero POST requests. Not real iPhone.')
    finally:
        server.shutdown();server.server_close()
if __name__=='__main__': main()
