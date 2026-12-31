"""Which edition a script works on: Germany (default) or, with '--edition us', the United States.

Both editions share the rules, the scores and the app's code. Each has its own outlets, questions, readings and pages:
  Germany   data/      data/live/      data/de/      app/
  US        data/us/   data/us/live/   data/us/de/   app/us/
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NAME = 'de'
if '--edition' in sys.argv:
    i = sys.argv.index('--edition')
    NAME = sys.argv[i + 1]
    del sys.argv[i:i + 2]
if NAME not in ('de', 'us'):
    sys.exit(f'unknown edition {NAME}: de or us')
US = NAME == 'us'
DATA = ROOT / 'data/us' if US else ROOT / 'data'
LIVE = DATA / 'live'
GERMAN = DATA / 'de'
APP = ROOT / 'app/us' if US else ROOT / 'app'
