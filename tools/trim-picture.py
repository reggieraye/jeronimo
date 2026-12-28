#!/usr/bin/env python3
"""Trims a picture in line to the edges of its ink.

A scan of an engraving carries a margin of blank paper, and the margin differs
from scan to scan. The page lines a picture up by the edges of its file, so the
file must end where the drawing ends. This finds the first and last column and
row that hold ink, and crops the file to them.

Usage: python3 tools/trim-picture.py packs/de/art/picture.jpg [...]
The work is done by tools/picture.mjs, which runs on any computer once `npm install` has been run.
"""
import os, subprocess, sys

here = os.path.dirname(os.path.abspath(__file__))
sys.exit(subprocess.run(['node', os.path.join(here, 'picture.mjs'), 'trim', *sys.argv[1:]]).returncode)
