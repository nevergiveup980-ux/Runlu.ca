from pathlib import Path
import re
import shutil

# Bundle the exact tested Season 01 source; only add native bootstrap and offline styling.
def packaged_season(scripts):
    s = (scripts / "season01-preview.html").read_text(encoding="utf-8")
    bridge = (scripts / "native-season.js").read_text(encoding="utf-8")
    def replace_one(old, new):
        nonlocal s
        if s.count(old) != 1:
            raise ValueError(f"Season 01 packaging marker missing/ambiguous: {old}")
        s = s.replace(old, new, 1)
    replace_one('<meta charset="utf-8">', '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">')
    replace_one('width=device-width,initial-scale=1', 'width=device-width,initial-scale=1,viewport-fit=cover')
    # UIKit already insets the WebView. Don't apply the safe-area a second time in CSS.
    replace_one('font:16px system-ui', 'font:-apple-system-body;font-family:system-ui;overflow-wrap:anywhere')
    replace_one('<script>\nconst modules={};', '<script>\n' + bridge + '\nconst modules={};')
    return s


if __name__ == "__main__":
    root=Path(__file__).resolve().parents[3]
    source=(root/'twist.html').read_text()
    target=root/'ios/RUNLUTwist/RUNLUTwist/Web/twist.html'
    style=(Path(__file__).with_name('native-style.css')).read_text()
    bridge=(Path(__file__).with_name('native-storage.js')).read_text()
    source=source.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'">')
    source=source.replace('width=device-width,initial-scale=1','width=device-width,initial-scale=1,viewport-fit=cover')
    source=re.sub(r'<style>[\s\S]*?</style>',lambda _: '<style>'+style+'</style>',source,count=1)
    source=source.replace('<a href="/">RUNLU · 润庐</a>','<strong>RUNLU · 润庐</strong>')
    source=source.replace(' © RUNLU.</p>', ' © RUNLU. <span aria-hidden="true"> · </span><a href="twist-privacy.html">Privacy / 隐私</a><span aria-hidden="true"> · </span><a href="twist-support.html">Support / 支持</a></p>')
    source=source.replace('stays in this browser','stays on this device').replace('仅保存在当前浏览器','仅保存在这台设备上')
    source=source.replace('localStorage.', 'nativeStorage.')
    source=source.replace('"use strict";', '"use strict";\n'+bridge,1)
    # Native sharing never exposes file:// URLs.
    source=source.replace('try{if(navigator.share)', 'if(nativeBridge){nativeBridge.postMessage({type:"share",text:message});return;}try{if(navigator.share)')
    target.write_text(source)
    print('Bundled gameplay synchronized from twist.html')

    shutil.copy2(Path(__file__).with_name("qa-suite.js"),target.with_name("qa-suite.js"))

    target.with_name("season01.html").write_text(packaged_season(Path(__file__).parent), encoding="utf-8")
    print("Bundled offline Season 01 synchronized from season01-preview.html")
