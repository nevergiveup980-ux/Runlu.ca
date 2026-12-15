# SPDX-License-Identifier: GPL-2.0-or-later
"""Optional offline OIDN cleanup for an existing Blender frame sequence."""
import argparse
import concurrent.futures
from pathlib import Path
import subprocess
import tempfile
import time
import numpy as np
from PIL import Image

def work(exe,source,out,blend,deadline):
    while True:
        try:
            with Image.open(source) as im: raw=np.array(im.convert('RGB'))
            break
        except OSError:
            if time.monotonic()>=deadline:raise
            time.sleep(.55)
    h,w,_=raw.shape
    with tempfile.TemporaryDirectory(prefix='nc001-oidn-') as td:
        i=Path(td)/'in.pfm';o=Path(td)/'out.pfm'
        with i.open('wb') as f:
            f.write(f'PF\n{w} {h}\n-1.0\n'.encode())
            f.write((raw[::-1].astype('<f4')/255.0).tobytes())
        subprocess.run([str(exe),'-d','cpu','-q','f','--threads','1','--ldr',str(i),'--srgb','-o',str(o)],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,check=True,timeout=60)
        with o.open('rb') as f:
            if f.readline().strip()!=b'PF' or f.readline().split()!=[str(w).encode(),str(h).encode()]:
                raise ValueError('unexpected OIDN image shape')
            sign=float(f.readline())
            arr=np.frombuffer(f.read(),dtype='<f4' if sign<0 else '>f4').reshape(h,w,3)[::-1]
        if not np.isfinite(arr).all():raise ValueError('non-finite denoiser output')
        buf=np.round(np.clip(arr*(255*blend)+raw*(1-blend),0,255)).astype('uint8')
        tmp=out.with_suffix('.partial')
        Image.fromarray(buf).save(tmp,format='PNG',compress_level=2);tmp.replace(out)

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--oidn',type=Path,required=True,help='path to separately installed OIDN executable')
    p.add_argument('--source',type=Path,required=True);p.add_argument('--output',type=Path,required=True)
    p.add_argument('--count',type=int,default=240);p.add_argument('--blend',type=float,default=.84)
    p.add_argument('--workers',type=int,default=2);p.add_argument('--wait',type=float,default=0,help='seconds to wait for simultaneous Blender render')
    a=p.parse_args()
    if not (0<=a.blend<=1 and 1<=a.workers<=8 and 1<=a.count<=3600 and a.wait>=0):p.error('invalid polish settings')
    if a.source.resolve()==a.output.resolve():p.error('input and output must be distinct')
    a.output.mkdir(parents=True,exist_ok=True)
    if any(a.output.iterdir()):p.error('output directory not empty')
    deadline=time.monotonic()+a.wait;start=time.monotonic()
    def frame(n):
        name=f'frame-{n:04d}.png';work(a.oidn.resolve(),a.source/name,a.output/name,a.blend,deadline);return n
    with concurrent.futures.ThreadPoolExecutor(max_workers=a.workers) as pool:
        for n in pool.map(frame,range(1,a.count+1)):
            if n%24==0 or n==a.count:print(f'{n}/{a.count} frames staged; elapsed {time.monotonic()-start:.1f}s',flush=True)
if __name__=='__main__':main()
