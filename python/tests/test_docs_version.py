"""The README and AGENTS.md of this package name the package's own version in
every install command (scripts/sdk/set_version.py writes them all)."""

import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
PIN = re.compile(r"(?:\bv|-|_platform-|@|SDK |version )(\d+\.\d+\.\d+)(?!\.?\d)")


def _version() -> str:
    found = re.search(r'^version = "([^"]+)"', (ROOT / "pyproject.toml").read_text(encoding="utf-8"), re.M)
    assert found
    return found.group(1)


@pytest.mark.parametrize("doc", ["README.md", "AGENTS.md"])
def test_the_docs_name_this_version(doc: str) -> None:
    named = set(PIN.findall((ROOT / doc).read_text(encoding="utf-8")))
    assert named == {_version()}
