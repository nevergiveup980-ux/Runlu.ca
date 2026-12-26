"""Local-only, opt-in Whisper.cpp SRT adapter. Requires FFmpeg and an independently installed model."""
import argparse
import re
import subprocess
import tempfile
import wave
from pathlib import Path

TIME = re.compile(r"^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{3})$")
MAX_BYTES = 50 * 1024 * 1024
MAX_SECONDS = 600

def ms(parts):
    h, m, s, fraction = map(int, parts)
    if m >= 60 or s >= 60:
        raise ValueError("Invalid timestamp")
    return ((h * 60 + m) * 60 + s) * 1000 + fraction

def stamp(value):
    seconds, millis = divmod(value, 1000)
    minutes, sec = divmod(seconds, 60)
    hour, minute = divmod(minutes, 60)
    return f"{hour:02}:{minute:02}:{sec:02},{millis:03}"

def validate_srt(text, duration):
    """Keep actual recognized segment starts; clip only minor decoder-end rounding."""
    if not 0 < duration <= MAX_SECONDS or len(text) > 250000:
        raise ValueError("Invalid transcript duration or size")
    limit = int(duration * 1000)
    cues = []
    for block in re.split(r"\n\s*\n", text.replace("\r\n", "\n").strip()):
        lines = block.splitlines()
        if lines and lines[0].strip().isdigit():
            lines.pop(0)
        match = TIME.fullmatch(lines.pop(0).strip()) if lines else None
        body = "\n".join(lines).strip()
        if not match or not body:
            raise ValueError("Empty or invalid recognition result")
        a, b = ms(match.groups()[:4]), ms(match.groups()[4:])
        if a >= limit or b > limit + 500 or a < (cues[-1][1] if cues else 0):
            raise ValueError("Recognition times outside song or overlapping")
        b = min(b, limit)
        if b <= a:
            raise ValueError("Invalid segment interval")
        cues.append((a, b, body))
    if not cues or len(cues) > 5000:
        raise ValueError("No usable recognition results")
    return "\n\n".join(f"{i}\n{stamp(a)} --> {stamp(b)}\n{body}" for i,(a,b,body) in enumerate(cues,1))+"\n", len(cues)

def run(args, *, timeout):
    result = subprocess.run(args, capture_output=True, text=True, timeout=timeout)
    if result.returncode:
        # Avoid echoing private lyrics or filenames in diagnostics.
        raise RuntimeError(f"Local process failed: {Path(args[0]).name}; status {result.returncode}")

def transcribe(source, model, engine, output, language, threads=4):
    if not source.is_file() or not 0 < source.stat().st_size <= MAX_BYTES:
        raise ValueError("Select a local audio file up to 50 MiB")
    if not model.is_file() or not engine.is_file():
        raise ValueError("Local Whisper executable and model are required")
    if output.exists() or output.suffix.lower() != ".srt":
        raise ValueError("Select a new SRT output filename")
    if language not in {"en", "zh", "auto"} or not 1 <= threads <= 8:
        raise ValueError("Unsupported language or thread count")
    with tempfile.TemporaryDirectory(prefix="runlu-asr-") as temp:
        wav = Path(temp) / "input.wav"
        base = Path(temp) / "transcript"
        run(["ffmpeg","-nostdin","-v","error","-i",str(source.resolve()),"-t",str(MAX_SECONDS+1),
             "-vn","-ac","1","-ar","16000","-c:a","pcm_s16le",str(wav)],timeout=90)
        with wave.open(str(wav),"rb") as decoded:
            duration=decoded.getnframes()/decoded.getframerate()
        if not 0 < duration <= MAX_SECONDS:
            raise ValueError("Decoded audio must be at most 10 minutes")
        run([str(engine.resolve()),"-m",str(model.resolve()),"-f",str(wav),"-l",language,
             "-t",str(threads),"-ng","-osrt","-of",str(base)],timeout=180)
        text=base.with_suffix(".srt").read_text(encoding="utf-8-sig")
        srt,count=validate_srt(text,duration)
        with output.open("x",encoding="utf-8") as target:
            target.write(srt)
        return duration,count

if __name__ == "__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("audio",type=Path)
    p.add_argument("--model",type=Path,required=True)
    p.add_argument("--engine",type=Path,required=True)
    p.add_argument("--output",type=Path,required=True)
    p.add_argument("--language",choices=["en","zh","auto"],default="auto")
    p.add_argument("--threads",type=int,default=4)
    args=p.parse_args()
    try:
        duration,count=transcribe(args.audio,args.model,args.engine,args.output,args.language,args.threads)
        print(f"Validated ASR draft: {count} segments, {duration:.3f}s. Review against audio; not exact karaoke timing.")
    except (OSError,ValueError,RuntimeError,subprocess.TimeoutExpired) as error:
        p.exit(1,f"Local transcription stopped: {error}\n")
