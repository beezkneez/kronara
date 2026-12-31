# Phone shots (1170x2532 PNG) -> docs/assets/screenshots/phone-<name>[-dark].webp at 780x1688, q85.
# python hero-phone-webp.py [source folder]   (default shots-out/phone)
import os, sys
from PIL import Image
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), 'shots-out', 'phone')
dst = os.path.join(os.path.dirname(__file__), '..', 'docs', 'assets', 'screenshots')
for n in ['home', 'book', 'passes', 'progress']:
    for suf in ['', '-dark']:
        f = os.path.join(src, n + suf + '.png')
        if not os.path.exists(f): continue
        im = Image.open(f).convert('RGB').resize((780, 1688), Image.LANCZOS)
        out = os.path.join(dst, 'phone-' + n + suf + '.webp')
        im.save(out, 'WEBP', quality=85, method=6)
        print(out, os.path.getsize(out) // 1024, 'KB')
