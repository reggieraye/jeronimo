#!/usr/bin/env python3
"""Trims a picture in line to the edges of its ink.

A scan of an engraving carries a margin of blank paper, and the margin differs
from scan to scan. The page lines a picture up by the edges of its file, so the
file must end where the drawing ends. This finds the first and last column and
row that hold ink, and crops the file to them.

Usage: python3 tools/trim-picture.py packs/de/art/picture.jpg [...]
It uses sips, which comes with macOS, and needs nothing else.
"""
import struct, subprocess, sys, tempfile, os

SHARE = 0.012  # A row or column holds ink when this share of it is dark.

def pixels(path):
    with tempfile.TemporaryDirectory() as folder:
        bmp = os.path.join(folder, 'p.bmp')
        subprocess.run(['sips', '-s', 'format', 'bmp', path, '--out', bmp], check=True, capture_output=True)
        data = open(bmp, 'rb').read()
    offset = struct.unpack_from('<I', data, 10)[0]
    width, height = struct.unpack_from('<ii', data, 18)
    bits = struct.unpack_from('<H', data, 28)[0]
    step = bits // 8
    row = (width * step + 3) // 4 * 4
    flipped = height > 0
    height = abs(height)
    gray = []
    for y in range(height):
        at = offset + (height - 1 - y if flipped else y) * row
        line = data[at:at + width * step]
        gray.append([(line[x * step] + line[x * step + 1] + line[x * step + 2]) // 3 for x in range(width)])
    return width, height, gray

def trim(path):
    width, height, gray = pixels(path)
    flat = sorted(v for line in gray[::4] for v in line[::4])
    paper = flat[int(len(flat) * 0.7)]
    dark = paper - 70
    columns = [sum(1 for y in range(height) if gray[y][x] < dark) / height for x in range(width)]
    rows = [sum(1 for v in line if v < dark) / width for line in gray]
    inked = lambda shares: [i for i, s in enumerate(shares) if s >= SHARE]
    xs, ys = inked(columns), inked(rows)
    if not xs or not ys:
        print(f'{path}: no ink found, left as it is')
        return
    left, right, top, bottom = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
    if (left, top, right, bottom) == (0, 0, width, height):
        print(f'{path}: already ends at its ink')
        return
    subprocess.run(['sips', '-c', str(bottom - top), str(right - left), '--cropOffset', str(top), str(left), path], check=True, capture_output=True)
    print(f'{path}: {width}x{height}, trimmed left {left}, top {top}, right {width - right}, bottom {height - bottom}')

for path in sys.argv[1:]:
    trim(path)
