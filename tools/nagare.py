#!/usr/bin/env python3
"""大会を 最初から最後まで 自動で遊んで、進み方と点数の計算を確かめる(音は消す)。2人 × 4ゲーム。約6分"""
import sys, os, threading, http.server, socketserver, json, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(ROOT, '_check', 'nagare'); os.makedirs(out, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), Q); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{port}/index.html#noinstall'
errs = []; ok = []; ng = []
def chk(name, cond, info=''): (ok if cond else ng).append(name + (' ' + str(info) if info else '')); print(('○ ' if cond else '× ') + name, info, flush=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--mute-audio', '--use-angle=metal'])
    c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    p = c.new_page()
    p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    p.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
    p.on('dialog', lambda d: d.accept())
    p.add_init_script('window.__izgDebug = {}')
    p.goto(base); p.wait_for_timeout(400)
    db = lambda: json.loads(p.evaluate("localStorage.getItem('oshogatsu-v1')") or '{}')
    p.click('[data-taikai]'); p.fill('[data-name="0"]', 'あか'); p.fill('[data-name="1"]', 'しろ'); p.click('[data-hajime]'); p.wait_for_timeout(300)
    t = db()['taikai']; chk('大会が始まる', t and t['gi'] == 0 and t['pi'] == 0 and len(t['players']) == 2)
    def play_one(tag, cx=0.5):   # かるたは 正しい札の場所を 聞いて おす(ときどき わざと まちがえる)
        p.click('[data-honban]'); p.wait_for_selector('#izg .izg-go', timeout=20000); p.click('#izg .izg-go')
        t0 = time.time(); n = 0
        while time.time() - t0 < 200:
            if p.query_selector('#izg .izg-big'): break
            if tag.startswith('karuta'):
                q = p.evaluate("(function(){var s=window.__izgDebug.karuta,b=document.querySelector('#izg canvas:not([style])').getBoundingClientRect();if(!s||s.ph!=='read')return null;var a=s.at();return [b.left+a[0]*b.width,b.top+a[1]*b.height]})()")
                if q: p.mouse.move(*q); p.mouse.down(); p.mouse.up(); n += 1
                p.wait_for_timeout(120 if cx == 0.5 else 300); continue
            x = 390 * (cx + 0.25 * ((n % 5) - 2) / 2); y = 844 * (0.45 + 0.08 * (n % 3))
            p.mouse.move(x, y); p.mouse.down(); p.mouse.move(x + 6, y - 6); p.mouse.up(); n += 1; p.wait_for_timeout(430)
        p.wait_for_timeout(1700)   # 点が 0から 数え上がるので、止まってから 読む
        big = p.inner_text('#izg .izg-big'); res = p.inner_text('#izg .izg-panel')
        p.screenshot(path=os.path.join(out, tag + '_end.png'))
        btn = p.inner_text('#izg .izg-btns'); p.click('#izg .izg-go'); p.wait_for_timeout(500)
        return int(''.join(ch for ch in big if ch.isdigit()) or 0), res, btn
    seen = {}
    for gi, gid in enumerate(['joya', 'tako', 'mochi', 'karuta']):
        for pi in range(2):
            t = db()['taikai']; me = (gi + pi) % 2
            chk(f'{gid} {pi+1}人目の番は 正しい人', t['gi'] == gi and t['pi'] == pi and t['players'][me]['name'] in p.inner_text('.ban h2'), p.inner_text('.ban h2').replace('\n', ' '))
            if gi == 0 and pi == 0:   # 本番の前に れんしゅう → 点に入らない
                p.click('[data-renshu]'); p.wait_for_selector('#izg .izg-go'); chk('れんしゅうの札', 'れんしゅう' in p.inner_text('#izg .izg-today')); p.click('#izg .izg-no'); p.wait_for_timeout(300)
                chk('れんしゅうを やめても 番は そのまま', db()['taikai']['pi'] == 0)
                p.click('[data-honban]'); p.wait_for_selector('#izg .izg-go'); p.click('#izg .izg-go'); p.wait_for_timeout(1500); p.click('#izg .izg-x'); p.wait_for_timeout(400)
                chk('本番を 途中でやめると 点は入らない', db()['taikai']['pi'] == 0 and p.query_selector('[data-honban]') is not None)
            score, res, btn = play_one(f'{gid}_{pi}', 0.5 if pi == 0 else 0.42)
            t = db()['taikai']; chk(f'{gid} {pi+1}人目の点が 入った', t['scores'][gid][me] == score, f'{score}点 / ボタン「{btn.strip()}」')
            seen[(gid, me)] = score
            if gi == 0 and pi == 0:   # つづきから
                p.goto('about:blank'); p.goto(base); p.wait_for_timeout(400); chk('開き直すと「つづきから」が出る', p.query_selector('[data-tsuzuki]') is not None); p.click('[data-tsuzuki]'); p.wait_for_timeout(300)
            if gi == 0 and pi == 1:   # さいごの人を やり直す
                p.wait_for_timeout(2500); p.click('[data-modosu]'); p.wait_for_timeout(300); t = db()['taikai']
                chk('さいごの人を やり直す', t['pi'] == 1 and t['scores']['joya'][1] is None)
                score, res, btn = play_one('joya_1b', 0.5); seen[('joya', 1)] = score
        p.wait_for_timeout(2600); p.screenshot(path=os.path.join(out, f'kekka_{gid}.png'), full_page=True)
        txt = p.inner_text('#app'); chk(f'{gid} の結果の画面', '結果 はっぴょう' in txt)
        p.click('[data-tsugi]'); p.wait_for_timeout(400)
    p.wait_for_timeout(6500); p.screenshot(path=os.path.join(out, 'final.png'), full_page=True)
    d = db(); t = d['taikai']; h = d['rireki'][0]
    PTS = [100, 70, 50, 40]
    tot = [0, 0]
    for gi, gid in enumerate(['joya', 'tako', 'mochi', 'karuta']):
        a, bb = seen[(gid, 0)], seen[(gid, 1)]; m = 2 if gi == 3 else 1
        ra = 1 + (bb > a); rb = 1 + (a > bb); tot[0] += PTS[ra - 1] * m; tot[1] += PTS[rb - 1] * m
    got = [pl['total'] for pl in h['players']]
    chk('合計の お年玉ポイントが 計算どおり', got == tot, f'{got} / 計算 {tot} / 点 {seen}')
    chk('表彰式が 出た・記録に 入った', t['done'] and len(d['rireki']) == 1 and '優勝' in p.inner_text('#app'))
    p.click('[data-mou]'); p.wait_for_timeout(300); t = db()['taikai']
    chk('同じメンバーで もう一度', t['done'] is False and t['gi'] == 0 and len(t['players']) == 2)
    p.goto('about:blank'); p.goto(base); p.wait_for_timeout(300); p.click('[data-rireki]'); p.wait_for_timeout(300); p.screenshot(path=os.path.join(out, 'rireki.png'), full_page=True)
    b.close()
print('○', len(ok), '×', len(ng), 'エラー', len(errs)); [print('  ', e[:300]) for e in errs[:20]]
sys.exit(1 if ng or errs else 0)
