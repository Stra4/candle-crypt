# Builds the package for itch.io:  python3 tools/make_itch_zip.py   ->  dist/candle-crypt-itch-bNN.zip
# NN is the build number from data-build="NN" in index.html (players only see the version, e.g. "v1.1").
# The zip holds only what the game loads: index.html at its root, plus css/, js/ and fonts/,
# with relative paths. Never tests/, tools/, dist/, .git or CLAUDE.md.
# Optional:  --out PATH  to write the zip somewhere else (the tests use this).
import os, re, sys, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ['index.html']
DIRS = ['css', 'js', 'fonts']
PORTAL_ONLY = ['js/y8.js']  # files of one portal: only that portal's package has them (make_y8_zip.py)

def build_number():
    m = re.search(r'data-build="(\d+)"', open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read())
    if not m: sys.exit('No data-build="NN" in index.html')
    return m.group(1)

def entries(extra=()):
    out = list(FILES)
    for d in DIRS:
        for base, subdirs, names in os.walk(os.path.join(ROOT, d)):
            subdirs[:] = sorted(x for x in subdirs if not x.startswith('.') and x != '__pycache__')
            for n in sorted(names):
                if n.startswith('.'): continue
                f = os.path.relpath(os.path.join(base, n), ROOT).replace(os.sep, '/')
                if f not in PORTAL_ONLY or f in extra: out.append(f)
    return out

def make(name, change=lambda n, data: data, extra=(), suffix=''):
    """Write dist/<name>-bNN.zip. change(path, bytes) may alter a file on its way in (make_crazygames_zip.py uses it)."""
    out = os.path.join(ROOT, 'dist', f'{name}-b{build_number()}{suffix}.zip')
    if '--out' in sys.argv: out = os.path.abspath(sys.argv[sys.argv.index('--out') + 1])
    os.makedirs(os.path.dirname(out), exist_ok=True)
    names = entries(extra)
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for n in names:
            info = zipfile.ZipInfo(n, date_time=(2026, 1, 1, 0, 0, 0))  # fixed date: same files, same zip
            info.compress_type = zipfile.ZIP_DEFLATED; info.external_attr = 0o644 << 16
            z.writestr(info, change(n, open(os.path.join(ROOT, n), 'rb').read()))
    print(f'{out}  ({len(names)} files, {os.path.getsize(out) // 1024} KB)')

if __name__ == '__main__':
    make('candle-crypt-itch')
