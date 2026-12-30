"""Update content identifiers in the static load-study module graph, leaves first."""
from pathlib import Path
import hashlib
import re
import sys

WEB = Path(__file__).resolve().parents[1] / 'web'
LINKS = {
    'inference.mjs': ['dynamics.mjs'],
    'fit-worker.mjs': ['inference.mjs'],
    'challenge.mjs': ['inference.mjs', 'fit-worker.mjs'],
    'reviews.mjs': ['dynamics.mjs'],
    'study.mjs': ['reviews.mjs', 'challenge.mjs', 'dynamics.mjs', 'projection.mjs'],
    'app.mjs': ['study.mjs', 'safety.mjs'],
    'index.html': ['study.css', 'safety.css', 'app.mjs'],
}

def update(check=False):
    for parent, deps in LINKS.items():
        path = WEB / parent
        original = path.read_text(encoding='utf-8')
        text = original
        for name in deps:
            digest = hashlib.sha256((WEB / name).read_bytes().replace(b'\r\n', b'\n')).hexdigest()[:12]
            pattern = re.escape(name) + r"""(?:\?asset=[a-f0-9]+)?(?=['"])"""
            text, n = re.subn(pattern, name+'?asset='+digest, text)
            if n != 1:
                raise ValueError(f'Expected one reference to {name} in {parent}')
        if text != original:
            if check:
                raise ValueError(f'Stale references in {parent}. Run python tools/refresh_assets.py')
            path.write_text(text, encoding='utf-8', newline='\n')

if __name__ == '__main__':
    update('--check' in sys.argv)
