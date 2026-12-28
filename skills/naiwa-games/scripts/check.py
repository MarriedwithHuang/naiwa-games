"""Check the portable skill, including generated outputs. No install or network access."""
from pathlib import Path
import base64
import concurrent.futures
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
BANK = json.loads((ASSETS / "bank.json").read_text(encoding="utf-8"))
BUILD = ROOT / "scripts" / "build.py"
MEDIA = shutil.which("ffmpeg") and shutil.which("ffprobe")


def require(ok, why):
    if not ok:
        raise ValueError(why)


def check_file(tag):
    song = tag in BANK["tracks"]
    desc = BANK["tracks" if song else "effects"][tag]
    path = ASSETS / "audio" / (tag + ".mp3")
    data = path.read_bytes()
    require(len(data) > 1024 and (data.startswith(b"ID3") or data[0] == 255), "Invalid MP3 " + tag)
    require(abs(desc["kb"] - len(data) / 1024) < .11, "Unexpected size " + tag)
    if not MEDIA:
        return
    info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_streams",
                   "-of", "json", str(path)], text=True, encoding="utf-8"))["streams"][0]
    require(info["codec_name"] == "mp3" and int(info["sample_rate"]) == 44100, "Format " + tag)
    require(int(info["channels"]) == (2 if song else 1), "Channels " + tag)
    require(int(info["bit_rate"]) == (128000 if song else 96000), "Bitrate " + tag)
    pcm = subprocess.check_output(["ffmpeg", "-v", "error", "-xerror", "-nostdin", "-i", str(path),
                                   "-ac", "1", "-ar", "44100", "-f", "s16le", "pipe:1"])
    require(abs(len(pcm) / 88.2 - desc["ms"]) <= 1.2, "Duration " + tag)
    require(sys.byteorder == "little", "Peak test requires a little-endian machine")
    peak = max(map(abs, memoryview(pcm).cast("h")))
    require(300 < peak < 32767, "Silent or clipped " + tag)


def generate(*args, ok=True):
    p = subprocess.run([sys.executable, "-X", "utf8", str(BUILD), *map(str, args)],
                       capture_output=True, encoding="utf-8", errors="replace")
    require((p.returncode == 0) == ok, p.stderr or "Unexpected build result")


def verify_scripts(page):
    require("/*@" not in page and "<!--@" not in page, "Unexpanded template")
    require("MITNC-1.1" in page and "voiceDialog" in page, "Missing license or voice panel")
    if shutil.which("node"):
        for script in re.findall("<script>(.*?)</script>", page, re.S):
            p = subprocess.run(["node", "--check", "-"], input=script.encode(), capture_output=True)
            require(p.returncode == 0, p.stderr.decode(errors="replace")[-800:])


def check_poses(page, mode, expected):
    cfg = json.loads(re.search(r"^const cfg=(.+);$", page, re.M)[1])
    require(cfg["mode"] == mode and cfg["player"] == "frog", "Unexpected lead " + mode)
    require(cfg["frog"] is None and cfg["egg"] is None, "Unexpected static images " + mode)
    require(cfg.get("poses") == expected, "Missing or incorrect warm yellow poses " + mode)
    require('id="poseOpen"' not in page and 'id="poseDialog"' not in page,
            "Model import must be absent from preloaded games " + mode)


