"""Restore verified originals. Example: python3 scripts/restore.py S02 S03 S05-day"""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def catalog():
    """A short imperial revision selects both the grey and daylight originals."""
    entries = {}
    for filename in ("checkpoints.json", "imperial-checkpoints.json"):
        manifest = json.loads((ROOT / "docs" / filename).read_text(encoding="utf8"))
        for item in manifest["assets"]:
            key = Path(item["asset"]).stem
            entry = dict(item, branch=manifest["branch"], repository=manifest["repository"],
                         snapshot=item.get("snapshot") or manifest["snapshot_commit"])
            entries[key] = [entry]
            if "-" in key:
                entries.setdefault(key.split("-")[0], []).append(entry)
    for path in (ROOT / "docs" / "snapshots").glob("*.json"):
        item = json.loads(path.read_text(encoding="utf8"))
        if path.stem in entries:
            raise ValueError(f"Ambiguous checkpoint: {path.stem}")
        entries[path.stem] = [dict(item, branch="codex/s03-evidence", repository="origin")]
    return entries


def git(*args, check=True):
    return subprocess.run(["git", *args], cwd=ROOT, check=check, stdout=subprocess.PIPE)


def verify(path, entry):
    if (path.is_symlink() or path.stat().st_size != entry["bytes"]
            or hashlib.sha256(path.read_bytes()).hexdigest() != entry["sha256"]):
        raise ValueError(f"Size or SHA-256 mismatch. Preserving existing data: {path}")


def decode(entry, data, *, base_path=None):
    """Verify packed blob and its reconstructed, uncompressed editable project."""
    spec=entry.get("delta")
    check=spec or entry
    if len(data)!=check["bytes"] or hashlib.sha256(data).hexdigest()!=check["sha256"]:
        raise ValueError("Invalid blob " + entry["asset"])
    if spec:
        import tempfile
        original,=catalog()[spec["base"]]
        if "delta" in original:
            raise ValueError("A delta base must be self-contained")
        if base_path is None:
            base=restore(original)
        else:
            base=Path(base_path)
            verify(base,original)
        with tempfile.TemporaryDirectory() as tmp:
            raw=Path(tmp)/"base.blend"
            subprocess.run(["zstd","-dq",str(base),"-o",str(raw)],check=True)
            data=subprocess.run(["zstd","-dcq","--long=29","--patch-from="+str(raw)],
                                input=data,stdout=subprocess.PIPE,check=True).stdout
        if (not data.startswith(b"BLENDER") or len(data)!=entry["bytes"]
                or hashlib.sha256(data).hexdigest()!=entry["sha256"]):
            raise ValueError("Corrupt project " + entry["asset"])
    return data


def restore(entry):
    commit = entry["snapshot"]
    if git("rev-parse", "--verify", "--quiet", commit + "^{commit}", check=False).returncode:
        git("fetch", "--no-tags", entry["repository"], "refs/heads/" + entry["branch"])
    ref = commit + ":" + entry["asset"]
    oid = git("rev-parse", ref).stdout.decode().strip()
    if "blob" in entry and oid != entry["blob"]:
        raise ValueError("Unexpected blob " + oid)
    dest = ROOT / "checkpoints" / Path(entry["asset"]).name.removesuffix(".zst")
    dest.parent.mkdir(exist_ok=True)
    if not dest.exists():
        data = decode(entry, git("cat-file", "blob", ref).stdout)
        with dest.open("xb") as out:
            out.write(data)
    verify(dest, entry)
    print("Verified", dest.name, entry["bytes"], entry["sha256"])
    return dest


if __name__ == "__main__":
    assets = catalog()
    names = sys.argv[1:] or ["S02"]
    if not set(names) <= set(assets):
        raise SystemExit("Choose one or more of " + ", ".join(assets))
    for name in names:
        for entry in assets[name]:
            restore(entry)
