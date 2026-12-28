# Builds the package for CrazyGames:  python3 tools/make_crazygames_zip.py   ->  dist/candle-crypt-crazygames-bNN.zip
# The same files as the itch.io package. The only difference is one mark in index.html, <html data-portal="crazygames">,
# which js/game.js (PORTAL) and css/style.css read: no full screen of our own, no itch.io links, no save codes, only the game.
# Optional:  --out PATH  to write the zip somewhere else (the tests use this).
import sys
sys.dont_write_bytecode = True
import make_itch_zip as base

def mark(name, data):
    if name != 'index.html': return data
    old, new = b'<html lang="en">', b'<html lang="en" data-portal="crazygames">'
    if data.count(old) != 1: sys.exit('index.html: expected exactly one <html lang="en">')
    return data.replace(old, new)

if __name__ == '__main__':
    base.make('candle-crypt-crazygames', mark)
