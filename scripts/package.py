"""Build the desktop plugin assets and a ZIP with its Chrome companion."""
from hashlib import sha256
from pathlib import Path
import json
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
dist = root / "dist"
dist.mkdir(exist_ok=True)


def read_json(path):
    return json.loads((root / path).read_text(encoding="utf-8"))


plugin = read_json("manifest.json")
extension = read_json("keep-chrome/manifest.json")
version = plugin["version"]
if (plugin["id"] != "send-to-keep" or extension["version"] != version
        or read_json("versions.json").get(version) != plugin["minAppVersion"]):
    raise ValueError("Check both manifests and versions.json")

files = {
    "send-to-keep/main.js": "main.js",
    "send-to-keep/manifest.json": "manifest.json",
    "README.md": "docs/setup.md",
    "LICENSE": "LICENSE",
    "send-to-keep/LICENSE": "LICENSE",
    "keep-chrome/LICENSE": "LICENSE",
}
for name in ("manifest.json", "worker.js", "bridge.js", "keep.js"):
    files["keep-chrome/" + name] = "keep-chrome/" + name

archive = dist / "send-to-keep.zip"
with ZipFile(archive, "w") as package:
    for dest, source in files.items():
        info = ZipInfo(dest)
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        package.writestr(info, (root / source).read_bytes(), compress_type=ZIP_DEFLATED)

with ZipFile(archive) as package:
    if package.testzip() or package.namelist() != list(files):
        raise ValueError("Unexpected archive contents")
    for dest, source in files.items():
        if package.read(dest) != (root / source).read_bytes():
            raise ValueError("Archive mismatch for " + dest)

assets = ["main.js", "manifest.json"]
for name in assets:
    (dist / name).write_bytes((root / name).read_bytes())
with (dist / "SHA256SUMS.txt").open("w", encoding="ascii", newline="\n") as checks:
    for name in assets + [archive.name]:
        digest = sha256((dist / name).read_bytes()).hexdigest()
        checks.write(f"{digest}  {name}\n")
print(f"Verified version {version} with {len(files)} packaged files.")
