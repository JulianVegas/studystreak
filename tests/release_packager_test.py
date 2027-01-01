"""Standard-library tests for the staging helper; no network or deployment."""
import importlib.util
import hashlib
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

spec = importlib.util.spec_from_file_location("prepare_release", Path(__file__).resolve().parents[1] / "tools" / "prepare_release.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class ReleasePreparationTest(unittest.TestCase):
    def setUp(self):
        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.old, self.new, self.out = [self.root / n for n in ("old", "new", "out")]
        for folder in (self.old, self.new):
            (folder / "assets").mkdir(parents=True)
            (folder / "index.html").write_text(folder.name)
            (folder / "service-worker.js").write_text(folder.name + " worker")
        (self.old / "assets" / "old-hash.js").write_text("old asset")
        (self.new / "assets" / "new-hash.js").write_text("new asset")

    def test_only_previous_assets_retained(self):
        result = module.prepare(self.new, self.old, self.out)
        self.assertEqual(result["retainedPreviousAssets"], ["assets/old-hash.js"])
        self.assertEqual((self.out / "index.html").read_text(), "new")
        self.assertEqual((self.out / "service-worker.js").read_text(), "new worker")
        self.assertEqual((self.out / "assets" / "old-hash.js").read_text(), "old asset")
        self.assertEqual(result["stagedFiles"]["assets/old-hash.js"], hashlib.sha256(b"old asset").hexdigest())

    def test_conflict_blocks_publishable_output(self):
        (self.new / "assets" / "old-hash.js").write_text("not old asset")
        with self.assertRaisesRegex(ValueError, "Conflicting asset path"):
            module.prepare(self.new, self.old, self.out)
        self.assertFalse(self.out.exists())

    def test_existing_output_is_never_overwritten(self):
        self.out.mkdir()
        (self.out / "keep").write_text("keep")
        with self.assertRaisesRegex(ValueError, "Output already exists"):
            module.prepare(self.new, self.old, self.out)
        self.assertEqual((self.out / "keep").read_text(), "keep")

    def test_source_paths_not_used_as_output(self):
        with self.assertRaisesRegex(ValueError, "inside a source"):
            module.prepare(self.new, self.old, self.new / "staged")
        self.assertFalse((self.new / "staged").exists())

    def test_identical_asset_is_deduplicated(self):
        (self.new / "assets" / "old-hash.js").write_text("old asset")
        result = module.prepare(self.new, self.old, self.out)
        self.assertEqual(result["retainedPreviousAssets"], [])
        self.assertIn("assets/old-hash.js", result["currentFiles"])


if __name__ == "__main__":
    unittest.main()
