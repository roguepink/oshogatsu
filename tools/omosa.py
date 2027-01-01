# 重さ: 描く回数・三角の数・粗い画面での GPU の時間・最初に落とす量を 測る
import sys,os,threading,http.server,socketserver
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def log_message(s,*a): pass
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),Q); srv.daemon_threads=True; threading.Thread(target=srv.serve_forever,daemon=True).start()
HOOK='''window.__izgDebug={};(function(){var P=WebGL2RenderingContext.prototype;window.__d={c:0,t:0,f:0,ts:0};
['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'].forEach(function(n){var o=P[n];P[n]=function(m,a,b,c,d){var cnt=n.indexOf('Arrays')>0?b:a,inst=n=='drawArraysInstanced'?c:n=='drawElementsInstanced'?d:1;window.__d.c++;if(m==4)window.__d.t+=cnt/3*inst;return o.apply(this,arguments)}});
var R=window.requestAnimationFrame;window.requestAnimationFrame=function(f){return R(function(t){if(window.__last!==t){window.__last=t;window.__d.f++}f(t)})}})()'''
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--mute-audio','--use-angle=metal'])
    c=b.new_context(viewport={'width':390,'height':760},device_scale_factor=3,has_touch=True,is_mobile=True); p=c.new_page(); p.add_init_script(HOOK)
    N=[]; p.on('response',lambda r:N.append((r.url.split('/',3)[3].split('#')[0].split('?')[0],int(r.headers.get('content-length') or 0))))
    p.goto('http://127.0.0.1:%d/index.html'%srv.server_address[1]); p.wait_for_timeout(1500); a=sum(x[1] for x in N); n0=len(N); print('開いた直後 %.2fMB %d個'%(a/1e6,n0)); 
    p.goto('http://127.0.0.1:%d/index.html#noinstall'%srv.server_address[1]); p.reload(); p.wait_for_timeout(600)
    for gid in ['joya','tako','mochi','karuta']:
        N.clear(); p.click('[data-solo]') if p.query_selector('[data-solo]') and p.is_visible('[data-solo]') else None; p.click('[data-g="%s"]'%gid); p.wait_for_selector('#izg .izg-go',timeout=15000); p.wait_for_timeout(1500); p.click('#izg .izg-go'); p.wait_for_timeout(3500); p.evaluate('window.__d={c:0,t:0,f:0}'); p.wait_for_timeout(1500)
        d=p.evaluate('window.__d'); cv=p.evaluate("[].map.call(document.querySelectorAll('#izg canvas'),function(c){return c.width+'x'+c.height}).join(' ')")
        mem=p.evaluate('performance.memory.usedJSHeapSize/1e6'); print('%s 1コマに 描く回数 %.0f 三角 %.0f  画面 %s メモリ %.0fMB 落とした物 %.2fMB'%(gid,d['c']/d['f'],d['t']/d['f'],cv,mem,sum(x[1] for x in N)/1e6),flush=True); p.click('#izg .izg-x'); p.wait_for_timeout(300)
    os._exit(0)
