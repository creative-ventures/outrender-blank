"""Build the files returned by MCP for both products using a temporary binding."""

import os
from pathlib import Path
import subprocess
import tempfile


def check_starters(workspace):
    # Backend imports can initialize local storage on runners without /data.
    os.environ.setdefault("STORAGE_ROOT", str(workspace / "storage"))
    from app.api.v1.projects import effective_design
    from app.services import starter

    project = {
        "id": 42,
        "revision": 1,
        "name": "Starter verification",
        "design": effective_design({
            "languages": {
                "locales": ["ru-RU", "en-US", "ar-SA", "zh-CN"],
                "defaultLocale": "ru-RU",
            },
        }),
    }

    for product in ("sites", "slides"):
        root = workspace / product
        for path, content in starter.build(project, product)["files"].items():
            target = root / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(content, encoding="utf-8")
        for command in (["npm", "ci"], ["npm", "run", "build"]):
            subprocess.run(
                command,
                cwd=root,
                check=True,
                env={**os.environ, "NEXT_TELEMETRY_DISABLED": "1"},
            )


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="mcp-starter-") as directory:
        check_starters(Path(directory))
