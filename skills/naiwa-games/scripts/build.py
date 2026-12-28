"""Build a portable sound module, audition page, or playable sketch. Python 3.9+, no packages."""
import argparse
import base64
import json
import sys
from pathlib import Path
sys.dont_write_bytecode = True
from voice import PARTS, convert, sounds

ASSETS = Path(__file__).resolve().parents[1] / "assets"
BANK = json.loads((ASSETS / "bank.json").read_text(encoding="utf-8"))
PRESETS = {
    "relay": ("hop", "荷叶接力", "launch plop combo1 combo2 combo3 combo4 shield block warning win fail"),
    "dash": ("disco", "左右开溜", "launch plop combo1 combo2 combo3 combo4 shield block warning win fail"),
    "sort": ("pond", "荷塘配对", "plop tap combo1 combo2 combo3 combo4 win hurt fail"),
}


def content(name):
    return (ASSETS / name).read_text(encoding="utf-8").rstrip() + "\n"


def js(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def b64(data):
    return base64.b64encode(data).decode("ascii")


def graphic(path):
    if not path:
        return None
    data = path.read_bytes()
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        kind = "png"
    elif data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        kind = "webp"
    else:
        raise ValueError(f"角色图须为有效 PNG 或 WebP 文件。{path}")
    return "data:image/" + kind + ";base64," + b64(data)


def poses(opt):
    if opt.no_model or opt.frog:
        return None
    # Keep a local override, but a clean checkout must play with the warm yellow model too.
    local = ASSETS / "local" / "frog-poses.webp"
    file = local if local.is_file() else ASSETS / "frog-poses.webp"
    if opt.poses:
        file = opt.poses.expanduser()
    if not file.is_file():
        raise ValueError(f"找不到奶蛙动作图集 {file}。请恢复图集或明确使用 --no-model。")
    raw = file.read_bytes()
    if (not 30 < len(raw) <= 8 * 1024 * 1024 or raw[:4] != b"RIFF" or raw[8:16] != b"WEBPVP8X"
            or int.from_bytes(raw[24:27], "little") != 2303 or int.from_bytes(raw[27:30], "little") != 3071):
        raise ValueError("请使用模型工坊输出的 2304 × 3072 透明 WebP 动作图集。")
    return "data:image/webp;base64," + b64(raw)


def local_music(path):
    if not path.is_file() or not 0 < path.stat().st_size <= 24 * 1024 * 1024:
        raise ValueError("请选择不超过 24 MB 的本地音乐。")
    raw = path.read_bytes()
    fmt = {b"RIFF":"wav", b"OggS":"ogg", b"fLaC":"flac"}.get(raw[:4])
    if raw[4:8] == b"ftyp":
        fmt = "mov"
    if raw.startswith(b"ID3") or (len(raw) > 1 and raw[0] == 255 and raw[1] & 224 == 224):
        fmt = "mp3"
    if not fmt:
        raise ValueError("请选择本地 MP3、WAV、M4A、FLAC 或 Ogg 音乐。")
    pcm = convert(["-f", fmt, "-i", "pipe:0", "-map", "0:a:0", "-t", "481", "-vn",
                   "-ar", "44100", "-ac", "2", "-f", "s16le"], raw)
    ms = round(1000 * len(pcm) / (4 * 44100))
    if not 1000 <= ms <= 480000:
        raise ValueError("配乐时长需在 1 秒和 8 分钟之间。")
    if not any(abs(x)>32 for x in memoryview(pcm).cast("h")):
        raise ValueError("配乐中没有检测到声音。")
    mp3 = convert(["-f", "s16le", "-ar", "44100", "-ac", "2", "-i", "pipe:0",
                   "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "160k", "-f", "mp3"], pcm)
    return ms, mp3


def sound_bundle(tracks, effects, target, extra):
    items = list(dict.fromkeys(effects))
    if not items or any(tag not in BANK["effects"] for tag in items):
        raise ValueError("请选择有效音效，可用 " + ", ".join(BANK["effects"]))
    subset = {"tracks": {k: BANK["tracks"][k] for k in tracks},
              "effects": {k: BANK["effects"][k] for k in items}}
    paths, copies = {}, {}
    if "laugh" in items and "voice" in BANK:
        subset["voice"] = BANK["voice"]
    for tag in list(tracks) + items:
        data = extra.get(tag) or (ASSETS / "audio" / (tag + ".mp3")).read_bytes()
        if len(data) < 1024:
            raise ValueError("音频损坏 " + tag)
        if target == "dy":
            paths[tag] = "sound/naiwa/" + tag + ".mp3"
            copies[paths[tag]] = data
        else:
            paths[tag] = b64(data)
    license_text = (ASSETS.parent/"LICENSE").read_text(encoding="utf-8").strip()
    raw = "/*\n" + license_text + "\n*/\n"
    raw += "// Generated from naiwa-games. Third-party media remains subject to its own rights.\n"
    core = content("mixer.js")
    body = "const bank=" + js(subset) + ";\nconst files=" + js(paths) + ";\n"
    if target == "dy":
        raw += body + core + content("douyin.js")
        raw += "export function createNaiwaAudio(options={}) { return makeMixer(bank,dyBackend(files,options),options); }\n"
    else:
        raw += "(function(){\n'use strict';\n" + body + core + content("browser.js")
        raw += "window.createNaiwaAudio=function(options={}) { const b={...bank,tracks:{...bank.tracks},effects:{...bank.effects}}; return makeMixer(b,browserBackend(files,options),options); };\n})();\n"
    return raw, copies


def main():
    cli = argparse.ArgumentParser(description="奶蛙奶蛋小游戏工坊，生成本地文件，不联网。")
    commands = cli.add_subparsers(dest="action", required=True)
    for command, help_text in [
        ("game", "生成可运行的单文件试玩版"), ("listen", "生成离线声音试听台"),
        ("web", "生成离线网页声音模块"), ("dy", "生成抖音小站音频模块和本地 MP3")]:
        p = commands.add_parser(command, help=help_text)
        p.add_argument("--out", type=Path, required=True, help="dy 填工程根目录，其他填文件路径")
        p.add_argument("--force", action="store_true", help="允许覆盖已检查过的同名输出")
        group = p.add_mutually_exclusive_group()
        group.add_argument("--voice", type=Path, help="本地笑声文件（需 FFmpeg）或 voice.py 导出的目录")
        group.add_argument("--no-voice", action="store_true", help="忽略本地原声包，不内嵌私人录音")
        if command != "listen":
            p.add_argument("--track", choices=list(BANK["tracks"]), default=None)
        if command == "game":
            p.add_argument("--mode", choices=list(PRESETS), default="relay")
            p.add_argument("--title", help="短标题，建议 2 到 7 字")
            p.add_argument("--egg", type=Path, help="用户提供的透明奶蛋 PNG 或 WebP")
            group = p.add_mutually_exclusive_group()
            group.add_argument("--frog", type=Path, help="用户提供的透明奶蛙 PNG 或 WebP")
            group.add_argument("--poses", type=Path, help="模型工坊导出的 48 帧透明 WebP 动作图集")
            group.add_argument("--no-model", action="store_true", help="跳过暖黄奶蛙图集，使用手绘造型并开放模型导入")
            p.add_argument("--bgm", type=Path, help="仅本次使用的本地配乐，需要 FFmpeg")
        if command in ("web", "dy"):
            p.add_argument("--effects", help="按英文逗号选音效 ID，默认包含全部音效")
    opt = cli.parse_args()
    target = opt.action
    extra = {}
    pack = opt.voice.expanduser() if opt.voice else ASSETS/"local"
    if not opt.no_voice and (opt.voice or (pack/"voice.json").is_file()):
        desc, extra, BANK["voice"] = sounds(pack)
        BANK["effects"].update(desc)
    effects = list(BANK["effects"])
    tracks = list(BANK["tracks"])
    if target == "game":
        track, label, tags = PRESETS[opt.mode]
        tracks, effects = [opt.track or track], tags.split()
        effects += list(extra)
        if opt.bgm:
            if opt.track:
                cli.error("--bgm 与 --track 只能选一个。")
            ms, extra["supplied"] = local_music(opt.bgm.expanduser())
            tracks = ["supplied"]
            BANK["tracks"]["supplied"] = dict(name="项目配乐", ms=ms, style="本地导入")
    elif target != "listen":
        tracks = [opt.track or tracks[0]]
        if opt.effects is not None:
            effects = [tag.strip() for tag in opt.effects.split(",") if tag.strip()]
    if any(tag in PARTS and tag not in extra for tag in effects):
        cli.error("原声未接入。请提供 --voice 本地笑声文件或目录。")
    code, copies = sound_bundle(tracks, effects, target, extra)
    out = opt.out.expanduser()
    if target == "dy":
        # A path omitted from a new build may still exist after a previous local preview.
        stale = [p.stem for p in (out/"sound"/"naiwa").glob("*.mp3")
                 if p.stem not in effects and p.stem not in BANK["tracks"]]
        if stale:
            cli.error("输出含本次未选用的音效。请指定干净的导出目录，避免误带旧文件。")
        files = {out / k: data for k, data in copies.items()}
        files[out / "naiwa-audio.js"] = code.encode("utf-8")
    else:
        ext = ".js" if target == "web" else ".html"
        if out.suffix.lower() != ext:
            cli.error("请将输出扩展名设为 " + ext)
        if target == "game":
            settings = {"mode": opt.mode, "player": "frog", "title": opt.title or label,
                        "egg": graphic(opt.egg), "frog": graphic(opt.frog), "poses": poses(opt)}
            template = content("game.html").replace("/*@AUDIO@*/", code)
            template = template.replace("<!--@MUSIC@-->", content("music.html"))
            # The standalone games use the embedded sprites directly, without a GLB loader.
            button, panel = "", ""
            if not settings["poses"] and not settings["frog"]:
                button = '<button id="poseOpen">模型</button>'
                panel = content("poses.html").replace("/*@MODEL@*/", content("model.js"))
            template = template.replace("<!--@POSE_BUTTON@-->", button).replace("<!--@POSES@-->", panel)
            template = template.replace("/*@DRAW@*/", content("actors.js") + content("draw.js"))
            template = template.replace("/*@MODE@*/", content("modes/" + opt.mode + ".js"))
            code = template.replace("/*@SETTINGS@*/", js(settings))
        if target == "listen":
            code = content("listen.html").replace("/*@AUDIO@*/", code)
        if target in ("listen", "game"):
            code = code.replace("<!--@VOICE@-->", content("voice.html"))
        files = {out: code.encode("utf-8")}
    root = ASSETS.parent.resolve()
    for path in files:
        dest = path.resolve()
        if target == "game" and any(p and p.expanduser().resolve() == dest for p in (opt.egg, opt.frog, opt.poses, opt.bgm)):
            raise ValueError("输出不能覆盖输入的角色或配乐文件。")
        if (opt.voice and pack.is_file() and pack.resolve()==dest) or (pack.is_dir() and pack.resolve() in dest.parents):
            raise ValueError("输出文件不能覆盖原声音源或写入原声包目录。")
        if root in dest.parents or dest == root:
            raise ValueError("请把项目输出放在技能目录外。")
        if path.is_symlink() or (path.exists() and (not opt.force or not path.is_file())):
            raise ValueError(f"输出已存在。请选择新路径或检查后使用 --force。{path}")
        if target == "dy" and out.resolve() not in dest.parents:
            raise ValueError("输出路径超出项目目录。")
    for path, data in files.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    mode = "含本地录音，仅用于已获授权的范围" if set(extra).intersection(effects) else "未内嵌角色录音"
    if target == "game":
        mode += "，已内嵌奶蛙动作图集" if settings["poses"] else ""
        mode += "，包含本地配乐" if opt.bgm else ""
    print(f"{out.resolve()}  |  {len(tracks)} BGM + {len(set(effects))} SFX  |  {sum(map(len,files.values())):,} bytes  |  {mode}")


if __name__ == "__main__":
    if sys.platform == "win32":
        for stream in (sys.stdout, sys.stderr):
            if hasattr(stream, "reconfigure"):
                stream.reconfigure(encoding="utf-8", errors="backslashreplace")
    try:
        main()
    except (OSError, ValueError) as err:
        sys.exit(str(err))
