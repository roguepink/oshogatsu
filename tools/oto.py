"""効果音の大きさを 測る(音は鳴らさない)。山=いちばん大きい所(1で割れる)・強さ=0.1秒の平均。音楽の強さは だいたい 0.06〜0.08"""
import os
from playwright.sync_api import sync_playwright
src=open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'js/oto.js')).read()
L=[['fx','yoi'],['fx','ima'],['fx','hajime'],['fx','touch'],['fx','deal',2],['fx','flip'],['fx','reveal'],['fx','hint'],['fx','slap',1,0],['fx','slap',5,2],['fx','slap',9,3],['fx','fly'],['fx','pile',3],['fx','miss'],['fx','sweep'],['fx','gold'],['fx','fin'],['fx','hazumi'],['fx','furi'],['fx','mochi',0],['fx','mochi',4],['fx','pick',0],['fx','pick',6,True],['fx','biri'],['fx','count',3],['game','joya','add',9],['game','joya','add',3],['ui','tap'],['ui','go'],['ui','win'],['game','joya','end',5]]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--mute-audio']); p=b.new_page(); p.goto('about:blank')
    for a in L:
        r=p.evaluate('''async([src,a])=>{var off=new OfflineAudioContext(2,44100*3,44100);Object.defineProperty(off,'state',{value:'running'});window.AudioContext=function(){return off};try{localStorage}catch(e){} (0,eval)(src);OTO[a[0]].apply(OTO,a.slice(1));var bf=await off.startRendering(),d=bf.getChannelData(0),pk=0,best=0,hi=0,i,j;for(i=0;i<d.length;i++)pk=Math.max(pk,Math.abs(d[i]));for(i=0;i+4410<d.length;i+=1102){var s=0;for(j=0;j<4410;j++)s+=d[i+j]*d[i+j];best=Math.max(best,Math.sqrt(s/4410))}return [pk,best]}''',[src,a])
        print('%-26s 山 %.2f  強さ %.3f'%(' '.join(map(str,a)),*r))
    b.close()
