"""Screenshots for the home page and README: src/overview.webp, src/steps/*.webp, and with --banner images/home.png and the README figures (after build.py). Needs playwright, Chrome and Pillow; uses only the synthetic recordings."""
import io, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]; out = root / 'src' / 'steps'; out.mkdir(exist_ok=True)
data = [str(f) for f in sorted((root / 'synthetic_data').iterdir())]
RING = 'outline:4px solid #ea3680!important;outline-offset:1px!important;'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=next((a for a in sys.argv[1:] if not a.startswith('--')), None), args=['--no-sandbox'])
    if '--banner' in sys.argv:
        pg = b.new_page(viewport={'width': 1280, 'height': 560}, device_scale_factor=2); pg.goto((root / 'docs' / 'index.html').as_uri())
        pg.add_style_tag(content='nav,footer{display:none!important}'); pg.wait_for_timeout(400); pg.screenshot(path=root / 'images' / 'home.png')
        pg = b.new_page(viewport={'width': 1366, 'height': 720}, device_scale_factor=2); pg.goto((root / 'docs' / 'viewer.html').as_uri()); pg.wait_for_selector('.rec')
        for name, rec, tab in [('timeline', 0, 'timeline'), ('daily', 0, 'daily'), ('events', 0, 'events'), ('streaming', 5, 'stream')]:
            pg.click(f'.rec >> nth={rec}'); pg.click(f'#tab-{tab}'); pg.wait_for_timeout(1500); pg.locator('#view .cols' if name == 'daily' else '#view .panel').first.screenshot(path=root / 'images' / f'{name}.png')
        b.close(); sys.exit()
    pg = b.new_page(viewport={'width': 1400, 'height': 900}, device_scale_factor=2); pg.goto((root / 'docs' / 'viewer.html').as_uri()); pg.wait_for_timeout(1500)
    Image.open(io.BytesIO(pg.screenshot())).convert('RGB').resize((1600, 1029), Image.LANCZOS).save(out.parent / 'overview.webp', quality=86, method=6); pg.close()
    def shot(name, w, h, clip, rings, act):
        pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2)
        pg.goto((root / 'docs' / 'viewer.html').as_uri()); pg.wait_for_selector('.rec'); act(pg); pg.wait_for_timeout(900)
        pg.evaluate('document.activeElement.blur()'); pg.add_style_tag(content=f'{rings}{{{RING}}}.tabs{{outline-offset:-5px!important}}'); pg.wait_for_timeout(150)
        x, y, cw = clip; png = pg.screenshot(clip={'x': x, 'y': y, 'width': cw, 'height': cw * .625})
        Image.open(io.BytesIO(png)).convert('RGB').resize((1440, 900), Image.LANCZOS).save(out / f'{name}.webp', quality=82, method=6); pg.close()
    shot('1-open', 1360, 850, (0, 0, 800), '.import button', lambda g: None)
    shot('2-select', 1000, 625, (0, 0, 1000), '#load', lambda g: (g.set_input_files('#files', data), g.wait_for_selector('#select[open] tbody tr')))
    shot('3-explore', 1360, 850, (0, 0, 1100), '.tabs', lambda g: g.click('#tab-timeline'))
    shot('4-settings', 1280, 800, (320, 200, 640), '#none', lambda g: g.click('#gear'))
    shot('5-report', 1280, 800, (0, 0, 1280), '#pdf,#docx', lambda g: g.click('#report'))
    b.close()
