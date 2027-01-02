"""効果音の大きさを 測る(音は鳴らさない)。山=いちばん大きい所(1で割れる)・強さ=0.1秒の平均。音楽の強さは だいたい 0.03〜0.05"""
import os
from playwright.sync_api import sync_playwright
src=open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'js/oto.js')).read()
L=[['fx','yoi'],['fx','ima'],['fx','hajime'],['fx','touch'],['fx','deal',2],['fx','flip'],['fx','reveal'],['fx','hint'],['fx','slap',1,0],['fx','slap',5,2],['fx','slap',9,3],['fx','fly'],['fx','pile',3],['fx','miss'],['fx','sweep'],['fx','gold'],['fx','fin'],['fx','hazumi'],['fx','furi'],['fx','mochi',0],['fx','mochi',4],['fx','pick',0],['fx','pick',6,True],['fx','biri'],['fx','count',3],['fx','kane',9],['fx','kane',3],['fx','kane',0],['fx','ochi'],['fx','owari'],['ui','tap'],['ui','go'],['ui','win']]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--mute-audio','--autoplay-policy=no-user-gesture-required']); p=b.new_page(); p.route('http://oto.test/',lambda r:r.fulfill(body='<title>x</title>',content_type='text/html')); p.goto('http://oto.test/'); p.evaluate('s=>{(0,eval)(s)}',src)
    for a in L:
        r=p.evaluate('''async a=>{var t=performance.now(),bf=await OTO._hakaru.apply(OTO,a),ms=performance.now()-t,d=bf.getChannelData(0),w=Math.floor(bf.sampleRate/10),pk=0,best=0,i,j;for(i=0;i<d.length;i++)pk=Math.max(pk,Math.abs(d[i]));for(i=0;i<Math.max(1,d.length-w);i+=w>>2){var s=0;for(j=0;j<w&&i+j<d.length;j++)s+=d[i+j]*d[i+j];best=Math.max(best,Math.sqrt(s/w))}return [pk*.62*.72,best*.62*.72,bf.duration,ms]}''',a)
        print('%-20s 山 %.2f  強さ %.3f  長さ %.2f秒  作る時間 %.0fms'%(' '.join(map(str,a)),*r))
    b.close()
