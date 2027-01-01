"""Prepare a local, deployable static directory without deploying it.

Keeps old hashed assets to support original cached HTML during migration.
The deploy operator must provide the exact previously deployed asset directory.
"""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory


def files(root):
    return sorted(path for path in root.rglob("*") if path.is_file())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def prepare(current: Path, previous: Path, output: Path):
    current, previous, output = (p.resolve() for p in (current, previous, output))
    if output.exists():
        raise ValueError("Output already exists; select a fresh directory.")
    for source in (current, previous):
        if not (source / "index.html").is_file() or not (source / "assets").is_dir():
            raise ValueError(f"Not a built StudyStreak distribution: {source}")
        if any(path.is_symlink() for path in source.rglob("*")):
            raise ValueError("Distribution contains a symbolic link.")
    if not (current / "service-worker.js").is_file():
        raise ValueError("Current build is missing the service worker.")
    if output.is_relative_to(current) or output.is_relative_to(previous):
        raise ValueError("Output cannot be inside a source distribution.")
    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output.parent) as tmp:
        stage = Path(tmp) / "site"
        shutil.copytree(current, stage)
        retained = []
        for old in files(previous / "assets"):
            relative = old.relative_to(previous)
            target = stage / relative
            if target.exists():
                if digest(target) != digest(old):
                    raise ValueError(f"Conflicting asset path: {relative}")
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(old, target)
            retained.append(relative.as_posix())
        manifest = {
            "currentFiles": {p.relative_to(current).as_posix(): digest(p) for p in files(current)},
            "retainedPreviousAssets": retained,
            "stagedFiles": {p.relative_to(stage).as_posix(): digest(p) for p in files(stage)},
        }
        # Require matching current bytes and retain required old asset bytes.
        assert all(manifest["stagedFiles"][p] == sha for p, sha in manifest["currentFiles"].items())
        assert all(digest(stage / p) == digest(previous / p) for p in retained)
        stage.rename(output)
    return manifest


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--current", required=True, type=Path)
    parser.add_argument("--previous", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    try:
        manifest = prepare(args.current, args.previous, args.output)
        print(json.dumps(manifest, indent=2))
    except ValueError as error:
        parser.exit(2, f"Release preparation failed: {error}\n")
