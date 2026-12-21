#!/usr/bin/env python3
"""Works out where every node of the 11-14 map sits and writes layout.json in this folder.

    python3 tools/goals-map/layout.py          # place new nodes; old ones stay where they are
    python3 tools/goals-map/layout.py --all    # lay the whole map out again (every node moves)

The work is done by tools/goals-map-15-18/layout.py, the script that lays out both maps:
it opens the built page in a headless browser, lets the page's own forces run with real
text widths, and saves the result. Commit layout.json.
"""
import pathlib
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.exit(subprocess.call([sys.executable, '-B', str(HERE.parent / 'goals-map-15-18' / 'layout.py'),
                          '--dir', str(HERE), '--page', 'goals-map-11-14.html'] + sys.argv[1:]))
