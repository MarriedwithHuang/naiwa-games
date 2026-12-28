"""Build the offline model studio. The public version never bundles a model."""
from argparse import ArgumentParser
import base64
import hashlib
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
SHA = "5677d298601df1b5e6643940a1d528370c6109c823f5c45d13c62051eae349fb"


def build():
    cli = ArgumentParser(description="制作奶蛙模型工坊，默认不带模型。需要支持 WebGL 2 的浏览器。")
    cli.add_argument("--out", required=True, type=Path)
    cli.add_argument("--pink", type=Path, help="可选，嵌入指定的普通奶粉原始 GLB，仅用于允许的范围")
    cli.add_argument("--force", action="store_true", help="覆盖已确认的同名输出")
    opt = cli.parse_args()
    out = opt.out.expanduser()
    if out.suffix.lower() != ".html" or ROOT in out.resolve().parents:
        cli.error("请选择技能目录以外的 HTML 输出。")
    if out.is_symlink() or (out.exists() and (not out.is_file() or not opt.force)):
        cli.error("目标已存在或无效，确认后可加 --force。")
    source = None
    if opt.pink:
        model = opt.pink.expanduser()
        if not model.is_file() or model.resolve() == out.resolve() or model.stat().st_size != 5717996:
            cli.error("请选择普通奶粉原始模型 pink.glb，不能覆盖输入模型。")
        raw = model.read_bytes()
        if hashlib.sha256(raw).hexdigest() != SHA:
            cli.error("模型版本与指定的粉色基模不符。请核对来源。")
        source = base64.b64encode(raw).decode("ascii")
    template = (ROOT/"assets/studio.html").read_text(encoding="utf8")
    script = (ROOT/"assets/model.js").read_text(encoding="utf8")
    if SHA not in script or "/*@MODEL@*/" not in template or "/*@SOURCE@*/null" not in template:
        cli.error("模型脚本与页面不匹配。")
    page = template.replace("/*@MODEL@*/", script.rstrip()).replace("/*@SOURCE@*/null", json.dumps(source))
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(page.encode("utf8"))
    print(out.resolve(), "含本地模型，请保留在许可范围内" if source else "不含第三方模型")


if __name__ == "__main__":
    if sys.platform == "win32":
        for output in (sys.stdout, sys.stderr):
            if hasattr(output, "reconfigure"):
                output.reconfigure(encoding="utf8", errors="backslashreplace")
    try:
        build()
    except (ValueError, OSError) as exc:
        raise SystemExit(str(exc))
