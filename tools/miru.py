#!/usr/bin/env python3
"""画面を撮って 目で見るための道具(音は消す)。 使い方: miru.py <出力フォルダ> [iphone|small]"""
import sys, os, threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
size = {'iphone': (390, 844), 'small': (320, 568), 'wide': (820, 1180)}[sys.argv[2] if len(sys.argv) > 2 else 'iphone']
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{port}/index.html'
errs = []
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--mute-audio', '--use-angle=metal', '--enable-unsafe-swiftshader'])
    c = b.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=2, has_touch=True, is_mobile=True)
    p = c.new_page()
    p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    p.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
    def shot(name, full=False): p.screenshot(path=os.path.join(out, name + '.png'), full_page=full)
    def go(h): p.goto('about:blank'); p.goto(base + '#noinstall' + h); p.wait_for_timeout(500)
    go(''); shot('01_home', True)
    p.click('[data-asobikata]'); p.wait_for_timeout(200); shot('02_asobikata', True)
    go(''); p.click('[data-taikai]'); p.wait_for_timeout(200)
    p.fill('[data-name="0"]', 'おじいちゃん'); p.fill('[data-name="1"]', 'パパ'); p.click('[data-fuyasu]'); p.fill('[data-name="2"]', 'はると')
    shot('03_setup', True)
    p.click('[data-hajime]'); p.wait_for_timeout(300); shot('04_turn1', True)
    go('&demo=turn'); shot('05_turn_mid', True)
    go('&demo=kekka'); p.wait_for_timeout(2600); shot('06_kekka', True)
    go('&demo=final'); p.wait_for_timeout(6200); shot('07_final', True)
    go('&demo=final'); p.wait_for_timeout(4700); shot('07b_final_kami')
    open(os.path.join(out, 'kekka_image.txt'), 'w').write(p.evaluate('window.__taikai.image()'))
    go(''); p.click('[data-solo]'); p.wait_for_timeout(200); shot('08_solo', True)
    # 4つのゲームを 開いて 撮る
    for i, g in enumerate(['joya', 'tako', 'mochi', 'karuta']):
        go(''); p.click('[data-solo]'); p.click(f'[data-g="{g}"]'); p.wait_for_timeout(2500); shot(f'1{i}_{g}_start')
        p.click('#izg .izg-go'); p.wait_for_timeout(1500)
        for n in range(6):
            p.mouse.click(size[0] / 2, size[1] * 0.55); p.wait_for_timeout(700)
        shot(f'1{i}_{g}_play')
    b.close()
import base64
d = open(os.path.join(out, 'kekka_image.txt')).read().split(',', 1)[1]; open(os.path.join(out, '09_kekka_image.png'), 'wb').write(base64.b64decode(d)); os.remove(os.path.join(out, 'kekka_image.txt'))
print('エラー', len(errs)); [print(' ', e[:300]) for e in errs[:20]]
