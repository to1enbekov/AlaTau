"""Rebuild the editable five-chapter slides from the versioned PowerPoint template."""
from copy import deepcopy
import json
import os
from pathlib import Path
import subprocess
import sys

from acceptance import reconcile

thesis = Path(__file__).resolve().parents[1]
snapshot = json.loads((thesis / 'facts.json').read_text(encoding='utf-8'))
assert reconcile(deepcopy(snapshot)) == snapshot
env = os.environ.copy()
runtime = Path.home() / '.cache/codex-runtimes/codex-primary-runtime/dependencies/node'
if (runtime / 'node_modules/@oai/artifact-tool').is_dir():
    env.setdefault('RUNTIME_NODE_MODULES', str(runtime / 'node_modules'))
    env.setdefault('RUNTIME_NODE', str(runtime / 'bin' / ('node.exe' if os.name == 'nt' else 'node')))
env.setdefault('RUNTIME_PYTHON', sys.executable)
env.setdefault('NODE_OPTIONS', '--max-old-space-size=4096')
node = env.get('RUNTIME_NODE', 'node')
for flags in (['--check'], []):
    subprocess.run([node, *flags, 'scripts/build_pptx.mjs'], env=env, cwd=thesis, check=True)
