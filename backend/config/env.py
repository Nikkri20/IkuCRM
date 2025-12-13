import os
from pathlib import Path


def load_env_file(file_path):
    env_path = Path(file_path)

    if not env_path.exists():
        return

    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()

        if not line or line.startswith("#") or "=" not in line:
            continue

        key, value = line.split("=", 1)
        normalized_key = key.strip()

        if not normalized_key:
            continue

        normalized_value = value.strip().strip('"').strip("'")

        # Do not override environment variables already provided by the shell/CI.
        if normalized_key not in os.environ:
            os.environ[normalized_key] = normalized_value
