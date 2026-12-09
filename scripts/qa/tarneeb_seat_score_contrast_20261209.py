"""Tarneeb-only real-browser geometry and color contrast regression."""
import http.server, pathlib, socketserver, threading
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def main():
    assert HTML.exists(), 'Built HTML missing'
    # Instrument a TEMPORARY copy for QA. Never alter the published game or its source.
    source=HTML.read_text(encoding='utf-8')
    marker='<script type="module">'
    assert marker in source,'Standalone game module not found'
    shim="""window.__tarneebQA={setSeat:(seat)=>{
      createGame('tarneeb');
      active.state.bidder=seat;active.state.bid=9;
      active.state.trump=seat%2===0?'S':'H';
      active.state.phase='play';active.state.turn=0;
      active.state.scores=[17,12];
      active.state.lastTrick=[
        {p:0,card:{id:'S2',s:'S',r:2}},
        {p:1,card:{id:'S3',s:'S',r:3}},
        {p:2,card:{id:'S4',s:'S',r:4}},
        {p:3,card:{id:'S5',s:'S',r:5}}
      ];
      active.state.lastTrickWinner=seat;render();
    }};"""
    qa_html=HTML.with_name('_qa_tarneeb_readability_20261209.html')
    qa_html.write_text(source.replace(marker,marker+shim,1),encoding='utf-8')
    class Server(socketserver.ThreadingTCPServer): allow_reuse_address=True
    server=Server(('127.0.0.1',0),lambda *a,**kw: Quiet(*a,directory=str(HTML.parent),**kw))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_address[1]}/{qa_html.name}?play=tarneeb'
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True)
            try:
                for width,height in ((320,700),(390,844),(768,900),(1366,900)):
                    context=browser.new_context(locale='ar',viewport={'width':width,'height':height})
                    page=context.new_page()
                    errors=[]
                    page.on('pageerror',lambda e:errors.append(str(e)))
                    page.clock.install()
                    page.goto(url,wait_until='domcontentloaded',timeout=30000)
                    page.locator('body[data-active-game="tarneeb"]').wait_for(timeout=10000)
                    for seat in range(4):
                        page.evaluate("seat => window.__tarneebQA.setSeat(seat)",seat)
                        result=page.evaluate("""seat => {
                          const root=document.querySelector('.player-'+seat);
                          const name=root.querySelector('.player-details>b');
                          const badge=root.querySelector('.player-details>.tarneeb-bidder-trump');
                          const team=document.querySelectorAll('[data-approved-six-scoreboard] .score-team');
                          if(!badge||!name||team.length!==2)throw Error('Missing controls for bidder '+seat);
                          const a=name.getBoundingClientRect(),b=badge.getBoundingClientRect();
                          const overlap=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*
                             Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
                          const style=getComputedStyle(badge);
                          const ns=getComputedStyle(name);
                          const rootRect=root.getBoundingClientRect();
                          const nameVisible=a.width>5&&a.height>10&&
                            a.left>=rootRect.left-3&&a.right<=rootRect.right+3&&
                            a.top>=rootRect.top-3&&a.bottom<=rootRect.bottom+3;
                          const nameRGB=(ns.color.match(/[0-9]+/g)||[]).slice(0,3).map(Number);
                          const nameBright=nameRGB.length===3&&
                            nameRGB.every(v=>v>=200);
                          const last=document.querySelector('[data-last-trick-panel]');
                          if(!last)throw Error('Missing real completed previous trick');
                          const lb=last.getBoundingClientRect();
                          const lastTitle=last.querySelector('.last-trick-title').getBoundingClientRect();
                          const lastCards=[...last.querySelectorAll('[data-last-trick-card]')].map(card=>{
                            const item=card.closest('.last-trick-play');
                            const label=item.querySelector('small');
                            const cr=card.getBoundingClientRect(),nr=label.getBoundingClientRect();
                            return {seat:item.getAttribute('data-last-trick-seat'),visible:cr.width>=30&&cr.height>=45&&nr.width>0&&nr.height>=10,
                              contained:cr.left>=lb.left-3&&cr.right<=lb.right+3&&
                                nr.left>=lb.left-3&&nr.right<=lb.right+3,
                              label:label.textContent,color:getComputedStyle(label).color};
                          });
                          const lastPosition=getComputedStyle(last);
                          const scoreboard=document.querySelector('[data-approved-six-scoreboard]').getBoundingClientRect();
                          const labels=[...team].map(el=>{
                             const small=el.querySelector('small'), r=small.getBoundingClientRect();
                             const parent=el.getBoundingClientRect();
                             const st=getComputedStyle(small);
                             return {text:small.textContent, color:st.color,fontSize:parseFloat(st.fontSize),
                               clipped:r.left<parent.left-2||r.right>parent.right+2,
                               labelShown:r.width>0&&r.height>0};
                          });
                          return {overlap,badgeFont:parseFloat(style.fontSize),badgeOpacity:style.opacity,
                            background:style.backgroundColor,ink:style.color,
                            labels,name:name.textContent,nameColor:ns.color,nameVisible,nameBright,
                            lastCards,lastTitleVisible:lastTitle.width>0&&lastTitle.height>=15,
                            lastAtRight:lb.right>scoreboard.right&&lb.left>=scoreboard.right-3,
                            lastOnScreen:lb.right<=innerWidth+10,
                            correctSeat:badge.getAttribute('data-tarneeb-bidder-trump')===String(seat)};
                        }""",seat)
                        assert result['correctSeat'],(width,seat,'incorrect badge owner',result)
                        assert result['nameVisible'] and result['nameBright'],(width,seat,'bidder name invisible/dark/clipped',result)
                        assert result['lastTitleVisible'] and result['lastAtRight'] and result['lastOnScreen'],(width,seat,'last trick placement incorrect',result)
                        assert len(result['lastCards'])==4,(width,seat,'missing last trick cards',result)
                        assert all(item['visible'] and item['contained'] for item in result['lastCards']),(width,seat,'last trick cards or seat names clipped',result)
                        assert result['overlap']<1,(width,seat,'badge/name collision',result)
                        assert result['badgeFont']>=26,(width,seat,'badge faded/tiny',result)
                        assert result['badgeOpacity']=='1',(width,seat,'badge transparent',result)
                        for label in result['labels']:
                            assert label['labelShown'] and not label['clipped'],(width,seat,'team label invisible/clipped',label)
                            assert label['fontSize']>=10,(width,seat,'team name too small',label)
                    assert not errors,(width,errors)
                    context.close()
                    print('PASS Tarneeb name/trump and team labels',width)
            finally: browser.close()
    finally: server.shutdown();server.server_close()

if __name__=='__main__':main()
