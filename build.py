#!/usr/bin/env python3
"""Build the static site with a pinned upstream Boxedwine browser runtime.
No PES executable, data, or Windows image is downloaded or published.
"""
import hashlib, shutil, tempfile, urllib.request, zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent
DIST=ROOT/"dist"
BUILD="https://boxedwine.org/builds/branches/master/builds/150/artifacts/build-150.zip"
FS="https://boxedwine.org/v2/48/TinyCore15Wine11.0-web.zip"
def fetch(url,path,digest):
    h=hashlib.sha256()
    with urllib.request.urlopen(url, timeout=60) as src, path.open("wb") as dst:
        while chunk:=src.read(1024*1024):
            h.update(chunk); dst.write(chunk)
    if h.hexdigest()!=digest: raise RuntimeError("SHA256 mismatch: "+url)
def main():
    if DIST.exists(): shutil.rmtree(DIST)
    DIST.mkdir()
    for name in ("index.html","pe.mjs","cpu-tests.mjs","play.html","RUNTIME_REPORT.md"):
        shutil.copyfile(ROOT/name,DIST/name)
    with tempfile.TemporaryDirectory() as tmp:
        archive=Path(tmp)/"runtime.zip"; fs=Path(tmp)/"boxedwine.zip"
        fetch(BUILD,archive,"1e175f139300255977ec545d10f8532485601c90f5bf4a68a2c1cb879fe758ab")
        fetch(FS,fs,"be55b078d6937d4ad5d0fb45d152307121b193a6e51c43d7cab3ae26e001d64e")
        with zipfile.ZipFile(archive) as z:
            for mode in ("SingleThreaded","SingleThreadedJit"):
                out=DIST/"runtime"/mode; out.mkdir(parents=True)
                for name in ("boxedwine.html","boxedwine.css","boxedwine.js","boxedwine.wasm","boxedwine-shell.js"):
                    (out/name).write_bytes(z.read("Web/"+mode+"/"+name))
                # Both variants share the same pinned filesystem.
                (out/"boxedwine.zip").symlink_to("../boxedwine.zip")
            shutil.copyfile(fs,DIST/"runtime"/"boxedwine.zip")
        # Avoid symlinks in hosting output: use shared rootBase URL instead.
        for mode in ("SingleThreaded","SingleThreadedJit"):
            (DIST/"runtime"/mode/"boxedwine.zip").unlink()
    print("Built pinned browser runtime; no PES assets.")
if __name__=="__main__": main()
