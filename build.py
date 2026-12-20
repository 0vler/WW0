#!/usr/bin/env python3
"""Builds index.html from src/: the game ships as one file, but is edited as many.
src/index.template.html holds the page; @@CSS@@ is replaced by src/style.css and @@JS@@ by every
src/js/*.js file in name order. The JS files share one block scope (they are glued inside the same
`{ ... }`), so they behave exactly like one script: order matters only for code that runs at load time.
Usage: python3 build.py          -> writes index.html
       python3 build.py --check  -> exits 1 if index.html is not what src/ builds (nothing written)"""
import glob, os, sys
here = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(here, 'src')
def build():
    tpl = open(os.path.join(src, 'index.template.html'), encoding='utf-8').read()
    css = open(os.path.join(src, 'style.css'), encoding='utf-8').read()
    js = ''.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(src, 'js', '*.js'))))
    for name, part in (('@@CSS@@\n', css), ('@@JS@@\n', js)):
        assert tpl.count(name) == 1, name
        assert part.endswith('\n'), name
        tpl = tpl.replace(name, part)
    return tpl
out = build()
dst = os.path.join(here, 'index.html')
if '--check' in sys.argv:
    same = os.path.exists(dst) and open(dst, encoding='utf-8').read() == out
    print('index.html is up to date' if same else 'index.html differs from src/ (run build.py)')
    sys.exit(0 if same else 1)
open(dst, 'w', encoding='utf-8').write(out)
print('built index.html', len(out.encode('utf-8')), 'bytes')
