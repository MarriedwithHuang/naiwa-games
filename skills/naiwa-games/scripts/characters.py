"""Build and validate a still-image reference sheet. It never modifies game assets."""
import argparse
import hashlib
import json
from pathlib import Path
import os
import re
import sys
from urllib.parse import quote, urlparse

SKILL = Path(__file__).resolve().parents[1]
REF = SKILL/"references"
BOOK = REF/"characters.html"


def catalog(local=None):
    model = json.loads((REF/"characters.json").read_text(encoding="utf-8"))
    if model.get("schema") != 1 or [v["id"] for v in model["characters"]] != ["nailoong","egg","frog"]:
        raise ValueError("角色列表不一致")
    names = set()
    for c in model["characters"]:
        if not c["images"]:
            raise ValueError("角色没有参考图")
        for r in c["images"]:
            name = r["file"]
            if not re.fullmatch(r"[a-z0-9-]+\.(png|webp)",name) or name in names:
                raise ValueError("原图文件名无效或重复")
            names.add(name)
            if not re.fullmatch(r"[a-f0-9]{64}",r["sha256"]) or min(r["width"],r["height"],r["bytes"]) < 1:
                raise ValueError("原图记录异常 " + name)
            for field in ("url","source"):
                u = urlparse(r[field])
                if u.scheme!="https" or u.netloc not in {"www.nailoong.com","naiwahub.com","milkyfrog.com","static.milkyfrog.com"}:
                    raise ValueError("请检查来源 " + name)
            if "preview" in r:
                preview = urlparse(r["preview"])
                if (preview.scheme != "https" or preview.netloc != "naiwahub.com" or
                        not re.fullmatch(r"/brand/character-asset-files/[a-f0-9]{64}/(front|side|back)-preview\.webp",preview.path)):
                    raise ValueError("预览来源异常 " + name)
            if local is not None:
                p = local/name
                if not p.is_file() or p.is_symlink() or p.stat().st_size != r["bytes"] or hashlib.sha256(p.read_bytes()).hexdigest() != r["sha256"]:
                    raise ValueError("缺失或文件与原图不符 " + name)
    return model


def render(out, local=None):
    model = catalog(local)
    folder = None
    if local is not None:
        rel = Path(os.path.relpath(local.resolve(),out.parent.resolve())).as_posix()
        folder = quote(rel, safe="/-.") + "/"
    data = json.dumps(model, ensure_ascii=False, separators=(",",":")).replace("<","\\u003c")
    page = (SKILL/"assets/characters.html").read_text(encoding="utf-8")
    license_text = (SKILL/"LICENSE").read_text(encoding="utf-8").strip()
    return (page.replace("/*@CATALOG@*/",data)
                .replace("/*@FOLDER@*/",json.dumps(folder))
                .replace("<!--@LICENSE@-->", "<!--\n" + license_text + "\n-->"))


def check():
    location = REF/"local"
    expected = render(BOOK,location if location.is_dir() else None)
    actual = BOOK.read_text(encoding="utf8")
    if actual != expected or "/*@" in actual or "data:image" in actual or "MITNC-1.1" not in actual:
        raise ValueError("图册与清单不一致，请重新生成")
    index = (REF/"characters.md").read_text(encoding="utf-8")
    for role in catalog()["characters"]:
        for r in role["images"]:
            row = [line for line in index.splitlines() if r["url"] in line]
            if len(row) != 1 or not all(part in row[0] for part in
                    [r["title"], r["file"], r["source"], f'{r["width"]} × {r["height"]}']):
                raise ValueError("图册索引与原图记录不一致 " + r["file"])
    print("Character catalog and " + ("local originals" if location.is_dir() else "links") + " verified.")


def main():
    parser = argparse.ArgumentParser(description="查看奶龙、奶蛋和奶蛙的参考索引，生成对照图册。不联网。")
    parser.add_argument("--out",type=Path,help="新图册 HTML 的保存位置")
    parser.add_argument("--local",type=Path,help="存有完整参考图的目录，校验后写入相对路径")
    parser.add_argument("--check",action="store_true",help="校验技能里的参考图册和已有原图")
    opt=parser.parse_args()
    if opt.check:
        if opt.out or opt.local:
            parser.error("--check 单独使用")
        check()
        return
    if not opt.out:
        for group in catalog(opt.local)["characters"]:
            print(group["name"],group["latin"])
            for r in group["images"]:
                print(" ",r["title"],r["file"],str(r["width"])+"x"+str(r["height"]),r["url"])
        return
    out=opt.out.expanduser()
    if out.exists() or out.is_symlink() or out.suffix.lower()!=".html":
        parser.error("请指定新的 .html 文件名，避免覆盖原件。")
    page=render(out,opt.local.expanduser() if opt.local else None)
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_bytes(page.encode("utf-8"))
    print(out.resolve())


if __name__ == "__main__":
    try:
        main()
    except (ValueError,OSError) as error:
        sys.exit(str(error))
