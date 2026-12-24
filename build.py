"""Combine src/ and the synthetic recordings into one page: docs/viewer.html, and the landing page docs/index.html."""
import base64, gzip, json
from pathlib import Path
root = Path(__file__).parent; src = root / 'src'; data = root / 'synthetic_data'
files = [[p.name, json.loads(p.read_text(encoding='utf-8'))] for p in sorted(data.glob('Report*.json'))]
demo = json.dumps({'files': files, 'map': (data / 'patient_map.csv').read_text(encoding='utf-8')}, separators=(',', ':')).encode()
page = (src / 'template.html').read_text(encoding='utf-8')
for mark, text in {'STYLE': (src / 'style.css').read_text(encoding='utf-8'), 'DEMO': base64.b64encode(gzip.compress(demo, 9, mtime=0)).decode(),
                   **{n.upper(): (src / f'{n}.js').read_text(encoding='utf-8') for n in ('core', 'plots', 'files', 'report', 'app')}}.items():
    page = page.replace(f'/*{mark}*/', text, 1)
(root / 'docs').mkdir(exist_ok=True); (root / 'docs' / 'viewer.html').write_text(page, encoding='utf-8'); print(f'docs/viewer.html: {len(page) / 1e6:.2f} MB')
b64 = lambda n: base64.b64encode((src / n).read_bytes()).decode()
home = (src / 'home.html').read_text(encoding='utf-8')
for mark, text in {'ICON': b64('logo.svg'), 'LOGO': (src / 'logo.svg').read_text(), 'FOLDS': (src / 'folds.svg').read_text(), 'FLOCK': (src / 'murmuration.svg').read_text(), 'SHOT': b64('overview.png'), 'FONT4': b64('font-400.woff2'), 'FONT5': b64('font-500.woff2')}.items():
    home = home.replace(f'/*{mark}*/', text)
(root / 'docs' / 'index.html').write_text(home, encoding='utf-8')
