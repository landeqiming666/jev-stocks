"""Find the resource tree from either the source checkout or the Mac bundle."""

import sys
from pathlib import Path


def default_resource_dir() -> Path:
    runtime = Path(sys.base_prefix).resolve()
    resources = runtime.parent
    if (
        runtime.name == "python"
        and resources.name == "Resources"
        and resources.parent.name == "Contents"
        and resources.parent.parent.suffix == ".app"
    ):
        return resources
    return Path(__file__).resolve().parents[2] / "resources"
