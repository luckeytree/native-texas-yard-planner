"""The pages to print, on phones: no split words, nothing too small. python scripts/test_paper.py [--shots DIR]"""
import functools,http.server,json,os,sys,threading,pathlib
shots=pathlib.Path(sys.argv[sys.argv.index("--shots")+1]) if "--shots" in sys.argv else None; bad=0
if shots: shots.mkdir(parents=True,exist_ok=True)
def check(n,g,d=""):
    global bad; bad+=not g; print(("ok   " if g else "FAIL ")+n,"" if g else str(d)[:300])
from pagewait import sync_playwright
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=str(pathlib.Path(__file__).resolve().parent.parent/os.environ.get('YARD_SITE','site')))); threading.Thread(target=srv.serve_forever,daemon=True).start(); U=f'http://127.0.0.1:{srv.server_port}/yard-map.html'
bed=lambda i,x,K:{"id":i,"type":"bed","name":"Back bed","mulch":3,"soil":0,"light":"full","pts":[[x,45],[x+20,45],[x+20,53],[x,53]],"plants":K}
yard={"name":"Test","noGuide":True,"origin":{"lat":32.78,"lon":-96.8},"objs":[{"id":1,"type":"house","name":"House","tall":18,"pts":[[0,0],[50,0],[50,30],[0,30]]},bed(2,10,["coneflower","sage","bluestem","blackfoot","ststrappy"]),bed(3,40,["frogfruit"]),{"id":4,"type":"fence","name":"Fence","tall":6,"pts":[[-5,80],[65,80]]}]}
SPLIT="""() => { const bad=[]; document.querySelectorAll('#sheet td, #sheet th').forEach(c=>{ if(!c.offsetParent) return; const w=document.createTreeWalker(c,4); while(w.nextNode()){ const t=w.currentNode, m=[...t.data.matchAll(/\\S+/g)]; m.forEach(x=>{ const r=document.createRange(); r.setStart(t,x.index); r.setEnd(t,x.index+x[0].length); const L=r.getClientRects(); if(L.length>1&&!x[0].includes('-')) bad.push(x[0]) }) } }); const s=document.getElementById('sheet'); return [bad, s.scrollWidth-s.clientWidth] }"""
PALE = """()=>{const N=s=>(s.match(/[\\d.]+/g)||[]).map(Number),L=c=>{const f=c.slice(0,3).map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*f[0]+.7152*f[1]+.0722*f[2]},out=[];
for(const e of document.querySelectorAll('#sheet *')){if(e.closest('svg')||!e.offsetParent||![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))continue;let b=e,g=null;while(b&&!g){const k=N(getComputedStyle(b).backgroundColor);if(k.length===3||k[3]===1)g=k;b=b.parentElement}
const x=L(N(getComputedStyle(e).color)),y=L(g||[255,255,255]),r=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);if(r<4.5)out.push(e.textContent.trim().slice(0,40)+' '+r.toFixed(1))}return out}"""
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h,big in ((375,667,0),(320,568,2),(1366,768,0)):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=w<900,is_mobile=w<900); c.route(lambda u:'127.0.0.1' not in u,lambda r:r.abort()); g=c.new_page(); g.on('pageerror',lambda e:print('ERR',e)); g.goto(U); g.evaluate("k=>{localStorage.setItem('yardMap',k[0]);localStorage.setItem('yard-see-v1',k[1])}",[json.dumps(yard),json.dumps({'big':big})]); g.reload(); g.wait_for_timeout(500)
        g.evaluate("document.getElementById('planGo').click()"); g.wait_for_timeout(500)
        for pg in ('plan','trips','hoa'):
            g.click(f'[data-page={pg}]'); g.wait_for_timeout(500); r=g.evaluate(SPLIT); m=g.evaluate("""()=>{let m=99;document.querySelectorAll('#sheet svg text').forEach(t=>{const s=t.ownerSVGElement,k=s.getBoundingClientRect().width/s.viewBox.baseVal.width; m=Math.min(m,parseFloat(getComputedStyle(t).fontSize)*k)});return Math.round(m*10)/10}"""); g.emulate_media(color_scheme='dark'); d=g.evaluate(PALE); check(f'{w} {pg}: every word is readable in dark mode',not d,d[:6]); g.emulate_media(color_scheme='light'); check(f'{w} {pg}: no word or number splits',not r[0],r[0][:8]); check(f'{w} {pg}: nothing runs off the side',r[1]<=0,r[1]); check(f'{w} {pg}: drawing labels are 11px or more',m>=11,m); check(f'{w} {pg}: no stray marks',not any(x in g.inner_text('#sheet') for x in ('. .','undefined','null'))); check(f'{w} {pg}: a wide drawing says to swipe',g.evaluate("[...document.querySelectorAll('#sheet .draw')].every(d=>d.scrollWidth<=d.clientWidth+2||(d.previousElementSibling&&d.previousElementSibling.matches('.swipe')&&d.previousElementSibling.offsetParent))")); g.evaluate("(()=>{const t=document.querySelector('#sheet table');t&&t.scrollIntoView({block:'center'})})()"); g.wait_for_timeout(100); shots and g.screenshot(path=str(shots/f'{w}-{pg}.png'))
        g.click('#paperClose'); check(f'{w}: Close closes it',not g.is_visible('#paper')); c.close()
    b.close()
srv.shutdown(); sys.exit(1 if bad else 0)
