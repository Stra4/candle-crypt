# Builds the package for Y8:  python3 tools/make_y8_zip.py   ->  dist/candle-crypt-y8-bNN.zip
# The same files as the itch package, plus js/y8.js, with these changes on the way in:
#   - index.html gets <html data-portal="y8"> and loads js/y8.js right after js/ads.js
#   - every address of another site goes away (Y8 allows none, not even in code nobody sees)
# While the App ID or Game ID in js/y8.js is empty, the name ends in "-test".
# Optional:  --out PATH  to write the zip somewhere else (the tests use this).
import os, re, sys
sys.dont_write_bytecode = True
import make_itch_zip as base

ADS = '<script src="js/ads.js"></script>\n'
CHANGES = {  # exact text or pattern -> what the Y8 package has instead; each must be there exactly once
    'index.html': [
        (re.escape('<html lang="en">'), '<html lang="en" data-portal="y8">'),
        (re.escape(ADS), ADS + '<script src="js/y8.js"></script>\n'),
        (r' · <a class="lnk" href="https://[^"]*" target="_blank" rel="noopener">Feedback</a>', '')],
    'js/game.js': [
        (r"const GAMEURL='[^']*'", "const GAMEURL=''"),
        (r"INTENT='[^']*'", "INTENT=''"),
        (r"h\.textContent='[^']*candle-crypt'", 'h.textContent=GAMEURL'),
        (r'const ITCH=[^;]*;', 'const ITCH=false;')],
}
ADDRESS = re.compile(r'(?:[a-z][a-z0-9+.-]*:)?//[\w-]+(?:\.[\w-]+)+|(?<![\w@.-])(?:[\w-]+\.)+(?:com|io|org|net|zone|gg)\b', re.I)

def change(name, data):
    if not name.endswith(('.html', '.js', '.css')): return data
    s = data.decode('utf-8')
    for old, new in CHANGES.get(name, []):
        s, n = re.subn(old, lambda m: new, s)
        if n != 1: sys.exit(f'{name}: expected exactly one {old} (found {n})')
    bad = [a for a in ADDRESS.findall(s) if a != 'https://cdn.y8.com']
    if bad: sys.exit(f'{name}: address of another site: {bad}')
    return s.encode('utf-8')

def test_only():
    s = open(os.path.join(base.ROOT, 'js', 'y8.js'), encoding='utf-8').read()
    m = re.search(r"var IDS = \{ app: '([^']*)', game: '([^']*)' \};", s)
    if not m: sys.exit('js/y8.js: no IDS line')
    return not (m.group(1) and m.group(2))

if __name__ == '__main__':
    base.make('candle-crypt-y8', change, extra=['js/y8.js'], suffix='-test' if test_only() else '')
