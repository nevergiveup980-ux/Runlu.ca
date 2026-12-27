"""Real Chromium probe with synthetic speech, not user music."""
import os
import re
import shutil
import subprocess
import tempfile
import wave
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
    if os.environ.get('RUNLU_UI_ONLY')=='1':
        with wave.open(str(fixture),'wb') as tone:
            tone.setparams((1,2,16000,0,'NONE','not compressed'));tone.writeframes(b'\0\0'*16000*6)
    else:
        subprocess.run(['espeak-ng','-v','en-us','-s','135','-w',str(fixture),'The morning light comes through the window. We begin a new day.'],check=True)
    whole=Path(temp)/'whole.wav'
    # Original synthetic speech repeated with silence padding, two ~13 s windows.
    with wave.open(str(fixture),'rb') as src:
        params=src.getparams();data=src.readframes(src.getnframes())
    seconds=13; padding=b'\0'*max(0,(seconds*params.framerate-params.nframes)*params.sampwidth*params.nchannels)
    with wave.open(str(whole),'wb') as dst:
        dst.setparams(params);dst.writeframes((data+padding)*2)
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
        assert page.locator('#file').is_enabled()
        assert page.locator('#importDraft').is_enabled()
        for value,expected in [('zh','等待主动初始化'),('fr','Non initialisé'),('es','Sin inicializar'),('en','Not initialized')]:
            page.locator('#language').select_option(value)
            assert page.locator('#status').inner_text()==expected
        page.locator('#traditional').click()
        assert page.locator('#status').inner_text()=='等待主動初始化'
        page.locator('#language').select_option('en')
        assert not [u for _,u in requests if u.startswith('http') and not u.startswith('http://127.0.0.1:')]
        # SRT first — even without model or audio. Preserve on later song selection.
        initial=Path(temp)/'early.srt.txt'
        initial.write_text('1\n00:00:00,000 --> 00:00:01,000\nTest draft\n\n2\n00:00:01,000 --> 00:00:02,000\nSecond line\n')
        page.locator('#importDraft').set_input_files(str(initial))
        page.wait_for_function("document.querySelector('#result').value.includes('Test draft')")
        assert page.locator('#repairGaps').is_disabled()
        page.locator('#file').set_input_files(str(whole))
        page.wait_for_function("document.querySelector('#gapList').children.length===1")
        assert 'Test draft' in page.locator('#result').input_value()
        assert page.locator('#repairGaps').is_disabled()
        assert 'Initialize' in page.locator('#repairGate').inner_text()
        # Review and edit without initializing AI, preserving timestamps.
        page.locator('#openReview').click()
        page.locator('#reviewLines button').nth(0).click()
        page.locator('#reviewPlay').click()
        page.wait_for_function("document.querySelectorAll('#reviewLines button')[1].getAttribute('aria-current')==='true'",timeout=10000)
        page.locator('#reviewPlay').click()
        assert page.evaluate("document.querySelector('#audio').paused")
        page.locator('#reviewLines button').nth(1).click()
        page.wait_for_function("Math.abs(document.querySelector('#audio').currentTime-1)<0.05")
        assert page.locator('#reviewLines button').nth(1).get_attribute('aria-current')=='true'
        page.locator('#reviewText').fill('Corrected second line')
        page.locator('#applyReview').click()
        corrected=page.locator('#result').input_value()
        assert '00:00:01,000 --> 00:00:02,000\nCorrected second line' in corrected
        assert '00:00:00,000 --> 00:00:01,000\nTest draft' in corrected
        with page.expect_download() as download:
            page.locator('#reviewExport').click()
        assert download.value.path().read_text()==corrected
        assert download.value.suggested_filename=='RUNLU-lyrics-corrected.srt'
        page.locator('#reviewText').fill('Unsaved')
        page.locator('#discardReview').click()
        assert page.locator('#reviewText').input_value()=='Corrected second line'
        page.locator('#closeReview').click()
        assert page.locator('#reviewBox').is_hidden()
        print('PASS synchronized lyric seek, text-only correction, discard and export before model initialization',flush=True)
        # Actual uncovered interval, manual insert, bounded audition, reject overlap and retime.
        page.locator('#gapList button').first.click()
        assert page.locator('#reviewStart').input_value()=='2.000'
        page.locator('#reviewStart').fill('2.100')
        page.locator('#reviewEnd').fill('3.100')
        page.locator('#reviewText').fill('Manually restored line')
        page.locator('#auditionReview').click()
        page.wait_for_function("document.querySelector('#audio').paused && document.querySelector('#audio').currentTime>=3.1",timeout=10000)
        page.locator('#applyReview').click()
        manual=page.locator('#result').input_value()
        assert '00:00:02,100 --> 00:00:03,100\nManually restored line' in manual
        assert '00:00:01,000 --> 00:00:02,000\nCorrected second line' in manual
        page.locator('#reviewStart').fill('1.500')
        page.locator('#applyReview').click()
        assert page.locator('#result').input_value()==manual
        assert 'overlap' in page.locator('#reviewFeedback').inner_text()
        page.locator('#discardReview').click()
        page.locator('#reviewStart').fill('2.200')
        page.locator('#applyReview').click()
        assert '00:00:02,200 --> 00:00:03,100' in page.locator('#result').input_value()
        page.locator('#closeReview').click()
        print('PASS gap selection, bounded audition, manual insertion, overlap rejection and retiming',flush=True)
        if os.environ.get('RUNLU_UI_ONLY')=='1':
            browser.close()
            server.shutdown()
            raise SystemExit(0)
        # Audio first also works before model initialization.
        page.locator('#file').set_input_files(str(fixture))
        page.wait_for_function("document.querySelector('#audio').readyState>=1")
        assert not page.locator('#result').input_value()
        page.locator('#importDraft').set_input_files(str(initial))
        page.wait_for_function("document.querySelector('#result').value.includes('Test draft')")
        assert page.locator('#recognize').is_disabled()
        page.locator('#init').click()
        try:
            page.wait_for_function("!document.querySelector('#fromPlayhead').disabled||document.querySelector('#status').textContent.includes('failed')||document.querySelector('#status').textContent.includes('Could not initialize')",timeout=240000)
            print('MODEL STATE:',page.locator('#status').inner_text(),flush=True)
            assert not page.locator('#fromPlayhead').is_disabled()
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
            page.locator('#file').set_input_files(str(whole))
            page.wait_for_function("!document.querySelector('#fullSong').disabled")
            page.locator('#fullSong').click()
            page.wait_for_function("!document.querySelector('#fullSong').disabled",timeout=180000)
            print('FULL SONG:',page.locator('#songCount').inner_text(),page.locator('#status').inner_text(),flush=True)
            full_result=page.locator('#result').input_value()
            print('FULL OUTPUT:',full_result,flush=True)
            assert page.locator('#songCount').inner_text().startswith('2 / 2')
            assert page.locator('#status').inner_text().startswith('Full-song draft ready')
            assert ' --> ' in full_result and any(line[0:12]>='00:00:13,000' for line in full_result.splitlines() if ' --> ' in line)
            with page.expect_download() as download:
                page.locator('#export').click()
            assert download.value.path().read_text()==full_result
            # Import only first-window cues and repair second window, without re-running the first.
            blocks=full_result.strip().split('\n\n')
            first=[block for block in blocks if block.splitlines()[1].split(' --> ')[0]<'00:00:13,000']
            partial=Path(temp)/'partial.srt.txt'
            partial.write_text('\n\n'.join(first)+'\n')
            page.locator('#importDraft').set_input_files(str(partial))
            page.wait_for_function("document.querySelector('#gapList').children.length>=1")
            assert page.locator('#gapList button').first.inner_text().startswith('#1')
            imported=page.locator('#result').input_value()
            page.locator('#repairGaps').click()
            page.wait_for_function("!document.querySelector('#fullSong').disabled",timeout=180000)
            repaired=page.locator('#result').input_value()
            print('REPAIR:',page.locator('#status').inner_text(),page.locator('#songCount').inner_text(),flush=True)
            print('REPAIRED:',repaired,flush=True)
            assert all('\n'.join(b.splitlines()[1:]) in repaired for b in imported.strip().split('\n\n'))
            assert any(line.split(' --> ')[0]>='00:00:13,000' for line in repaired.splitlines() if ' --> ' in line)
            assert page.locator('#status').inner_text().startswith('Repair pass finished')
            # Re-import baseline and perform contextual third pass + one strict fallback on residual gaps.
            page.locator('#importDraft').set_input_files(str(partial))
            page.wait_for_function("!document.querySelector('#thirdPass').disabled")
            page.locator('#thirdPass').click()
            page.wait_for_function("!document.querySelector('#fullSong').disabled",timeout=180000)
            third=page.locator('#result').input_value()
            assert page.locator('#status').inner_text().startswith('Third-pass draft ready')
            assert all('\n'.join(b.splitlines()[1:]) in third for b in imported.strip().split('\n\n'))
            assert len(third.strip().split('\n\n'))>len(imported.strip().split('\n\n'))
            assert 'New cues' in page.locator('#thirdSummary').inner_text()
            with page.expect_download() as third_download:
                page.locator('#export').click()
            assert third_download.value.suggested_filename=='RUNLU-ASR-third-pass-draft.srt'
            assert third_download.value.path().read_text()==third
            page.locator('#draftReview').click()
            assert page.locator('#reviewLines').get_by_text('New · review',exact=True).count()>0
            print('PASS contextual third pass, new cue markers, preserved baseline and distinct SRT export',flush=True)
            # Fourth pass: import baseline with two intentionally meaningless symbols.
            quality_input=Path(temp)/'quality.srt.txt'
            quality_input.write_text(imported+'\n99\n00:00:20,000 --> 00:00:20,040\n(\n\n100\n00:00:20,500 --> 00:00:21,000\n)\n')
            page.locator('#importDraft').set_input_files(str(quality_input))
            page.wait_for_function("!document.querySelector('#fourthPass').disabled")
            page.locator('#fourthPass').click()
            page.wait_for_function("!document.querySelector('#fullSong').disabled",timeout=180000)
            quality=page.locator('#result').input_value()
            assert page.locator('#status').inner_text().startswith('Quality-pass draft ready')
            assert all('\n'.join(b.splitlines()[1:]) in quality for b in imported.strip().split('\n\n'))
            assert 'Symbols removed 2' in page.locator('#fourthSummary').inner_text()
            with page.expect_download() as quality_download:
                page.locator('#export').click()
            assert quality_download.value.suggested_filename=='RUNLU-ASR-fourth-pass-draft.srt'
            assert quality_download.value.path().read_text()==quality
            with page.expect_download() as report_download:
                page.locator('#fourthReport').click()
            import json
            report=json.loads(report_download.value.path().read_text())
            assert report['version']=='007Y' and report['state']=='done'
            assert len(report['removed'])==2 and len(report['windows'])>0
            assert all('raw' in w and 'enhanced' in w and 'accepted' in w for w in report['windows'])
            assert report_download.value.suggested_filename=='RUNLU-ASR-fourth-pass-evidence.json'
            print('PASS quality pass symbol filtering, dual actual model inference, baseline preservation, independent SRT and report',flush=True)
            assert not [u for m,u in requests[before:] if u.startswith('http') and not u.startswith('http://127.0.0.1:')],requests[before:]
            assert not [m for m,u in requests if m not in ('GET','HEAD') and u.startswith('http')],requests
            assert not errors,errors
            print('PASS actual local browser recognition and SRT export; no external requests after model initialization',flush=True)
        finally:
            print('FINAL STATE:',page.locator('#status').inner_text(),flush=True)
            browser.close()
    server.shutdown()