def verify():
    subprocess.run([sys.executable, "-B", "-X", "utf8", str(ROOT / "scripts" / "characters.py"), "--check"], check=True)
    tags = set(BANK["tracks"]) | set(BANK["effects"])
    require(len(BANK["tracks"]) == 3 and len(BANK["effects"]) == 19, "Missing sounds")
    roles = {"laugh", "full"}
    require(not (tags & roles), "Keep imported voices separate")
    require(tags == {f.stem for f in (ASSETS / "audio").glob("*.mp3")}, "Bank/file mismatch")
    for doc in [ROOT/"SKILL.md", *sorted((ROOT/"references").glob("*.md"))]:
        for link in re.findall(r"\]\(([^)]+)\)", doc.read_text(encoding="utf-8")):
            if not link.startswith(("https://", "http://", "#")):
                target = (doc.parent / link.split("#")[0]).resolve()
                require(ROOT in target.parents and target.is_file(), f"Missing link {link}")
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(check_file, sorted(tags)))
    print(f"{len(tags)} audio files verified." if MEDIA else f"{len(tags)} files present. Install FFmpeg and FFprobe for decoding checks.")
    atlas = (ASSETS / "frog-poses.webp").read_bytes()
    require(hashlib.sha256(atlas).hexdigest() == "a89d36c98f1dd26edf91a817316785781bd34e0feb10595f8420268de0b30d3f",
            "The warm yellow frog sheet has changed. Check the model and its palette.")
    def url(data):
        return "data:image/webp;base64," + base64.b64encode(data).decode("ascii")
    public_poses = url(atlas)
    local = ASSETS / "local" / "frog-poses.webp"
    default_poses = url(local.read_bytes()) if local.is_file() else public_poses
    examples = ROOT.parent.parent / "examples"
    with tempfile.TemporaryDirectory(prefix="naiwa-") as td:
        tmp = Path(td)
        for mode, track in (("relay", "hop"), ("dash", "disco"), ("sort", "pond")):
            path = tmp / (mode + ".html")
            generate("game", "--mode", mode, "--out", path, "--no-voice")
            data = path.read_text(encoding="utf8")
            verify_scripts(data)
            check_poses(data, mode, default_poses)
            if ROOT.parent.name == "skills" and examples.is_dir() and (examples / "model.html").is_file():
                shipped = (examples / path.name).read_text(encoding="utf8")
                check_poses(shipped, mode, public_poses)
                if default_poses == public_poses:
                    require(shipped == data, "Rebuild the published example " + mode)
            require("musicDialog" in data, "Music controls missing")
            require("const pondCast=" in data and "pondCast(cfg.player," in data
                    and "hero(" in (ASSETS/"modes"/(mode + ".js")).read_text(encoding="utf8"),
                    "Missing frog renderer " + mode)
            if mode == "sort":
                require(all(name in data for name in ("挥手", "抱蛋", "摘星", "玩水", "戴花", "晚安")),
                        "Missing matching card")
            require('src="https://' not in data and 'src="http://' not in data, "Remote dependency " + mode)
            expect = base64.b64encode((ASSETS / "audio" / (track + ".mp3")).read_bytes()).decode()
            require(expect in data, "Missing soundtrack " + mode)
            bank = json.loads(re.search(r"^const bank=(.+);$", data, re.M)[1])
            used = set(re.findall(r"audio\.sfx\('(\w+)'\)", data))
            used |= {"combo1","combo2","combo3","combo4","fail","win"}
            used -= roles
            if mode == "sort":
                used -= {"shield","block","warning"}
            require(used <= set(bank["effects"]), "Missing effects " + str(used-set(bank["effects"])))
            require(not roles.intersection(bank["effects"]), "Unexpected embedded voice")
        studio_path = tmp / "studio.html"
        subprocess.run([sys.executable, "-B", str(ROOT/"scripts/model.py"), "--out", str(studio_path)], check=True)
        studio = studio_path.read_text(encoding="utf8")
        require("const base=null;" in studio and "/*@" not in studio and "goldModel" in studio,
                "Standalone studio must ship without a third-party GLB")
        generate("game", "--no-voice", "--no-model", "--out", tmp/"plain.html")
        plain = (tmp/"plain.html").read_text(encoding="utf8")
        verify_scripts(plain)
        require('"poses":null' in plain and 'id="poseOpen"' in plain and "goldModel.sheet" in plain,
                "The optional --no-model build must still support manual import")
        generate("game", "--no-voice", "--poses", ASSETS/"frog-poses.webp", "--out", tmp/"named.html")
        check_poses((tmp/"named.html").read_text(encoding="utf8"), "relay", public_poses)
        generate("game","--poses",ASSETS/"bank.json","--out",tmp/"bad-atlas.html",ok=False)
        if MEDIA:
            generate("game","--no-voice","--no-model","--bgm",ASSETS/"audio/pond.mp3","--out",tmp/"bgm.html")
            imported = (tmp/"bgm.html").read_text(encoding="utf8")
            songs = json.loads(re.search(r"^const bank=(.+);$", imported, re.M)[1])["tracks"]
            require(list(songs) == ["supplied"] and abs(songs["supplied"]["ms"]-30000) < 5, "Custom BGM build failed")
        generate("game","--bgm",ASSETS/"bank.json","--out",tmp/"bad-bgm.html",ok=False)
        generate("listen","--out",tmp/"listen.html","--no-voice")
        listen = (tmp/"listen.html").read_text(encoding="utf8")
        verify_scripts(listen)
        require(set(re.findall(r'id="pad-(\w+)"', listen)) == roles, "Unexpected voice controls")
        require(set(json.loads(re.search(r"^const files=(.+);$",listen,re.M)[1])) == tags, "Unexpected payload")
        generate("web","--out",tmp/"web.js","--effects","tap,fail")
        generate("web","--out",tmp/"web.js",ok=False)
        generate("web","--out",tmp/"none.js","--effects","unknown",ok=False)
        generate("web","--no-voice","--effects","laugh","--out",tmp/"invalid.js",ok=False)
        generate("dy","--out",tmp/"dy","--track","disco","--no-voice")
        for tag in set(BANK["effects"]) | {"disco"}:
            name = tag + ".mp3"
            require((tmp/"dy"/"sound"/"naiwa"/name).read_bytes() == (ASSETS/"audio"/name).read_bytes(), name)
        dy = (tmp/"dy"/"naiwa-audio.js").read_text(encoding="utf8")
        require("window." not in dy and "document." not in dy and "data:audio" not in dy, "Browser API in dy")
        if (ASSETS/"local"/"voice.json").exists() or MEDIA:
            # Use a non-vocal sound as a format-only fixture in the temporary directory.
            arg = [] if (ASSETS/"local"/"voice.json").exists() else ["--voice", ASSETS/"audio"/"birds.mp3"]
            generate("game","--out",tmp/"bound.html",*arg)
            page = (tmp/"bound.html").read_text(encoding="utf8")
            verify_scripts(page)
            voice = json.loads(re.search(r"^const bank=(.+);$",page,re.M)[1])
            require({k for k, v in voice["effects"].items() if v.get("group") == "角色"} == roles, "Unexpected voice set")
            generate("dy","--out",tmp/"bound",*arg)
            for k in roles:
                clip = (tmp/"bound"/"sound"/"naiwa"/(k+".mp3")).read_bytes()
                require(base64.b64encode(clip).decode() in page, "Voice differs across targets " + k)
            generate("dy","--no-voice","--force","--out",tmp/"bound",ok=False)
        bad = tmp/"empty.mp3"
        bad.write_bytes(b"not an mp3")
        generate("listen","--voice",bad,"--out",tmp/"bad.html",ok=False)
    print("Builds and references passed. Manual listening and host checks remain project-specific.")


if __name__ == "__main__":
    if sys.platform == "win32":
        for stream in (sys.stdout, sys.stderr):
            if hasattr(stream, "reconfigure"):
                stream.reconfigure(encoding="utf-8", errors="backslashreplace")
    verify()
