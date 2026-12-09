# SPDX-License-Identifier: GPL-2.0-or-later
"""Offline render, pack and verify a native Blender cinematic clip."""
import argparse
import json
from pathlib import Path
import shutil
import struct
import subprocess
import sys

ROOT = Path(__file__).resolve().parent

def config(path):
    c = json.loads(Path(path).read_text(encoding='utf-8'))
    r = c['render']
    ints = (c['seconds'], r['fps'], r['width'], r['height'], r['samples'])
    if any(type(x) is not int or x < 1 for x in ints) or c['version'] != 1:
        raise ValueError('unsupported scene version or invalid render parameters')
    if c['seconds'] > 60 or r['fps'] > 60 or r['width'] > 3840 or r['height'] > 2160:
        raise ValueError('exceeds NC-001 local render limits')
    if r['width'] % 2 or r['height'] % 2:
        raise ValueError('H.264 yuv420p requires even dimensions')
    return c

def check_frames(directory, c, scale):
    r=c['render']
    expected = [directory/f'frame-{i:04d}.png' for i in range(1,c['seconds']*r['fps']+1)]
    if sorted(directory.glob('frame-*.png')) != expected:
        raise ValueError('missing or unexpected frame files; expected one genuine render per frame')
    for p in expected:
        with p.open('rb') as f: hdr=f.read(24)
        if len(hdr)!=24 or hdr[:8]!=b'\x89PNG\r\n\x1a\n':
            raise ValueError(f'invalid PNG: {p.name}')
        if struct.unpack('>II',hdr[16:24])!=(r['width']*scale//100,r['height']*scale//100):
            raise ValueError(f'wrong size: {p.name}')
    return expected

def verify(path,c):
    r=c['render']
    raw=subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_streams','-show_format','-of','json',str(path)])
    d=json.loads(raw);v=[x for x in d['streams'] if x['codec_type']=='video'];a=[x for x in d['streams'] if x['codec_type']=='audio']
    if len(v)!=1 or len(a)!=1: raise ValueError('need one video and one audio stream')
    v=v[0];a=a[0]
    actual=(v['width'],v['height'],v['r_frame_rate'],int(v['nb_read_frames']),v['codec_name'],v['pix_fmt'],a['codec_name'],a['sample_rate'],a['channels'])
    want=(r['width'],r['height'],f"{r['fps']}/1",c['seconds']*r['fps'],'h264','yuv420p','aac','48000',2)
    if actual!=want or abs(float(d['format']['duration'])-c['seconds'])>.025:raise ValueError(f'unexpected MP4 output: {actual}')
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(path),'-f','null','-'],check=True)
    return d

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--scene',type=Path,default=ROOT/'rainy-night.json')
    p.add_argument('--work',type=Path,required=True)
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--scale',type=int,default=100,choices=(25,50,100),help='25/50 render fewer pixels, then label preview as upscaled')
    p.add_argument('--samples',type=int)
    p.add_argument('--threads',type=int,default=8)
    p.add_argument('--reuse-frames',action='store_true',help='explicitly encode checked frames, without re-rendering')
    a=p.parse_args()
    c=config(a.scene);r=c['render'];a.work=a.work.resolve()
    if not 1<=a.threads<=64 or (a.samples is not None and not 1<=a.samples<=512):p.error('unsafe thread or sample count')
    if any(not shutil.which(x) for x in (['ffmpeg','ffprobe'] if a.reuse_frames else ['blender','ffmpeg','ffprobe'])):p.error('install Blender 4.3+, FFmpeg and FFprobe')
    frames=a.work/'frames';a.work.mkdir(parents=True,exist_ok=True)
    if not a.reuse_frames:
        if frames.exists() and any(frames.iterdir()):p.error('work frames directory is not empty; use a fresh directory or explicitly reuse')
        subprocess.run(['blender','--background','--factory-startup','--python-exit-code','1','--python',str(ROOT/'engine.py'),'--','--scene',str(a.scene.resolve()),'--output',str(frames),'--threads',str(a.threads),'--scale',str(a.scale),'--samples',str(a.samples or r['samples'])],check=True)
    check_frames(frames,c,a.scale)
    wav=a.work/'rain.wav'
    subprocess.run([sys.executable,str(ROOT/'audio.py'),'--output',str(wav),'--seconds',str(c['seconds']),'--seed',str(c['seed'])],check=True)
    a.out.parent.mkdir(parents=True,exist_ok=True)
    vf=f"hqdn3d=2.4:1.8:3.5:3.0,scale={r['width']}:{r['height']}:flags=lanczos:out_color_matrix=bt709,format=yuv420p"
    subprocess.run(['ffmpeg','-nostdin','-n','-v','error','-framerate',str(r['fps']),'-start_number','1','-i',str(frames/'frame-%04d.png'),'-i',str(wav),'-map','0:v:0','-map','1:a:0','-filter_threads','3','-vf',vf,'-af','volume=3dB','-c:v','libx264','-profile:v','high','-level:v','4.1','-preset','fast','-crf','20','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv','-c:a','aac','-ar','48000','-b:a','160k','-movflags','+faststart','-metadata',f"title={c['scene']}",'-metadata',f"comment=RUNLU STAGE NC-001; native render scale {a.scale}%",str(a.out)],check=True)
    print(json.dumps(verify(a.out,c),ensure_ascii=False))
if __name__=='__main__':main()
