#!/usr/bin/env python3
"""Build a laboratory ZIP from local bytes verified by the approved core lock."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "wordpress" / "plugin"
SLUG = "modo-revisao"
VERSION = "0.1.0-dev.2"
CORE = "c6baf92ed5bbc3bc4806c7b9b74f06df45ebfa10"
SOURCES = {
    "review/module/modo-revisao.js": "assets/modo-revisao.js",
    "review/module/modo-revisao.css": "assets/modo-revisao.css",
    "review/module/licenses/TABLER-ICONS-MIT.txt": "assets/licenses/TABLER-ICONS-MIT.txt",
}
TEMPLATE = {"modo-revisao.php", "module-lock.json", "LEIA-ME.txt", "LICENSE"}
FORBIDDEN = re.compile(rb"technolife|floratta|wa\.me", re.I)


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def blob(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def read_regular(root, name):
    p = root
    for segment in Path(name).parts:
        require(segment not in (".", "..", "/"), "unsafe input")
        p = p / segment
        require(not p.is_symlink(), "symlink input: " + name)
    require(p.is_file(), "missing input: " + name)
    return p.read_bytes()


def create_zip():
    require(not SOURCE.is_symlink() and not SOURCE.parent.is_symlink(), "symlink template")
    require({p.name for p in SOURCE.iterdir()} == TEMPLATE, "unexpected template entry")
    payload = {name: read_regular(SOURCE, name) for name in TEMPLATE}
    lock = json.loads(payload["module-lock.json"])
    require(lock["schemaVersion"] == 1 and lock["scope"] == "laboratory-only"
            and lock["pluginVersion"] == VERSION and lock["moduleVersion"] == "m0.7-dev.2"
            and lock["source"] == {"repository": "historical-private-origin", "commit": CORE},
            "unexpected lock identity")
    files = lock["files"]
    require(len(files) == len(SOURCES)
            and {i["source"]: i["destination"] for i in files} == SOURCES,
            "unexpected lock asset mapping")
    for item in files:
        source, dest = item["source"], item["destination"]
        data = read_regular(ROOT, source)
        require(blob(data) == item["gitBlobSha"] and sha(data) == item["sha256"],
                "core integrity: " + source)
        require(item["sha256"].encode() in payload["modo-revisao.php"], "runtime hash mismatch")
        payload[dest] = data
    require(("Version: " + VERSION).encode() in payload["modo-revisao.php"], "plugin version")
    require(b"MIT License" in payload["assets/licenses/TABLER-ICONS-MIT.txt"], "license missing")
    for name, data in payload.items():
        require(not FORBIDDEN.search(name.encode()) and not FORBIDDEN.search(data),
                "forbidden reference: " + name)
    out = io.BytesIO()
    with ZipFile(out, "w", ZIP_DEFLATED, compresslevel=9) as z:
        for name, data in sorted(payload.items()):
            entry = ZipInfo(SLUG + "/" + name, (2026, 11, 30, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            entry.compress_type = ZIP_DEFLATED
            z.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    packed = out.getvalue()
    with ZipFile(io.BytesIO(packed)) as z:
        require(z.testzip() is None and len(z.namelist()) == len(payload)
                and set(z.namelist()) == {SLUG + "/" + k for k in payload}, "ZIP integrity")
        for name, data in payload.items():
            require(z.read(SLUG + "/" + name) == data, "ZIP byte mismatch")
    return packed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="new ZIP path (must not exist)")
    args = parser.parse_args()
    packed = create_zip()
    with args.output.open("xb") as f:
        f.write(packed)
    print(json.dumps({"scope": "laboratory-only", "pluginVersion": VERSION,
                      "sourceCommit": CORE, "output": str(args.output),
                      "bytes": len(packed), "sha256": sha(packed), "entries": 7}, indent=2))


if __name__ == "__main__":
    main()
