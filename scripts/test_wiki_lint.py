"""Proves the wiki linter goes red. Run: python -m unittest discover -s scripts"""
import os, subprocess, sys, tempfile, unittest
from pathlib import Path

LINT = Path(__file__).with_name("wiki_lint.py").resolve()


class WikiLintTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(dir=".")
        self.root = Path(self.tmp.name).resolve()
        self.addCleanup(self.tmp.cleanup)
        self.git("init", "-q")
        self.write("raw/a.md", "source\n")
        self.write("wiki/index.md", "[[log]]\n")
        self.write("wiki/log.md", "## entry\n")
        self.git("add", "-A")
        self.git("-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "base")

    def git(self, *args):
        subprocess.run(["git", *args], cwd=self.root, check=True, capture_output=True)

    def write(self, path, text):
        target = self.root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding="utf-8")

    def lint(self):
        env = {k: v for k, v in os.environ.items() if k != "WIKI_BASE"}
        done = subprocess.run([sys.executable, str(LINT), str(self.root)], capture_output=True, text=True, env=env)
        return done.returncode, done.stdout

    def assert_red(self, label):
        code, out = self.lint()
        self.assertEqual(code, 1, out)
        self.assertIn(label, out)

    def test_clean_passes(self):
        self.assertEqual(self.lint()[0], 0, self.lint()[1])

    def test_edited_raw(self):
        self.write("raw/a.md", "changed\n")
        self.assert_red("RAW CHANGED")

    def test_rewritten_log(self):
        self.write("wiki/log.md", "other\n")
        self.assert_red("LOG REWRITTEN")

    def test_broken_link_and_secret(self):
        self.write("wiki/index.md", "[[log]] [[nope]] sk-ant-" + "a" * 30 + "\n")
        self.assert_red("BROKEN WIKILINK")
        self.assert_red("SECRET")

    def test_stale_code_pointer(self):
        self.write("code.py", "x = 1\n")
        self.write("wiki/index.md", "---\nchecked:\n  code.py: " + "0" * 40 + "\n---\n[[log]] (repo: code.py)\n")
        self.assert_red("STALE")


if __name__ == "__main__":
    unittest.main()
