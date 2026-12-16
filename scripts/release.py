"""Check the exact set of publishable assets and extract this version's notes."""
import json
import os
from hashlib import sha256
from pathlib import Path
import re
import sys


def require(condition, message):
    if not condition:
        raise ValueError(message)


def validate(root, tag=None):
    dist = root / "dist"
    manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
    version = manifest["version"]
    plugin = manifest["id"]
    require(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", plugin), "Invalid plugin ID")
    require(re.fullmatch(r"(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}", version), "Invalid version")
    require(tag is None or tag == version, "Tag does not match manifest.json")
    versions = json.loads((root / "versions.json").read_text(encoding="utf-8"))
    require(versions.get(version) == manifest["minAppVersion"], "Update versions.json")
    for doc in ("LICENSE", "README.md", "CONTRIBUTING.md", "SECURITY.md"):
        require((root / doc).read_text(encoding="utf-8").strip(), "Missing text in " + doc)
    assets = {"main.js", "manifest.json"}
    if (root / "styles.css").exists():
        assets.add("styles.css")
    for name in assets:
        source = (root / name).read_bytes()
        require(source and (dist / name).read_bytes() == source, "Mismatch in " + name)
    bundle = plugin + ".zip"
    if (dist / bundle).exists():
        assets.add(bundle)
    checks = "SHA256SUMS.txt"
    require({p.name for p in dist.iterdir()} == assets | {checks}, "Unexpected release files")
    for file in dist.iterdir():
        require(file.is_file() and not file.is_symlink(), "Invalid asset " + file.name)
    expected = {sha256((dist / name).read_bytes()).hexdigest() + "  " + name for name in assets}
    recorded = (dist / checks).read_text(encoding="ascii").splitlines()
    require(len(recorded) == len(expected) and set(recorded) == expected, "Invalid checksums")
    log = (root / "CHANGELOG.md").read_text(encoding="utf-8")
    parts = re.split(r"^## ", log, maxsplit=2, flags=re.MULTILINE)
    require(len(parts) >= 2 and parts[1].startswith(f"[{version}]("), "Update the newest changelog entry")
    notes = parts[1].partition("\n")[2].strip()
    require(notes, "Empty release notes")
    (root / "release.md").write_text(notes + "\n", encoding="utf-8", newline="\n")
    print(f"Validated {plugin} {version} and {len(assets) + 1} release files.")


if __name__ == "__main__":
    tag = os.environ.get("GITHUB_REF_NAME") if os.environ.get("GITHUB_REF_TYPE") == "tag" else None
    validate(Path(__file__).resolve().parents[1], sys.argv[1] if len(sys.argv) > 1 else tag)
