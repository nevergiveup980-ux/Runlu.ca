# SPDX-License-Identifier: GPL-2.0-or-later
"""Run Blender and package verified NC-002 clips, with offline audio and optional OIDN."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
from nc002_motion import Motion, read_scene
from nc002_audio import write_audio
from render import check_frames, verify

HERE = Path(__file__).resolve().parent

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--scene',type=Path,default=HERE/'man-in-the-rain.json')
    p.add_argument('--work',type=Path,required=True)
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--threads',type=int,default=7)
    p.add_argument('--scale',type=int,choices=(25,50,100),default=100)
    p.add_argument('--samples',type=int)
    p.add_argument('--reuse-frames',action='store_true',help='use existing work/frames; the full frame sequence and dimensions are checked')
    p.add_argument('--oidn',type=Path)
    p.add_argument('--use-clean',action='store_true',help='encode the checked work/clean sequence already staged using polish.py')
    p.add_argument('--phone',action='store_true',help='smaller 720p derivative; use a different --out')
    args=p.parse_args()
    if args.use_clean and (args.oidn or not args.reuse_frames):
        p.error('--use-clean requires --reuse-frames and does not run OIDN again')
    c,lib=read_scene(args.scene);r=c['render'];work=args.work.resolve();frames=work/'frames'
    if args.out.exists():p.error('output already exists')
    if any(not shutil.which(x) for x in ('ffmpeg','ffprobe')+(('blender',) if not args.reuse_frames else ())):
        p.error('requires ffmpeg, ffprobe and, for rendering, Blender')
    if not args.reuse_frames:
        if frames.exists() and any(frames.iterdir()):p.error('use an empty frame directory')
        cmd=['blender','-b','-t',str(args.threads),'--factory-startup','--python-exit-code','1','--python',str(HERE/'nc002_engine.py'),
             '--','--scene',str(args.scene.resolve()),'--output',str(frames),'--threads',str(args.threads),'--scale',str(args.scale)]
        if args.samples is not None:cmd+=['--samples',str(args.samples)]
        subprocess.run(cmd,check=True)
    check_frames(frames,c,args.scale)
    if args.oidn:
        subprocess.run([sys.executable,str(HERE/'polish.py'),'--oidn',str(args.oidn.resolve()),'--source',str(frames),
            '--output',str(work/'clean'),'--count',str(c['seconds']*r['fps']),'--blend','.92'],check=True)
    if args.oidn or args.use_clean:
        frames=work/'clean';check_frames(frames,c,args.scale)
    audio=work/'nc002-mix.wav'
    write_audio(audio,c['seconds'],Motion(lib['motion']).footfalls(),seed=c['seed'])
    args.out.parent.mkdir(parents=True,exist_ok=True)
    rw,rh=r['width']*args.scale//100,r['height']*args.scale//100
    w,h=(1280,720) if args.phone else (r['width'],r['height'])
    label='native render' if (w,h)==(rw,rh) else 'upscaled' if w>rw or h>rh else 'downscaled'
    out_params=dict(c,render=dict(r,width=w,height=h))
    cmd=['ffmpeg','-nostdin','-v','error','-n','-framerate',str(r['fps']),'-start_number','1',
         '-i',str(frames/'frame-%04d.png'),'-i',str(audio),'-map','0:v:0','-map','1:a:0',
         '-filter_threads','3','-threads','3','-vf',f'scale={w}:{h}:flags=lanczos:out_color_matrix=bt709,format=yuv420p',
         '-c:v','libx264','-profile:v','high','-preset','fast','-crf','24' if args.phone else '19',
         '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-color_range','tv',
         '-c:a','aac','-ar','48000','-b:a','160k','-movflags','+faststart','-metadata',f"title={c['scene']}",
         '-metadata',f'comment=RUNLU STAGE NC-002; {label}; Blender source {rw}x{rh}',str(args.out)]
    subprocess.run(cmd,check=True)
    print(json.dumps(verify(args.out,out_params),ensure_ascii=False,indent=2))

if __name__=='__main__':main()
