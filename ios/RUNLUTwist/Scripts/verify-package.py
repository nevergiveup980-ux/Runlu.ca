from pathlib import Path
import argparse
import json,plistlib,re,runpy
r=Path(__file__).resolve().parents[1]
s=(r/'RUNLUTwist/Web/twist.html').read_text()
assert 'connect-src' not in s and "default-src 'none'" in s
assert not re.search(r'<(?:script|link|img)[^>]+(?:src|href)=[\"\']https?://',s)
# Fail packaging if the bundled gameplay is older than the authoritative web source.
root=r.parents[1]
web=(root/'twist.html').read_text()
for marker in ['function renderOrdering(){','function renderRoute(){','function routeClueSummary(){',
               'function loadSequence(', 'const KEY="runlu-twist-node001-v6"']:
    assert marker in web and marker in s, f'Bundled gameplay is stale: {marker}. Run sync-game.py'
native_style=(r/'Scripts/native-style.css').read_text()
for marker in ['#orderingPieces{grid-template-columns:repeat(2,minmax(0,1fr))}',
               '#routePieces>.buttons:last-child{grid-column:1/-1',
               '#orderingFeedback:focus,#routeFeedback:focus']:
    assert marker in native_style and marker in s, f'Bundled native style is stale: {marker}. Run sync-game.py'
native_bridge=(r/'Scripts/native-storage.js').read_text()
swift=(r/'RUNLUTwist/GameWebView.swift').read_text()
for key in ['runlu-twist-node001-v6','twist-verified-pilot-v1','twist-ordering-v1','twist-route-order-v1']:
    assert all(('"' + key + '"') in item for item in (native_bridge,swift,s)), f'Native storage bridge missing {key}'
season_path = r/'RUNLUTwist/Web/season01.html'
season = season_path.read_text(encoding='utf-8')
package_season = runpy.run_path(str(r/'Scripts/sync-game.py'))['packaged_season']
assert season == package_season(r/'Scripts'), 'Season 01 is stale: run sync-game.py'
assert "default-src 'none'" in season and 'viewport-fit=cover' in season
assert not re.search(r'<(?:script|link|img)[^>]+(?:src|href)=', season)
assert not re.search(r'\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(', season)
assert (r/'Scripts/qa-suite.js').read_bytes() == (r/'RUNLUTwist/Web/qa-suite.js').read_bytes()
assert '"twist.native.season01.snapshot.v1"' in swift
assert '"twist.native.snapshot.v1"' in swift
assert 'type == "season-save", source.lastPathComponent == "season01.html"' in swift
assert 'type == "save", source.lastPathComponent == "twist.html"' in swift
settings = (r/'project.yml').read_text()
pbx = (r/'RUNLUTwist.xcodeproj/project.pbxproj').read_text()
build = re.search(r"CURRENT_PROJECT_VERSION: '([0-9]+)'", settings)[1]
assert set(re.findall(r'CURRENT_PROJECT_VERSION = (\d+);', pbx)) == {build}
for p in [r/'RUNLUTwist/Info.plist',r/'RUNLUTwist/PrivacyInfo.xcprivacy']:
    plistlib.loads(p.read_bytes())
parser = argparse.ArgumentParser(description="Validate bundled TWIST resources and optional archive.")
parser.add_argument("archive", type=Path, nargs="?")
parser.add_argument("--metadata", type=Path, default=r/'Release/app-store-metadata.json',
                    help="Explicit versioned listing file for the candidate (historical metadata stays unchanged).")
args = parser.parse_args()
d=json.loads(args.metadata.read_text())
if args.archive:
    assert d["build"] == build, f'Listing build {d["build"]} does not match project build {build}'
for locale,v in d['localizations'].items():
    for field,limit in [('name',30),('subtitle',30),('promotionalText',170),('description',4000),('keywords',100)]:
        assert len(v[field])<=limit,(locale,field)
assert (r/'RUNLUTwist/Assets.xcassets/AppIcon.appiconset/AppIcon.png').exists()
if args.archive:
    archive=args.archive
    apps=list((archive/'Products/Applications').glob('*.app/Info.plist'))
    assert len(apps)==1,'Expected one application in archive'
    info=plistlib.loads(apps[0].read_bytes())
    assert info['UIDeviceFamily']==[1], 'Release archive must target iPhone only'
    assert info['CFBundleIdentifier']==d['bundleId']
    assert info['CFBundleShortVersionString']==d['version']
    assert info['CFBundleVersion']==build
    print('Actual archive device family, Bundle ID, version and build validated.')
print('Package, property lists, offline dependencies and metadata lengths validated.')
