"""Prepare short and long reactions from a single local, spoken/laughter recording."""
import argparse
from array import array
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

RATE = 44100
PARTS = {"chuckle": ("短笑", 1.25, 4, 4200),
         "laugh": ("结算爆笑", 4.06, 5, 3200),
         "full": ("从头听", 15, 5, 3200)}
LIMIT = 16 * 1024 * 1024


def convert(opts, data):
    if not shutil.which("ffmpeg"):
        raise ValueError("从单个文件准备笑声需要 FFmpeg。也可在网页导入音频，或指定事先准备好的音效目录。")
    try:
        # MP4 metadata may follow the samples. A seekable output also preserves MP3 gapless tags.
        with TemporaryDirectory(prefix="local-voice-") as t:
            src, dst = Path(t)/"clip.bin", Path(t)/"out.bin"
            src.write_bytes(data)
            opts = [str(src) if item == "pipe:0" else item for item in opts]
            r = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-xerror",
                                "-protocol_whitelist", "file", *opts, str(dst)],
                               capture_output=True, timeout=25)
            result = dst.read_bytes() if dst.is_file() else b""
    except subprocess.TimeoutExpired:
        raise ValueError("音频解码超时。请使用时长较短的音频。") from None
    if r.returncode or not result:
        raise ValueError("无法解码，请检查文件是否含有可播放的音轨。")
    return result


def prepare(source):
    """Strip leading silence, preserve pitch/timing, reduce hot levels and fade the cut."""
    if not source.is_file() or not 0 < source.stat().st_size <= LIMIT:
        raise ValueError("请选择不超过 16 MB 的本地笑声音频。")
    raw = source.read_bytes()
    if not (raw.startswith((b'RIFF', b'OggS', b'ID3', b'fLaC')) or raw[4:8] == b'ftyp'
            or (len(raw) >= 2 and raw[0] == 255 and raw[1] & 224 == 224)):
        raise ValueError("请选择 MP3、WAV、M4A、FLAC、Ogg 或含笑声的 MP4。")
    fmt = {b'RIFF':'wav', b'OggS':'ogg', b'fLaC':'flac'}.get(raw[:4], 'mov' if raw[4:8]==b'ftyp' else 'mp3')
    data = convert(["-f", fmt, "-i", "pipe:0", "-map", "0:a:0", "-t", "30", "-vn", "-ar", str(RATE),
                    "-ac", "1", "-f", "s16le"], raw)
    samples = array("h")
    samples.frombytes(data)
    if sys.byteorder != 'little':
        samples.byteswap()
    first = next((i for i, s in enumerate(samples) if abs(s) >= 260), len(samples))
    if first == len(samples) or len(samples)-first < RATE*.24:
        raise ValueError("没有检测到足够长的笑声。")
    start = max(0, first - round(.025*RATE))
    audio = samples[start:start+15*RATE]
    gain = min(1, 11600/max(map(abs, audio)))
    index, files = {}, {}
    for tag, (name, duration, rank, gap) in PARTS.items():
        cut = audio[:round(duration*RATE)]
        n = len(cut)
        fade = min(n//3, round((.08 if tag != "chuckle" else .060)*RATE))
        for i in range(n):
            cut[i] = round(cut[i]*gain*min(1, (n-i-1)/fade))
        if sys.byteorder != 'little':
            cut.byteswap()
        mp3 = convert(["-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "pipe:0",
                       "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "128k", "-f", "mp3"], cut.tobytes())
        files[tag] = mp3
        index[tag] = {"ms": round(1000*n/RATE), "sha256": hashlib.sha256(mp3).hexdigest()}
    meta = {"format": 1, "source": hashlib.sha256(raw).hexdigest(), "skip_ms": round(1000*start/RATE),
            "parts": index}
    return meta, files


def read_pack(folder):
    meta = json.loads((folder/"voice.json").read_text(encoding="utf-8"))
    if not isinstance(meta, dict) or meta.get('format') != 1 or not isinstance(meta.get('parts'), dict):
        raise ValueError("无法识别原声目录。")
    files = {}
    for tag, (_, seconds, _, _) in PARTS.items():
        info = meta["parts"].get(tag)
        if not isinstance(info, dict) or type(info.get("ms")) != int or not 200 <= info["ms"] <= round(1000*seconds):
            raise ValueError("请重新准备原声目录。")
        path = folder/(tag+".mp3")
        if path.is_symlink() or not 1024 < path.stat().st_size < 512000:
            raise ValueError("原声文件大小异常。")
        data = path.read_bytes()
        if hashlib.sha256(data).hexdigest() != info.get("sha256"):
            raise ValueError("原声文件与清单不符。")
        files[tag] = data
    return meta, files


def sounds(path):
    meta, files = read_pack(path) if path.is_dir() else prepare(path)
    entries = {}
    for tag, (name, _, rank, gap) in PARTS.items():
        ms = meta['parts'][tag]['ms']
        entries[tag] = dict(name=name, group="角色", ms=ms, rank=rank, volume=.74, gap=gap,
                            duck=ms+65, kb=round(len(files[tag])/1024, 1))
    original = meta.get("source") == "16da121cfe57edd040cb55931d76bf670caa95f25ab3414995d0d4b091e47135"
    return entries, files, "片单原声" if original else "本地笑声"


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description="为个人项目整理有权使用的本地笑声，保留原速和原调。")
    cli.add_argument("source", type=Path)
    cli.add_argument("--out", required=True, type=Path, help="使用空目录，避免覆盖原文件。")
    args = cli.parse_args()
    try:
        out = args.out.expanduser()
        if out.exists() and (not out.is_dir() or any(out.iterdir())):
            raise ValueError("请指定新的空目录。")
        meta, files = prepare(args.source.expanduser())
        out.mkdir(exist_ok=True, parents=True)
        for tag, data in files.items():
            (out/(tag+".mp3")).write_bytes(data)
        (out/"voice.json").write_text(json.dumps(meta, indent=2)+"\n", encoding="utf-8")
        print("Voice cues (ms)", {k:v["ms"] for k,v in meta["parts"].items()}, "skip", meta["skip_ms"])
    except (OSError, ValueError) as err:
        sys.exit(str(err))
