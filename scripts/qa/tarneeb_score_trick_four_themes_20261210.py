"""Real Chromium score and last-trick appearance across ALL FOUR Tarneeb themes."""
from pathlib import Path
import http.server, socketserver, threading
from playwright.sync_api import sync_playwright

DIST=Path(__file__).resolve().parents[2]/'dist'
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass

def main():
 source=(DIST/'Fattet-L3bet.html').read_text(encoding='utf-8')
 marker='const $=s=>document.querySelector(s)'
 assert source.count(marker)==1
 probe=r"""
 window.__scoreTrickQA={
  start:()=>{
   createGame('tarneeb',{randomDealer:false});
   active.state.scores=[24,15];active.state.tricks=[4,2];
   render();
  },
  setTheme:(t)=>{data.profile.roomTheme=t;render()},
  hide:()=>{delete active.state.lastTrick;delete active.state.lastTrickWinner;render()},
  reveal:()=>{
   active.state.lastTrick=[
    {p:0,card:{id:'S14',s:'S',r:14}},
    {p:1,card:{id:'H13',s:'H',r:13}},
    {p:2,card:{id:'D10',s:'D',r:10}},
    {p:3,card:{id:'C2',s:'C',r:2}}
   ];
   active.state.lastTrickWinner=2;render();
  },
  sample:()=>{
   const rect=(el)=>{if(!el)return null;const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10)};
   const q=s=>document.querySelector(s), qa=s=>[...document.querySelectorAll(s)];
   const score=q('.tarneeb-versus-scores'), last=q('.last-trick-panel'), empty=q('.trix-empty-last-trick');
   return {
    theme:document.body.dataset.roomTheme,
    scoreRows:qa('.tarneeb-versus-scores .score-team').map(e=>[e.querySelector('small')?.textContent,e.querySelector('b')?.textContent]),
    scoreRowRects:qa('.tarneeb-versus-scores .score-team').map(e=>[rect(e.querySelector('small')),rect(e.querySelector('b'))]),
    trickCounts:qa('[data-tarneeb-score-tricks]').map(e=>e.textContent),
    scoreRect:rect(q('.approved-six-score-panel')),
    scoreBg:score?getComputedStyle(score).backgroundColor:null,
    scorePanelBg:getComputedStyle(q('.approved-six-score-panel')).backgroundImage,
    scoreBorder:getComputedStyle(q('.approved-six-score-panel')).borderTopColor,
    lastRect:rect(last||empty),
    lastBg:getComputedStyle(last||empty).backgroundImage,
    lastBorder:getComputedStyle(last||empty).borderTopColor,
    lastCards:qa('.last-trick-panel [data-last-trick-card]').length,
    lastNames:qa('.last-trick-panel .last-trick-play small').map(e=>e.textContent),
    lastCardsCoords:qa('.last-trick-panel .last-trick-play').map(e=>rect(e)),
    winner:qa('.last-trick-winning-seat').length,
    ring:qa('[data-turn-timer-seat]').length,
    duration:active.turnClock.durationMs,
    values:active.state.scores,
    played:active.state.tricks,
    felt:rect(q('.felt-table')),
    hand:rect(q('.play-surface>div>.hand'))
   };
  }
 };
 """
 fixture=DIST/'_qa_score_trick_four_themes.html'
 fixture.write_text(source.replace(marker,probe+'\n'+marker,1),encoding='utf-8')
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(DIST),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{server.server_address[1]}'
 try:
  with sync_playwright() as p:
   browser=p.chromium.launch(headless=True)
   try:
    for w,h in [(390,844),(1366,900)]:
     context=browser.new_context(viewport={'width':w,'height':h},locale='ar')
     page=context.new_page()
     errors=[]
     page.on('pageerror',lambda err:errors.append(str(err)))
     page.goto(base+'/'+fixture.name,wait_until='domcontentloaded')
     page.evaluate('() => window.__scoreTrickQA.start()')
     for theme in ['1','2','3','4']:
      page.evaluate('(t) => {window.__scoreTrickQA.hide();window.__scoreTrickQA.setTheme(t)}',theme)
      before=page.evaluate('() => window.__scoreTrickQA.sample()')
      assert before['theme']==theme,before
      assert before['scoreRows']==[['نحن','24'],['هم','15']],before
      assert all(row[0][0]<row[1][0] for row in before['scoreRowRects']),('team names must be left of scores',before)
      assert before['trickCounts']==['4','2'],before
      assert before['values']==[24,15] and before['played']==[4,2],before
      assert before['ring']==1 and before['duration']==30000,before
      assert before['lastCards']==0,before
      page.evaluate('() => window.__scoreTrickQA.reveal()')
      after=page.evaluate('() => window.__scoreTrickQA.sample()')
      assert after['lastCards']==4 and len(after['lastNames'])==4,after
      assert after['winner']==1,after
      assert after['scoreRows']==before['scoreRows'],after
      assert 'gradient' in after['scorePanelBg'] and 'gradient' in after['lastBg'],after
      assert after['lastRect'] and after['lastRect'][2]>=120,after
      assert all(c and c[2]>20 and c[3]>40 for c in after['lastCardsCoords']),after
      assert after['duration']==30000,after
      page.screenshot(path=str(DIST/f'_score_last_theme{theme}_{w}.png'),full_page=True)
      if w==390 and theme in ['3','4']:
       assert after['lastRect'][1]+after['lastRect'][3]<after['felt'][1]+12,('last trick overlaps table',after)
      print('PASS',w,'theme',theme,'score',after['scoreRect'],'last',after['lastRect'],flush=True)
     assert not errors,errors
     context.close()
   finally: browser.close()
 finally:
  server.shutdown();server.server_close();fixture.unlink(missing_ok=True)

if __name__=='__main__':main()
