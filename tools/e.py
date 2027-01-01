#!/usr/bin/env python3
"""アイコン・LINE に出る絵(ogp.jpg)を、アプリの中の絵(SVG)から作る。 使い方: e.py"""
import os, threading, http.server, socketserver, io
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), Q); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
F = '"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif'
ICHIMATSU = 'background-color:#d8392b;background-image:linear-gradient(45deg,#a92419 25%,transparent 25%,transparent 75%,#a92419 75%),linear-gradient(45deg,#a92419 25%,transparent 25%,transparent 75%,#a92419 75%);background-size:{0}px {0}px;background-position:0 0,{1}px {1}px'
def mochi(kao):   # 鏡もち(アイコン用に 大きく)。0 0 200 200
    return ('<svg viewBox="0 0 200 200" width="100%" height="100%"><circle cx="100" cy="104" r="78" fill="#ef4b35"/><circle cx="100" cy="104" r="88" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-dasharray="2 15" stroke-linecap="round"/>'
            '<path d="M52 186l8-26h80l8 26z" fill="#e4bd84"/><rect x="44" y="152" width="112" height="13" rx="5" fill="#f0d3a2" stroke="#d5a566" stroke-width="2"/>'
            '<ellipse cx="100" cy="134" rx="56" ry="26" fill="#fff" stroke="#ead9c4" stroke-width="2.5"/><ellipse cx="100" cy="101" rx="42" ry="23" fill="#fff" stroke="#ead9c4" stroke-width="2.5"/>'
            '<circle cx="100" cy="66" r="19" fill="#f7941d"/><circle cx="94" cy="60" r="4.5" fill="#ffc46b"/><path d="M100 48q12-15 25-6-9 12-25 6z" fill="#2f7d5c"/>' + kao + '</svg>')
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--mute-audio'])
    p = b.new_page(viewport={'width': 1200, 'height': 630}, device_scale_factor=1)
    p.goto(f'http://127.0.0.1:{port}/index.html#noinstall'); p.wait_for_timeout(300)
    HERO = p.evaluate('window.__taikai.HERO'); ICON = p.evaluate('window.__taikai.ICON'); kao = p.evaluate('window.__taikai.KAO(100, 99, 1.9)')
    def render(html, w, h, path, scale=1):
        q = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=scale)
        q.set_content('<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0}body{font-family:' + F + '}</style>' + html); q.wait_for_timeout(200)
        png = q.screenshot(); q.close(); im = Image.open(io.BytesIO(png)).convert('RGB'); return im
    # アイコン(512)。まわりは 市松の赤、まん中に 鏡もち
    icon = f'<div style="width:512px;height:512px;{ICHIMATSU.format(64, 32)};display:grid;place-items:center"><div style="width:408px;height:408px;border-radius:50%;background:#fff6e6;box-shadow:0 0 0 10px #f3b73b;padding:22px">{mochi(kao)}</div></div>'
    im = render(icon, 512, 512, None); im.save(os.path.join(ROOT, 'icon-512.png')); im.resize((192, 192), Image.LANCZOS).save(os.path.join(ROOT, 'icon-192.png')); im.resize((180, 180), Image.LANCZOS).save(os.path.join(ROOT, 'apple-touch-icon.png'))
    # まわりを切られても よい版(絵は まん中の 6割ちょっと)
    mask = f'<div style="width:512px;height:512px;{ICHIMATSU.format(64, 32)};display:grid;place-items:center"><div style="width:330px;height:330px;border-radius:50%;background:#fff6e6;box-shadow:0 0 0 8px #f3b73b;padding:16px">{mochi(kao)}</div></div>'
    render(mask, 512, 512, None).save(os.path.join(ROOT, 'maskable-512.png'))
    # LINE に出る絵(1200x630)
    chips = ''.join(f'<span style="display:flex;align-items:center;gap:10px;background:#fffaf0;border:3px solid #f0c9b6;border-radius:999px;padding:6px 22px 6px 8px;font-weight:900;font-size:27px;color:#a92419"><span style="width:50px;height:50px;display:block">{ICON[k]}</span>{n}</span>' for k, n in [('joya', '除夜の鐘'), ('tako', '初夢だこ'), ('mochi', '鏡もちタワー')])
    ogp = (f'<div style="width:1200px;height:630px;background:#fff6e6;background-image:radial-gradient(#f3dcc0 2.4px,transparent 2.6px);background-size:26px 26px;position:relative;overflow:hidden">'
           f'<div style="position:absolute;left:0;right:0;top:0;height:28px;{ICHIMATSU.format(28, 14)}"></div><div style="position:absolute;left:0;right:0;bottom:0;height:28px;{ICHIMATSU.format(28, 14)}"></div>'
           f'<div style="position:absolute;left:56px;top:78px;width:560px">'
           f'<span style="display:inline-block;background:#d8392b;color:#fff;font-weight:900;font-size:26px;letter-spacing:.25em;border-radius:999px;padding:4px 22px 4px 30px">新春</span>'
           f'<div style="font-weight:900;font-size:92px;line-height:1.16;color:#a92419;margin-top:10px;text-shadow:0 3px 0 #fff,0 7px 0 #f3d9b5">お正月<br><span style="color:#c98a12">ゲーム大会</span></div>'
           f'<div style="font-weight:900;font-size:34px;color:#3d2b22;margin-top:18px;line-height:1.45">3つのゲームで<br>みんなで 点数しょうぶ!</div></div>'
           f'<div style="position:absolute;right:44px;top:70px;width:566px;filter:none"><div style="border-radius:30px;box-shadow:0 8px 0 #ecd2ae">{HERO}</div></div>'
           f'<div style="position:absolute;left:56px;right:44px;bottom:56px;display:flex;gap:14px;align-items:center">{chips}</div></div>')
    im = render(ogp, 1200, 630, None); im.save(os.path.join(ROOT, 'ogp.jpg'), quality=88, optimize=True)
    b.close()
print('作った: icon-512/192・apple-touch-icon・maskable-512・ogp.jpg', os.path.getsize(os.path.join(ROOT, 'ogp.jpg')) // 1024, 'KB')
