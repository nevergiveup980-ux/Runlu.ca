"""Real Chromium regression on HTTP and self-contained file preview; no user media."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from tempfile import TemporaryDirectory
import shutil
import subprocess
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[2]
SRC=Path(__file__).resolve().parent
CHROME=shutil.which('google-chrome') or shutil.which('chromium') or shutil.which('chromium-browser')
assert CHROME, 'Chromium executable is required'
def run(*args):
    subprocess.run(args,check=True)

with TemporaryDirectory() as directory:
    temp=Path(directory)
    tone=SRC/'fixtures/synthetic-tone.mp3'
    movie=SRC/'fixtures/synthetic-movie.mp4'
    quicktime=SRC/'fixtures/synthetic-movie.mov'
    # Fixed, locally generated synthetic fixtures; verify bytes before playback.
    import hashlib
    assert hashlib.sha256(tone.read_bytes()).hexdigest()=='e4cf592afe0349da7f14e8120b087af7b0b6a0b5f916cd30ac48ef9ec15c6460'
    assert hashlib.sha256(movie.read_bytes()).hexdigest()=='5ae6a718e2f7baadafcda3dc0989e63f3736e9167aed7da58bbf09a5fb5843b2'
    assert hashlib.sha256(quicktime.read_bytes()).hexdigest()=='33eb33ca847bd326069195c35fddc86fdf4cbd10a68bc29a62bd4de07131d76f'
    offline=temp/'preview.html'
    run('python3',str(SRC/'build-offline-preview.py'),str(offline))
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
    Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=CHROME,headless=True,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        for url,key in [(f'http://127.0.0.1:{server.server_port}/music/v3/preview.html','runlu_site_language'),(offline.as_uri(),'runlu_music_v3_offline_language')]:
            for width in (390,1280):
                context=browser.new_context(viewport={'width':width,'height':844})
                page=context.new_page()
                errors=[]
                remote=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.on('request',lambda req:remote.append(req.url) if req.url.startswith(('http:','https:')) and not req.url.startswith('http://127.0.0.1:') else None)
                page.goto(url)
                page.locator('#scene').select_option('winter')
                page.locator('#open-lyrics').click()
                assert page.locator('#lyric-tools').evaluate('(d)=>d.open')
                page.locator('#lyrics').fill('hello\nworld')
                page.locator('#prepare').click()
                assert page.locator('#status').inner_text()=='2 lines ready'
                for lang,text,scene,html in [('zh','已准备 2 句歌词','冬雪静落','zh-CN'),('fr','2 lignes prêtes','Neige hivernale','fr'),('es','2 líneas listas','Nieve invernal','es'),('en','2 lines ready','Winter snow','en')]:
                    page.locator('#language').select_option(lang)
                    assert page.locator('#status').inner_text()==text
                    assert page.locator('#scene option:checked').inner_text()==scene
                    assert page.locator('html').get_attribute('lang')==html
                    assert page.locator('#scene').input_value()=='winter'
                page.locator('#traditional').click()
                assert page.locator('#status').inner_text()=='已準備 2 句歌詞'
                assert page.locator('#scene option:checked').inner_text()=='冬雪靜落'
                assert page.locator('#language').input_value()==''
                assert page.evaluate('(key)=>localStorage.getItem(key)',key)=='en'
                page.reload()
                assert page.locator('html').get_attribute('lang')=='zh-Hant'
                page.locator('#language').select_option('en')
                assert page.locator('html').get_attribute('lang')=='en'
                assert page.evaluate("localStorage.getItem('runlu_music_v3_traditional')") is None
                page.locator('#file').set_input_files({'name':'bad.txt','mimeType':'text/plain','buffer':b'no'})
                assert '50 MiB' in page.locator('#status').inner_text()
                page.locator('#language').select_option('fr')
                assert page.locator('#status').inner_text()=='Sélectionnez un MP3 de 50 Mio maximum'
                page.locator('#file').set_input_files(str(tone))
                page.wait_for_function("Number.isFinite(document.querySelector('audio').duration)")
                page.wait_for_function("document.querySelector('#track-status').textContent==='1 titres enregistrés'")
                page.locator('#play-toggle').click()
                page.wait_for_function("document.querySelector('audio').currentTime > 0.3")
                assert page.locator('#song-title').inner_text()=='synthetic-tone'
                assert page.locator('#play-toggle').get_attribute('aria-label')=='Pause'
                page.locator('#immersive').click()
                assert page.locator('body').evaluate("(b)=>b.classList.contains('immersive')")
                page.keyboard.press('Escape')
                assert not page.locator('body').evaluate("(b)=>b.classList.contains('immersive')")
                page.locator('#play-toggle').click()
                assert page.evaluate("document.querySelector('audio').paused")
                page.locator('#seek').evaluate("(r)=>{r.value=200;r.dispatchEvent(new Event('input'));}")
                page.wait_for_function("document.querySelector('audio').currentTime>1")
                page.locator('#play-toggle').click()
                before=page.evaluate("({t:document.querySelector('audio').currentTime,src:document.querySelector('audio').src})")
                page.locator('#scene').select_option('winter')
                page.locator('#traditional').click()
                assert page.locator('#playback-status').inner_text()=='音訊播放中'
                assert page.locator('#scene').input_value()=='winter'
                after=page.evaluate("({t:document.querySelector('audio').currentTime,src:document.querySelector('audio').src,paused:document.querySelector('audio').paused})")
                assert after['t']>=before['t'] and after['src']==before['src'] and not after['paused'],(before,after)
                # Verify moving actual pixels, not merely a changed label.
                page.wait_for_timeout(250)
                image=page.locator('canvas').evaluate('(c)=>c.toDataURL()')
                page.wait_for_function("(prev)=>document.querySelector('canvas').toDataURL()!==prev",arg=image)
                for mode in ('waves','particles','landscape','spring','summer','autumn','winter','cosmos'):
                    page.locator('#scene').select_option(mode)
                    assert page.locator('#scene').input_value()==mode
                # Muted cinematic motion must follow music without replacing the audio or the standalone cinema.
                page.locator('#background-tools summary').click()
                page.locator('#background-file').set_input_files({'name':'background.mov','mimeType':'video/quicktime','buffer':quicktime.read_bytes()})
                page.wait_for_function("!document.querySelector('#background-video').hidden&&!document.querySelector('#background-video').paused")
                # Require decoded frame progress, not just a play flag.
                page.wait_for_function("document.querySelector('#background-status').textContent.includes('跟隨歌曲')")
                assert page.evaluate('''async()=>{const v=document.querySelector('#background-video');if(!v.requestVideoFrameCallback)return v.currentTime>0;return await new Promise(resolve=>{const timeout=setTimeout(()=>resolve(false),3000);v.requestVideoFrameCallback((_,first)=>v.requestVideoFrameCallback((_,next)=>{clearTimeout(timeout);resolve(next.presentedFrames>first.presentedFrames&&next.mediaTime!==first.mediaTime)}))})}''')
                assert page.evaluate("document.querySelector('#background-video').muted&&document.querySelector('#background-video').loop&&!document.querySelector('audio').paused")
                assert page.locator('audio').evaluate('(a)=>a.src')==before['src']
                page.locator('#play-toggle').click()
                page.wait_for_function("document.querySelector('audio').paused&&document.querySelector('#background-video').paused")
                page.evaluate("document.querySelector('audio').currentTime=document.querySelector('#background-video').duration+0.9")
                page.wait_for_function("Math.abs(document.querySelector('#background-video').currentTime-0.9)<0.4")
                # Simulate mobile browser denial; the explicit tap must recover without clearing the film.
                page.evaluate("()=>{const v=document.querySelector('#background-video');v.normalPlay=v.play.bind(v);v.play=()=>Promise.reject(new DOMException('blocked','NotAllowedError'))}")
                page.locator('#play-toggle').click()
                page.wait_for_function("!document.querySelector('#background-resume').hidden")
                page.wait_for_function("document.querySelector('#background-status').textContent.includes('啟動動態畫面')")
                page.evaluate("()=>{const v=document.querySelector('#background-video');v.play=v.normalPlay}")
                page.locator('#background-resume').click()
                page.wait_for_function("!document.querySelector('#background-video').paused")
                page.wait_for_function("document.querySelector('#background-status').textContent.includes('跟隨歌曲')")
                assert page.evaluate("document.querySelector('#background-video').muted")
                source=page.locator('#background-video').evaluate('(v)=>v.src')
                page.locator('#background-file').set_input_files({'name':'bad.txt','mimeType':'text/plain','buffer':b'invalid background'})
                assert page.locator('#background-video').evaluate('(v)=>v.src')==source
                page.locator('#scene').select_option('winter')
                assert page.locator('#background-video').is_hidden()
                assert page.evaluate("!document.querySelector('audio').paused")
                page.evaluate("document.querySelector('audio').currentTime=1")
                # Mark two lyric lines while playing; estimated timeline must display on seek.
                page.locator('#lyric-tools summary').click()
                page.locator('#lyrics').fill('hello\nworld')
                page.locator('#prepare').click()
                page.locator('#mark').click()
                page.wait_for_timeout(150)
                page.locator('#mark').click()
                page.locator('#finish').click()
                assert page.locator('#status').inner_text()=='預估時間軸已產生'
                page.wait_for_function("document.querySelector('#cue').textContent==='world'")
                page.wait_for_function("parseFloat(document.querySelector('#cue span').style.getPropertyValue('--progress'))>0")
                assert page.locator('#cue span').count()==1
                # Local plain-text draft starts and ends at supplied bounds; export is line timing only.
                page.evaluate("document.querySelector('audio').pause()")
                page.locator('#lyrics').fill('春\n秋')
                page.locator('#draft-start').fill('1')
                page.locator('#draft-end').fill('3')
                page.once('dialog',lambda dialog:dialog.accept())
                page.locator('#draft-lyrics').click()
                assert '預估初稿' in page.locator('#lyric-draft-status').inner_text()
                page.evaluate("document.querySelector('audio').currentTime=2.5")
                page.wait_for_function("document.querySelector('#cue').textContent==='秋'")
                with page.expect_download() as download:
                    page.locator('#export-lyric-srt').click()
                srt=download.value.path().read_text(encoding='utf-8')
                assert '00:00:01,000 --> 00:00:02,000' in srt and '秋' in srt
                # Invalid range preserves current usable draft.
                page.locator('#draft-end').fill('0')
                page.locator('#draft-lyrics').click()
                assert page.locator('#cue').inner_text()=='秋'
                # Timed local lyrics: exact supplied Chinese character timings, user offset, SRT gaps, invalid import preserves current timeline.
                page.locator('#lyrics-file').set_input_files({'name':'test.lrc','mimeType':'text/plain','buffer':'[00:01.00]<00:01.00>春<00:01.80>來<00:02.50>\n[00:03.00]'.encode()})
                page.wait_for_function("document.querySelector('#status').textContent.includes('使用檔案逐字時間點')")
                page.evaluate("document.querySelector('audio').currentTime=1.4")
                page.wait_for_function("document.querySelector('#cue').textContent==='春來'&&Math.abs(parseFloat(document.querySelector('#cue span').style.getPropertyValue('--progress'))-50)<2")
                page.locator('#lyric-later').click()
                assert page.locator('#lyric-offset').inner_text()=='+0.25 s'
                page.wait_for_function("parseFloat(document.querySelector('#cue span').style.getPropertyValue('--progress'))<25")
                page.locator('#lyric-reset').click()
                page.wait_for_function("Math.abs(parseFloat(document.querySelector('#cue span').style.getPropertyValue('--progress'))-50)<2")
                page.locator('#play-toggle').click()
                page.wait_for_function("parseFloat(document.querySelector('#cue span').style.getPropertyValue('--progress'))>55")
                page.evaluate("document.querySelector('audio').pause()")
                page.locator('#lyrics-file').set_input_files({'name':'test.srt','mimeType':'text/plain','buffer':b'1\n00:00:01,000 --> 00:00:02,000\nhello\n\n2\n00:00:03,000 --> 00:00:04,000\nworld'})
                page.wait_for_function("document.querySelector('#status').textContent.includes('預估逐字掃色')")
                page.evaluate("document.querySelector('audio').currentTime=2.5")
                page.wait_for_function("document.querySelector('#cue').textContent===''")
                page.locator('#lyrics-file').set_input_files({'name':'bad.lrc','mimeType':'text/plain','buffer':b'not timed'})
                page.wait_for_function("document.querySelector('#status').textContent.includes('載入失敗')")
                page.evaluate("document.querySelector('audio').currentTime=3.2")
                page.wait_for_function("document.querySelector('#cue').textContent==='world'")
                page.locator('#lyric-later').click()
                page.locator('#lyric-archive-save').click()
                page.wait_for_function("document.querySelector('#lyric-archive-status').textContent==='歌詞與偏移已儲存於本機'")
                page.locator('#open-cinema').click()
                assert page.locator('#movie-tools').evaluate('(d)=>d.open')
                page.locator('#movie').set_input_files(str(movie))
                page.wait_for_function("Number.isFinite(document.querySelector('#video').duration)")
                page.evaluate("document.querySelector('#video').play()")
                page.wait_for_function("document.querySelector('#video').currentTime>0.2")
                assert page.evaluate("document.querySelector('audio').paused&&!document.querySelector('#video').muted")
                # Batch import genuine MOV plus MP4, with an invalid file. Current movie keeps playing.
                assert page.locator('#movie').get_attribute('multiple') is not None
                old_movie=page.locator('#video').evaluate('(v)=>v.src')
                page.locator('#movie').set_input_files([
                    {'name':'portrait-preview.mov','mimeType':'video/quicktime','buffer':quicktime.read_bytes()},
                    {'name':'second-film.mp4','mimeType':'video/mp4','buffer':movie.read_bytes()},
                    {'name':'bad.txt','mimeType':'text/plain','buffer':b'invalid movie file'}])
                assert page.locator('#movie-list option').count()==4
                assert page.locator('#movie-import').inner_text()=='已匯入 2 部 · 略過 1 部 · 清單共 3 部'
                assert page.locator('#video').evaluate('(v)=>v.src')==old_movie
                assert page.evaluate("!document.querySelector('#video').paused")
                page.locator('#movie-next').click()
                page.wait_for_function("Number.isFinite(document.querySelector('#video').duration)&&document.querySelector('#movie-name').textContent==='portrait-preview.mov'")
                page.wait_for_function("document.querySelector('#video').currentTime>0.2")
                assert page.evaluate("document.querySelector('audio').paused&&!document.querySelector('#video').muted")
                page.locator('#movie-list').select_option(label='second-film.mp4')
                page.wait_for_function("document.querySelector('#video').currentTime>0.2")
                assert page.locator('#movie-name').inner_text()=='second-film.mp4'
                assert page.locator('#movie-next').is_disabled()
                page.locator('#movie-prev').click()
                page.wait_for_function("document.querySelector('#video').currentTime>0.2")
                assert page.locator('#movie-name').inner_text()=='portrait-preview.mov'
                old_movie=page.locator('#video').evaluate('(v)=>v.src')
                page.locator('#movie').set_input_files({'name':'bad.txt','mimeType':'text/plain','buffer':b'invalid movie file'})
                assert page.locator('#video').evaluate('(v)=>v.src')==old_movie
                assert page.locator('#movie-status').inner_text()=='請選擇不超過 512 MiB 的 MP4 或 MOV'
                page.locator('#movie-remove').click()
                assert page.locator('#movie-list option').count()==3
                assert page.locator('#movie-name').inner_text()=='second-film.mp4'
                page.wait_for_function("Number.isFinite(document.querySelector('#video').duration)")
                page.locator('#movie-save').click()
                page.wait_for_function("document.querySelector('#movie-save-status').textContent==='電影已收藏至本機'")
                assert page.locator('#movie-save').is_disabled()
                assert page.locator('#movie-storage').inner_text().startswith('已收藏 1 部')
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                # A second import persists separately; close the page and reopen the same origin.
                assert page.locator('#file').get_attribute('multiple') is not None
                # Start the first song again before importing several files at once.
                page.locator('#play-toggle').click()
                page.wait_for_function("!document.querySelector('audio').paused")
                source=page.locator('audio').evaluate("(a)=>a.src")
                page.locator('#file').set_input_files([
                    {'name':'second.mp3','mimeType':'audio/mpeg','buffer':tone.read_bytes()},
                    {'name':'skip.txt','mimeType':'text/plain','buffer':b'not mp3'},
                    {'name':'third.mp3','mimeType':'audio/mpeg','buffer':tone.read_bytes()}])
                page.wait_for_function("document.querySelector('#tracks').options.length===4&&!document.querySelector('#tracks').disabled")
                assert page.locator('#import-status').inner_text()=='已儲存 2 首 · 略過 1 首 · 失敗 0 首'
                assert page.locator('audio').evaluate("(a)=>a.src")==source
                assert page.evaluate("!document.querySelector('audio').paused")
                assert page.locator('#song-title').inner_text()=='synthetic-tone'
                page.wait_for_function("document.querySelector('#tracks').options.length===4&&!document.querySelector('#tracks').disabled")
                # Bind one saved film to two different stable song IDs. No duplicate movie bytes.
                page.locator('#background-tools summary').click() if not page.locator('#background-tools').evaluate('(d)=>d.open') else None
                page.locator('#background-saved').select_option(label='second-film.mp4')
                page.locator('#background-bind').click()
                page.wait_for_function("document.querySelector('#binding-status').textContent==='音畫關聯已儲存於本瀏覽器'")
                page.wait_for_function("document.querySelector('#background-name').textContent==='second-film.mp4'")
                assert page.evaluate("!document.querySelector('audio').paused")
                page.locator('#tracks').select_option(label='second.mp3')
                assert page.locator('#background-video').is_hidden()
                assert page.locator('#lyrics').input_value()==''
                assert page.locator('#lyric-offset').text_content()=='0.00 s'
                page.locator('#tracks').select_option(label='third.mp3')
                page.locator('#background-saved').select_option(label='second-film.mp4')
                page.locator('#background-bind').click()
                page.wait_for_function("document.querySelector('#background-name').textContent==='second-film.mp4'")
                page.locator('#tracks').select_option(label='synthetic-tone.mp3')
                page.wait_for_function("document.querySelector('#background-name').textContent==='second-film.mp4'")
                page.wait_for_function("document.querySelector('#lyric-archive-status').textContent==='已恢復收藏歌詞和偏移'")
                assert page.locator('#lyric-offset').text_content()=='+0.25 s'
                assert 'world' in page.locator('#lyrics').input_value()
                assert page.locator('#movie-list option').count()==3
                context=page.context
                reopened=context.new_page()
                reopened.on('pageerror',lambda e:errors.append(str(e)))
                reopened.on('request',lambda req:remote.append(req.url) if req.url.startswith(('http:','https:')) and not req.url.startswith('http://127.0.0.1:') else None)
                page.close()
                page=reopened
                page.goto(url)
                page.wait_for_function("document.querySelector('#movie-list').options.length===2")
                assert page.locator('#movie-list option').last.inner_text()=='second-film.mp4 · 已收藏'
                assert page.locator('#video').is_hidden()
                page.wait_for_function("document.querySelector('#song-title').textContent==='third'&&document.querySelector('#background-name').textContent==='second-film.mp4'")
                assert page.locator('#background-video').evaluate('(v)=>v.muted')
                page.locator('#tracks').select_option(label='synthetic-tone.mp3')
                page.wait_for_function("document.querySelector('#background-name').textContent==='second-film.mp4'&&document.querySelector('#lyric-archive-status').textContent==='已恢復收藏歌詞和偏移'")
                assert page.locator('#lyric-offset').text_content()=='+0.25 s'
                page.wait_for_function("Number.isFinite(document.querySelector('audio').duration)")
                page.evaluate("document.querySelector('audio').currentTime=3.5")
                page.wait_for_function("document.querySelector('#cue').textContent==='world'")
                page.locator('#lyric-tools summary').click()
                film_source=page.locator('#background-video').evaluate('(v)=>v.src')
                page.once('dialog',lambda d:d.accept())
                page.locator('#lyric-archive-clear').click()
                assert page.locator('#lyrics').input_value()==''
                assert page.locator('#background-video').evaluate('(v)=>v.src')==film_source
                page.locator('#movie-list').select_option('0')
                page.wait_for_function("Number.isFinite(document.querySelector('#video').duration)")
                page.evaluate("document.querySelector('#video').play()")
                page.wait_for_function("document.querySelector('#video').currentTime>0.1")
                page.once('dialog',lambda d:d.dismiss())
                page.locator('#movie-remove').click()
                assert page.locator('#movie-list option').count()==2
                page.once('dialog',lambda d:d.accept())
                page.locator('#movie-remove').click()
                page.wait_for_function("document.querySelector('#movie-list').options.length===1")
                assert page.locator('#background-video').is_hidden()
                page.locator('#tracks').select_option(label='synthetic-tone.mp3')
                assert page.locator('#background-video').is_hidden()
                page.wait_for_function("document.querySelector('#tracks').options.length===4")
                page.wait_for_function("Number.isFinite(document.querySelector('audio').duration)")
                assert page.evaluate("document.querySelector('audio').paused")
                page.locator('#tracks').select_option(label='synthetic-tone.mp3')
                page.locator('#next').click()
                page.wait_for_function("document.querySelector('#song-title').textContent==='second'")
                page.wait_for_function("document.querySelector('audio').currentTime>0.1")
                page.locator('#previous').click()
                page.wait_for_function("document.querySelector('#song-title').textContent==='synthetic-tone'")
                page.wait_for_function("document.querySelector('audio').currentTime>0.1")
                page.locator('#play-toggle').click()
                page.locator('#play-mode').select_option('loopOne')
                assert page.locator('#play-mode').input_value()=='loopOne'
                page.locator('#play-mode').select_option('order')
                page.locator('#play-toggle').click()
                page.wait_for_function("document.querySelector('audio').currentTime>0.3")
                page.once('dialog',lambda d:d.dismiss())
                page.locator('#remove-track').click()
                assert page.locator('#tracks option').count()==4
                page.once('dialog',lambda d:d.accept())
                page.locator('#remove-track').click()
                page.wait_for_function("document.querySelector('#tracks').options.length===3")
                page.reload()
                page.wait_for_function("document.querySelector('#tracks').options.length===3")
                assert page.locator('#tracks option').last.inner_text()=='third.mp3'
                assert page.locator('#tracks option').nth(1).inner_text()=='second.mp3'
                page.locator('#background-tools summary').click()
                page.locator('#background-file').set_input_files(str(movie))
                page.wait_for_function("!document.querySelector('#background-save-bind').disabled")
                page.locator('#background-save-bind').click()
                page.wait_for_function("document.querySelector('#binding-status').textContent==='音畫關聯已儲存於本瀏覽器'")
                page.wait_for_function("document.querySelector('#movie-list').options.length===2")
                page.locator('#background-unbind').click()
                assert page.locator('#background-video').is_hidden()
                assert page.locator('#movie-list option').count()==2
                assert not errors,errors
                assert not remote,remote
                context.close()
                print(f'PASS {key} at {width}px: five languages, preference, MP3, changing canvas pixels, eight scenes, lyric marks and sweep, batch original-audio MP4 and QuickTime MOV, movie queue switching/removal, opt-in movie save and restore, silent looping cinematic background, reopened library, deletion, custom transport, batch import with invalid file, active playback retained, immersion, previous/next, layout, no external requests',flush=True)
        # Inject the actual failure mode: IndexedDB inaccessible in an otherwise live page.
        for cache_available,write_blocked in ((True,False),(False,False),(True,True)):
            persistent=cache_available and not write_blocked
            context=browser.new_context(viewport={'width':390,'height':844})
            context.add_init_script("Object.defineProperty(window,'indexedDB',{get(){throw new DOMException('blocked','SecurityError')}});")
            if not cache_available:
                context.add_init_script("Object.defineProperty(window,'caches',{get(){throw new DOMException('blocked','SecurityError')}});")
            if write_blocked:
                context.add_init_script("Cache.prototype.put=()=>Promise.reject(new DOMException('denied','QuotaExceededError'));")
            page=context.new_page()
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{server.server_port}/music/v3/preview.html')
            page.locator('#file').set_input_files([
                {'name':'一首.mp3','mimeType':'audio/mpeg','buffer':tone.read_bytes()},
                {'name':'second.mp3','mimeType':'audio/mpeg','buffer':tone.read_bytes()}])
            page.wait_for_function("document.querySelector('#tracks').options.length===3&&!document.querySelector('#file').disabled")
            expected='Saved 2 · skipped 0 · failed 0' if persistent else 'Saved 0 · temporary 2 · skipped 0 · failed 0'
            assert page.locator('#import-status').inner_text()==expected
            page.locator('#play-toggle').click()
            page.wait_for_function("document.querySelector('audio').currentTime>0.1")
            page.locator('#next').click()
            page.wait_for_function("document.querySelector('#song-title').textContent==='second'")
            page.wait_for_function("document.querySelector('audio').currentTime>0.1")
            page.locator('#movie').set_input_files({'name':'电影.mov','mimeType':'video/quicktime','buffer':quicktime.read_bytes()})
            page.wait_for_function("Number.isFinite(document.querySelector('#video').duration)")
            if persistent:
                page.locator('#movie-save').click()
                page.wait_for_function("document.querySelector('#movie-save-status').textContent==='Movie saved locally'")
            else:
                if write_blocked:
                    page.locator('#movie-save').click()
                    page.wait_for_function("document.querySelector('#movie-save-status').textContent==='Could not save; movie remains temporary'")
                else:
                    assert page.locator('#movie-save').is_disabled()
                    assert 'unavailable' in page.locator('#movie-storage').inner_text()
                page.evaluate("document.querySelector('#video').play()")
                page.wait_for_function("document.querySelector('#video').currentTime>0.1")
            if not persistent:
                # Reproduce iPhone report: 0 saved songs; movie storage denied; link must still be clickable.
                page.locator('#background-tools summary').click()
                page.locator('#background-file').set_input_files(str(movie))
                page.wait_for_function("!document.querySelector('#background-save-bind').disabled")
                page.locator('#background-save-bind').click()
                page.wait_for_function("document.querySelector('#binding-status').textContent.includes('Linked for this session')")
                page.locator('#tracks').select_option(label='一首.mp3 · Temporary')
                assert page.locator('#background-video').is_hidden()
                page.locator('#background-saved').select_option(label='synthetic-movie.mp4 · Temporary')
                page.locator('#background-bind').click()
                page.wait_for_function("document.querySelector('#background-name').textContent==='synthetic-movie.mp4'")
                page.locator('#tracks').select_option(label='second.mp3 · Temporary')
                page.wait_for_function("document.querySelector('#background-name').textContent==='synthetic-movie.mp4'")
                page.locator('#play-toggle').click()
                page.wait_for_function("!document.querySelector('#background-video').paused")
                page.locator('#background-unbind').click()
                assert page.locator('#background-video').is_hidden()
                page.locator('#tracks').select_option(label='一首.mp3 · Temporary')
                page.wait_for_function("document.querySelector('#background-name').textContent==='synthetic-movie.mp4'")
                page.locator('#lyric-tools summary').click()
                page.wait_for_function("Number.isFinite(document.querySelector('audio').duration)")
                page.locator('#lyrics-file').set_input_files({'name':'test.lrc','mimeType':'text/plain','buffer':b'[00:01.00]local sample\n[00:03.00]'})
                page.wait_for_function("!document.querySelector('#lyric-archive-save').disabled")
                page.locator('#lyric-later').click()
                page.locator('#lyric-archive-save').click()
                assert 'session only' in page.locator('#lyric-archive-status').inner_text()
                page.locator('#tracks').select_option(label='second.mp3 · Temporary')
                assert page.locator('#lyrics').input_value()==''
                page.locator('#tracks').select_option(label='一首.mp3 · Temporary')
                page.wait_for_function("document.querySelector('#lyric-archive-status').textContent==='Session lyrics and offset restored'")
                assert page.locator('#lyric-offset').text_content()=='+0.25 s'
                page.wait_for_function("document.querySelector('#background-name').textContent==='synthetic-movie.mp4'")
                page.locator('#backup-tools summary').click()
                with page.expect_download() as downloaded:
                    page.locator('#backup-export').click()
                assert downloaded.value.suggested_filename=='RUNLU-MUSIC-links.json'
                exported=page.locator('#backup-text').input_value()
                assert '一首.mp3' in exported and 'synthetic-movie.mp4' in exported and 'session:' not in exported
            page.reload()
            page.wait_for_function("document.querySelector('#movie-storage').textContent!=='Opening local library…'")
            assert page.locator('#movie-list option').count()==(2 if persistent else 1)
            if persistent:
                page.locator('#movie-list').select_option('0')
                page.wait_for_function("Number.isFinite(document.querySelector('#video').duration)")
                page.evaluate("document.querySelector('#video').play()")
                page.wait_for_function("document.querySelector('#video').currentTime>0.1")
            page.wait_for_function("document.querySelector('#track-status').textContent!== 'Opening local library…'")
            assert page.locator('#tracks option').count()==(3 if persistent else 1)
            if persistent:
                assert page.locator('#tracks option').nth(1).inner_text()=='一首.mp3'
                page.locator('#play-toggle').click()
                page.wait_for_function("document.querySelector('audio').currentTime>0.1")
            if not persistent:
                page.locator('#backup-tools summary').click()
                page.locator('#backup-file').set_input_files({'name':'links.json','mimeType':'application/json','buffer':exported.encode()})
                page.wait_for_function("document.querySelector('#backup-text').value.includes('RUNLU-MUSIC-SONG-FILM-LINKS')")
                page.locator('#backup-check').click()
                assert 'missing 1' in page.locator('#backup-status').inner_text()
                page.locator('#file').set_input_files([{'name':'一首.mp3','mimeType':'audio/mpeg','buffer':tone.read_bytes()}])
                page.wait_for_function("document.querySelector('#tracks').options.length===2&&!document.querySelector('#file').disabled")
                page.locator('#movie').set_input_files(str(movie))
                page.wait_for_function("document.querySelector('#movie-list').options.length===2")
                page.locator('#backup-check').click()
                assert 'Ready: 1' in page.locator('#backup-status').inner_text()
                page.locator('#backup-restore').click()
                assert 'Restored 1 (1 temporary)' in page.locator('#backup-status').inner_text()
                page.wait_for_function("document.querySelector('#background-name').textContent==='synthetic-movie.mp4'")
                page.locator('#backup-check').click()
                assert 'existing 1' in page.locator('#backup-status').inner_text()
                before_invalid=page.locator('#background-video').evaluate('(v)=>v.src')
                page.locator('#backup-text').fill('{}')
                page.locator('#backup-check').click()
                assert 'Invalid backup' in page.locator('#backup-status').inner_text()
                assert page.locator('#backup-restore').is_disabled()
                assert page.locator('#background-name').text_content()=='synthetic-movie.mp4'
                assert page.locator('#background-video').evaluate('(v)=>v.src')==before_invalid
                assert 'synthetic-movie.mp4' in page.locator('#binding-current').text_content()
            assert not errors,errors
            context.close()
            print('PASS IndexedDB blocked: '+('persistent CacheStorage fallback, Unicode and reopen' if persistent else 'temporary multi-song and film binding fallback with honest reload loss'),flush=True)
        # MP3 metadata scan with generated fixture tags only; no user music.
        def syncsafe(n):
            return bytes([(n>>21)&127,(n>>14)&127,(n>>7)&127,n&127])
        def tagged(text):
            audio=tone.read_bytes()
            if audio[:3]==b'ID3':
                size=0
                for b in audio[6:10]: size=size*128+b
                audio=audio[10+size:]
            payload=b'\x03eng\x00'+text.encode()
            frame=b'USLT'+len(payload).to_bytes(4,'big')+b'\x00\x00'+payload
            return b'ID3\x03\x00\x00'+syncsafe(len(frame))+frame+audio
        context=browser.new_context(viewport={'width':390,'height':844})
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(offline.as_uri())
        page.locator('#file').set_input_files([
            {'name':'embedded-timed.mp3','mimeType':'audio/mpeg','buffer':tagged('[00:01.00]spring\n[00:02.00]autumn')},
            {'name':'embedded-plain.mp3','mimeType':'audio/mpeg','buffer':tagged('sample text\nsecond phrase')},
            {'name':'no-lyrics.mp3','mimeType':'audio/mpeg','buffer':tone.read_bytes()}])
        page.wait_for_function("!document.querySelector('#file').disabled&&document.querySelector('#tracks').options.length===4")
        page.locator('#open-lyrics').click()
        page.wait_for_function("document.querySelector('#embedded-status').textContent.includes('Embedded timing found')")
        page.wait_for_function("!document.querySelector('#lyric-archive-save').disabled")
        page.evaluate("document.querySelector('audio').currentTime=1.2")
        page.wait_for_function("document.querySelector('#cue').textContent==='spring'")
        page.locator('#lyric-later').click()
        page.locator('#lyric-archive-save').click()
        page.locator('#tracks').select_option(label='embedded-plain.mp3')
        page.wait_for_function("document.querySelector('#lyrics').value==='sample text\\nsecond phrase'")
        assert page.locator('#lyric-archive-save').is_disabled()
        page.locator('#tracks').select_option(label='no-lyrics.mp3')
        page.wait_for_function("document.querySelector('#embedded-status').textContent.includes('No embedded lyrics')")
        assert page.locator('#lyrics').input_value()==''
        page.locator('#tracks').select_option(label='embedded-timed.mp3')
        page.wait_for_function("document.querySelector('#lyric-offset').textContent==='+0.25 s'")
        assert not errors,errors
        context.close()
        print('PASS embedded ID3 timed and text lyrics, no lyrics, stored offset preserved',flush=True)
        browser.close()
    server.shutdown()
