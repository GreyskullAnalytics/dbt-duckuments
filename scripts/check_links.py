"""Checks that every relative link and image in README.md and docs/*.md points at a file that exists.
usage: python scripts/check_links.py"""
import glob, os, re, sys

bad = 0
for f in ['README.md', 'CONTRIBUTING.md', 'SECURITY.md'] + sorted(glob.glob('docs/*.md')) + sorted(glob.glob('templates/**/*.md', recursive=True)):
    here = os.path.dirname(f)
    text = open(f, encoding='utf-8').read()
    for m in re.finditer(r'\]\(([^)#\s]+)(#[^)]*)?\)|src="([^"]+)"', text):
        target = m.group(1) or m.group(3)
        if target.startswith(('http', 'mailto:', '../../issues', '../../../issues')):
            continue
        if not os.path.exists(os.path.normpath(os.path.join(here, target))):
            print(f'{f}: broken link {target}')
            bad += 1
sys.exit(1 if bad else 0)
