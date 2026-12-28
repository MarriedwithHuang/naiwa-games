"""Build and validate a still-image reference sheet. It never modifies game assets."""
import argparse
import hashlib
import json
from pathlib import Path
import os
import re
import sys
from urllib.parse import quote

SKILL = Path(__file__).resolve().parents[1]
REF = SKILL/"references"
BOOK = REF/"characters.html"


def catalog(local=None):
    model = json.loads((REF/"characters.json").read_text(encoding="utf-8"))
    expected = [("frog", "奶蛙"), ("egg", "奶蛋")]
    if model.get("schema") != 1 or [(c["id"], c["name"]) for c in model["characters"]] != expected:
        raise ValueError("请核对奶蛙与奶蛋的角色清单")
    for c in model["characters"]:
        role = c["id"]
        source = "https://naiwahub.com/zh/assets?character=" + role
        views = ("front.png", "side.png", "back.png", "sheet.png", "identity.webp")
        if [r["file"] for r in c["images"]] != [role + "-" + v for v in views]:
            raise ValueError("请核对原图文件及顺序 " + role)
        for r, view in zip(c["images"], views):
            name = r["file"]
            digest = r["sha256"]
            if not re.fullmatch(r"[a-f0-9]{64}", digest) or min(r["width"], r["height"], r["bytes"]) < 1:
                raise ValueError("原图记录异常 " + name)
            prefix = "https://naiwahub.com/brand/character-asset-files/"
            if r["source"] != source or r["url"] != prefix + digest + "/" + view:
                raise ValueError("原图与指定资产页或文件指纹不符 " + name)
            if "preview" in r:
                suffix = view.split(".")[0] + "-preview.webp"
                pattern = re.escape(prefix) + r"[a-f0-9]{64}/" + re.escape(suffix)
                if not re.fullmatch(pattern, r["preview"]):
                    raise ValueError("预览来源异常 " + name)
            if local is not None:
                p = local/name
                if not p.is_file() or p.is_symlink() or p.stat().st_size != r["bytes"] or hashlib.sha256(p.read_bytes()).hexdigest() != digest:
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
    parser = argparse.ArgumentParser(description="查看 Naiwa Hub 奶蛙和奶蛋的参考索引，生成对照图册。不联网。")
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
